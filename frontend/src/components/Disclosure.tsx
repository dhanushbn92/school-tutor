import { useState, type ReactNode } from "react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

/** A closed-by-default section: the content only mounts once it is opened. */
export function Disclosure({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);
  return (
    <div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex min-h-14 w-full items-center justify-between border-t border-(--color-border) py-3 text-left font-display text-lg font-bold hover:text-(--color-primary) focus-visible:outline-2 focus-visible:outline-(--color-ring)"
      >
        {title}
        <ChevronDown
          className={cn("h-5 w-5 transition-transform", open && "rotate-180")}
          aria-hidden
        />
      </button>
      {open && <div className="mt-6">{children}</div>}
    </div>
  );
}
