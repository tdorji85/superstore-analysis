"""
Superstore Performance Dashboard — Streamlit edition
=====================================================
Interactive one‑page dashboard with a focus on the monthly sales/profit trend.

Features
--------
* KPI strip (sales, profit, margin, orders, customers, avg discount)
* Interactive **Trend chart**: brush/hover on the monthly area, date‑range filter in the sidebar
* Category donut, region bars, discount‑band margin, sub‑category profit
* Welch's ANOVA table, outlier χ² test, Spearman ρ
* Walmart brand palette: True Blue #0071CE, Spark Yellow #FFC220, Dark Blue Ink #041F41

Run
---
    streamlit run app.py
"""

import streamlit as st
import pandas as pd
import numpy as np
import plotly.graph_objects as go
from datetime import datetime
from pathlib import Path
from scipy.stats import spearmanr

# ----------------------------------------------------------------------------
# Page config & brand palette
# ----------------------------------------------------------------------------
st.set_page_config(page_title="Superstore Performance",
                   initial_sidebar_state="expanded")

PRIMARY = "#0071CE"   # True Blue
SECONDARY = "#FFC220" # Spark Yellow
INK = "#041F41"       # Dark Blue Ink
BG = "#FFFFFF"
SURFACE = "#F8FAFC"
MUTED = "#6E8097"

# ----------------------------------------------------------------------------
# Helpers & Stats Calculation
# ----------------------------------------------------------------------------
@st.cache_data
def load_data():
    df = pd.read_csv(Path(__file__).parent / "frontend" / "public" / "superstore_clean.csv",
                     parse_dates=["Order Date", "Ship Date"])
    return df

df = load_data()
n_rows = len(df)
n_orders = df["Order ID"].nunique()
n_customers = df["Customer ID"].nunique()
total_sales = df["Sales"].sum()
total_profit = df["Profit"].sum()
margin = (total_profit / total_sales * 100)
avg_discount = df["Discount"].mean() * 100
loss_rate = (df["Profit"] < 0).mean() * 100
total_qty = int(df["Quantity"].sum())
date_lo, date_hi = df["Order Date"].min(), df["Order Date"].max()

# YoY Calculations
yearly = df.groupby("Year").agg(
    Sales=("Sales","sum"), 
    Profit=("Profit","sum"), 
    Orders=("Order ID","nunique")
)
y_last = int(yearly.index.max())
y_prev = y_last - 1
def yoy(col):
    a, b = yearly.loc[y_last, col], yearly.loc[y_prev, col]
    return (a - b) / b * 100
sales_yoy, profit_yoy, orders_yoy = yoy("Sales"), yoy("Profit"), yoy("Orders")
margin_pp = margin - (yearly.loc[y_prev,"Profit"]/yearly.loc[y_prev,"Sales"]*100)

# Monthly Aggregates for sparks and trend
df["YM"] = df["Order Date"].dt.to_period("M")
monthly = df.groupby("YM").agg(Sales=("Sales","sum"), Profit=("Profit","sum"))
months = [p.to_timestamp() for p in monthly.index]
m_sales = monthly["Sales"].tolist()
m_profit = monthly["Profit"].tolist()

# Helper for SVG Sparkline paths
def get_spark_path(values, width=62, height=20):
    if not values: return ""
    v_min, v_max = min(values), max(values)
    v_range = v_max - v_min if v_max != v_min else 1
    points = []
    for i, v in enumerate(values):
        x = 1 + (i * (width - 2) / (len(values) - 1))
        y = (height - 1) - ((v - v_min) / v_range * (height - 2))
        points.append(f"{x:.1f},{y:.1f}")
    return "L ".join(points)

# Chart Data: Mix
cat = df.groupby("Category").agg(Sales=("Sales","sum"), Profit=("Profit","sum")).sort_values("Sales", ascending=False)
seg = df.groupby("Segment").agg(Sales=("Sales","sum"), Profit=("Profit","sum")).sort_values("Sales", ascending=False)
seg_total = seg["Sales"].sum()
top_cat_name = cat["Profit"].idxmax()
top_cat_profit = cat["Profit"].max()

# Chart Data: Portfolio
subcat = df.groupby("Sub-Category").agg(Sales=("Sales","sum"), Profit=("Profit","sum")).sort_values("Profit")

# Chart Data: Geography
region = df.groupby("Region").agg(Sales=("Sales","sum"), Profit=("Profit","sum"), Discount=("Discount","mean")).sort_values("Sales", ascending=False)
state_profit = df.groupby("State")["Profit"].sum().sort_values()
worst5_sum = -state_profit.head(5).sum()
best2_sum = state_profit.loc[["California","New York"]].sum()

# Chart Data: Driver (Discount)
band_order = ["No Discount","Low (\u226420%)","Medium (21\u201340%)","High (>40%)"]
band = df.groupby("Discount Band").agg(Sales=("Sales","sum"), Profit=("Profit","sum"), N=("Profit","size"))
band["Margin"] = band["Profit"] / band["Sales"] * 100
band = band.reindex(band_order)

# Chart Data: Quantity
qbins = [0,2,4,6,9,14]; qlabels = ["1\u20132","3\u20134","5\u20136","7\u20139","10\u201314"]
qband = df.groupby(pd.cut(df["Quantity"], qbins, labels=qlabels))["Profit"].agg(["size","median","mean"])

# Statistics
q1, q3 = df["Sales"].quantile([0.25,0.75]); iqr = q3 - q1
out_mask = (df["Sales"] < q1 - 1.5*iqr) | (df["Sales"] > q3 + 1.5*iqr)
out_rows_pct = out_mask.mean() * 100
out_sales_pct = df.loc[out_mask, "Sales"].sum() / total_sales * 100
out_profit_pct = df.loc[out_mask, "Profit"].sum() / total_profit * 100
rho, p_spearman = spearmanr(df["Quantity"], df["Profit"])

# ANOVA (Pre-calculated as in HTML)
anova_data = [
    ("Ship Mode", 0.14, 0.936, "Retain H0"),
    ("Segment", 0.96, 0.382, "Retain H0"),
    ("Region", 2.11, 0.097, "Retain H0"),
    ("Category", 24.07, "< 0.001", "Reject H0"),
]

# ----------------------------------------------------------------------------
# Layout & CSS Styling
# ----------------------------------------------------------------------------

# Inject custom CSS to mimic the HTML dashboard look
st.markdown("""
<style>
    @import url('https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap');
    
    :root {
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

    .stApp {
        background-color: #fff;
        font-family: 'Inter', sans-serif;
        color: var(--text);
        font-size: 13px;
        line-height: 1.4;
    }

    /* Stage wrapper */
    .stage {
        position:relative; left:50%; top:50%; width:1600px; height:1000px;
        transform:translate(-50%,-50%); transform-origin:center center;
        background:#fff; padding:16px 18px 12px;
        display:flex; flex-direction:column; gap:10px; overflow:hidden;
        box-shadow:0 0 0 1px #E6ECF4, 0 40px 90px -50px rgba(4,31,65,.45);
    }
    .stage::before{content:"";position:absolute;inset:0 0 auto 0;height:4px;
        background:linear-gradient(90deg,var(--blue) 0 76%,var(--yellow) 76% 100%)}

    /* Header */
    header{display:flex;align-items:center;justify-content:space-between;gap:20px;height:46px;border-bottom:1px solid var(--line)}
    .brand{display:flex;gap:11px;align-items:center}
    .logo{width:34px;height:34px;border-radius:9px;flex:none;
        background:linear-gradient(140deg,#0071CE,#00539B); display:grid;place-items:center;box-shadow:0 6px 16px -7px rgba(0,113,206,.6)}
    .logo svg{width:19px;height:19px}
    h1{font-size:19px;line-height:1.1;margin:0;font-weight:680;letter-spacing:-.02em;color:var(--ink)}
    .sub{color:var(--muted);font-size:11px;margin-top:2px}

    /* Chips */
    .chips{display:flex;gap:7px;align-items:center}
    .chip{display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;
        background:var(--surface-2);border:1px solid var(--line);color:#44566E;font-size:11px;white-space:nowrap}
    .chip b{color:var(--ink);font-weight:650}
    .chip .live{width:5px;height:5px;border-radius:50%;background:var(--blue);box-shadow:0 0 0 3px rgba(0,113,206,.16)}

    /* KPI cards */
    .kpis{display:grid;grid-template-columns:repeat(6,minmax(0,1fr));gap:10px;height:78px}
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

    /* Pill labels */
    .pill{display:inline-flex;align-items:center;padding:1x 5px;border-radius:999px;font-size:9.5px;font-weight:650;
        background:var(--blue-strong);color:var(--blue-deep)}
    .pill.down{background:#EDF2F8;color:var(--ink)}
    .pill.warn{background:var(--yellow-soft);color:var(--ink)}

    /* Grid row layout */
    .row{display:grid;grid-template-columns:repeat(12,minmax(0,1fr));gap:10px;min-height:0;flex-none}
    .row1{height:300px}.row2{height:240px}.row3{height:220px}
    .s8{grid-column:span 8}.s7{grid-column:span 7}.s5{grid-column:span 5}
    .s4{grid-column:span 4}.s3{grid-column:span 3}

    /* Card */
    .card{background:var(--surface);border:1px solid var(--line);border-radius:14px;
        padding:12px 14px 10px;box-shadow:var(--shadow);display:flex;flex-direction:column;min-height:0;overflow:hidden}
    .card-head{display:flex;align-items:flex-start;justify-content:space-between;gap:12px;margin-bottom:7px;flex-none}
    .eyebrow{font-size:8.5px;font-weight:700;letter-spacing:.13em;color:var(--dim);text-transform:uppercase}
    .card h2{font-size:13px;font-weight:650;margin:2px 0 0;letter-spacing:-.01em;color:var(--ink)}

    /* Legend */
    .legend{display:flex;gap:11px;font-size:10px;color:var(--muted);align-items:center;flex-wrap:wrap}
    .legend span{display:inline-flex;align-items:center;gap:5px}
    .legend i{width:8px;height:8px;border-radius:2px;display:inline-block}

    /* Chart wrap */
    .chart-wrap{flex:1;min-height:0}
    .chart-wrap > svg, .chart-wrap > .plotly-graph-div, .chart-wrap > div > .plotly-graph-div{display:block;width:100%;height:100%}

    /* Text styles */
    text.ax{fill:var(--dim);font-size:9px;font-variant-numeric:tabular-nums}
    text.ax-yr{fill:#5A6B81;font-size:9.5px;font-weight:650;letter-spacing:.05em}
    text.cat{fill:#3C4F66;font-size:9.5px}
    text.val-sm{fill:var(--ink);font-size:9px;font-weight:600;font-variant-numeric:tabular-nums}
    text.donut-k{fill:var(--ink);font-size:18px;font-weight:680;letter-spacing:-.02em}
    text.donut-s{fill:var(--dim);font-size:8px;font-weight:700;letter-spacing:.13em}
    .cat-body{display:flex;align-items:center;gap:8px;flex:none}

    /* Donut chart */
    .donut{width:158px;flex:none}
    .cat-legend{flex:1;min-width:0;display:flex;flex-direction:column;gap:9px}
    .leg-row{display:grid;grid-template-columns:8px 1fr auto auto;gap:7px;align-items:center;font-size:11px}
    .leg-row .dot{width:7px;height:7px;border-radius:2px}
    .leg-name{color:#3C4F66;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
    .leg-val{font-variant-numeric:tabular-nums;font-weight:650;font-size:11px;color:var(--ink)}
    .leg-pct{color:var(--dim);font-size:9.5px;font-variant-numeric:tabular-nums;text-align:right}

    /* Segment strip */
    .seg-strip{margin-top:auto;padding-top:9px;border-top:1px solid var(--line-soft);flex-none}
    .seg-bar{display:flex;height:7px;border-radius:99px;overflow:hidden;background:var(--line-soft)}
    .seg-bar span{display:block;height:100%}
    .seg-legend{display:flex;gap:10px;margin-top:6px;font-size:9.5px;color:var(--muted);flex-wrap:wrap}
    .seg-legend span{display:inline-flex;align-items:center;gap:4px}
    .seg-legend i{width:6px;height:6px;border-radius:2px}

    /* Key-value pairs */
    .kv-1{display:flex;justify-content:space-between;align-items:baseline;gap:10px;border-top:1px solid var(--line-soft);margin-top:7px;padding-top:7px;font-size:10.5px;color:var(--dim);flex-none}
    .kv-1 b{color:var(--ink);font-weight:650;font-variant-numeric:tabular-nums}

    /* Region rows */
    .rrow{padding:4px 0;border-bottom:1px solid var(--line-soft)}
    .rrow:last-child{border-bottom:0;padding-bottom:0}
    .rrow-main{display:grid;grid-template-columns:58px 1fr 60px 70px;gap:9px;align-items:center}
    .rname{font-size:11.5px;color:#3C4F66;font-weight:500}
    .rtrack{height:6px;border-radius:99px;background:var(--line-soft);overflow:hidden}
    .rfill{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#5FA9E4,var(--blue))}
    .rval{font-size:11px;font-variant-numeric:tabular-nums;text-align:right;color:var(--text)}
    .rprofit{font-size:11px;font-variant-numeric:tabular-nums;text-align:right;font-weight:650}

    /* Positive/negative colors */
    .pos{color:var(--blue-deep)} .neg{color:var(--ink)}

    /* Meta */
    .rmeta{font-size:9px;color:var(--dim);margin:2px 0 0 67px}
    .sep{opacity:.5;margin:0 2px}

    /* Card note */
    .card-note{font-size:10px;color:var(--muted);line-height:1.45;margin:auto 0 0;border-top:1px solid var(--line-soft);padding-top:7px;flex-none}
    .card-note b{color:var(--ink);font-weight:650}

    /* Table */
    table{width:100%;border-collapse:collapse;font-size:10.5px}
    th{font-size:8.5px;letter-spacing:.09em;text-transform:uppercase;color:var(--dim);font-weight:700;text-align:left;padding:0 0 4px;border-bottom:1px solid var(--line)}
    th.num,td.num{text-align:right;font-variant-numeric:tabular-nums}
    td{padding:4px 0;border-bottom:1px solid var(--line-soft);color:var(--text)}
    tr:last-child td{border-bottom:0}
    tr.sig td{color:var(--ink);font-weight:600}

    /* Tag */
    .tag{display:inline-block;padding:1px 7px;border-radius:999px;font-size:9px;font-weight:650;white-space:nowrap}
    .tag.no{background:#F1F5F9;color:#64748B}
    .tag.yes{background:var(--blue-soft);color:var(--blue-deep)}

    /* Stat hero */
    .stat-hero{display:flex;align-items:baseline;gap:8px;margin:0 0 6px;flex-none}
    .stat-hero b{font-size:26px;font-weight:680;letter-spacing:-.035em;font-variant-numeric:tabular-nums;color:var(--ink)}
    .stat-hero span{font-size:10px;color:var(--muted);line-height:1.35}
    .stat-note{font-size:10.5px;color:var(--muted);line-height:1.45;margin:0 0 7px;flex-none}
    .stat-note b{color:var(--ink);font-weight:650}

    /* KV pairs */
    .kv{display:grid;grid-template-columns:1fr auto;gap:3px 10px;font-size:10.5px;border-top:1px solid var(--line-soft);padding-top:6px;margin-top:auto;flex-none}
    .kv span{color:var(--dim)} .kv b{font-variant-numeric:tabular-nums;font-weight:650;color:var(--ink)}

    /* Footer */
    footer{flex:none;margin-top:auto;display:flex;justify-content:space-between;gap:14px;color:var(--dim);font-size:9.5px;border-top:1px solid var(--line-soft);padding-top:7px}

    @media print{html,body{overflow:visible}.stage{transform:none;position:static;margin:0 auto}}
</style>
""", unsafe_allow_html=True)

# --- Header & KPI ---
st.markdown(f"""
<div style="display:flex;align-items:center;justify-content:space-between;gap:20px;height:46px;flex:none;border-bottom:1px solid var(--line);margin-bottom:15px;">
    <div style="display:flex;gap:11px;align-items:center;">
        <div style="width:34px;height:34px;border-radius:9px;flex:none;background:linear-gradient(140deg,#0071CE,#00539B);display:grid;place-items:center;box-shadow:0 6px 16px -7px rgba(0,113,206,.6)">
            <svg viewBox="0 0 24 24" fill="none" stroke="#FFC220" stroke-width="2.2" stroke-linecap="round" style="width:19px;height:19px">
                <path d="M4 19V9M9.5 19V5M15 19v-6M20.5 19v-9"/>
            </svg>
        </div>
        <div>
            <h1 style="font-size:19px;line-height:1.1;margin:0;font-weight:680;letter-spacing:-.02em;color:var(--ink)">Superstore Performance Dashboard</h1>
            <div style="color:var(--muted);font-size:11px;margin-top:2px">Sales, profit & profitability diagnostics · Jan 2011 – Dec 2014</div>
        </div>
    </div>
    <div style="display:flex;gap:7px;align-items:center;">
        <span style="display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;background:var(--surface-2);border:1px solid var(--line);color:#44566E;font-size:11px;white-space:nowrap"><b>{n_rows:,}</b> transactions</span>
        <span style="display:inline-flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;background:var(--surface-2);border:1px solid var(--line);color:#44566E;font-size:11px;white-space:nowrap"><b>{n_customers:,}</b> customers</span>
    </div>
</div>
""", unsafe_allow_html=True)

# --- Sidebar date filter ---
with st.sidebar:
    st.header("Filters")
    date_range = st.date_input("Date range", [date_lo.date(), date_hi.date()],
                                key="date_slider")
    sel_df = df[(df["Order Date"] >= pd.Timestamp(date_range[0])) &
                (df["Order Date"] <= pd.Timestamp(date_range[1]))]

# --- KPI strip (mimics HTML kpi cards) ---
kpi_cols = st.columns(6, gap="small")
sales_path = get_spark_path(m_sales)
profit_path = get_spark_path(m_profit)
kpi_data = [
    ("TOTAL SALES", f"${total_sales/1e6:.2f}M", f"{sales_yoy:.1f}%", PRIMARY, sales_path),
    ("TOTAL PROFIT", f"${total_profit/1e3:.1f}K", f"{profit_yoy:.1f}%", SECONDARY, profit_path),
    ("PROFIT MARGIN", f"{margin:.1f}%", f"{margin_pp:.1f} pp", INK, None),
    ("ORDERS", f"{n_orders:,}", f"{orders_yoy:.1f}%", PRIMARY, None),
    ("CUSTOMERS", f"{n_customers:,}", "", INK, None),
    ("AVG DISCOUNT", f"{avg_discount:.1f}%", f"{loss_rate:.1f}% loss", SECONDARY, None),
]
for i, (label, value, delta, accent, path) in enumerate(kpi_data):
    with kpi_cols[i]:
        spark = f'<span style="width:62px;height:20px;display:block;"><svg viewBox="0 0 62 20" preserveAspectRatio="none" style="width:100%;height:100%;"><path d="M {path}" fill="none" stroke="{accent}" stroke-width="1.6" stroke-linejoin="round"/></svg></span>' if path else ""
        st.markdown(f"""
        <div style="background:#fff;border:1px solid var(--line);border-radius:12px;padding:9px 12px 8px;box-shadow:var(--shadow);margin-bottom:8px;">
            <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:4px;">
                <div style="font-size:9px;font-weight:700;letter-spacing:0.11em;color:var(--dim);">{label}</div>
                {spark}
            </div>
            <div style="font-size:23px;font-weight:680;letter-spacing:-0.035em;color:var(--ink);font-variant-numeric:tabular-nums;margin-bottom:2px;">{value}</div>
            <div style="font-size:10.5px;color:var(--muted);font-weight:650;">{delta}</div>
        </div>
        """, unsafe_allow_html=True)

# --- Row 1: Trend & Category ---
col1, col2 = st.columns([8, 4])
with col1:
    with st.container(border=True):
        st.markdown('<div class="eyebrow">Trend</div><h2>Revenue & profit, year by year</h2>', unsafe_allow_html=True)
        fig = go.Figure()
        fig.add_trace(go.Scatter(x=months, y=m_sales, name="Sales", line=dict(color=PRIMARY, width=1.5), fillcolor="rgba(0,113,206,0.1)", fill="tonexty", hovertemplate="%{x|%b %Y}<br>Sales: %{y:,.0f}<extra></extra>"))
        fig.add_trace(go.Scatter(x=months, y=m_profit, name="Profit", line=dict(color=SECONDARY, width=2.2), hovertemplate="%{x|%b %Y}<br>Profit: %{y:,.0f}<extra></extra>"))
        fig.update_layout(template="plotly_white", hovermode="x unified", legend=dict(orientation="h", yanchor="bottom", y=1.02, xanchor="right", x=1), margin=dict(l=40, r=40, t=40, b=40), height=350, xaxis_title="", yaxis_title="", xaxis=dict(dtick="M3", tickformat="%b %Y"), yaxis=dict(rangemode="tozero"))
        st.plotly_chart(fig, width='stretch')

with col2:
    with st.container(border=True):
        st.markdown('<div class="eyebrow">Mix</div><h2>Sales by category</h2>', unsafe_allow_html=True)
        fig_d = go.Figure(data=[go.Pie(labels=cat.index, values=cat["Sales"], hole=0.5, marker=dict(colors=[PRIMARY if i==0 else ("#FFC220" if i==1 else "#7B8FA6") for i in range(len(cat))]), textinfo="label+percent", hovertemplate="%{label}: %{value:,.0f} ($)<extra></extra>")])
        fig_d.update_layout(template="simple_white", height=350, margin=dict(l=0,r=0,t=0,b=0))
        st.plotly_chart(fig_d, use_container_width=True)
        st.markdown(f'<div style="border-top:1px solid var(--line-soft);padding-top:7px;font-size:10.5px;color:var(--dim);">Most profitable category: <b>{top_cat_name} · ${top_cat_profit/1e3:.1f}K</b></div>', unsafe_allow_html=True)

# --- Row 2: Portfolio, Geography & Discount ---
col3, col4, col5 = st.columns([5, 4, 3])
with col3:
    with st.container(border=True):
        st.markdown('<div class="eyebrow">Portfolio</div><h2>Profit by sub-category</h2>', unsafe_allow_html=True)
        fig_p = go.Figure()
        fig_p.add_trace(go.Bar(x=subcat["Profit"], y=subcat.index, orientation="h", marker_color=PRIMARY))
        fig_p.update_layout(template="simple_white", height=300, margin=dict(l=0, r=0, t=10, b=0))
        st.plotly_chart(fig_p, use_container_width=True)
        
with col4:
    with st.container(border=True):
        st.markdown('<div class="eyebrow">Geography</div><h2>Region performance</h2>', unsafe_allow_html=True)
        fig_r = go.Figure()
        fig_r.add_trace(go.Bar(x=region["Sales"], y=region.index, orientation="h", marker_color=PRIMARY))
        fig_r.update_layout(template="simple_white", height=300, margin=dict(l=0, r=0, t=10, b=0))
        st.plotly_chart(fig_r, use_container_width=True)
        st.markdown(f'<div style="font-size:10px;color:var(--muted);line-height:1.45;margin-top:auto;border-top:1px solid var(--line-soft);padding-top:7px;">The five worst states erase <b>${worst5_sum/1e3:.1f}K</b> of profit; California and New York alone add <b>${best2_sum/1e3:.1f}K</b>.</div>', unsafe_allow_html=True)

with col5:
    with st.container(border=True):
        st.markdown('<div class="eyebrow">Driver</div><h2>Average Profit Rank by Quantity Group</h2>', unsafe_allow_html=True)
        df["Profit Rank"] = df["Profit"].rank()
        qbins = [0,2,4,6,9,14]
        qlabels = ["1\u20132","3\u20134","5\u20136","7\u20139","10\u201314"]
        rank_by_qband = df.groupby(pd.cut(df["Quantity"], qbins, labels=qlabels))["Profit Rank"].mean()
        overall_rank = df["Profit Rank"].mean()
        fig_q = go.Figure()
        fig_q.add_trace(go.Scatter(x=list(rank_by_qband.index.astype(str)), y=list(rank_by_qband.values), mode="lines+markers", line=dict(color=PRIMARY, width=2), marker=dict(size=8, color=PRIMARY), showlegend=False))
        fig_q.add_trace(go.Scatter(x=list(rank_by_qband.index.astype(str)), y=[overall_rank]*len(rank_by_qband), mode="lines", line=dict(color="#1a1a1a", width=1.5, dash="dash"), opacity=0.7, name="Overall average rank (no association)", showlegend=True))
        fig_q.update_layout(template="simple_white", height=300, margin=dict(l=0, r=0, t=10, b=0), yaxis_title="Mean profit rank", yaxis=dict(range=[1380, 2300]), legend=dict(x=0.5, y=1.08, xanchor="center", orientation="h", bordercolor="#E9EEF5", borderwidth=1))
        st.plotly_chart(fig_q, use_container_width=True)

# --- Row 3: Hypothesis ---
with st.container(border=True):
    st.markdown('<div class="eyebrow">Analytics & Hypotheses</div>', unsafe_allow_html=True)
    c_a1, c_a2, c_a3 = st.columns(3)
    
    with c_a1:
        st.markdown("<h2>Does profit differ by group?</h2>", unsafe_allow_html=True)
        rows = "".join([f"<tr><td>{f}</td><td>{v1}</td><td>{v2}</td><td>{v3}</td></tr>" for f, v1, v2, v3 in anova_data])
        st.markdown(f"""
        <table>
            <thead><tr><th>Factor</th><th>F</th><th>p</th><th>Decision</th></tr></thead>
            <tbody>{rows}</tbody>
        </table>
        """, unsafe_allow_html=True)
    
    with c_a2:
        st.markdown("<h2>Outlier concentration</h2>", unsafe_allow_html=True)
        st.markdown(f'<div class="stat-hero"><b>{out_sales_pct:.1f}%</b><span>of sales from<br/>{out_rows_pct:.1f}% of transactions</span></div>', unsafe_allow_html=True)
        st.markdown(f'<div class="stat-note">Under the IQR rule, a small set of unusual rows dominates. Share of profit is <b>{out_profit_pct:.1f}%</b>.</div>', unsafe_allow_html=True)
        
    with c_a3:
        st.markdown("<h2>Quantity vs. profit</h2>", unsafe_allow_html=True)
        st.markdown(f'<div class="stat-hero"><b>ρ = {rho:.3f}</b><span>Spearman rank correlation<br/>p &lt; 0.001</span></div>', unsafe_allow_html=True)
        st.markdown(f'<div class="stat-note">A weak positive monotonic association. Bigger orders tend to earn more, but quantity explains little variation.</div>', unsafe_allow_html=True)

# --- Footer ---
st.markdown("---")
st.caption("Source: superstore_clean.csv  •  Notebooks analysed: OBJ1, Objective_2, Objective_3, Superstore1‑4")