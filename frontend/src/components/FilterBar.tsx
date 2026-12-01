import { memo } from "react";

interface FilterGroupProps {
  title: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
  activeColor: string;
}

const FilterGroup: React.FC<FilterGroupProps> = memo(({ title, options, selected, onToggle, activeColor }) => {
  return (
    <div className="filter-group">
      <span className="filter-title">{title}</span>
      <div className="filter-options">
        {options.map(opt => (
          <button
            key={opt}
            className={"filter-btn " + (selected.includes(opt) ? "active" : "")}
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

interface FilterBarProps {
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

export const FilterBar: React.FC<FilterBarProps> = memo(({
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
  return (
    <div className="filter-bar">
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
  );
});