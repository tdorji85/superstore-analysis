import { memo, useEffect } from "react";

interface FilterGroupProps {
  title: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  activeColor: string;
}

const FilterGroup: React.FC<FilterGroupProps> = memo(({ title, options, selected, onToggle, activeColor }) => {
  return (
    <div className="sidebar-group">
      <span className="sidebar-title">{title}</span>
      <div className="sidebar-options">
        {options.map(opt => (
          <button
            key={opt}
            className={"sidebar-btn " + (selected.includes(opt) ? "active" : "")}
            style={{ "--active": activeColor } as React.CSSProperties}
            onClick={() => onToggle(opt)}
          >
            {opt}
          </button>
        ))}
      </div>
    </div>
  );
});

interface FilterSidebarProps {
  isOpen: boolean;
  onClose: () => void;
  regionOptions: string[];
  categoryOptions: string[];
  segmentOptions: string[];
  selectedRegion: string[];
  selectedCategory: string[];
  selectedSegment: string[];
  onRegionToggle: (value: string) => void;
  onCategoryToggle: (value: string) => void;
  onSegmentToggle: (value: string) => void;
}

export const FilterSidebar: React.FC<FilterSidebarProps> = memo(({
  isOpen,
  onClose,
  regionOptions,
  categoryOptions,
  segmentOptions,
  selectedRegion,
  selectedCategory,
  selectedSegment,
  onRegionToggle,
  onCategoryToggle,
  onSegmentToggle,
}) => {
  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) onClose();
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      <div className="sidebar-overlay" onClick={onClose} aria-hidden="true" />
      <aside className="sidebar" role="dialog" aria-label="Filters">
        <div className="sidebar-header">
          <h2>Filters</h2>
          <button className="sidebar-close" onClick={onClose} aria-label="Close filters">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </button>
        </div>
        <div className="sidebar-content">
          <FilterGroup
            title="Region"
            options={regionOptions}
            selected={selectedRegion}
            onToggle={onRegionToggle}
            activeColor="#0071CE"
          />
          <FilterGroup
            title="Category"
            options={categoryOptions}
            selected={selectedCategory}
            onToggle={onCategoryToggle}
            activeColor="#041F41"
          />
          <FilterGroup
            title="Segment"
            options={segmentOptions}
            selected={selectedSegment}
            onToggle={onSegmentToggle}
            activeColor="#FFC220"
          />
        </div>
        <div className="sidebar-footer">
          <button className="sidebar-reset" onClick={() => {
            onRegionToggle("");
            onCategoryToggle("");
            onSegmentToggle("");
            // Clear all filters by toggling each selected one
            [...selectedRegion].forEach(onRegionToggle);
            [...selectedCategory].forEach(onCategoryToggle);
            [...selectedSegment].forEach(onSegmentToggle);
          }}>
            Clear all filters
          </button>
        </div>
      </aside>
    </>
  );
});