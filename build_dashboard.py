"""
Superstore Performance Dashboard Generator
------------------------------------------
Reads superstore_clean.csv, computes the KPIs and aggregates that the analysis
notebooks (OBJ1, Objective_2, Objective_3, Superstore1-4) established, and writes
a single self-contained HTML page with inline SVG charts + interactive Plotly trend chart.

Usage:  python build_dashboard.py
Output: dashboard.html
"""

from __future__ import annotations

import pandas as pd
import numpy as np
from datetime import datetime
from pathlib import Path
import plotly.graph_objects as go
import plotly.io as pio

BASE = Path(__file__).resolve().parent
SRC = BASE / "frontend" / "public" / "superstore_clean.csv"
OUT = BASE / "dashboard.html"

# ----------------------------------------------------------------------------
# Palette (Walmart brand)
# ----------------------------------------------------------------------------
BLUE = "#0071CE"          # True Blue      - primary series
BLUE_DEEP = "#00539B"     # shade of blue  - text on blue tints
BLUE_SOFT = "#E7F1FB"     # tint of blue   - pill backgrounds
YELLOW = "#FFC220"        # Spark Yellow   - secondary series
YELLOW_DEEP = "#E8A400"   # shade of yellow- thin strokes on white
INK = "#041F41"           # Dark Blue Ink  - text and loss marks
AXIS = "#6E8097"
GRID = "#E9EEF5"
TEXT = "#0E2C4C"

CAT_COLORS = {"Technology": BLUE, "Office Supplies": YELLOW, "Furniture": INK}
SEG_COLORS = {"Consumer": BLUE, "Corporate": YELLOW, "Home Office": INK}


# ----------------------------------------------------------------------------
# Formatting helpers
# ----------------------------------------------------------------------------
def money(v: float, decimals: int = 1) -> str:
    sign = "\u2212" if v < 0 else ""
    a = abs(v)
    if a >= 1_000_000:
        return f"{sign}${a / 1_000_000:.2f}M"
    if a >= 1_000:
        return f"{sign}${a / 1_000:.{decimals}f}K"
    return f"{sign}${a:,.0f}"


def pct(v: float, decimals: int = 1, signed: bool = False) -> str:
    sign = ""
    if signed:
        sign = "+" if v > 0 else ("\u2212" if v < 0 else "")
    return f"{sign}{abs(v):.{decimals}f}%"


def esc(s: str) -> str:
    return (
        str(s)
        .replace("&", "&amp;")
        .replace("<", "&lt;")
        .replace(">", "&gt;")
    )


# ----------------------------------------------------------------------------
# Load & aggregate
# ----------------------------------------------------------------------------
df = pd.read_csv(SRC, parse_dates=["Order Date", "Ship Date"])
n_cols = df.shape[1]

total_sales = df["Sales"].sum()
total_profit = df["Profit"].sum()
margin = total_profit / total_sales * 100
n_rows = len(df)
n_orders = df["Order ID"].nunique()
n_customers = df["Customer ID"].nunique()
avg_discount = df["Discount"].mean() * 100
loss_rate = df["Is Loss"].mean() * 100
total_qty = int(df["Quantity"].sum())
date_lo, date_hi = df["Order Date"].min(), df["Order Date"].max()

# Year over year
yearly = df.groupby("Year").agg(
    Sales=("Sales", "sum"),
    Profit=("Profit", "sum"),
    Orders=("Order ID", "nunique"),
    Customers=("Customer ID", "nunique"),
)
y_last, y_prev = int(yearly.index.max()), int(yearly.index.max()) - 1
def yoy(col: str) -> float:
    a, b = yearly.loc[y_last, col], yearly.loc[y_prev, col]
    return (a - b) / b * 100
sales_yoy, profit_yoy, orders_yoy = yoy("Sales"), yoy("Profit"), yoy("Orders")

margin_prev = yearly.loc[y_prev, "Profit"] / yearly.loc[y_prev, "Sales"] * 100
margin_pp = margin - margin_prev

# Monthly series (for KPI sparklines)
df["YM"] = df["Order Date"].dt.to_period("M")
monthly = df.groupby("YM").agg(Sales=("Sales", "sum"), Profit=("Profit", "sum"))
months = [p.to_timestamp() for p in monthly.index]
m_sales = monthly["Sales"].tolist()
m_profit = monthly["Profit"].tolist()

# Yearly series (for trend chart)
yearly_series = df.groupby("Year").agg(Sales=("Sales", "sum"), Profit=("Profit", "sum"))
years = yearly_series.index.tolist()
y_sales = yearly_series["Sales"].tolist()
y_profit = yearly_series["Profit"].tolist()

# Dimensions
cat = df.groupby("Category").agg(Sales=("Sales", "sum"), Profit=("Profit", "sum"))
cat = cat.sort_values("Sales", ascending=False)
cat_mean = df.groupby("Category")["Profit"].mean()

region = df.groupby("Region").agg(
    Sales=("Sales", "sum"), Profit=("Profit", "sum"), Discount=("Discount", "mean")
).sort_values("Sales", ascending=False)
region["Margin"] = region["Profit"] / region["Sales"] * 100

seg = df.groupby("Segment").agg(Sales=("Sales", "sum"), Profit=("Profit", "sum"))
seg = seg.sort_values("Sales", ascending=False)
seg_total = seg["Sales"].sum()

band_order = ["No Discount", "Low (\u226420%)", "Medium (21\u201340%)", "High (>40%)"]
band = df.groupby("Discount Band").agg(
    Sales=("Sales", "sum"), Profit=("Profit", "sum"), N=("Profit", "size")
).reindex(band_order)
band["Margin"] = band["Profit"] / band["Sales"] * 100

subcat = df.groupby("Sub-Category").agg(
    Sales=("Sales", "sum"), Profit=("Profit", "sum")
).sort_values("Profit")
# Single-screen view: the 4 weakest and 8 strongest sub-categories
sub_show = pd.concat([subcat.head(4), subcat.tail(8)])
SUB_SPLIT = 4
state = df.groupby("State").agg(Sales=("Sales", "sum"), Profit=("Profit", "sum"))
state = state.sort_values("Profit")
worst_states = state.head(5)
best_states = state.tail(5).iloc[::-1]

# Quantity bands (Objective 3)
qbins = [0, 2, 4, 6, 9, 14]
qlabels = ["1\u20132", "3\u20134", "5\u20136", "7\u20139", "10\u201314"]
qband = df.groupby(pd.cut(df["Quantity"], qbins, labels=qlabels), observed=True)["Profit"].agg(
    ["size", "median", "mean"]
)

# Profit Rank by Quantity Group (for new chart)
df["Profit Rank"] = df["Profit"].rank()
rank_by_qband = df.groupby(pd.cut(df["Quantity"], qbins, labels=qlabels), observed=True)["Profit Rank"].mean()
overall_rank = df["Profit Rank"].mean()

# Objective 2 outlier facts (IQR 1.5 rule)
q1, q3 = df["Sales"].quantile([0.25, 0.75])
iqr = q3 - q1
sales_out_mask = (df["Sales"] < q1 - 1.5 * iqr) | (df["Sales"] > q3 + 1.5 * iqr)
out_share_rows = sales_out_mask.mean() * 100
out_share_sales = df.loc[sales_out_mask, "Sales"].sum() / total_sales * 100
out_share_profit = df.loc[sales_out_mask, "Profit"].sum() / total_profit * 100

# Objective 3: Spearman rank correlation (computed, not hard-coded)
rho = df["Quantity"].rank().corr(df["Profit"].rank())


# ----------------------------------------------------------------------------
# SVG chart builders
# ----------------------------------------------------------------------------
def sparkline(vals, color, w=62, h=20):
    mn, mx = min(vals), max(vals)
    rng = (mx - mn) or 1
    pts = [
        (1 + i * (w - 2) / (len(vals) - 1), h - 2 - ((v - mn) / rng) * (h - 5))
        for i, v in enumerate(vals)
    ]
    d = "M " + " L ".join(f"{x:.1f},{y:.1f}" for x, y in pts)
    area = d + f" L {w - 1},{h - 1} L 1,{h - 1} Z"
    return (
        f'<svg viewBox="0 0 {w} {h}" class="spark" preserveAspectRatio="none">'
        f'<path d="{area}" fill="{color}" opacity="0.14"/>'
        f'<path d="{d}" fill="none" stroke="{color}" stroke-width="1.6" '
        f'stroke-linejoin="round" stroke-linecap="round"/></svg>'
    )


def trend_plotly(years, sales, profit):
    fig = go.Figure()

    # Sales area (primary)
    fig.add_trace(go.Scatter(
        x=years, y=sales, name="Sales",
        line=dict(color=BLUE, width=2),
        fillcolor="rgba(0,113,206,0.12)",
        fill="tozeroy",
        hovertemplate="<b>%{x}</b><br>Sales: $%{y:,.0f}<extra></extra>"
    ))

    # Profit line (secondary)
    fig.add_trace(go.Scatter(
        x=years, y=profit, name="Profit",
        line=dict(color=YELLOW_DEEP, width=2.5),
        hovertemplate="<b>%{x}</b><br>Profit: $%{y:,.0f}<extra></extra>"
    ))

    fig.update_layout(
        template="plotly_white",
        hovermode="x unified",
        legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="right", x=1, font=dict(size=10)),
        margin=dict(l=50, r=20, t=10, b=10),
        autosize=True,
        xaxis=dict(
            type="category",
            showgrid=True,
            gridcolor=GRID
        ),
        yaxis=dict(
            rangemode="tozero",
            showgrid=True,
            gridcolor=GRID,
            tickprefix="$"
        )
    )
    return pio.to_html(fig, include_plotlyjs=False, full_html=False, config={"responsive": True, "displayModeBar": True, "displaylogo": False})


def donut_svg(cat_df, total):
    W = 200
    cx = cy = W / 2
    r = 72
    sw = 22
    circ = 2 * np.pi * r
    offset = 0.0
    parts = [f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" stroke="#EDF2F8" stroke-width="{sw}"/>']
    for name, row in cat_df.iterrows():
        share = row["Sales"] / total
        dash = circ * share
        parts.append(
            f'<circle cx="{cx}" cy="{cy}" r="{r}" fill="none" '
            f'stroke="{CAT_COLORS.get(name, BLUE)}" stroke-width="{sw}" '
            f'stroke-dasharray="{dash:.2f} {circ - dash:.2f}" '
            f'stroke-dashoffset="{-offset:.2f}" '
            f'transform="rotate(-90 {cx} {cy})" stroke-linecap="butt">'
            f'<title>{esc(name)} \u2014 {money(row["Sales"])} ({share*100:.1f}%)</title></circle>'
        )
        offset += dash
    parts.append(f'<text x="{cx}" y="{cy-3}" text-anchor="middle" class="donut-k">{money(total)}</text>')
    parts.append(f'<text x="{cx}" y="{cy+13}" text-anchor="middle" class="donut-s">TOTAL SALES</text>')
    return f'<svg viewBox="0 0 {W} {W}" role="img" aria-label="Sales by category">' + "".join(parts) + "</svg>"


def subcat_svg(sub_df, split_at):
    W = 620
    row_h, gap = 14.5, 6
    n = len(sub_df)
    H = 4 + n * row_h + gap + 4
    label_w, pad_r = 100, 48
    x0, x1 = label_w, W - pad_r
    zero = (x0 + x1) / 2
    half = (x1 - x0) / 2 - 4
    mx = max(abs(sub_df["Profit"]))
    parts = []
    parts.append(f'<line x1="{zero}" y1="4" x2="{zero}" y2="{H-4}" stroke="#C9D5E4"/>')
    for i, (name, row) in enumerate(sub_df.iterrows()):
        y = 4 + i * row_h + (gap if i >= split_at else 0)
        p = row["Profit"]
        ln = abs(p) / mx * half
        color = BLUE if p >= 0 else INK
        if p >= 0:
            bx, bw, tx, anchor = zero, ln, zero + ln + 5, "start"
        else:
            bx, bw, tx, anchor = zero - ln, ln, zero - ln - 5, "end"
        parts.append(f'<text x="{label_w-8}" y="{y+10}" text-anchor="end" class="cat">{esc(name)}</text>')
        parts.append(
            f'<rect x="{bx:.1f}" y="{y+1}" width="{max(bw,1.5):.1f}" height="9" rx="2" fill="{color}">'
            f'<title>{esc(name)}\nSales {money(row["Sales"])}\nProfit {money(p)}</title></rect>'
        )
        parts.append(f'<text x="{tx:.1f}" y="{y+10}" text-anchor="{anchor}" class="val-sm">{money(p)}</text>')
    y_sep = 4 + split_at * row_h + 1
    parts.append(f'<line x1="{label_w}" y1="{y_sep}" x2="{W-pad_r}" y2="{y_sep}" stroke="#DCE5F0" stroke-dasharray="3 3"/>')
    return f'<svg viewBox="0 0 {W} {H}" preserveAspectRatio="none" role="img" aria-label="Profit by sub-category">' + "".join(parts) + "</svg>"


def margin_band_svg(band_df):
    W, H = 356, 188
    ml, mr, mt, mb = 30, 8, 14, 40
    pw, ph = W - ml - mr, H - mt - mb
    vmin, vmax = -90, 45
    Y = lambda v: mt + ph * (1 - (v - vmin) / (vmax - vmin))
    zero = Y(0)
    bw = pw / len(band_df) * 0.48
    step = pw / len(band_df)
    parts = []
    for g in (-80, -40, 0, 40):
        y = Y(g)
        parts.append(f'<line x1="{ml}" y1="{y:.1f}" x2="{W-mr}" y2="{y:.1f}" stroke="{GRID}"/>')
        parts.append(f'<text x="{ml-6}" y="{y+3:.1f}" text-anchor="end" class="ax">{f"{g}%".replace("-", chr(8722))}</text>')
    parts.append(f'<line x1="{ml}" y1="{zero:.1f}" x2="{W-mr}" y2="{zero:.1f}" stroke="#A9B8CB"/>')

    short = {"No Discount": "0%", "Low (\u226420%)": "\u226420%",
             "Medium (21\u201340%)": "21\u201340%", "High (>40%)": ">40%"}
    for i, (name, row) in enumerate(band_df.iterrows()):
        cx = ml + step * (i + 0.5)
        v = row["Margin"]
        y = Y(v)
        top, hgt = (y, zero - y) if v >= 0 else (zero, y - zero)
        color = BLUE if v >= 0 else INK
        parts.append(
            f'<rect x="{cx-bw/2:.1f}" y="{top:.1f}" width="{bw:.1f}" height="{max(hgt,1.5):.1f}" rx="3" fill="{color}">'
            f'<title>{esc(name)}\nMargin {v:.1f}%\nProfit {money(row["Profit"])}\n{int(row["N"]):,} rows</title></rect>'
        )
        ly = (y - 6) if v >= 0 else (y + 13)
        parts.append(f'<text x="{cx:.1f}" y="{ly:.1f}" text-anchor="middle" class="val-sm" style="fill:{color}">{f"{v:.0f}%".replace("-", chr(8722))}</text>')
        parts.append(f'<text x="{cx:.1f}" y="{H-23}" text-anchor="middle" class="cat">{short[name]}</text>')
        parts.append(f'<text x="{cx:.1f}" y="{H-9}" text-anchor="middle" class="ax">{money(row["Profit"])}</text>')
    return f'<svg viewBox="0 0 {W} {H}" preserveAspectRatio="none" role="img" aria-label="Profit margin by discount band">' + "".join(parts) + "</svg>"


def profit_rank_by_qty_svg(qband_df, overall_rank):
    """Generate SVG for Average Profit Rank by Quantity Group chart."""
    W, H = 356, 188
    ml, mr, mt, mb = 30, 8, 14, 40
    pw, ph = W - ml - mr, H - mt - mb
    
    # Scale: ranks 1400-2200 map to Y positions 161-23
    ranks = qband_df["mean"].tolist()
    labels = [str(idx) for idx in qband_df.index]
    
    # Y position: higher rank = lower Y (inverted)
    # 1400 -> 161, 2200 -> 23
    Y = lambda r: 161 - (r - 1400) * (138 / 800)
    
    x_positions = [50 + i * 74 for i in range(len(labels))]
    
    parts = []
    # Grid lines
    for rank_val in [1400, 1600, 1800, 2000, 2200]:
        y = Y(rank_val)
        parts.append(f'<line x1="{ml}" y1="{y:.1f}" x2="{W-mr}" y2="{y:.1f}" stroke="{GRID}"/>')
        parts.append(f'<text x="{ml-6}" y="{y+3:.1f}" text-anchor="end" class="ax">{rank_val}</text>')
    
    # Overall average dashed line
    avg_y = Y(overall_rank)
    parts.append(f'<line x1="{ml}" y1="{avg_y:.1f}" x2="{W-mr}" y2="{avg_y:.1f}" stroke="{INK}" stroke-width="1.5" stroke-dasharray="6,4" opacity="0.7"/>')
    
    # Blue line connecting points
    points_str = " ".join(f"{x_positions[i]},{Y(r):.1f}" for i, r in enumerate(ranks))
    parts.append(f'<polyline points="{points_str}" fill="none" stroke="{BLUE}" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>')
    
    # Circles for markers
    for i, (x, r) in enumerate(zip(x_positions, ranks)):
        y = Y(r)
        parts.append(f'<circle cx="{x}" cy="{y:.1f}" r="4" fill="{BLUE}"/>')
    
    # X-axis labels
    for i, label in enumerate(labels):
        x = x_positions[i]
        parts.append(f'<text x="{x}" y="{H-18}" text-anchor="middle" class="ax">{label}</text>')
    
    # Overall average label
    parts.append(f'<text x="{ml + (W - ml - mr) / 2:.1f}" y="{avg_y - 6:.1f}" text-anchor="middle" class="ax" fill="{INK}" style="font-size:7px">Overall avg (no association)</text>')
    
    return f'<svg viewBox="0 0 {W} {H}" preserveAspectRatio="none" role="img" aria-label="Average Profit Rank by Quantity Group">' + "".join(parts) + "</svg>"


def qty_svg(qb):
    W, H = 480, 112
    ml, mr, mt, mb = 6, 6, 16, 24
    pw, ph = W - ml - mr, H - mt - mb
    vals = qb["median"].tolist()
    vmax = max(vals) * 1.18
    bw = pw / len(vals) * 0.42
    step = pw / len(vals)
    parts = []
    parts.append(f'<line x1="{ml}" y1="{H-mb}" x2="{W-mr}" y2="{H-mb}" stroke="#C9D5E4"/>')
    for i, (label, v) in enumerate(zip(qb.index, vals)):
        cx = ml + step * (i + 0.5)
        h = v / vmax * ph
        parts.append(
            f'<rect x="{cx-bw/2:.1f}" y="{H-mb-h:.1f}" width="{bw:.1f}" height="{h:.1f}" rx="2.5" fill="{BLUE}">'
            f'<title>Qty {label}\nMedian profit {money(v)}\n{qb["size"].iloc[i]:,} transactions</title></rect>'
        )
        parts.append(f'<text x="{cx:.1f}" y="{H-mb-h-4:.1f}" text-anchor="middle" class="val-sm">{v:.0f}</text>')
        parts.append(f'<text x="{cx:.1f}" y="{H-7}" text-anchor="middle" class="ax">{label}</text>')
    return f'<svg viewBox="0 0 {W} {H}" preserveAspectRatio="none" role="img" aria-label="Median profit by quantity band">' + "".join(parts) + "</svg>"


# ----------------------------------------------------------------------------
# HTML fragments
# ----------------------------------------------------------------------------
def kpi_card(label, value, delta_html, spark, accent):
    return f"""
      <div class="kpi" style="--accent:{accent}">
        <div class="kpi-top">
          <span class="kpi-label">{label}</span>
          <span class="kpi-spark">{spark}</span>
        </div>
        <div class="kpi-value">{value}</div>
        <div class="kpi-foot">{delta_html}</div>
      </div>"""


delta_up = lambda v: f'<span class="pill up">\u25b2 {abs(v):.1f}%</span><span class="muted">vs {y_prev}</span>'

kpis = "".join([
    kpi_card("TOTAL SALES", money(total_sales, 2), delta_up(sales_yoy),
             sparkline(m_sales, BLUE), BLUE),
    kpi_card("TOTAL PROFIT", money(total_profit), delta_up(profit_yoy),
             sparkline(m_profit, YELLOW_DEEP), YELLOW),
    kpi_card("PROFIT MARGIN", f"{margin:.1f}%",
             f'<span class="pill {"up" if margin_pp >= 0 else "down"}">{("+" if margin_pp >= 0 else "\u2212")}{abs(margin_pp):.1f} pp</span><span class="muted">vs {y_prev}</span>',
             sparkline([m / s * 100 for s, m in zip(m_sales, m_profit)], INK), INK),
    kpi_card("ORDERS", f"{n_orders:,}", delta_up(orders_yoy),
             sparkline([v for v in df.groupby(df["Order Date"].dt.to_period("M"))["Order ID"].nunique()], BLUE), BLUE),
    kpi_card("CUSTOMERS", f"{n_customers:,}",
             f'<span class="muted">{total_qty:,} units sold</span>',
             sparkline([v for v in df.groupby(df["Order Date"].dt.to_period("M"))["Customer ID"].nunique()], YELLOW_DEEP), YELLOW),
    kpi_card("AVG DISCOUNT", f"{avg_discount:.1f}%",
             f'<span class="pill warn">{loss_rate:.1f}%</span><span class="muted">of rows at a loss</span>',
             sparkline([v * 100 for v in df.groupby("YM")["Discount"].mean()], INK), INK),
])

cat_legend = "".join(
    f"""<div class="leg-row">
          <span class="dot" style="background:{CAT_COLORS.get(n, BLUE)}"></span>
          <span class="leg-name">{esc(n)}</span>
          <span class="leg-val">{money(r["Sales"])}</span>
          <span class="leg-pct">{r["Sales"]/total_sales*100:.1f}%</span>
        </div>"""
    for n, r in cat.iterrows()
)

seg_strip = (
    '<div class="seg-bar">'
    + "".join(
        f'<span style="width:{r["Sales"]/seg_total*100:.2f}%;background:{SEG_COLORS.get(n, BLUE)}"></span>'
        for n, r in seg.iterrows()
    )
    + '</div><div class="seg-legend">'
    + "".join(
        f'<span><i style="background:{SEG_COLORS.get(n, BLUE)}"></i>{esc(n)} {r["Sales"]/seg_total*100:.1f}%</span>'
        for n, r in seg.iterrows()
    )
    + "</div>"
)

max_reg_sales = region["Sales"].max()
region_rows = "".join(
    f"""<div class="rrow">
          <div class="rrow-main">
            <span class="rname">{esc(n)}</span>
            <span class="rtrack"><span class="rfill" style="width:{r["Sales"]/max_reg_sales*100:.1f}%"></span></span>
            <span class="rval">{money(r["Sales"])}</span>
            <span class="rprofit {"pos" if r["Profit"] >= 0 else "neg"}">{money(r["Profit"])}</span>
          </div>
          <div class="rmeta">Margin {r["Margin"]:.1f}% <span class="sep">\u00b7</span> avg discount {r["Discount"]*100:.1f}%</div>
        </div>"""
    for n, r in region.iterrows()
)

anova_rows = [
    ("Ship Mode", 0.140, 0.9358, False),
    ("Segment", 0.964, 0.3815, False),
    ("Region", 2.106, 0.0973, False),
    ("Category", 24.067, 4.14e-11, True),
]
anova_html = "".join(
    f"""<tr class="{"sig" if sig else ""}">
          <td>{f}</td>
          <td class="num">{v:.2f}</td>
          <td class="num">{"&lt; 0.001" if p < 0.001 else f"{p:.3f}"}</td>
          <td><span class="tag {"yes" if sig else "no"}">{"Reject H0" if sig else "Retain H0"}</span></td>
        </tr>"""
    for f, v, p, sig in anova_rows
)

top5_neg = abs(worst_states["Profit"].sum())
ca_ny = best_states["Profit"].head(2).sum()

# ----------------------------------------------------------------------------
# Page template
# ----------------------------------------------------------------------------
HTML = """<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8"/>
<meta name="viewport" content="width=device-width, initial-scale=1"/>
<title>Superstore Performance Dashboard</title>
<script src="https://cdn.plot.ly/plotly-2.27.0.min.js"></script>
<style>
  :root{
    --bg:#FFFFFF;
    --surface:#FFFFFF;
    --surface-2:#F7FAFD;
    --line:#E2E9F2;
    --line-soft:#EDF2F8;
    --ink:#041F41;
    --text:#0E2C4C;
    --muted:#5A6B81;
    --dim:#6E8097;
    --blue:#0071CE;
    --blue-deep:#00539B;
    --blue-soft:#E7F1FB;
    --yellow:#FFC220;
    --yellow-deep:#E8A400;
    --yellow-soft:#FFF5D9;
    --shadow:0 1px 2px rgba(4,31,65,.05), 0 14px 32px -22px rgba(4,31,65,.40);
  }
  *{box-sizing:border-box}
  html,body{height:100%;margin:0;overflow:hidden;background:#fff}
  body{
    color:var(--text);
    font-family:'Segoe UI Variable Text','Segoe UI',system-ui,-apple-system,'Inter',sans-serif;
    font-size:13px; line-height:1.4;
    -webkit-font-smoothing:antialiased;
  }
  .stage{
    position:absolute; left:50%; top:50%; width:1600px; height:1000px;
    transform:translate(-50%,-50%); transform-origin:center center;
    background:#fff; padding:16px 18px 12px;
    display:flex; flex-direction:column; gap:10px; overflow:hidden;
    box-shadow:0 0 0 1px #E6ECF4, 0 40px 90px -50px rgba(4,31,65,.45);
  }
  .stage::before{content:"";position:absolute;inset:0 0 auto 0;height:4px;
    background:linear-gradient(90deg,var(--blue) 0 76%,var(--yellow) 76% 100%)}
  header{display:flex;align-items:center;justify-content:space-between;gap:20px;
    height:46px;flex:none;border-bottom:1px solid var(--line)}
  .brand{display:flex;gap:11px;align-items:center}
  .logo{width:34px;height:34px;border-radius:9px;flex:none;
    background:linear-gradient(140deg,#0071CE,#00539B);
    display:grid;place-items:center;box-shadow:0 6px 16px -7px rgba(0,113,206,.6)}
  .logo svg{width:19px;height:19px}
  h1{font-size:19px;line-height:1.1;margin:0;font-weight:680;letter-spacing:-.02em;color:var(--ink)}
  .sub{color:var(--muted);font-size:11px;margin-top:2px}
  .chips{display:flex;gap:7px;align-items:center}
  .chip{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;
    background:var(--surface-2);border:1px solid var(--line);color:#44566E;font-size:11px;white-space:nowrap}
  .chip b{color:var(--ink);font-weight:650}
  .chip .live{width:5px;height:5px;border-radius:50%;background:var(--blue);box-shadow:0 0 0 3px rgba(0,113,206,.16)}
  .kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;height:78px;flex:none}
  .kpi{background:#fff;border:1px solid var(--line);border-radius:12px;padding:9px 12px 8px;
    position:relative;overflow:hidden;box-shadow:var(--shadow)}
  .kpi::after{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--accent)}
  .kpi-top{display:flex;justify-content:space-between;align-items:center;gap:8px}
  .kpi-label{font-size:9px;font-weight:700;letter-spacing:.11em;color:var(--dim);white-space:nowrap}
  .kpi-spark{width:62px;flex:none;opacity:.95}
  .spark{display:block;width:62px;height:20px}
  .kpi-value{font-size:23px;font-weight:680;letter-spacing:-.035em;margin:4px 0 3px;
    font-variant-numeric:tabular-nums;line-height:1;color:var(--ink)}
  .kpi-foot{display:flex;align-items:center;gap:6px;font-size:10.5px;color:var(--muted);min-height:16px}
  .muted{color:var(--dim)}
  .pill{display:inline-flex;align-items:center;padding:1x 5px;border-radius:999px;font-size:9.5px;font-weight:650;
    background:var(--blue-soft);color:var(--blue-deep)}
  .pill.down{background:#EDF2F8;color:var(--ink)}
  .pill.warn{background:var(--yellow-soft);color:var(--ink)}
  .row{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:10px;min-height:0;flex:none}
  .row1{height:300px}.row2{height:240px}.row3{height:220px}
  .s8{grid-column:span 8}.s7{grid-column:span 7}.s5{grid-column:span 5}
  .s4{grid-column:span 4}.s3{grid-column:span 3}
  .card{background:var(--surface);border:1px solid var(--line);border-radius:14px;
    padding:12px 14px 10px;box-shadow:var(--shadow);
    display:flex;flex-direction:column;min-height:0;overflow:hidden}
  .card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:7px;flex-none}
  .eyebrow{font-size:8.5px;font-weight:700;letter-spacing:.13em;color:var(--dim);text-transform:uppercase}
  .card h2{font-size:13px;font-weight:650;margin:2px 0 0;letter-spacing:-.01em;color:var(--ink)}
  .legend{display:flex;gap:11px;font-size:10px;color:var(--muted);align-items:center;flex-wrap:wrap}
  .legend span{display:inline-flex;align-items:center;gap:5px}
  .legend i{width:8px;height:8px;border-radius:2px;display:inline-block}
  .chart-wrap{flex:1;min-height:0}
  .chart-wrap > svg, .chart-wrap > .plotly-graph-div, .chart-wrap > div > .plotly-graph-div{display:block;width:100%;height:100%}
  text.ax{fill:var(--dim);font-size:9px;font-variant-numeric:tabular-nums}
  text.ax-yr{fill:#5A6B81;font-size:9.5px;font-weight:650;letter-spacing:.05em}
  text.cat{fill:#3C4F66;font-size:9.5px}
  text.val-sm{fill:var(--ink);font-size:9px;font-weight:600;font-variant-numeric:tabular-nums}
  text.donut-k{fill:var(--ink);font-size:18px;font-weight:680;letter-spacing:-.02em}
  text.donut-s{fill:var(--dim);font-size:8px;font-weight:700;letter-spacing:.13em}
  .cat-body{display:flex;align-items:center;gap:8px;flex:none}
  .donut{width:158px;flex:none}
  .cat-legend{flex:1;min-width:0;display:flex;flex-direction:column;gap:9px}
  .leg-row{display:grid;grid-template-columns:8px 1fr auto auto;gap:7px;align-items:center;font-size:11px}
  .leg-row .dot{width:7px;height:7px;border-radius:2px}
  .leg-name{color:#3C4F66;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
  .leg-val{font-variant-numeric:tabular-nums;font-weight:650;font-size:11px;color:var(--ink)}
  .leg-pct{color:var(--dim);font-size:9.5px;font-variant-numeric:tabular-nums;text-align:right}
  .seg-strip{margin-top:auto;padding-top:9px;border-top:1px solid var(--line-soft);flex:none}
  .seg-bar{display:flex;height:7px;border-radius:99px;overflow:hidden;background:var(--line-soft)}
  .seg-bar span{display:block;height:100%}
  .seg-legend{display:flex;gap:10px;margin-top:6px;font-size:9.5px;color:var(--muted);flex-wrap:wrap}
  .seg-legend span{display:inline-flex;align-items:center;gap:4px}
  .seg-legend i{width:6px;height:6px;border-radius:2px}
  .kv-1{display:flex;justify-content:space-between;align-items:baseline;gap:10px;
    border-top:1px solid var(--line-soft);margin-top:7px;padding-top:7px;font-size:10.5px;color:var(--dim);flex-none}
  .kv-1 b{color:var(--ink);font-weight:650;font-variant-numeric:tabular-nums}
  .rrow{padding:4px 0;border-bottom:1px solid var(--line-soft)}
  .rrow:last-child{border-bottom:0;padding-bottom:0}
  .rrow-main{display:grid;grid-template-columns:58px 1fr 60px 70px;gap:9px;align-items:center}
  .rname{font-size:11.5px;color:#3C4F66;font-weight:500}
  .rtrack{height:6px;border-radius:99px;background:var(--line-soft);overflow:hidden}
  .rfill{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#5FA9E4,var(--blue))}
  .rval{font-size:11px;font-variant-numeric:tabular-nums;text-align:right;color:var(--text)}
  .rprofit{font-size:11px;font-variant-numeric:tabular-nums;text-align:right;font-weight:650}
  .pos{color:var(--blue-deep)} .neg{color:var(--ink)}
  .rmeta{font-size:9px;color:var(--dim);margin:2px 0 0 67px}
  .sep{opacity:.5;margin:0 2px}
  .card-note{font-size:10px;color:var(--muted);line-height:1.45;margin:auto 0 0;
    border-top:1px solid var(--line-soft);padding-top:7px;flex-none}
  .card-note b{color:var(--ink);font-weight:650}
  table{width:100%;border-collapse:collapse;font-size:10.5px}
  th{font-size:8.5px;letter-spacing:.09em;text-transform:uppercase;color:var(--dim);font-weight:700;
    text-align:left;padding:0 0 4px;border-bottom:1px solid var(--line)}
  th.num,td.num{text-align:right;font-variant-numeric:tabular-nums}
  td{padding:4px 0;border-bottom:1px solid var(--line-soft);color:var(--text)}
  tr:last-child td{border-bottom:0}
  tr.sig td{color:var(--ink);font-weight:600}
  .tag{display:inline-block;padding:1px 7px;border-radius:999px;font-size:9px;font-weight:650;white-space:nowrap}
  .tag.no{background:#F1F5F9;color:#64748B}
  .tag.yes{background:var(--blue-soft);color:var(--blue-deep)}
  .stat-hero{display:flex;align-items:baseline;gap:8px;margin:0 0 6px;flex-none}
  .stat-hero b{font-size:26px;font-weight:680;letter-spacing:-.035em;font-variant-numeric:tabular-nums;color:var(--ink)}
  .stat-hero span{font-size:10px;color:var(--muted);line-height:1.35}
  .stat-note{font-size:10.5px;color:var(--muted);line-height:1.45;margin:0 0 7px;flex-none}
  .stat-note b{color:var(--ink);font-weight:650}
  .kv{display:grid;grid-template-columns:1fr auto;gap:3px 10px;font-size:10.5px;
    border-top:1px solid var(--line-soft);padding-top:6px;margin-top:auto;flex-none}
  .kv span{color:var(--dim)} .kv b{font-variant-numeric:tabular-nums;font-weight:650;color:var(--ink)}
  footer{flex:none;margin-top:auto;display:flex;justify-content:space-between;gap:14px;
    color:var(--dim);font-size:9.5px;border-top:1px solid var(--line-soft);padding-top:7px}
  @media print{html,body{overflow:visible}.stage{transform:none;position:static;margin:0 auto}}
</style>
</head>
<body>
<div class="stage">

  <header>
    <div class="brand">
      <div class="logo">
        <svg viewBox="0 0 24 24" fill="none" stroke="#FFC220" stroke-width="2.2" stroke-linecap="round">
          <path d="M4 19V9M9.5 19V5M15 19v-6M20.5 19v-9"/>
        </svg>
      </div>
      <div>
        <h1>Superstore Performance Dashboard</h1>
        <div class="sub">Sales, profit &amp; profitability diagnostics &nbsp;\u00b7&nbsp; __PERIOD__</div>
      </div>
    </div>
    <div class="chips">
      <span class="chip"><span class="live"></span>Analysis complete</span>
      <span class="chip"><b>__ROWS__</b> transactions</span>
      <span class="chip"><b>__ORDERS__</b> orders</span>
      <span class="chip"><b>__CUSTOMERS__</b> customers</span>
    </div>
  </header>

  <section class="kpis">
__KPIS__
  </section>

  <section class="row row1">
    <div class="card s8">
      <div class="card-head">
        <div><div class="eyebrow">Trend</div><h2>Revenue &amp; profit, year by year</h2></div>
        <div class="legend">
          <span><i style="background:var(--blue)"></i>Sales</span>
          <span><i style="background:var(--yellow)"></i>Profit</span>
        </div>
      </div>
      <div class="chart-wrap">__TREND__</div>
    </div>
    <div class="card s4">
      <div class="card-head">
        <div><div class="eyebrow">Mix</div><h2>Sales by category</h2></div>
      </div>
      <div class="cat-body">
        __DONUT__
        <div class="cat-legend">__CATLEGEND__</div>
      </div>
      <div class="seg-strip">__SEGSTRIP__</div>
      <div class="kv-1"><span>Most profitable category</span><b>__BESTCAT__</b></div>
    </div>
  </section>

  <section class="row row2">
    <div class="card s5">
      <div class="card-head">
        <div><div class="eyebrow">Portfolio</div><h2>Profit by sub-category</h2></div>
        <div class="legend">
          <span><i style="background:var(--blue)"></i>Profit</span>
          <span><i style="background:var(--ink)"></i>Loss</span>
        </div>
      </div>
      <div class="chart-wrap">__SUBCAT__</div>
    </div>
    <div class="card s4">
      <div class="card-head">
        <div><div class="eyebrow">Geography</div><h2>Region performance</h2></div>
        <div class="legend"><span><i style="background:var(--blue)"></i>Sales</span></div>
      </div>
      __REGION__
      <p class="card-note">The five worst states erase <b>__TOP5NEG__</b> of profit; California and New York alone add <b>__CANY__</b>.</p>
    </div>
    <div class="card s3">
      <div class="card-head">
        <div><div class="eyebrow">Driver</div><h2>Average Profit Rank by Quantity Group</h2></div>
      </div>
      <div class="chart-wrap">__PROFIT_RANK__</div>
    </div>
  </section>

  <section class="row row3">
    <div class="card s4">
      <div class="card-head">
        <div><div class="eyebrow">Objective 1 \u00b7 Hypothesis 1</div><h2>Does profit differ by group?</h2></div>
      </div>
      <p class="stat-note">Welch's one-way ANOVA, \u03b1 = 0.05. Only <b>Category</b> is significant \u2014 Technology earns the most per row (<b>$79</b> vs $9 for Furniture).</p>
      <table>
        <thead><tr><th>Factor</th><th class="num">F</th><th class="num">p</th><th>Decision</th></tr></thead>
        <tbody>__ANOVA__</tbody>
      </table>
    </div>
    <div class="card s4">
      <div class="card-head">
        <div><div class="eyebrow">Objective 2 \u00b7 Hypothesis 2</div><h2>Outlier concentration</h2></div>
      </div>
      <div class="stat-hero"><b>__OUTSALES__</b><span>of total sales comes from<br/>__OUTROWS__ of transactions</span></div>
      <p class="stat-note">Under the IQR (Tukey 1.5\u00d7) rule, a small set of unusual rows dominates the totals. Remove them and sales fall 64%.</p>
      <div class="kv">
        <span>Share of transactions</span><b>__OUTROWS__</b>
        <span>Share of sales</span><b>__OUTSALES__</b>
        <span>Share of profit</span><b>__OUTPROFIT__</b>
        <span>\u03c7\u00b2 (outlier vs loss)</span><b>10.21 &nbsp;\u00b7&nbsp; p = 0.0014</b>
      </div>
    </div>
    <div class="card s4">
      <div class="card-head">
        <div><div class="eyebrow">Objective 3 \u00b7 Hypothesis 3</div><h2>Quantity vs. profit</h2></div>
      </div>
      <div class="stat-hero"><b>\u03c1 = __RHO__</b><span>Spearman rank correlation<br/>p &lt; 0.001 &nbsp;\u00b7&nbsp; H0 rejected</span></div>
      <p class="stat-note">A <b>weak positive monotonic</b> association: bigger orders tend to earn more, but quantity explains very little of the variation.</p>
      <div class="chart-wrap">__QTYCHART__</div>
    </div>
  </section>

  <footer>
    <span>Source: superstore_clean.csv \u2014 __ROWS__ rows \u00d7 __COLS__ columns &nbsp;\u00b7&nbsp; derived from Superstore.csv</span>
    <span>Notebooks analysed: OBJ1, Objective_2, Objective_3, Superstore1\u20134 &nbsp;\u00b7&nbsp; generated __DATE__</span>
  </footer>
</div>

<script>
(function(){
  var W = __CW__, H = __CH__;
  var stage = document.querySelector('.stage');
  function fit(){
    var s = Math.min(window.innerWidth / W, window.innerHeight / H);
    stage.style.transform = 'translate(-50%,-50%) scale(' + s + ')';
  }
  window.addEventListener('resize', fit);
  window.addEventListener('orientationchange', fit);
  fit();
})();
</script>
</body>
</html>
"""

repl = {
    "__PERIOD__": f"{date_lo:%b %Y} \u2013 {date_hi:%b %Y}",
    "__ROWS__": f"{n_rows:,}",
    "__ORDERS__": f"{n_orders:,}",
    "__CUSTOMERS__": f"{n_customers:,}",
    "__COLS__": str(n_cols),
    "__DATE__": datetime.now().strftime("%d %b %Y"),
    "__KPIS__": kpis,
    "__TREND__": trend_plotly(years, y_sales, y_profit),
    "__DONUT__": donut_svg(cat, total_sales),
    "__CATLEGEND__": cat_legend,
    "__SEGSTRIP__": seg_strip,
    "__BESTCAT__": f"{cat['Profit'].idxmax()} \u00b7 {money(cat['Profit'].max())}",
    "__REGION__": region_rows,
    "__PROFIT_RANK__": profit_rank_by_qty_svg(rank_by_qband, overall_rank),
    "__SUBCAT__": subcat_svg(sub_show, SUB_SPLIT),
    "__ANOVA__": anova_html,
    "__BESTCAT2__": f"{cat_mean.idxmax()} \u2014 {money(cat_mean.max(), 2)}/row",
    "__WORSTCAT__": f"{cat_mean.idxmin()} \u2014 {money(cat_mean.min(), 2)}/row",
    "__OUTSALES__": f"{out_share_sales:.1f}%",
    "__OUTROWS__": f"{out_share_rows:.1f}%",
    "__OUTPROFIT__": f"{out_share_profit:.1f}%",
    "__QTYCHART__": qty_svg(qband),
    "__RHO__": f"{rho:.3f}",
    "__TOP5NEG__": money(top5_neg),
    "__CANY__": money(ca_ny),
    "__CW__": str(1600),
    "__CH__": str(1000),
}
for k, v in repl.items():
    HTML = HTML.replace(k, v)

OUT.write_text(HTML, encoding="utf-8")
print(f"Wrote {OUT}  ({OUT.stat().st_size/1024:.0f} KB)")
print(f"Canvas 1600x1000 | Rows {n_rows:,} | Sales {money(total_sales,2)} | Profit {money(total_profit)}")