import { AppShell } from "@/components/AppShell";
import { DriverGate } from "@/components/DriverGate";
import { DriverTopBar } from "@/components/DriverTopBar";
import { useDriverNotifications, useMarkNotificationRead, useUnreadCount } from "@/hooks/use-driver";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/EmptyState";
import { Bell, CheckCircle2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import { formatDistanceToNow } from "date-fns";

export default function DriverNotifications() {
  return (
    <AppShell variant="driver" dir="rtl">
      <DriverGate>
        <DriverNotificationsInner />
      </DriverGate>
    </AppShell>
  );
}

function DriverNotificationsInner() {
  const { toast } = useToast();
  const { data: unread } = useUnreadCount();
  const { data, isLoading, isError, refetch, isFetching } = useDriverNotifications({ limit: 200 });
  const markRead = useMarkNotificationRead();

  const onRead = async (id: number) => {
    try {
      await markRead.mutateAsync(id);
      toast({ title: "تم", description: "تم تعليم الإشعار كمقروء." });
    } catch (e: any) {
      toast({ title: "تعذر التنفيذ", description: e?.message ?? "خطأ غير معروف", variant: "destructive" });
    }
  };

  return (
    <div className="space-y-4">
      <DriverTopBar
        title="الإشعارات"
        subtitle="تابع كل جديد بسهولة."
        unreadCount={unread?.count ?? 0}
        backHref="/driver"
      />

      <div className="flex items-center justify-between gap-2">
        <div className="text-sm text-muted-foreground">
          غير مقروء:{" "}
          <span className="font-semibold ltr-numbers" data-testid="driver-unread-inline">
            {unread?.count ?? 0}
          </span>
        </div>
        <button
          data-testid="driver-notifs-refresh"
          onClick={() => refetch()}
          className="focus-ring rounded-2xl bg-background/70 px-3 py-2 text-sm font-semibold ring-1 ring-border transition-all duration-200 hover:bg-background hover:shadow-sm"
        >
          {isFetching ? "تحديث..." : "تحديث"}
        </button>
      </div>

      {isLoading ? (
        <div className="grid gap-2" data-testid="driver-notifs-loading">
          {Array.from({ length: 10 }).map((_, i) => (
            <div key={i} className="h-20 rounded-2xl bg-muted animate-pulse" />
          ))}
        </div>
      ) : isError ? (
        <Card className="glass rounded-3xl p-6" data-testid="driver-notifs-error">
          <div className="text-sm text-destructive">تعذر تحميل الإشعارات.</div>
        </Card>
      ) : (data ?? []).length === 0 ? (
        <EmptyState
          icon={<Bell className="h-6 w-6 text-foreground/70" />}
          title="لا توجد إشعارات"
          description="ستظهر التنبيهات هنا عند تسجيل رحلات جديدة أو نشاط مهم."
          actionLabel="تحديث"
          onAction={() => refetch()}
          testId="driver-notifs-empty-action"
        />
      ) : (
        <div className="grid gap-2" data-testid="driver-notifs-list">
          {(data ?? []).map((n) => (
            <Card
              key={n.id}
              className="glass rounded-2xl p-4 transition-all duration-300 hover:shadow-premium"
              data-testid={`driver-notif-${n.id}`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge className="bg-secondary text-foreground ring-1 ring-border">{n.type}</Badge>
                    <Badge className={severityBadge(n.severity)}>{n.severity}</Badge>
                    {n.tripId != null && (
                      <Badge className="bg-background/70 text-foreground ring-1 ring-border ltr-numbers">
                        trip #{n.tripId}
                      </Badge>
                    )}
                  </div>
                  <div className="mt-2 text-sm font-semibold">{n.title}</div>
                  <div className="mt-1 text-sm text-muted-foreground leading-relaxed">{n.message}</div>
                  <div className="mt-2 text-xs text-muted-foreground ltr-numbers">
                    {formatDistanceToNow(new Date(n.createdAt as any), { addSuffix: true })}
                  </div>
                </div>

                <div className="flex flex-col items-end gap-2">
                  <Badge className={n.isRead ? "bg-background/70 text-muted-foreground ring-1 ring-border" : "bg-accent text-accent-foreground shadow-sm"}>
                    {n.isRead ? "مقروء" : "جديد"}
                  </Badge>
                  <Button
                    data-testid={`driver-mark-read-${n.id}`}
                    size="sm"
                    variant="secondary"
                    className="rounded-2xl"
                    disabled={n.isRead || markRead.isPending}
                    onClick={() => onRead(n.id)}
                  >
                    <CheckCircle2 className="h-4 w-4" />
                    تعليم كمقروء
                  </Button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}

function severityBadge(sev: string) {
  if (sev === "success") return "bg-primary/12 text-foreground ring-1 ring-primary/18";
  if (sev === "warning") return "bg-accent/16 text-foreground ring-1 ring-accent/20";
  return "bg-secondary text-foreground ring-1 ring-border";
}
