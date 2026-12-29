import { toggleSaveAction } from "@/app/actions";

type SaveButtonProps = {
  articleId: string;
  saved: boolean;
};

// A small chip at the top right of an article, as in the iPhone app: the
// accent colour on a tint of it, with a bookmark that fills in once saved.
export function SaveButton({ articleId, saved }: SaveButtonProps) {
  return (
    <form action={toggleSaveAction} className="shrink-0">
      <input type="hidden" name="articleId" value={articleId} />
      <button
        type="submit"
        aria-pressed={saved}
        title={saved ? "Remove from your saved list" : "Save for later"}
        className="inline-flex items-center gap-1.5 rounded-full bg-accent-soft px-3 py-1.5 text-xs font-semibold text-accent hover:-translate-y-0.5"
      >
        <svg
          aria-hidden="true"
          viewBox="0 0 24 24"
          className="h-3.5 w-3.5 stroke-current"
          fill={saved ? "currentColor" : "none"}
          strokeWidth="2"
          strokeLinejoin="round"
        >
          <path d="M6 3h12v18l-6-4.5L6 21Z" />
        </svg>
        {saved ? "Saved" : "Save"}
      </button>
    </form>
  );
}
