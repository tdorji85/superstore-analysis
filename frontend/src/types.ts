export interface KPI {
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

export interface YearlyData {
  years: number[];
  sales: number[];
  profit: number[];
  orders: number[];
}

export interface SparkData {
  sales_path: string;
  profit_path: string;
  margin_path: string;
  orders_path: string;
  customers_path: string;
  discount_path: string;
}

export interface CategoryData {
  labels: string[];
  sales: number[];
  profit: number[];
  total_sales: number;
  top_category: string;
  top_category_profit: number;
  colors: string[];
  profit_per_row: Record<string, number>;
}

export interface SegmentData {
  labels: string[];
  sales: number[];
  shares: number[];
  colors: string[];
}

export interface SubCategoryData {
  labels: string[];
  sales: number[];
  profit: number[];
}

export interface RegionData {
  region_labels: string[];
  region_sales: number[];
  region_profit: number[];
  region_margin: number[];
  region_discount: number[];
  worst_states_loss: number;
  best_states_gain: number;
}

export interface DiscountBandData {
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

export interface OutlierData {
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

export interface CorrelationData {
  rho: number;
  p: string;
  interpretation: string;
}

export interface QBandData {
  labels: string[];
  median: number[];
  mean: number[];
  n: number[];
}

export interface FactorProfitData {
  shipMode: { label: string; meanProfit: number }[];
  segment: { label: string; meanProfit: number }[];
  region: { label: string; meanProfit: number }[];
  category: { label: string; meanProfit: number }[];
}

export interface DiscountBoxData {
  category: string;
  q1: number;
  median: number;
  q3: number;
  whiskerLo: number;
  whiskerHi: number;
  points: number[];
}

export interface Analytics {
  anova: ANOVA[];
  outlier: OutlierData;
  correlation: CorrelationData;
  qband: QBandData;
  factorProfit: FactorProfitData;
  discountBox: DiscountBoxData[];
  // OBJ1: Descriptive stats for Profit by factors
  profitDescribe: DescribeStat[];
  // OBJ2: Outlier contribution & comparison tables
  outlierContribution: ContributionRow[];
  outlierComparison: ComparisonRow[];
  // OBJ3: Quantity & Profit descriptive stats
  qtyProfitDescribe: DescribeStat[];
  // Visualization data below
  profitBySegment: ProfitBySegmentResult;
  profitByRegion: ProfitByRegionResult;
  profitByCategory: ProfitByCategoryResult;
  profitBySubcategory: ProfitBySubcategoryResult;
  discountBins: DiscountBin[];
  quantityBins: QuantityBin[];
  profitRank: ProfitRankResult;
  lossAnalysis: LossAnalysisData;
}

// Profit rank result type for dynamic computation
export interface ProfitRankResult {
  labels: string[];
  meanRanks: number[];
  overallAvgRank: number;
}

// Visualization-specific types (copied from useDashboardData.ts)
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

// Loss analysis data by Ship Mode for dynamic filtering
export interface LossAnalysisData {
  groups: string[];
  lossRates: number[];
  noLossRates: number[];
  lossCounts: number[];
  noLossCounts: number[];
}

export interface DescribeStat {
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

export interface ContributionRow {
  type: string;
  count: number;
  sales: number;
  profit: number;
  salesPct: number;
  profitPct: number;
}

export interface ComparisonRow {
  metric: string;
  withOutliers: number;
  withoutOutliers: number;
  changePct: number;
}

export interface DashboardData {
  kpis: KPI;
  yearly: YearlyData;
  spark: SparkData;
  category: CategoryData;
  segment: SegmentData;
  subcategory: SubCategoryData;
  region: RegionData;
  discount_band: DiscountBandData;
  analytics: Analytics;
  meta: {
    generated_at: string;
    generated_label: string;
    source_file: string;
    n_cols: number;
  };
}
