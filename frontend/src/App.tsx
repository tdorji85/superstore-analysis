import { useRef, useState, useLayoutEffect } from "react";
import { useDashboardData } from "./hooks/useDashboardData";
import Header, { type PageName } from "./components/Header";
import MenuDrawer from "./components/MenuDrawer";
import { FilterBar } from "./components/FilterBar";
import KpiRow from "./components/KpiRow";
import TrendCard from "./components/TrendCard";
import CategoryCard from "./components/CategoryCard";
import SubCategoryCard from "./components/SubCategoryCard";
import ProfitRankCard from "./components/ProfitRankCard";
import OutlierAnalysisCard from "./components/OutlierAnalysisCard";
import Footer from "./components/Footer";
import DataAnalysisPage from "./pages/DataAnalysisPage";
import VisualizationsPage from "./pages/VisualizationsPage";
import HypothesisTestingPage from "./pages/HypothesisTestingPage";

function App() {
  const stageRef = useRef<HTMLDivElement>(null);
  const [activePage, setActivePage] = useState<PageName>("Dashboard");
  // Menu state lives here (not in the drawer component) because App renders
  // the drawer at a different tree position on the Dashboard vs. other pages.
  const [menuOpen, setMenuOpen] = useState(false);

  const handleMenuSelect = (page: PageName) => {
    setActivePage(page);
    setMenuOpen(false);
  };
  const {
    data,
    loading,
    error,
    filters,
    toggleFilter,
    getColumnOptions,
  } = useDashboardData();

  const isDashboard = activePage === "Dashboard";

  // Scale the fixed 1600×780 stage to fit the viewport.
  // The scale lives in a CSS custom property (--stage-scale) consumed by the
  // .stage rule (Dashboard) and the .app-header-track rule (other pages),
  // NOT in the inline `transform`. React reuses this top-level node when
  // switching Dashboard <-> other pages, so an inline transform would leak
  // onto the static .app-shell and fling it off-screen.
  useLayoutEffect(() => {
    const el = stageRef.current;
    if (!el) return;
    if (!isDashboard || loading) {
      // Non-dashboard page: keep --stage-scale so the header track renders
      // at the same visual size as the dashboard header; clear any
      // dashboard centering transform on the reused node.
      el.style.transform = "";
    }
    const fit = () => {
      const s = Math.min(window.innerWidth / 1600, window.innerHeight / 780);
      el.style.setProperty("--stage-scale", String(s));
    };
    fit();
    window.addEventListener("resize", fit);
    window.addEventListener("orientationchange", fit);
    return () => {
      window.removeEventListener("resize", fit);
      window.removeEventListener("orientationchange", fit);
    };
  }, [isDashboard, loading]);

  if (error) {
    return (
      <div style={{ padding: 40, fontFamily: "Segoe UI, system-ui, sans-serif" }}>
        <h1 style={{ fontSize: 20 }}>Failed to load dashboard data</h1>
        <p style={{ color: "#5A6B81" }}>{error}</p>
      </div>
    );
  }

  if (loading || !data) {
    return (
      <div
        style={{
          position: "fixed",
          inset: 0,
          display: "grid",
          placeItems: "center",
          background: "#fff",
          color: "#5A6B81",
          fontFamily: "Segoe UI, system-ui, sans-serif",
        }}
      >
        Loading dashboard…
      </div>
    );
  }

  const renderPageContent = () => {
    switch (activePage) {
      case "Dashboard":
        return (
          <>
            <FilterBar
              regionOptions={getColumnOptions("Region")}
              categoryOptions={getColumnOptions("Category")}
              segmentOptions={getColumnOptions("Segment")}
              selectedRegion={filters.region}
              selectedCategory={filters.category}
              selectedSegment={filters.segment}
              onRegionToggle={(v) => toggleFilter("region", v)}
              onCategoryToggle={(v) => toggleFilter("category", v)}
              onSegmentToggle={(v) => toggleFilter("segment", v)}
            />
            <KpiRow kpis={data.kpis} spark={data.spark} />
            {/* Row 1: Trend & Category */}
            <section className="row row1">
              <TrendCard yearly={data.yearly} />
              <CategoryCard category={data.category} />
            </section>
            {/* Row 2: Portfolio, Outlier Analysis & Profit Rank */}
            <section className="row row2">
              <SubCategoryCard subcat={data.subcategory} />
              <OutlierAnalysisCard />
              <ProfitRankCard 
                labels={data.analytics.profitRank.labels}
                meanRanks={data.analytics.profitRank.meanRanks}
                overallAvgRank={data.analytics.profitRank.overallAvgRank}
              />
            </section>
            <Footer />
          </>
        );
      case "Data Analysis":
        return <DataAnalysisPage data={data} />;
      case "Visualizations":
        return <VisualizationsPage data={data} />;
      case "Hypothesis Testing":
        return <HypothesisTestingPage data={data} />;
    }
  };

  if (isDashboard) {
    return (
      <>
        <div className="stage" ref={stageRef}>
          <Header kpis={data.kpis} activePage={activePage} />
          <main className="page-content">
            {renderPageContent()}
          </main>
        </div>
        <MenuDrawer
          activePage={activePage}
          open={menuOpen}
          onToggle={() => setMenuOpen((o) => !o)}
          onClose={() => setMenuOpen(false)}
          onSelect={handleMenuSelect}
        />
      </>
    );
  }

  // Other pages: normal document flow with scrolling
  return (
    <>
      <div className="app-shell" ref={stageRef}>
        <div className="app-header-track">
          <Header kpis={data.kpis} activePage={activePage} />
        </div>
        <main className="page-main">
          {renderPageContent()}
        </main>
      </div>
      <MenuDrawer
        activePage={activePage}
        open={menuOpen}
        onToggle={() => setMenuOpen((o) => !o)}
        onClose={() => setMenuOpen(false)}
        onSelect={handleMenuSelect}
      />
    </>
  );
}

export default App;