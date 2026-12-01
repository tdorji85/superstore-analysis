import type { PageName } from "./Header";

const NAV_ITEMS: { label: PageName; icon: string }[] = [
  { label: "Dashboard", icon: "M3 13h8V3H3v10zm0 8h8v-6H3v6zm10 0h8V11h-8v10zm0-18v6h8V3h-8z" },
  { label: "Data Analysis", icon: "M3 17h4v4H3v-4zm7-4h4v8h-4v-8zm7-6h4v14h-4V7zm-14-6h4v2H6V1z" },
  { label: "Visualizations", icon: "M4 20h16v-2H4v2zm0-4h16v-2H4v2zm0-4h10v-2H4v2z" },
  { label: "Hypothesis Testing", icon: "M7 2v11h3v5l7-4V2H7z" },
];

interface MenuDrawerProps {
  activePage: PageName;
  open: boolean;
  onToggle: () => void;
  onClose: () => void;
  onSelect: (page: PageName) => void;
}

/**
 * Fixed-position burger + navigation drawer, rendered at the App level so it
 * is NOT inside the transformed dashboard .stage. `position:fixed` children of
 * a transformed ancestor are positioned relative to that ancestor, so the
 * burger had to live outside the stage to keep a constant viewport position
 * (top-left) on every page.
 */
const MenuDrawer: React.FC<MenuDrawerProps> = ({ activePage, open, onToggle, onClose, onSelect }) => {
  return (
    <>
      {/* Overlay */}
      <div className={`drawer-overlay ${open ? "show" : ""}`} onClick={onClose} />

      {/* Fixed burger button — constant top-left viewport position */}
      <button className={`burger menu-btn ${open ? "open" : ""}`} aria-label="Menu" onClick={onToggle}>
        <span></span>
        <span></span>
        <span></span>
      </button>

      {/* Left panel */}
      <aside className={`drawer ${open ? "open" : ""}`}>
        <div className="drawer-head">
          <span className="drawer-title">Navigation</span>
        </div>
        <nav className="drawer-nav">
          {NAV_ITEMS.map((item) => (
            <button
              key={item.label}
              className={`drawer-item ${activePage === item.label ? "active" : ""}`}
              onClick={() => onSelect(item.label)}
            >
              <svg viewBox="0 0 24 24" fill="currentColor" className="drawer-ico">
                <path d={item.icon} />
              </svg>
              <span>{item.label}</span>
            </button>
          ))}
        </nav>
      </aside>
    </>
  );
};

export default MenuDrawer;
