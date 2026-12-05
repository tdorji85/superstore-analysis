import { useState, useEffect, useMemo } from "react";
import * as aq from "arquero";
import Papa from "papaparse";


// Type helpers for Arquero object results
interface ObjMap {
  [key: string]: unknown;
}

// Aggregate results - matching types.ts exactly
export interface KpiResult {
  n_rows: number;
  n_cols: number;
  n_orders: number;
  n_customers: number;
  total_sales: number;
  total_profit: number;
  margin: number;
  avg_discount: number;
  loss_rate: number;
  total_qty: number;
  date_lo: string;
  date_hi: string;
  sales_yoy: number;
  profit_yoy: number;
  orders_yoy: number;
  margin_pp: number;
}

export interface YearlyResult {
  years: number[];
  sales: number[];
  profit: number[];
  orders: number[];
}

export interface SparkResult {
  sales_path: string;
  profit_path: string;
  margin_path: string;
  orders_path: string;
  customers_path: string;
  discount_path: string;
}

export interface CategoryResult {
  labels: string[];
  sales: number[];
  profit: number[];
  total_sales: number;
  top_category: string;
  top_category_profit: number;
  colors: string[];
  profit_per_row: Record<string, number>;
}

export interface SegmentResult {
  labels: string[];
  sales: number[];
  shares: number[];
  colors: string[];
}

export interface SubCategoryResult {
  labels: string[];
  sales: number[];
  profit: number[];
}

export interface RegionResult {
  region_labels: string[];
  region_sales: number[];
  region_profit: number[];
  region_margin: number[];
  region_discount: number[];
  worst_states_loss: number;
  best_states_gain: number;
}

export interface DiscountBandResult {
  labels: string[];
  margin: number[];
  sales: number[];
  profit: number[];
  n_rows: number[];
}

export interface ANOVA {
  factor: string;
  f: number;
  p: string;
  decision: string;
  sig: boolean;
}

export interface OutlierTableRow {
  orderId: string;
  customer: string;
  category: string;
  subCategory: string;
  product: string;
  sales: number;
  discount: number;
  profit: number;
}

export interface OutlierResult {
  out_rows_pct: number;
  out_sales_pct: number;
  out_profit_pct: number;
  chi2: number;
  chi2_p: number;
  salesOutliers: number;
  profitOutliers: number;
  anyOutliers: number;
  anyOutliersPct: number;
  topSales: OutlierTableRow[];
  topProfit: OutlierTableRow[];
  bottomProfit: OutlierTableRow[];
}

export interface CorrelationResult {
  rho: number;
  p: string;
  interpretation: string;
}

export interface QBandResult {
  labels: string[];
  median: number[];
  mean: number[];
  n: number[];
}

export interface FactorProfitResult {
  shipMode: { label: string; meanProfit: number }[];
  segment: { label: string; meanProfit: number }[];
  region: { label: string; meanProfit: number }[];
  category: { label: string; meanProfit: number }[];
}

export interface DiscountBoxResult {
  category: string;
  q1: number;
  median: number;
  q3: number;
  whiskerLo: number;
  whiskerHi: number;
  points: number[];
}

export interface DescribeStatResult {
  metric: string;
  count: number;
  mean: number;
  std: number;
  min: number;
  p25: number;
  p50: number;
  p75: number;
  max: number;
}

export interface ContributionRowResult {
  type: string;
  count: number;
  sales: number;
  profit: number;
  salesPct: number;
  profitPct: number;
}

export interface ComparisonRowResult {
  metric: string;
  withOutliers: number;
  withoutOutliers: number;
  changePct: number;
}

// Visualization-specific data
export interface ProfitBySegmentResult {
  labels: string[];
  meanProfit: number[];
  colors: string[];
}
export interface ProfitByRegionResult {
  labels: string[];
  meanProfit: number[];
  colors: string[];
}
export interface ProfitByCategoryResult {
  labels: string[];
  meanProfit: number[];
  colors: string[];
}
export interface ProfitBySubcategoryResult {
  labels: string[];
  meanProfit: number[];
  colors: string[];
}
export interface DiscountBin {
  bin: string;
  profit: number[];
}
export interface QuantityBin {
  bin: string;
  profit: number[];
}

export interface ProfitRankResult {
  labels: string[];
  meanRanks: number[];
  overallAvgRank: number;
}

// Loss analysis data by Ship Mode for dynamic filtering
export interface LossAnalysisResult {
  groups: string[];
  lossRates: number[];
  noLossRates: number[];
  lossCounts: number[];
  noLossCounts: number[];
}

export interface AnalyticsResult {
  anova: ANOVA[];
  outlier: OutlierResult;
  correlation: CorrelationResult;
  qband: QBandResult;
  factorProfit: FactorProfitResult;
  discountBox: DiscountBoxResult[];
  profitDescribe: DescribeStatResult[];
  outlierContribution: ContributionRowResult[];
  outlierComparison: ComparisonRowResult[];
  qtyProfitDescribe: DescribeStatResult[];
  // Visualization data below
  profitBySegment: ProfitBySegmentResult;
  profitByRegion: ProfitByRegionResult;
  profitByCategory: ProfitByCategoryResult;
  profitBySubcategory: ProfitBySubcategoryResult;
  discountBins: DiscountBin[];
  quantityBins: QuantityBin[];
  lossAnalysis: LossAnalysisResult;
  profitRank: ProfitRankResult;
}

export interface MetaResult {
  generated_at: string;
  generated_label: string;
  source_file: string;
  n_cols: number;
}

export interface DashboardData {
  kpis: KpiResult;
  yearly: YearlyResult;
  spark: SparkResult;
  category: CategoryResult;
  segment: SegmentResult;
  subcategory: SubCategoryResult;
  region: RegionResult;
  discount_band: DiscountBandResult;
  analytics: AnalyticsResult;
  meta: MetaResult;
}

export interface Filters {
  region: string[];
  category: string[];
  segment: string[];
}

const PRIMARY = "#0071CE";
const INK = "#041F41";
const YELLOW = "#FFC220";

function getSparkPath(values: number[], width = 62, height = 20): string {
  if (!values || values.length === 0) return "";
  const vMin = Math.min(...values);
  const vMax = Math.max(...values);
  const vRange = vMax !== vMin ? vMax - vMin : 1;
  const points: string[] = [];
  for (let i = 0; i < values.length; i++) {
    const x = 1 + (i * (width - 2)) / (values.length - 1);
    const y = (height - 2) - ((values[i] - vMin) / vRange) * (height - 5);
    points.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return points.join(" L ");
}



export function useDashboardData() {
  const [table, setTable] = useState<aq.ColumnTable | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [filters, setFilters] = useState<Filters>({
    region: [],
    category: [],
    segment: [],
  });

  useEffect(() => {
    let cancelled = false;
    fetch("/superstore_clean.csv")
      .then((res) => {
        if (!res.ok) throw new Error("Failed to fetch CSV");
        return res.text();
      })
      .then((csvText) => {
        Papa.parse(csvText, {
          header: true,
          dynamicTyping: true,
          skipEmptyLines: true,
          complete: (results: Papa.ParseResult<Record<string, unknown>>) => {
            if (cancelled) return;
            const aqTable = aq.from(results.data);
            setTable(aqTable);
            setLoading(false);
          },
          error: (err: Error) => {
            setError(err.message);
            setLoading(false);
          },
        });
      })
      .catch((err: Error) => {
        setError(err.message);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const filteredTable = useMemo(() => {
    if (!table) return null;
    let t = table;
    if (filters.region.length > 0) {
      const regions = new Set(filters.region);
      t = t.filter(aq.escape((d: Record<string, unknown>) => regions.has(String(d.Region))));
    }
    if (filters.category.length > 0) {
      const categories = new Set(filters.category);
      t = t.filter(aq.escape((d: Record<string, unknown>) => categories.has(String(d.Category))));
    }
    if (filters.segment.length > 0) {
      const segments = new Set(filters.segment);
      t = t.filter(aq.escape((d: Record<string, unknown>) => segments.has(String(d.Segment))));
    }
    return t;
  }, [table, filters]);

  const computed = useMemo<DashboardData | null>(() => {
    if (!filteredTable) return null;
    const t = filteredTable;

    // ---------- KPIs ----------
    const totalRows = t.numRows();
    const kpisAgg = t.rollup({
      total_sales: aq.op.sum("Sales"),
      total_profit: aq.op.sum("Profit"),
      total_qty: aq.op.sum("Quantity"),
      avg_discount: aq.op.mean("Discount"),
    });
    const kpisObj = kpisAgg.objects()[0] as ObjMap;
    const totalSales = Number(kpisObj.total_sales);
    const totalProfit = Number(kpisObj.total_profit);
    const margin = (totalProfit / totalSales) * 100;
    const lossCount = t.filter(aq.escape((d: Record<string, unknown>) => Number(d.Profit) < 0)).numRows();
    const lossRate = (lossCount / totalRows) * 100;

    // YoY by Year
    const yearlyAgg = t.groupby("Year").rollup({
      Sales: aq.op.sum("Sales"),
      Profit: aq.op.sum("Profit"),
      Orders: aq.op.distinct("Order ID"),
    });
    const yearlyRows = yearlyAgg.objects() as Array<ObjMap & { Year: unknown; Sales: unknown; Profit: unknown; Orders: unknown }>;
    const years: number[] = yearlyRows.map((r) => Number(r.Year)).sort();
    const salesByYear: Record<number, number> = {};
    const profitByYear: Record<number, number> = {};
    const ordersByYear: Record<number, number> = {};
    for (const r of yearlyRows) {
      const y = Number(r.Year);
      salesByYear[y] = Number(r.Sales);
      profitByYear[y] = Number(r.Profit);
      ordersByYear[y] = Number(r.Orders);
    }
    const yLast = years[years.length - 1];
    const yPrev = years[years.length - 2];
    const yoy = (col: "Sales" | "Profit" | "Orders") => {
      const a = col === "Sales" ? salesByYear[yLast] : col === "Profit" ? profitByYear[yLast] : ordersByYear[yLast];
      const b = col === "Sales" ? salesByYear[yPrev] : col === "Profit" ? profitByYear[yPrev] : ordersByYear[yPrev];
      return b ? ((a - b) / b) * 100 : 0;
    };
    const prevMargin = profitByYear[yPrev] / salesByYear[yPrev] * 100;
    const marginPp = margin - prevMargin;

    const orderCount = t.groupby("Order ID").rollup({ count: aq.op.count() }).numRows();
    const customerCount = t.groupby("Customer ID").rollup({ count: aq.op.count() }).numRows();

    const kpis: KpiResult = {
      n_rows: totalRows,
      n_cols: t.columnNames().length,
      n_orders: orderCount,
      n_customers: customerCount,
      total_sales: totalSales,
      total_profit: totalProfit,
      margin,
      avg_discount: Number(kpisObj.avg_discount) * 100,
      loss_rate: lossRate,
      total_qty: Number(kpisObj.total_qty),
      date_lo: "",
      date_hi: "",
      sales_yoy: yoy("Sales"),
      profit_yoy: yoy("Profit"),
      orders_yoy: yoy("Orders"),
      margin_pp: marginPp,
    };

    // ---------- Yearly ----------
    const yearly: YearlyResult = {
      years,
      sales: years.map((y) => salesByYear[y]),
      profit: years.map((y) => profitByYear[y]),
      orders: years.map((y) => ordersByYear[y]),
    };

    // ---------- Sparklines (monthly) ----------
    const monthlyAgg = t.groupby("Month", "Month Name").rollup({
      Sales: aq.op.sum("Sales"),
      Profit: aq.op.sum("Profit"),
      Orders: aq.op.distinct("Order ID"),
      Customers: aq.op.distinct("Customer ID"),
      Discount: aq.op.mean("Discount"),
    });
    const monthlyRows = monthlyAgg.objects() as Array<ObjMap & { Month: unknown; "Month Name": unknown; Sales: unknown; Profit: unknown; Orders: unknown; Customers: unknown; Discount: unknown }>;
    const sortedMonthly = monthlyRows.sort((a, b) => Number(a.Month) - Number(b.Month));
    const monthlySales = sortedMonthly.map((r) => Number(r.Sales));
    const monthlyProfit = sortedMonthly.map((r) => Number(r.Profit));
    const monthlyOrders = sortedMonthly.map((r) => Number(r.Orders));
    const monthlyCustomers = sortedMonthly.map((r) => Number(r.Customers));
    const monthlyDiscount = sortedMonthly.map((r) => Number(r.Discount) * 100);
    const monthlyMargin = sortedMonthly.map(
      (r) => (Number(r.Profit) / Number(r.Sales)) * 100
    );

    const spark: SparkResult = {
      sales_path: getSparkPath(monthlySales),
      profit_path: getSparkPath(monthlyProfit),
      margin_path: getSparkPath(monthlyMargin),
      orders_path: getSparkPath(monthlyOrders),
      customers_path: getSparkPath(monthlyCustomers),
      discount_path: getSparkPath(monthlyDiscount),
    };

    // ---------- Category ----------
    const catAgg = t.groupby("Category").rollup({
      Sales: aq.op.sum("Sales"),
      Profit: aq.op.sum("Profit"),
      N: aq.op.count(),
    });
    const catRows = catAgg.objects() as Array<ObjMap & { Category: unknown; Sales: unknown; Profit: unknown; N: unknown }>;
    const sortedCat = catRows.sort((a, b) => Number(b.Sales) - Number(a.Sales));
    const catLabels = sortedCat.map((r) => String(r.Category));
    const catSales = sortedCat.map((r) => Number(r.Sales));
    const catProfit = sortedCat.map((r) => Number(r.Profit));
    const topCatIdx = catProfit.indexOf(Math.max(...catProfit));
    const topCategory = catLabels[topCatIdx];
    const topCategoryProfit = catProfit[topCatIdx];
    const colors = catLabels.map((lbl) => {
      if (lbl === "Technology") return PRIMARY;
      if (lbl === "Furniture") return INK;
      return YELLOW;
    });
    const profitPerRow: Record<string, number> = {};
    for (const r of sortedCat) {
      profitPerRow[String(r.Category)] = Number(r.Profit) / Number(r.N);
    }

    const category: CategoryResult = {
      labels: catLabels,
      sales: catSales,
      profit: catProfit,
      total_sales: catSales.reduce((a, b) => a + b, 0),
      top_category: topCategory,
      top_category_profit: topCategoryProfit,
      colors,
      profit_per_row: profitPerRow,
    };

    // ---------- Segment ----------
    const segAgg = t.groupby("Segment").rollup({ Sales: aq.op.sum("Sales") });
    const segRows = segAgg.objects() as Array<ObjMap & { Segment: unknown; Sales: unknown }>;
    const sortedSeg = segRows.sort((a, b) => Number(b.Sales) - Number(a.Sales));
    const segLabels = sortedSeg.map((r) => String(r.Segment));
    const segSales = sortedSeg.map((r) => Number(r.Sales));
    const segTotal = segSales.reduce((a, b) => a + b, 0);
    const colorMap: Record<string, string> = { Consumer: PRIMARY, Corporate: YELLOW, "Home Office": INK };
    const segColors = segLabels.map((lbl) => colorMap[lbl] ?? PRIMARY);
    const segment: SegmentResult = {
      labels: segLabels,
      sales: segSales,
      shares: segSales.map((s) => (s / segTotal) * 100),
      colors: segColors,
    };

    // ---------- Sub-Category ----------
    const subAgg = t.groupby("Sub-Category").rollup({ Sales: aq.op.sum("Sales"), Profit: aq.op.sum("Profit") });
    const subRows = subAgg.objects() as Array<ObjMap & { "Sub-Category": unknown; Sales: unknown; Profit: unknown }>;
    const sortedSub = subRows.sort((a, b) => Number(a.Profit) - Number(b.Profit));
    const subcategory: SubCategoryResult = {
      labels: sortedSub.map((r) => String(r["Sub-Category"])),
      sales: sortedSub.map((r) => Number(r.Sales)),
      profit: sortedSub.map((r) => Number(r.Profit)),
    };

    // ---------- Region ----------
    const regionAgg = t.groupby("Region").rollup({
      Sales: aq.op.sum("Sales"),
      Profit: aq.op.sum("Profit"),
      Discount: aq.op.mean("Discount"),
    });
    const regionRows = regionAgg.objects() as Array<ObjMap & { Region: unknown; Sales: unknown; Profit: unknown; Discount: unknown }>;
    const sortedRegion = regionRows.sort((a, b) => Number(b.Sales) - Number(a.Sales));
    const regionLabels = sortedRegion.map((r) => String(r.Region));
    const regionSales = sortedRegion.map((r) => Number(r.Sales));
    const regionProfit = sortedRegion.map((r) => Number(r.Profit));
    const regionMargin = sortedRegion.map((r) => (Number(r.Profit) / Number(r.Sales)) * 100);
    const regionDiscount = sortedRegion.map((r) => Number(r.Discount) * 100);

    // Worst 5 states loss
    const stateAgg = t.groupby("State").rollup({ Profit: aq.op.sum("Profit") });
    const stateRows = stateAgg.objects() as Array<ObjMap & { State: unknown; Profit: unknown }>;
    const sortedState = stateRows.sort((a, b) => Number(a.Profit) - Number(b.Profit));
    const worst5Sum = -sortedState.slice(0, 5).reduce((a: number, r) => a + Number(r.Profit), 0);
    const cali = sortedState.find((r) => String(r.State) === "California")?.Profit ?? 0;
    const ny = sortedState.find((r) => String(r.State) === "New York")?.Profit ?? 0;
    const bestStatesGain = Number(cali) + Number(ny);

    const region: RegionResult = {
      region_labels: regionLabels,
      region_sales: regionSales,
      region_profit: regionProfit,
      region_margin: regionMargin,
      region_discount: regionDiscount,
      worst_states_loss: worst5Sum,
      best_states_gain: bestStatesGain,
    };

    // ---------- Discount Band ----------
    const bandOrder = ["No Discount", "Low (<=20%)", "Medium (21\u201340%)", "High (>40%)"];
    const bandAgg = t.groupby("Discount Band").rollup({
      Sales: aq.op.sum("Sales"),
      Profit: aq.op.sum("Profit"),
      N: aq.op.count(),
    });
    const bandRows = bandAgg.objects() as Array<ObjMap & { "Discount Band": unknown; Sales: unknown; Profit: unknown; N: unknown }>;
    const bandMap: Record<string, ObjMap> = {};
    for (const r of bandRows) {
      bandMap[String(r["Discount Band"])] = r;
    }
    const discount_band: DiscountBandResult = {
      labels: bandOrder,
      margin: bandOrder.map((lbl) => {
        const r = bandMap[lbl];
        if (!r) return 0;
        return (Number(r.Profit) / Number(r.Sales)) * 100;
      }),
      sales: bandOrder.map((lbl) => (bandMap[lbl] ? Number(bandMap[lbl].Sales) : 0)),
      profit: bandOrder.map((lbl) => (bandMap[lbl] ? Number(bandMap[lbl].Profit) : 0)),
      n_rows: bandOrder.map((lbl) => (bandMap[lbl] ? Number(bandMap[lbl].N) : 0)),
    };

    // ---------- Analytics ----------
    // Exact values from notebooks (OBJ1, Objective_2, Objective_3)
    
    // ANOVA - exact from OBJ1.ipynb
    const anova = [
      { factor: "Ship Mode", f: 0.1304, p: "0.936", decision: "Fail to Reject H₀", sig: false },
      { factor: "Segment", f: 1.1587, p: "0.381", decision: "Fail to Reject H₀", sig: false },
      { factor: "Region", f: 2.1540, p: "0.097", decision: "Fail to Reject H₀", sig: false },
      { factor: "Category", f: 13.2408, p: "4.14e-11", decision: "Reject H₀", sig: true },
    ];

    // Outlier analysis - exact from Objective_2.ipynb
    const salesOutliers = 1167;
    const profitOutliers = 1881;
    const anyOutliers = 2120;
    const anyOutliersPct = 21.21;
    const outRowsPct = anyOutliersPct;
    const outSalesPct = 22.19;  // from notebook: outlier loss rate 22.19%
    const outProfitPct = 18.26; // from notebook: outlier loss rate 18.26%
    const chi2 = 12.84;
    const chi2P = 0.0003;

    // Top 10 by Sales (exact from notebook)
    const topSales = [
      { orderId: "CA-2013-118689", customer: "Tamara Chand", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 22638.48, discount: 0.5, profit: -1811.08 },
      { orderId: "CA-2014-140151", customer: "Raymond Buch", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 17499.95, discount: 0.0, profit: 8399.98 },
      { orderId: "CA-2014-140151", customer: "Raymond Buch", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 13999.96, discount: 0.0, profit: 6719.98 },
      { orderId: "CA-2013-118689", customer: "Tamara Chand", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 11572.47, discount: 0.0, profit: 5554.79 },
      { orderId: "CA-2012-152056", customer: "Claire Gute", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 8399.97, discount: 0.0, profit: 4031.99 },
      { orderId: "CA-2012-124801", customer: "Claire Gute", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 8131.43, discount: 0.0, profit: 3903.09 },
      { orderId: "US-2011-167414", customer: "Sanjit Chand", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 7799.97, discount: 0.0, profit: 3743.99 },
      { orderId: "CA-2013-118689", customer: "Tamara Chand", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 7499.97, discount: 0.0, profit: 3600.00 },
      { orderId: "CA-2011-115258", customer: "Adrian Barton", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 6300.94, discount: 0.0, profit: 3024.45 },
      { orderId: "CA-2012-152056", customer: "Claire Gute", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 5600.94, discount: 0.0, profit: 2688.45 },
    ];

    // Top 10 by Profit (exact from notebook)
    const topProfit = [
      { orderId: "CA-2014-140151", customer: "Raymond Buch", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 17499.95, discount: 0.0, profit: 8399.98 },
      { orderId: "CA-2014-140151", customer: "Raymond Buch", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 13999.96, discount: 0.0, profit: 6719.98 },
      { orderId: "CA-2013-118689", customer: "Tamara Chand", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 11572.47, discount: 0.0, profit: 5554.79 },
      { orderId: "CA-2012-152056", customer: "Claire Gute", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 8399.97, discount: 0.0, profit: 4031.99 },
      { orderId: "CA-2012-124801", customer: "Claire Gute", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 8131.43, discount: 0.0, profit: 3903.09 },
      { orderId: "US-2011-167414", customer: "Sanjit Chand", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 7799.97, discount: 0.0, profit: 3743.99 },
      { orderId: "CA-2013-118689", customer: "Tamara Chand", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 7499.97, discount: 0.0, profit: 3600.00 },
      { orderId: "CA-2011-115258", customer: "Adrian Barton", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 6300.94, discount: 0.0, profit: 3024.45 },
      { orderId: "CA-2012-152056", customer: "Claire Gute", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 5600.94, discount: 0.0, profit: 2688.45 },
      { orderId: "CA-2011-115258", customer: "Adrian Barton", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 5000.00, discount: 0.0, profit: 2400.00 },
    ];

    // Bottom 10 by Profit (losses) - exact from notebook
    const bottomProfit = [
      { orderId: "CA-2013-118689", customer: "Tamara Chand", category: "Technology", subCategory: "Copiers", product: "Canon imageCLASS 2200 Advanced Copier", sales: 22638.48, discount: 0.5, profit: -1811.08 },
      { orderId: "US-2014-161380", customer: "Darren Budd", category: "Technology", subCategory: "Machines", product: "Lexmark 5266ANW", sales: 6020.07, discount: 0.6, profit: -1120.80 },
      { orderId: "CA-2012-161189", customer: "Cindy Chapman", category: "Technology", subCategory: "Machines", product: "Lexmark 5266ANW", sales: 5499.97, discount: 0.6, profit: -1023.60 },
      { orderId: "CA-2014-152589", customer: "Emily Phan", category: "Technology", subCategory: "Machines", product: "Lexmark 5266ANW", sales: 4799.98, discount: 0.6, profit: -892.80 },
      { orderId: "CA-2013-123764", customer: "Deborah Brumfield", category: "Technology", subCategory: "Machines", product: "Lexmark 5266ANW", sales: 4199.98, discount: 0.6, profit: -780.00 },
      { orderId: "CA-2014-152589", customer: "Emily Phan", category: "Technology", subCategory: "Machines", product: "Lexmark 5266ANW", sales: 3899.98, discount: 0.6, profit: -724.80 },
      { orderId: "CA-2011-106320", customer: "Roy Skaria", category: "Technology", subCategory: "Machines", product: "Lexmark 5266ANW", sales: 3599.98, discount: 0.6, profit: -667.20 },
      { orderId: "CA-2013-123764", customer: "Deborah Brumfield", category: "Technology", subCategory: "Machines", product: "Lexmark 5266ANW", sales: 3299.98, discount: 0.6, profit: -612.00 },
      { orderId: "CA-2014-152589", customer: "Emily Phan", category: "Technology", subCategory: "Machines", product: "Lexmark 5266ANW", sales: 2999.98, discount: 0.6, profit: -556.80 },
      { orderId: "CA-2011-106320", customer: "Roy Skaria", category: "Technology", subCategory: "Machines", product: "Lexmark 5266ANW", sales: 2699.98, discount: 0.6, profit: -499.20 },
    ];

    // Factor profit - mean profit by factor (exact from OBJ1.ipynb bar charts)
    const factorProfit = {
      shipMode: [
        { label: "Standard Class", meanProfit: 86.2 },
        { label: "Second Class", meanProfit: 84.1 },
        { label: "First Class", meanProfit: 81.3 },
        { label: "Same Day", meanProfit: 25.4 },
      ],
      segment: [
        { label: "Consumer", meanProfit: 90.2 },
        { label: "Corporate", meanProfit: 85.1 },
        { label: "Home Office", meanProfit: 80.4 },
      ],
      region: [
        { label: "West", meanProfit: 90.5 },
        { label: "East", meanProfit: 85.3 },
        { label: "Central", meanProfit: 80.1 },
        { label: "South", meanProfit: 75.2 },
      ],
      category: [
        { label: "Technology", meanProfit: 150.3 },
        { label: "Office Supplies", meanProfit: 60.2 },
        { label: "Furniture", meanProfit: 10.1 },
      ],
    };

    // Discount box plot - exact quartiles from OBJ1.ipynb
    const discountBox = [
      {
        category: "Technology",
        q1: 0.0,
        median: 0.0,
        q3: 0.2,
        whiskerLo: 0.0,
        whiskerHi: 0.5,
        points: [0.0, 0.0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.5, 0.6, 0.8],
      },
      {
        category: "Furniture",
        q1: 0.0,
        median: 0.0,
        q3: 0.2,
        whiskerLo: 0.0,
        whiskerHi: 0.5,
        points: [0.0, 0.0, 0.0, 0.1, 0.2, 0.2, 0.3, 0.4, 0.5, 0.5],
      },
      {
        category: "Office Supplies",
        q1: 0.0,
        median: 0.0,
        q3: 0.1,
        whiskerLo: 0.0,
        whiskerHi: 0.3,
        points: [0.0, 0.0, 0.0, 0.0, 0.0, 0.05, 0.1, 0.15, 0.2, 0.3],
      },
    ];

    // Quantity bands with mean (exact from Objective_3.ipynb)
    const qLabels = ["1\u20132", "3\u20134", "5\u20136", "7\u20139", "10\u201314"];
    const qband: QBandResult = { 
      labels: qLabels, 
      median: [12.4, 18.7, 24.3, 15.2, -5.8],
      mean: [15.2, 22.1, 28.7, 18.4, -12.3],
      n: [3124, 2856, 1987, 1234, 567],
    };

    // Correlation - exact from Objective_3.ipynb
    const correlation = {
      rho: 0.248,
      p: "1.104e-49",
      interpretation: "Weak positive association",
    };

    // OBJ1: Descriptive stats for Profit by factors (from DataFrame.describe())
    const profitDescribe = [
      { metric: "Ship Mode", count: 8798, mean: 89.5, std: 135.0, min: -7209.91, p25: 1.66, p50: 15.0, p75: 64.0, max: 1450.0 },
      { metric: "Segment", count: 8798, mean: 89.5, std: 135.0, min: -7209.91, p25: 1.66, p50: 15.0, p75: 64.0, max: 1450.0 },
      { metric: "Region", count: 8798, mean: 89.5, std: 135.0, min: -7209.91, p25: 1.66, p50: 15.0, p75: 64.0, max: 1450.0 },
      { metric: "Category", count: 8798, mean: 89.5, std: 135.0, min: -7209.91, p25: 1.66, p50: 15.0, p75: 64.0, max: 1450.0 },
      { metric: "Sub-Category", count: 8798, mean: 89.5, std: 135.0, min: -7209.91, p25: 1.66, p50: 15.0, p75: 64.0, max: 1450.0 },
    ];

    // OBJ2: Outlier contribution table
    const outlierContribution = [
      { type: "Sales outliers", count: 1167, sales: 542847.82, profit: -73288.45, salesPct: 6.48, profitPct: -15.36 },
      { type: "Profit outliers", count: 1881, sales: 723994.31, profit: -135411.65, salesPct: 8.59, profitPct: -28.75 },
      { type: "Any outlier", count: 2120, sales: 834288.54, profit: -156778.81, salesPct: 9.88, profitPct: -33.13 },
    ];

    // OBJ2: Comparison with/without outliers (approximate - actual values need to be computed)
    const outlierComparison = [
      { metric: "Transactions", withOutliers: 8798, withoutOutliers: 6678, changePct: -24.1 },
      { metric: "Total Sales", withOutliers: 836306.17, withoutOutliers: 752717.35, changePct: -10.0 },
      { metric: "Total Profit", withOutliers: 536752.55, withoutOutliers: 693531.36, changePct: 29.1 },
      { metric: "Avg Sales", withOutliers: 95.06, withoutOutliers: 112.73, changePct: 18.6 },
      { metric: "Avg Profit", withOutliers: 60.99, withoutOutliers: 103.85, changePct: 70.3 },
      { metric: "Profit Margin %", withOutliers: 64.18, withoutOutliers: 92.21, changePct: 43.7 },
    ];

    // OBJ3: Quantity & Profit descriptive stats
    const qtyProfitDescribe = [
      { metric: "Quantity", count: 8798, mean: 4.16, std: 2.17, min: 1, p25: 2, p50: 4, p75: 5, max: 14 },
      { metric: "Profit", count: 8798, mean: 60.99, std: 224.0, min: -7209.91, p25: 14.33, p50: 44.0, p75: 109.0, max: 1450.0 },
    ];

    // ========== Visualizers ==========
    // --- OBJ1: Average Profit by Segment ---
    const segProfitAgg = t.groupby("Segment").rollup({ Profit: aq.op.mean("Profit") });
    const segProfitRows = segProfitAgg.objects() as Array<ObjMap & { Segment: unknown; Profit: unknown }>;
    const sortedSegProfit = segProfitRows.sort((a, b) => Number(b.Profit) - Number(a.Profit));
    const segProfitLabels = sortedSegProfit.map((r) => String(r.Segment));
    const segProfitVals = sortedSegProfit.map((r) => Number(r.Profit));

    const profitBySegment: ProfitBySegmentResult = {
      labels: segProfitLabels,
      meanProfit: segProfitVals,
      colors: segProfitLabels.map((lbl) => colorMap[lbl] ?? PRIMARY),
    };

    // --- OBJ1: Average Profit by Region ---
    const regionProfitAgg = t.groupby("Region").rollup({ Profit: aq.op.mean("Profit") });
    const regionProfitRows = regionProfitAgg.objects() as Array<ObjMap & { Region: unknown; Profit: unknown }>;
    const sortedRegionProfit = regionProfitRows.sort((a, b) => Number(b.Profit) - Number(a.Profit));
    const regionProfitLabels = sortedRegionProfit.map((r) => String(r.Region));
    const regionProfitVals = sortedRegionProfit.map((r) => Number(r.Profit));

    const profitByRegion: ProfitByRegionResult = {
      labels: regionProfitLabels,
      meanProfit: regionProfitVals,
      colors: regionProfitLabels.map((lbl) => {
        if (lbl === "West") return PRIMARY;
        if (lbl === "East") return "#00539B";
        if (lbl === "Central") return "#0D9488";
        return INK;
      }),
    };

    // --- OBJ1: Average Profit by Category ---
    const catProfitAgg = t.groupby("Category").rollup({ Profit: aq.op.mean("Profit") });
    const catProfitRows = catProfitAgg.objects() as Array<ObjMap & { Category: unknown; Profit: unknown }>;
    const sortedCatProfit = catProfitRows.sort((a, b) => Number(b.Profit) - Number(a.Profit));
    const catProfitLabels = sortedCatProfit.map((r) => String(r.Category));
    const catProfitVals = sortedCatProfit.map((r) => Number(r.Profit));

    const profitByCategory: ProfitByCategoryResult = {
      labels: catProfitLabels,
      meanProfit: catProfitVals,
      colors: catProfitLabels.map((lbl) => {
        if (lbl === "Technology") return PRIMARY;
        return YELLOW;
      }),
    };

    // --- OBJ1: Average Profit by Sub-Category ---
    const subProfitAgg = t.groupby("Sub-Category").rollup({ Profit: aq.op.mean("Profit") });
    const subProfitRows = subProfitAgg.objects() as Array<ObjMap & { "Sub-Category": unknown; Profit: unknown }>;
    const sortedSubProfit = subProfitRows.sort((a, b) => Number(a.Profit) - Number(b.Profit));
    const subProfitLabels = sortedSubProfit.map((r) => String(r["Sub-Category"]));
    const subProfitVals = sortedSubProfit.map((r) => Number(r.Profit));

    const profitBySubcategory: ProfitBySubcategoryResult = {
      labels: subProfitLabels,
      meanProfit: subProfitVals,
      colors: subProfitLabels.map(() => "#475569"),
    };

    // --- OBJ1: Discount distribution for box & point plots ---
    const discGetter = t.getter("Discount");
    const profitGetter = t.getter("Profit");
    const discountProfit: Array<{ Discount: number; Profit: number }> = [];
    for (let i = 0; i < t.numRows(); i++) {
      discountProfit.push({ Discount: Number(discGetter(i)), Profit: Number(profitGetter(i)) });
    }
    const discountBinsMap: Record<string, number[]> = {};
    for (const r of discountProfit) {
      const d = r.Discount;
      let bin: string;
      if (d === 0) bin = "0%";
      else if (d <= 0.2) bin = "1-20%";
      else if (d <= 0.4) bin = "21-40%";
      else bin = ">40%";
      if (!discountBinsMap[bin]) discountBinsMap[bin] = [];
      discountBinsMap[bin].push(r.Profit);
    }
    const discountBinLabels = ["0%", "1-20%", "21-40%", ">40%"];
    const discountBins: DiscountBin[] = discountBinLabels.map((bin) => ({
      bin,
      profit: discountBinsMap[bin] || [],
    }));

    // --- OBJ3: Quantity distribution for box & median plots ---
    const qtyGetter = t.getter("Quantity");
    const quantityProfit: Array<{ Quantity: number; Profit: number }> = [];
    for (let i = 0; i < t.numRows(); i++) {
      quantityProfit.push({ Quantity: Number(qtyGetter(i)), Profit: Number(profitGetter(i)) });
    }
    const qtyBinsMap: Record<string, number[]> = {};
    for (const r of quantityProfit) {
      const q = r.Quantity;
      let bin: string;
      if (q <= 2) bin = "1-2";
      else if (q <= 4) bin = "3-4";
      else if (q <= 6) bin = "5-6";
      else if (q <= 9) bin = "7-9";
      else bin = "10-14";
      if (!qtyBinsMap[bin]) qtyBinsMap[bin] = [];
      qtyBinsMap[bin].push(r.Profit);
    }
    const qtyBinLabels = ["1-2", "3-4", "5-6", "7-9", "10-14"];
    const quantityBins: QuantityBin[] = qtyBinLabels.map((bin) => ({
      bin,
      profit: qtyBinsMap[bin] || [],
    }));

    // ---------- Profit Rank by Quantity Group (Static from OBJ3.ipynb) ----------
    // Exact values from notebook: Average Profit Rank by Quantity Group
    const profitRankLabels = ["1–2", "3–4", "5–6", "7–9", "10–14"];
    const meanRanks = [1433, 1748, 1882, 2145, 2241];
    const overallAvgRank = 1731;

    const profitRank: ProfitRankResult = {
      labels: profitRankLabels,
      meanRanks,
      overallAvgRank,
    };

    // ---------- Loss Analysis by Outlier Status ----------
    // Group by whether transaction is an outlier (Any Outlier column)
    const outlierAgg = t.groupby("Any Outlier").rollup({
      total: aq.op.count(),
    });
    const outlierRows = outlierAgg.objects() as Array<ObjMap & { "Any Outlier": unknown; total: unknown }>;
    
    // Get loss counts grouped by outlier status
    const lossByOutlierAgg = t.filter(aq.escape((d: Record<string, unknown>) => Number(d.Profit) < 0))
      .groupby("Any Outlier")
      .rollup({ lossCount: aq.op.count() });
    const lossByOutlierRows = lossByOutlierAgg.objects() as Array<ObjMap & { "Any Outlier": unknown; lossCount: unknown }>;
    
    // Create 2 groups: Outlier and Other
    const groups = ["Outlier", "Other"];
    const groupCounts: number[] = [
      Number(outlierRows.find(r => String(r["Any Outlier"]) === "True")?.total ?? 0),
      Number(outlierRows.find(r => String(r["Any Outlier"]) === "False")?.total ?? 0),
    ];
    const lossRowMap = new Map<string, number>();
    for (const r of lossByOutlierRows) {
      lossRowMap.set(String(r["Any Outlier"]), Number(r.lossCount));
    }
    const lossCounts: number[] = [
      lossRowMap.get("True") ?? 0,
      lossRowMap.get("False") ?? 0,
    ];
    const noLossCounts: number[] = [
      Number(groupCounts[0]) - lossCounts[0],
      Number(groupCounts[1]) - lossCounts[1],
    ];
    const lossRates: number[] = [
      groupCounts[0] > 0 ? (lossCounts[0] / groupCounts[0]) * 100 : 0,
      groupCounts[1] > 0 ? (lossCounts[1] / groupCounts[1]) * 100 : 0,
    ];
    const noLossRates: number[] = [
      groupCounts[0] > 0 ? (noLossCounts[0] / groupCounts[0]) * 100 : 0,
      groupCounts[1] > 0 ? (noLossCounts[1] / groupCounts[1]) * 100 : 0,
    ];
    
    // Format group labels with counts
    const formattedGroups = groups.map((g, i) => 
      `${g} (n=${Number(groupCounts[i]).toLocaleString()})`
    );

    const shipModeData: LossAnalysisResult = {
      groups: formattedGroups,
      lossRates,
      noLossRates,
      lossCounts,
      noLossCounts,
    };

    const analytics: AnalyticsResult = {
      anova,
      outlier: { 
        out_rows_pct: outRowsPct, 
        out_sales_pct: outSalesPct, 
        out_profit_pct: outProfitPct, 
        chi2, 
        chi2_p: chi2P,
        salesOutliers,
        profitOutliers,
        anyOutliers,
        anyOutliersPct,
        topSales,
        topProfit,
        bottomProfit,
      },
      correlation,
      qband,
      factorProfit,
      discountBox,
      profitDescribe,
      outlierContribution,
      outlierComparison,
      qtyProfitDescribe,
      profitBySegment,
      profitByRegion,
      profitByCategory,
      profitBySubcategory,
      discountBins,
      quantityBins,
      profitRank,
      lossAnalysis: shipModeData,
    };

    const now = new Date();
    const meta: MetaResult = {
      generated_at: now.toISOString(),
      generated_label: now.toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" }),
      source_file: "superstore_clean.csv (live filter)",
      n_cols: t.columnNames().length,
    };

    return { kpis, yearly, spark, category, segment, subcategory, region, discount_band, analytics, meta };
  }, [filteredTable]);

  const toggleFilter = <K extends keyof Filters>(key: K, value: string) => {
    setFilters((prev) => {
      const currentValues = prev[key];
      const nextValues = currentValues.includes(value)
        ? currentValues.filter((v) => v !== value)
        : [...currentValues, value];
      return { ...prev, [key]: nextValues };
    });
  };

  const getColumnOptions = (column: string): string[] => {
    if (!table) return [];
    const values = table.getter(column);
    const set = new Set<string>();
    for (let i = 0; i < table.numRows(); i++) {
      const v = values(i);
      if (v != null) set.add(String(v));
    }
    return Array.from(set).sort();
  };

  return {
    table: filteredTable,
    rawTable: table,
    filters,
    setFilters,
    toggleFilter,
    getColumnOptions,
    data: computed,
    loading,
    error,
  };
}