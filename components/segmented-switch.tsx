import Link from "next/link";

type SegmentedSwitchProps = {
  label: string;
  options: { label: string; href: string; selected: boolean }[];
};

// Two (or more) halves of one pill, the chosen one raised: the layout and
// order switches on the Articles page, as in the iPhone app. Each half is a
// link, so the choice lives in the address and survives a reload.
export function SegmentedSwitch({ label, options }: SegmentedSwitchProps) {
  return (
    <div
      role="group"
      aria-label={label}
      className="grid w-full auto-cols-fr grid-flow-col rounded-full border border-line bg-surface-strong/50 p-1 sm:w-auto sm:min-w-[22rem]"
    >
      {options.map((option) => (
        <Link
          key={option.label}
          href={option.href}
          aria-current={option.selected ? "true" : undefined}
          className={`rounded-full px-5 py-2.5 text-center text-sm font-semibold ${
            option.selected
              ? "bg-surface-strong text-foreground shadow-[0_1px_4px_rgba(0,0,0,0.12)]"
              : "text-muted hover:text-accent"
          }`}
        >
          {option.label}
        </Link>
      ))}
    </div>
  );
}
