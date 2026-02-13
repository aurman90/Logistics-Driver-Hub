import { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function SectionHeader({
  title,
  description,
  right,
  testId,
}: {
  title: string;
  description?: string;
  right?: ReactNode;
  testId?: string;
}) {
  return (
    <div className={cn("flex items-start justify-between gap-3", "animate-hemays-in")} data-testid={testId}>
      <div className="min-w-0">
        <h2 className="text-lg sm:text-xl">{title}</h2>
        {description && <p className="mt-1 text-sm text-muted-foreground">{description}</p>}
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}
