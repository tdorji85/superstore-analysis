import type { KPI } from "../types";

export type PageName = "Dashboard" | "Data Analysis" | "Visualizations" | "Hypothesis Testing";

interface HeaderProps {
  kpis?: KPI;
  activePage: PageName;
}

/**
 * Page title row. The burger button and navigation drawer live in <MenuDrawer/>,
 * which App renders at the top level so the button keeps a constant fixed
 * viewport position on every page (it must not sit inside the transformed
 * dashboard .stage, where position:fixed would be relative to the stage).
 */
const Header: React.FC<HeaderProps> = ({ kpis, activePage }) => {
  return (
    <header>
      <div className="header-left" />

      <div className="header-center">
        <h1>Superstore Performance</h1>
        <div className="sub">
          Sales, profit & profitability diagnostics &nbsp;·&nbsp; Jan 2011 – Dec 2014
        </div>
      </div>

      <div className="header-right">
        {kpis && activePage === "Dashboard" && (
          <div className="chips">
            <span className="chip"><b>{kpis.n_rows.toLocaleString()}</b> transactions</span>
            <span className="chip"><b>{kpis.n_orders.toLocaleString()}</b> orders</span>
            <span className="chip"><b>{kpis.n_customers.toLocaleString()}</b> customers</span>
          </div>
        )}
      </div>
    </header>
  );
};

export default Header;
