import { Link, useLocation } from "wouter";
import { Bell, ChevronRight, Sparkles } from "lucide-react";
import { cn } from "@/lib/utils";
import { Badge } from "@/components/ui/badge";

export function DriverTopBar({
  title,
  subtitle,
  unreadCount,
  backHref,
}: {
  title: string;
  subtitle?: string;
  unreadCount?: number;
  backHref?: string;
}) {
  const [location] = useLocation();

  return (
    <div className="animate-hemays-in" dir="rtl">
      <div className="glass rounded-2xl px-4 py-4 shadow-premium">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            {backHref && location !== backHref && (
              <Link
                href={backHref}
                data-testid="driver-back"
                className="focus-ring grid h-11 w-11 place-items-center rounded-2xl bg-background/65 ring-1 ring-border transition-all duration-200 hover:bg-background hover:shadow-sm"
              >
                <ChevronRight className="h-5 w-5" />
              </Link>
            )}
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg">{title}</h1>
                <span className="grid h-8 w-8 place-items-center rounded-2xl bg-gradient-to-br from-primary/18 to-accent/10 ring-1 ring-border">
                  <Sparkles className="h-4 w-4 text-foreground/70" />
                </span>
              </div>
              {subtitle && <p className="mt-0.5 text-sm text-muted-foreground">{subtitle}</p>}
            </div>
          </div>

          <Link
            href="/driver/notifications"
            data-testid="driver-topbar-notifications"
            className={cn(
              "focus-ring relative grid h-11 w-11 place-items-center rounded-2xl ring-1 transition-all duration-200",
              "bg-background/65 ring-border hover:bg-background hover:shadow-sm",
            )}
          >
            <Bell className="h-5 w-5" />
            {!!unreadCount && unreadCount > 0 && (
              <Badge
                className="absolute -top-2 -left-2 bg-accent text-accent-foreground shadow-sm"
                data-testid="driver-unread-badge"
              >
                {unreadCount > 99 ? "99+" : unreadCount}
              </Badge>
            )}
          </Link>
        </div>
      </div>
    </div>
  );
}
