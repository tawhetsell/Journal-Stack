import { notFound } from "next/navigation";

import { AppShell } from "@/components/app-shell";
import { findGuide, type GuideItem } from "@/lib/guides";

export const dynamic = "force-dynamic";

type GuidePageProps = {
  params: Promise<{ slug: string }>;
};

function Item({ item }: { item: GuideItem }) {
  switch (item.kind) {
    case "text":
      return <p className="text-base leading-7 text-foreground">{item.text}</p>;
    case "fact":
      return (
        <div>
          <p className="font-semibold text-foreground">{item.name}</p>
          <p className="mt-0.5 leading-7 text-muted">{item.about}</p>
        </div>
      );
    case "link":
      return (
        <a
          href={item.href}
          target="_blank"
          rel="noreferrer"
          className="font-semibold text-accent hover:underline"
        >
          {item.name}
        </a>
      );
    case "notice":
      return (
        <p className="whitespace-pre-line text-sm leading-6 text-muted">
          {item.text}
        </p>
      );
  }
}

// A page listed in Settings: a guide, or About, Privacy or Acknowledgements.
export default async function GuidePage({ params }: GuidePageProps) {
  const guide = findGuide((await params).slug);

  if (!guide) {
    notFound();
  }

  return (
    <AppShell title={guide.title} titleTone="page" description="">
      <div className="max-w-3xl space-y-4">
        {guide.parts.map((part, index) => (
          <section
            key={part.heading ?? index}
            className="card-surface rounded-[1.75rem] p-6 sm:p-7"
          >
            {part.heading ? (
              <h2 className="display-title mb-4 text-2xl text-foreground">
                {part.heading}
              </h2>
            ) : null}
            <div className="space-y-4">
              {part.items.map((item, itemIndex) => (
                <Item key={itemIndex} item={item} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </AppShell>
  );
}
