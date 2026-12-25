"use client";

import { useEffect, useState, type ReactNode } from "react";

const KEY = "billpro_frame";

/**
 * Phone-first screen container. Every page renders as a 420px-max column that is full width on phones.
 * On desktop it defaults to the compact phone column; the toggle adds a phone bezel.
 * In framed mode the screen scrolls inside the device, so sticky footers stay pinned inside it.
 */
export default function MobileShell({ children }: { children: ReactNode }) {
  const [frame, setFrame] = useState(false);

  useEffect(() => {
    setFrame(localStorage.getItem(KEY) === "1");
  }, []);

  function toggle() {
    const next = !frame;
    setFrame(next);
    localStorage.setItem(KEY, next ? "1" : "0");
  }

  return (
    <div className="min-h-dvh overflow-x-hidden bg-slate-200 md:flex md:flex-col md:items-center md:px-4 md:py-6">
      <button
        type="button"
        onClick={toggle}
        className="fixed right-3 top-3 z-[60] hidden rounded-full bg-slate-900/85 px-3 py-1.5 text-xs font-semibold text-white shadow md:block"
      >
        {frame ? "Compact Mobile View" : "Show Mobile Frame"}
      </button>

      <div
        className={[
          "relative mx-auto w-full max-w-[420px] min-h-dvh bg-slate-100",
          "md:min-h-[calc(100dvh-3rem)] md:shadow-xl md:ring-1 md:ring-slate-300",
          frame
            ? "md:h-[860px] md:min-h-0 md:overflow-y-auto md:rounded-[2.6rem] md:border-[12px] md:border-slate-900 md:ring-0 md:[scrollbar-width:none]"
            : "md:rounded-2xl",
        ].join(" ")}
      >
        {children}
      </div>
    </div>
  );
}
