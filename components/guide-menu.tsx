"use client";

import Link from "next/link";

import { useDropdown } from "@/components/use-dropdown";

type GuideMenuProps = {
  pages: { slug: string; title: string; group: "guide" | "other" }[];
};

// The ☰ button beside the sun or moon: a drop-down list of the guides and
// the About, Privacy and Acknowledgements pages, as in the iPhone app.
export function GuideMenu({ pages }: GuideMenuProps) {
  const { details, close } = useDropdown();
  const groups = [
    { heading: "Guides", items: pages.filter((page) => page.group === "guide") },
    { heading: null, items: pages.filter((page) => page.group === "other") },
  ];

  return (
    <details ref={details} className="relative">
      <summary
        aria-label="Menu"
        title="Guides and about"
        className="flex h-11 w-11 cursor-pointer list-none items-center justify-center rounded-full border border-line bg-surface-strong/80 text-foreground transition-colors hover:border-accent/40 hover:text-accent [&::-webkit-details-marker]:hidden"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-[1.15rem] w-[1.15rem] fill-none stroke-current"
          strokeWidth="1.8"
          strokeLinecap="round"
        >
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
      </summary>

      <div
        role="menu"
        aria-label="Guides and about"
        className="absolute right-0 z-30 mt-2 w-60 rounded-2xl border border-line bg-surface-strong p-2 text-left shadow-[var(--shadow)]"
      >
        {groups.map((group, index) => (
          <div
            key={group.heading ?? "other"}
            className={index > 0 ? "mt-1 border-t border-line pt-1" : ""}
          >
            {group.heading ? (
              <p className="px-3 pb-1 pt-1.5 text-[0.65rem] font-semibold uppercase tracking-[0.2em] text-muted">
                {group.heading}
              </p>
            ) : null}
            {group.items.map((page) => (
              <Link
                key={page.slug}
                href={`/guides/${page.slug}`}
                role="menuitem"
                onClick={close}
                className="block rounded-xl px-3 py-1.5 text-sm text-foreground hover:bg-accent-soft"
              >
                {page.title}
              </Link>
            ))}
          </div>
        ))}
      </div>
    </details>
  );
}
