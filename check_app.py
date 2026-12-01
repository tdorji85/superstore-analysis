import urllib.request

r = urllib.request.urlopen('http://localhost:8510/')
content = r.read().decode('utf-8', errors='replace')
print('App loaded, length:', len(content))
checks = ['Superstore', 'Streamlit', 'Plotly', 'Sales', 'Profit', 'KPI', 'Trend', 'eyebrow']
for c in checks:
    present = c in content
    print(f'  Contains "{c}": {present}')