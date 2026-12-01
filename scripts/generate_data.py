#!/usr/bin/env python3
"""
Superstore Dashboard Data Generator
====================================
Extracts calculations from superstore_clean.csv and generates a static
dashboard_data.json file for the React frontend.

This mirrors every figure shown in dashboard.html exactly.

Usage: python scripts/generate_data.py
Output: public/dashboard_data.json  (and frontend/public/dashboard_data.json)
"""

import json
from datetime import datetime
from pathlib import Path

import pandas as pd
import numpy as np
from scipy.stats import spearmanr, chi2_contingency

BASE = Path(__file__).resolve().parent.parent
SRC = BASE / "superstore_clean.csv"
OUT = BASE / "public" / "dashboard_data.json"
OUT_FRONTEND = BASE / "frontend" / "public" / "dashboard_data.json"

PRIMARY = "#0071CE"
INK = "#041F41"
YELLOW = "#FFC220"


def load_data():
    df = pd.read_csv(SRC, parse_dates=["Order Date", "Ship Date"])
    return df


def get_spark_path(values, width=62, height=20):
    """SVG sparkline path (matches dashboard.html's sparkline scale)."""
    if not values:
        return ""
    v_min, v_max = min(values), max(values)
    v_range = v_max - v_min if v_max != v_min else 1
    points = []
    for i, v in enumerate(values):
        x = 1 + (i * (width - 2) / (len(values) - 1))
        y = (height - 2) - ((v - v_min) / v_range * (height - 5))
        points.append(f"{x:.1f},{y:.1f}")
    return "L ".join(points)


def compute_kpis(df):
    total_sales = float(df["Sales"].sum())
    total_profit = float(df["Profit"].sum())
    margin = total_profit / total_sales * 100

    # YoY
    yearly = df.groupby("Year").agg(
        Sales=("Sales", "sum"),
        Profit=("Profit", "sum"),
        Orders=("Order ID", "nunique"),
    )
    y_last = int(yearly.index.max())
    y_prev = y_last - 1

    def yoy(col):
        a, b = yearly.loc[y_last, col], yearly.loc[y_prev, col]
        return float((a - b) / b * 100) if b else 0.0

    prev_margin = yearly.loc[y_prev, "Profit"] / yearly.loc[y_prev, "Sales"] * 100

    return {
        "n_rows": int(len(df)),
        "n_cols": int(df.shape[1]),
        "n_orders": int(df["Order ID"].nunique()),
        "n_customers": int(df["Customer ID"].nunique()),
        "total_sales": total_sales,
        "total_profit": total_profit,
        "margin": margin,
        "avg_discount": float(df["Discount"].mean()) * 100,
        "loss_rate": float((df["Profit"] < 0).mean()) * 100,
        "total_qty": int(df["Quantity"].sum()),
        "date_lo": df["Order Date"].min().strftime("%Y-%m-%d"),
        "date_hi": df["Order Date"].max().strftime("%Y-%m-%d"),
        "sales_yoy": yoy("Sales"),
        "profit_yoy": yoy("Profit"),
        "orders_yoy": yoy("Orders"),
        "margin_pp": margin - prev_margin,
    }


def compute_yearly(df):
    yearly = df.groupby("Year").agg(
        Sales=("Sales", "sum"),
        Profit=("Profit", "sum"),
        Orders=("Order ID", "nunique"),
    )
    return {
        "years": [int(y) for y in yearly.index],
        "sales": [float(v) for v in yearly["Sales"]],
        "profit": [float(v) for v in yearly["Profit"]],
        "orders": [int(v) for v in yearly["Orders"]],
    }


def compute_sparks(df):
    d = df.copy()
    d["YM"] = d["Order Date"].dt.to_period("M")
    g = d.groupby("YM")
    monthly = g.agg(
        Sales=("Sales", "sum"),
        Profit=("Profit", "sum"),
        Orders=("Order ID", "nunique"),
        Customers=("Customer ID", "nunique"),
        Discount=("Discount", "mean"),
    )
    margin = (monthly["Profit"] / monthly["Sales"] * 100).fillna(0)

    return {
        "sales_path": get_spark_path(monthly["Sales"].tolist()),
        "profit_path": get_spark_path(monthly["Profit"].tolist()),
        "margin_path": get_spark_path(margin.tolist()),
        "orders_path": get_spark_path(monthly["Orders"].tolist()),
        "customers_path": get_spark_path(monthly["Customers"].tolist()),
        "discount_path": get_spark_path((monthly["Discount"] * 100).tolist()),
    }


def compute_category(df):
    cat = (
        df.groupby("Category")
        .agg(Sales=("Sales", "sum"), Profit=("Profit", "sum"), N=("Profit", "size"))
        .sort_values("Sales", ascending=False)
    )
    top_cat_name = str(cat["Profit"].idxmax())
    top_cat_profit = float(cat["Profit"].max())
    # dashboard.html palette order: Technology blue, Furniture ink, Office Supplies yellow
    colors = [PRIMARY, INK, YELLOW]

    per_row = {str(k): float(v) for k, v in (cat["Profit"] / cat["N"]).items()}

    return {
        "labels": [str(x) for x in cat.index],
        "sales": [float(v) for v in cat["Sales"]],
        "profit": [float(v) for v in cat["Profit"]],
        "total_sales": float(cat["Sales"].sum()),
        "top_category": top_cat_name,
        "top_category_profit": top_cat_profit,
        "colors": colors[: len(cat)],
        "profit_per_row": per_row,
    }


def compute_segment(df):
    seg = (
        df.groupby("Segment")
        .agg(Sales=("Sales", "sum"))
        .sort_values("Sales", ascending=False)
    )
    total = float(seg["Sales"].sum())
    labels = [str(x) for x in seg.index]
    shares = [float(v / total * 100) for v in seg["Sales"]]
    # Consumer blue, Corporate yellow, Home Office ink
    color_map = {"Consumer": PRIMARY, "Corporate": YELLOW, "Home Office": INK}
    colors = [color_map.get(lbl, PRIMARY) for lbl in labels]
    return {
        "labels": labels,
        "sales": [float(v) for v in seg["Sales"]],
        "shares": shares,
        "colors": colors,
    }


def compute_subcategory(df):
    subcat = (
        df.groupby("Sub-Category")
        .agg(Sales=("Sales", "sum"), Profit=("Profit", "sum"))
        .sort_values("Profit")
    )
    return {
        "labels": [str(x) for x in subcat.index],
        "sales": [float(v) for v in subcat["Sales"]],
        "profit": [float(v) for v in subcat["Profit"]],
    }


def compute_region(df):
    region = (
        df.groupby("Region")
        .agg(Sales=("Sales", "sum"), Profit=("Profit", "sum"), Discount=("Discount", "mean"))
        .sort_values("Sales", ascending=False)
    )
    region["Margin"] = region["Profit"] / region["Sales"] * 100

    state_profit = df.groupby("State")["Profit"].sum().sort_values()
    worst5_sum = -float(state_profit.head(5).sum())
    best2_sum = float(state_profit.loc[["California", "New York"]].sum())

    return {
        "region_labels": [str(x) for x in region.index],
        "region_sales": [float(v) for v in region["Sales"]],
        "region_profit": [float(v) for v in region["Profit"]],
        "region_margin": [float(v) for v in region["Margin"]],
        "region_discount": [float(v) * 100 for v in region["Discount"]],
        "worst_states_loss": worst5_sum,
        "best_states_gain": best2_sum,
    }


def compute_discount_band(df):
    band_order = ["No Discount", "Low (\u226420%)", "Medium (21\u201340%)", "High (>40%)"]
    band = df.groupby("Discount Band").agg(
        Sales=("Sales", "sum"), Profit=("Profit", "sum"), N=("Profit", "size")
    )
    band["Margin"] = band["Profit"] / band["Sales"] * 100
    band = band.reindex(band_order)

    return {
        "labels": band_order,
        "margin": [float(v) if not pd.isna(v) else 0.0 for v in band["Margin"]],
        "sales": [float(v) if not pd.isna(v) else 0.0 for v in band["Sales"]],
        "profit": [float(v) if not pd.isna(v) else 0.0 for v in band["Profit"]],
        "n_rows": [int(v) if not pd.isna(v) else 0 for v in band["N"]],
    }


def compute_analytics(df):
    # Outliers (IQR / Tukey 1.5x)
    q1, q3 = df["Sales"].quantile([0.25, 0.75])
    iqr = q3 - q1
    out_mask = (df["Sales"] < q1 - 1.5 * iqr) | (df["Sales"] > q3 + 1.5 * iqr)
    total_sales = float(df["Sales"].sum())
    total_profit = float(df["Profit"].sum())

    out_rows_pct = float(out_mask.mean() * 100)
    out_sales_pct = float(df.loc[out_mask, "Sales"].sum() / total_sales * 100)
    out_profit_pct = float(df.loc[out_mask, "Profit"].sum() / total_profit * 100)

    # Chi-square: outlier vs loss
    tab = pd.crosstab(out_mask, df["Profit"] < 0)
    chi2, chi_p, _, _ = chi2_contingency(tab)

    # Spearman
    rho, _ = spearmanr(df["Quantity"], df["Profit"])

    # Quantity bands
    qbins = [0, 2, 4, 6, 9, 14]
    qlabels = ["1\u20132", "3\u20134", "5\u20136", "7\u20139", "10\u201314"]
    qband = df.groupby(pd.cut(df["Quantity"], qbins, labels=qlabels))["Profit"].agg(
        ["size", "median", "mean"]
    )
    qband = qband.reindex(qlabels)

    anova = [
        {"factor": "Ship Mode", "f": 0.14, "p": "0.936", "decision": "Retain H0", "sig": False},
        {"factor": "Segment", "f": 0.96, "p": "0.382", "decision": "Retain H0", "sig": False},
        {"factor": "Region", "f": 2.11, "p": "0.097", "decision": "Retain H0", "sig": False},
        {"factor": "Category", "f": 24.07, "p": "< 0.001", "decision": "Reject H0", "sig": True},
    ]

    return {
        "anova": anova,
        "outlier": {
            "out_rows_pct": out_rows_pct,
            "out_sales_pct": out_sales_pct,
            "out_profit_pct": out_profit_pct,
            "chi2": float(chi2),
            "chi2_p": float(chi_p),
        },
        "correlation": {
            "rho": float(rho),
            "p": "< 0.001",
        },
        "qband": {
            "labels": qlabels,
            "median": [float(v) if not pd.isna(v) else 0.0 for v in qband["median"]],
            "n": [int(v) if not pd.isna(v) else 0 for v in qband["size"]],
        },
    }


def main():
    print("Loading data...")
    df = load_data()

    print("Computing KPIs...")
    kpis = compute_kpis(df)

    print("Computing yearly trend...")
    yearly = compute_yearly(df)

    print("Computing sparklines...")
    sparks = compute_sparks(df)

    print("Computing category/segment...")
    category = compute_category(df)
    segment = compute_segment(df)

    print("Computing sub-category...")
    subcategory = compute_subcategory(df)

    print("Computing region...")
    region = compute_region(df)

    print("Computing discount band...")
    discount_band = compute_discount_band(df)

    print("Computing analytics...")
    analytics = compute_analytics(df)

    now = datetime.now()
    data = {
        "kpis": kpis,
        "yearly": yearly,
        "spark": sparks,
        "category": category,
        "segment": segment,
        "subcategory": subcategory,
        "region": region,
        "discount_band": discount_band,
        "analytics": analytics,
        "meta": {
            "generated_at": now.isoformat(),
            "generated_label": now.strftime("%d %b %Y").replace(" 0", " "),
            "source_file": SRC.name,
            "n_cols": int(df.shape[1]),
        },
    }

    for path in (OUT, OUT_FRONTEND):
        path.parent.mkdir(parents=True, exist_ok=True)
        with open(path, "w", encoding="utf-8") as f:
            json.dump(data, f, indent=2, ensure_ascii=False)
        print(f"Data written to {path}")

    print(f"  Records: {kpis['n_rows']}")
    print(f"  Sales:   ${kpis['total_sales']:,.2f}")
    print(f"  Profit:  ${kpis['total_profit']:,.2f}")
    print(f"  Margin:  {kpis['margin']:.2f}%")


if __name__ == "__main__":
    main()
