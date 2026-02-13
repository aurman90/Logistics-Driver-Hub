import { AppShell } from "@/components/AppShell";
import { useAdminNotifications } from "@/hooks/use-admin-notifications";
import { SectionHeader } from "@/components/SectionHeader";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/EmptyState";
import { Bell } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

export default function AdminNotifications() {
  const { data, isLoading, isError, refetch, isFetching } = useAdminNotifications({ limit: 300 });

  const bySeverity = (sev: string) => (data ?? []).filter((n) => n.severity === sev).length;

  return (
    <AppShell variant="admin" title="إشعارات الإدارة">
      <SectionHeader
        testId="admin-notifications-header"
        title="لوحة الإشعارات"
        description="تنبيهات النظام: رحلة جديدة، توليد فاتورة، ملخص شهري، نشاط السائق."
        right={
          <button
            data-testid="admin-notifications-refresh"
            onClick={() => refetch()}
            className="focus-ring rounded-2xl bg-background/70 px-3 py-2 text-sm font-semibold ring-1 ring-border transition-all duration-200 hover:bg-background hover:shadow-sm"
          >
            {isFetching ? "جارٍ التحديث..." : "تحديث"}
          </button>
        }
      />

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <MiniStat label="Info" value={bySeverity("info")} />
        <MiniStat label="Success" value={bySeverity("success")} />
        <MiniStat label="Warning" value={bySeverity("warning")} />
      </div>

      <div className="mt-4">
        {isLoading ? (
          <div className="grid gap-2" data-testid="admin-notifications-loading">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="h-16 rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <Card className="glass rounded-3xl p-6" data-testid="admin-notifications-error">
            <div className="text-sm text-destructive">تعذر تحميل الإشعارات.</div>
          </Card>
        ) : (data ?? []).length === 0 ? (
          <EmptyState
            icon={<Bell className="h-6 w-6 text-foreground/70" />}
            title="لا توجد إشعارات"
            description="ستظهر الإشعارات هنا عند حدوث أي نشاط."
            actionLabel="تحديث"
            onAction={() => refetch()}
            testId="admin-notifications-empty-action"
          />
        ) : (
          <div className="grid gap-2">
            {(data ?? []).map((n) => (
              <Card
                key={n.id}
                className="glass rounded-2xl p-4 transition-all duration-300 hover:shadow-premium"
                data-testid={`admin-notif-${n.id}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-secondary text-foreground ring-1 ring-border">{n.type}</Badge>
                      <Badge className={severityBadge(n.severity)}>{n.severity}</Badge>
                      {n.driverId != null && (
                        <Badge className="bg-background/70 text-foreground ring-1 ring-border ltr-numbers">
                          driver #{n.driverId}
                        </Badge>
                      )}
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

                  <div className="text-left">
                    <Badge className={n.isRead ? "bg-background/70 text-muted-foreground ring-1 ring-border" : "bg-accent text-accent-foreground shadow-sm"}>
                      {n.isRead ? "مقروء" : "جديد"}
                    </Badge>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}

function MiniStat({ label, value }: { label: string; value: number }) {
  return (
    <div className="glass rounded-2xl p-4 transition-all duration-300 hover:shadow-premium" data-testid={`admin-stat-${label}`}>
      <div className="text-xs text-muted-foreground">{label}</div>
      <div className="mt-1 text-2xl font-semibold ltr-numbers">{value}</div>
    </div>
  );
}

function severityBadge(sev: string) {
  if (sev === "success") return "bg-primary/12 text-foreground ring-1 ring-primary/18";
  if (sev === "warning") return "bg-accent/16 text-foreground ring-1 ring-accent/20";
  return "bg-secondary text-foreground ring-1 ring-border";
}
