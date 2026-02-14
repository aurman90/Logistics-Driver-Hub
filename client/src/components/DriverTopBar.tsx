import { Link, useLocation } from "wouter";
import { Bell, ChevronRight, ChevronLeft, Languages } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n, useT } from "@/lib/i18n";
import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ThemeToggle";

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
  const { lang, setLang, dir } = useI18n();
  const t = useT();

  const BackIcon = dir === "rtl" ? ChevronRight : ChevronLeft;

  return (
    <div className="animate-hemays-in" dir={dir}>
      <div className="flex items-center justify-between gap-3 px-1 py-3">
        <div className="flex items-center gap-3">
          {backHref && location !== backHref && (
            <Link
              href={backHref}
              data-testid="driver-back"
              className="focus-ring grid h-10 w-10 place-items-center rounded-xl bg-card ring-1 ring-border"
            >
              <BackIcon className="h-5 w-5" />
            </Link>
          )}
          <div>
            <h1 className="text-xl font-semibold">{title}</h1>
            {subtitle && <p className="text-sm text-muted-foreground">{subtitle}</p>}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <Button
            data-testid="driver-lang-toggle"
            variant="ghost"
            size="icon"
            onClick={() => setLang(lang === "ar" ? "en" : "ar")}
            className="shrink-0"
            aria-label={lang === "ar" ? t("switchToEnglish") : t("switchToArabic")}
          >
            <Languages className="h-5 w-5" />
          </Button>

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
    </div>
  );
}
