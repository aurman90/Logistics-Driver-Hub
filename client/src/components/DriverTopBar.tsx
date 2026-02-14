import { Link, useLocation } from "wouter";
import { Bell, ChevronRight } from "lucide-react";
import { cn } from "@/lib/utils";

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
      <div className="flex items-center justify-between gap-3 px-1 py-3">
        <div className="flex items-center gap-3">
          {backHref && location !== backHref && (
            <Link
              href={backHref}
              data-testid="driver-back"
              className="focus-ring grid h-10 w-10 place-items-center rounded-xl bg-card ring-1 ring-border"
            >
              <ChevronRight className="h-5 w-5" />
            </Link>
          )}
          <div>
            <h1 className="text-xl font-semibold">{title}</h1>
            {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
          </div>
        </div>

        <Link
          href="/driver/notifications"
          data-testid="driver-topbar-notifications"
          className={cn(
            "focus-ring relative grid h-10 w-10 place-items-center rounded-xl bg-card ring-1 ring-border",
          )}
        >
          <Bell className="h-5 w-5" />
          {!!unreadCount && unreadCount > 0 && (
            <span
              className="absolute -top-1.5 -left-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-destructive px-1 text-[10px] font-bold text-destructive-foreground"
              data-testid="driver-unread-badge"
            >
              {unreadCount > 99 ? "99+" : unreadCount}
            </span>
          )}
        </Link>
      </div>
    </div>
  );
}
