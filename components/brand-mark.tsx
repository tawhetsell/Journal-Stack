type BrandMarkProps = {
  className?: string;
};

// The app's icon as a tile in the theme on show, beside the name in the
// banner: the stacked sheets in the accent colour on a tint of it, as in the
// iPhone app. Sized with the name, which grows on wider screens.
export function BrandMark({ className = "" }: BrandMarkProps) {
  return (
    <div
      className={`flex h-14 w-14 shrink-0 items-center justify-center rounded-[22.5%] bg-accent-soft text-accent sm:h-[4.25rem] sm:w-[4.25rem] lg:h-20 lg:w-20 ${className}`.trim()}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 120 124"
        className="h-[72%] w-[72%]"
        fill="none"
        stroke="currentColor"
        strokeWidth="6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d="M60 12 102 35 60 58 18 35Z" />
        <path d="M60 39 102 62 60 85 18 62Z" />
        <path d="M60 66 102 89 60 112 18 89Z" />
      </svg>
    </div>
  );
}
