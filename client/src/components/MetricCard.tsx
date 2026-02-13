import { ReactNode } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export function MetricCard({
  title,
  value,
  hint,
  icon,
  tone = "primary",
  testId,
}: {
  title: string;
  value: ReactNode;
  hint?: string;
  icon: ReactNode;
  tone?: "primary" | "accent" | "neutral";
  testId?: string;
}) {
  const toneStyles =
    tone === "primary"
      ? "from-primary/18 to-primary/6 ring-primary/15"
      : tone === "accent"
        ? "from-accent/18 to-accent/6 ring-accent/15"
        : "from-foreground/10 to-foreground/5 ring-border";

  return (
    <Card
      className="glass rounded-2xl p-4 transition-all duration-300 hover:shadow-premium animate-hemays-in"
      data-testid={testId}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="text-sm text-muted-foreground">{title}</div>
          <div className="mt-1 text-2xl font-semibold tracking-tight ltr-numbers">{value}</div>
          {hint && <div className="mt-1 text-xs text-muted-foreground">{hint}</div>}
        </div>
        <div className={cn("grid h-12 w-12 place-items-center rounded-2xl bg-gradient-to-br ring-1", toneStyles)}>
          {icon}
        </div>
      </div>
    </Card>
  );
}
