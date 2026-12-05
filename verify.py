import ast
with open('A:\\superstore-analysis\\app.py', 'r', encoding='utf-8') as f:
    content = f.read()

# Check for all key HTML elements
checks = {
    'Stage 1600x1000': 'width:1600px' in content and 'height:1000px' in content,
    'Stage shadow': '0 40px 90px -50px' in content,
    'Stage blue-yellow bar': 'linear-gradient(90deg,var(--blue) 0 76%,var(--yellow) 76% 100%)' in content,
    'Header height 46px': 'height:46px' in content,
    'KPI strip grid 6 cols': 'grid-template-columns:repeat(6' in content,
    'KPI accent bar': '.kpi::after{background:var(--accent)' in content,
    'KPI sparkline': 'kpi-spark' in content,
    'KPI value 23px': 'font-size:23px' in content,
    'Row1 height 300px': '.row1{height:300px}' in content,
    'Row2 height 240px': '.row2{height:240px}' in content,
    'Row3 height 220px': '.row3{height:220px}' in content,
    's8 column span 8': '.s8{grid-column:span 8}' in content,
    's4 column span 4': '.s4{grid-column:span 4}' in content,
    'eyebrow style': '.eyebrow{font-size:8.5px' in content,
    'Card style': '.card{background:var(--surface)' in content,
    'Card padding': 'padding:12px 14px 10px' in content,
    'Card h2 13px': '.card h2{font-size:13px' in content,
    'Legend style': '.legend{display:flex;gap:11px' in content,
    'Donut width 158px': '.donut{width:158px' in content,
    'Tag yes/no': '.tag.yes' in content and '.tag.no' in content,
    'Stat hero': '.stat-hero{display:flex' in content,
    'ANOVA table': 'Does profit differ by group' in content,
    'Outlier stat hero': 'Outlier concentration' in content,
    'Quantity correlation': 'Quantity vs. profit' in content,
    'Footer': 'Source: superstore_clean.csv' in content,
    'Pill labels': '.pill{display:inline-flex' in content,
    'Region rows': '.rrow{padding:4px 0' in content,
    'Discount band chart': 'Average Profit Rank by Quantity Group' in content,
}

print("STRUCTURE CHECKS:")
all_pass = True
for k, v in checks.items():
    status = 'PASS' if v else 'FAIL'
    if not v: all_pass = False
    print(f"  {status}: {k}")

print(f"\nAll checks pass: {all_pass}")

# Check for use_container_width warnings
if 'use_container_width' in content:
    print("\nWARNING: use_container_width still present (will be removed)")
else:
    print("\nOK: use_container_width removed")

# Check for SVG in plotly charts
svg_count = content.count('<svg')
print(f"SVG occurrences in code: {svg_count}")