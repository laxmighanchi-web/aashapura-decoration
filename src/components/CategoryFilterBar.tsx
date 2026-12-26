import type {FilterOption} from '../types/portfolio';

interface CategoryFilterBarProps {
  categories: FilterOption[];
  activeCategory: FilterOption;
  counts: Record<string, number>;
  onSelect: (category: FilterOption) => void;
}

export function CategoryFilterBar({
  categories,
  activeCategory,
  counts,
  onSelect,
}: CategoryFilterBarProps) {
  return (
    <nav
      aria-label="Event categories"
      className="sticky top-14 sm:top-[62px] z-20 bg-[#FAF7F2]/95 backdrop-blur-md border-b border-[#E5DACB]/85"
    >
      <div className="mx-auto max-w-6xl px-4 sm:px-6 lg:px-8">
        <div className="no-scrollbar mx-auto flex w-fit max-w-full items-center gap-2 overflow-x-auto py-2 sm:py-2.5">
          {categories.map((category) => {
            const isActive = activeCategory === category;
            const count = counts[category] ?? 0;
            return (
              <button
                key={category}
                type="button"
                onClick={() => onSelect(category)}
                aria-pressed={isActive}
                className={`inline-flex min-h-[34px] shrink-0 cursor-pointer items-center gap-1.5 rounded-full px-4 py-1.5 text-[0.8125rem] font-medium transition-colors duration-150 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#5C1A24] focus-visible:ring-offset-1 focus-visible:ring-offset-[#FAF7F2] ${
                  isActive
                    ? 'bg-[#5C1A24] text-[#FAF7F2] border border-[#5C1A24]'
                    : 'bg-[#F2ECE1]/70 text-[#5C1A24] border border-[#E2D5C3] hover:bg-[#EAE0D1] hover:border-[#C59B27]/60'
                }`}
              >
                <span>{category}</span>
                {count > 0 && (
                  <span
                    className={`text-[0.7rem] tabular-nums ${
                      isActive ? 'text-[#FAF7F2]/75' : 'text-[#6C5A55]'
                    }`}
                  >
                    {count}
                  </span>
                )}
              </button>
            );
          })}
        </div>
      </div>
    </nav>
  );
}
