"use client";

import { useCallback, useEffect, useRef } from "react";

// A drop-down built on <details>: closes on a click outside it or on Escape.
// Returns the ref for the <details> and a function that closes it, for
// items that should close the menu once chosen.
export function useDropdown() {
  const details = useRef<HTMLDetailsElement>(null);
  const close = useCallback(() => {
    details.current?.removeAttribute("open");
  }, []);

  useEffect(() => {
    function handlePointerDown(event: PointerEvent) {
      if (!details.current?.contains(event.target as Node)) close();
    }
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") close();
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [close]);

  return { details, close };
}
