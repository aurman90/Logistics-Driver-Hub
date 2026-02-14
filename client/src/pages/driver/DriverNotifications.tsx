import { AppShell } from "@/components/AppShell";
import { DriverGate } from "@/components/DriverGate";
import { DriverTopBar } from "@/components/DriverTopBar";
import { useDriverNotifications, useMarkNotificationRead, useUnreadCount } from "@/hooks/use-driver";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Bell, Check, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";
import { ar, enUS } from "date-fns/locale";
import { useI18n, useT } from "@/lib/i18n";

export default function DriverNotifications() {
  const { dir } = useI18n();
  return (
    <AppShell variant="driver" dir={dir}>
      <DriverGate>
        <DriverNotificationsInner />
      </DriverGate>
    </AppShell>
  );
}

function DriverNotificationsInner() {
  const { toast } = useToast();
  const t = useT();
  const { lang } = useI18n();
  const { data: unread } = useUnreadCount();
  const { data, isLoading, isError, refetch, isFetching } = useDriverNotifications({ limit: 200 });
  const markRead = useMarkNotificationRead();

  const dateLocale = lang === "ar" ? ar : enUS;

  const onRead = async (id: number) => {
    try {
      await markRead.mutateAsync(id);
    } catch (e: any) {
      toast({ title: t("actionFailed"), description: e?.message ?? t("unknownError"), variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4 animate-hemays-in">
      <DriverTopBar
        title={t("notifications")}
        unreadCount={unread?.count ?? 0}
        backHref="/driver"
      />

      <div className="flex items-center justify-between gap-2">
        <span className="text-sm text-muted-foreground">
          {unread?.count ?? 0} {t("unread")}
        </span>
        <Button
          data-testid="driver-notifs-refresh"
          variant="ghost"
          size="icon"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? "animate-spin" : ""}`} />
        </Button>
      </div>

      {isLoading ? (
        <div className="space-y-2" data-testid="driver-notifs-loading">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-16 rounded-xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <Card className="rounded-xl p-4 text-sm text-destructive" data-testid="driver-notifs-error">
          {t("loadNotifsFailed")}
        </Card>
      ) : (data ?? []).length === 0 ? (
        <Card className="rounded-xl p-8 text-center" data-testid="driver-notifs-empty">
          <Bell className="mx-auto h-8 w-8 text-muted-foreground/50" />
          <p className="mt-3 text-sm text-muted-foreground">{t("noNotifications")}</p>
        </Card>
      ) : (
        <div className="space-y-2" data-testid="driver-notifs-list">
          {(data ?? []).map((n) => (
            <Card
              key={n.id}
              className={`rounded-xl p-3 ${!n.isRead ? "border-primary/20 bg-primary/5" : ""}`}
              data-testid={`driver-notif-${n.id}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-medium">{n.title}</div>
                  <div className="mt-1 text-xs text-muted-foreground leading-relaxed">{n.message}</div>
                  <div className="mt-1.5 text-xs text-muted-foreground ltr-numbers">
                    {formatDistanceToNow(new Date(n.createdAt as any), { addSuffix: true, locale: dateLocale })}
                  </div>
                </div>
                {!n.isRead && (
                  <Button
                    data-testid={`driver-mark-read-${n.id}`}
                    variant="ghost"
                    size="icon"
                    className="shrink-0"
                    disabled={markRead.isPending}
                    onClick={() => onRead(n.id)}
                  >
                    <Check className="h-4 w-4" />
                  </Button>
                )}
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
