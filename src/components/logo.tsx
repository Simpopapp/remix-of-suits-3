import { Link } from "@tanstack/react-router";
import { cn } from "@/lib/utils";

export function Logo({ inverse = false, className }: { inverse?: boolean; className?: string }) {
  return (
    <Link
      to="/"
      className={cn(
        "group inline-flex items-center gap-3 rounded-sm focus-visible:outline-none focus-visible:ring-3 focus-visible:ring-ring",
        className,
      )}
      aria-label="Verdict English — início"
    >
      <span
        className={cn(
          "grid size-9 place-items-center rounded-[10px] border text-lg font-bold tracking-tighter transition-transform group-hover:-rotate-3",
          inverse
            ? "border-accent/60 bg-accent text-accent-foreground"
            : "border-primary bg-primary text-accent",
        )}
        aria-hidden="true"
      >
        V
      </span>
      <span
        className={cn(
          "flex flex-col leading-none",
          inverse ? "text-primary-foreground" : "text-primary",
        )}
      >
        <span className="font-display text-[26px] tracking-tight">Verdict</span>
        <span
          className={cn(
            "mt-1 text-[8px] font-bold uppercase tracking-[0.28em]",
            inverse ? "text-primary-foreground/60" : "text-muted-foreground",
          )}
        >
          English practice
        </span>
      </span>
    </Link>
  );
}
