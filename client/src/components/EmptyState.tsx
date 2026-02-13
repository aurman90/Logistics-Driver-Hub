import { ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export function EmptyState({
  icon,
  title,
  description,
  actionLabel,
  onAction,
  testId,
}: {
  icon: ReactNode;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  testId?: string;
}) {
  return (
    <Card className="glass rounded-2xl p-6 text-center animate-hemays-in">
      <div className="mx-auto grid h-14 w-14 place-items-center rounded-3xl bg-gradient-to-br from-primary/16 to-accent/12 ring-1 ring-border">
        {icon}
      </div>
      <h3 className="mt-4 text-lg">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      {actionLabel && onAction && (
        <div className="mt-5">
          <Button data-testid={testId} className="btn-shimmer rounded-2xl" onClick={onAction}>
            {actionLabel}
          </Button>
        </div>
      )}
    </Card>
  );
}
