import { useMemo } from "react";
import { AppShell } from "@/components/AppShell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useActivityLogs } from "@/hooks/use-admin-roles";
import { Activity, Loader2, UserCog, Truck, FileText, Shield } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { ar } from "date-fns/locale";

const ACTION_LABELS: Record<string, string> = {
  create_trip: "إنشاء رحلة",
  create_driver: "إضافة سائق",
  update_driver: "تعديل سائق",
  update_template: "تعديل قالب",
  update_role: "تغيير صلاحية",
  login: "تسجيل دخول",
};

const ACTOR_TYPE_LABELS: Record<string, string> = {
  admin: "مدير",
  driver: "سائق",
  system: "النظام",
};

const RESOURCE_ICONS: Record<string, typeof Activity> = {
  trip: Truck,
  driver: UserCog,
  template: FileText,
  user: Shield,
};

export default function AdminActivityLog() {
  const { data, isLoading, isError } = useActivityLogs(200);
  const logs = useMemo(() => data ?? [], [data]);

  return (
    <AppShell variant="admin" title="سجل النشاطات">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold" data-testid="admin-activity-title">سجل النشاطات</h2>
          <p className="text-sm text-muted-foreground">
            جميع العمليات التي يقوم بها المديرون والسائقون
          </p>
        </div>
        <Badge variant="secondary" data-testid="badge-log-count">
          {logs.length} سجل
        </Badge>
      </div>

      <div className="mt-4 space-y-2">
        {isLoading && (
          <Card className="p-8 text-center">
            <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
            <p className="mt-2 text-sm text-muted-foreground">جارٍ التحميل...</p>
          </Card>
        )}

        {isError && (
          <Card className="p-8 text-center">
            <p className="text-sm text-destructive" data-testid="activity-error">حدث خطأ في تحميل السجلات</p>
          </Card>
        )}

        {!isLoading && !isError && logs.length === 0 && (
          <Card className="p-8 text-center">
            <Activity className="h-8 w-8 mx-auto text-muted-foreground/50" />
            <p className="mt-2 text-sm text-muted-foreground">لا توجد نشاطات مسجلة بعد</p>
          </Card>
        )}

        {logs.map((log) => {
          const IconComp = RESOURCE_ICONS[log.resourceType ?? ""] ?? Activity;
          return (
            <Card
              key={log.id}
              className="p-4"
              data-testid={`card-activity-${log.id}`}
            >
              <div className="flex items-start gap-3">
                <div className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-secondary ring-1 ring-border">
                  <IconComp className="h-4 w-4 text-foreground/70" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm" data-testid={`text-activity-action-${log.id}`}>
                      {ACTION_LABELS[log.action] ?? log.action}
                    </span>
                    <Badge variant="secondary" className="text-[11px]">
                      {ACTOR_TYPE_LABELS[log.actorType] ?? log.actorType}
                    </Badge>
                  </div>
                  <div className="mt-1 text-xs text-muted-foreground">
                    <span data-testid={`text-activity-actor-${log.id}`}>
                      {log.actorName ?? "—"}
                    </span>
                    {log.details && (
                      <span className="mx-1">—</span>
                    )}
                    {log.details && (
                      <span className="text-foreground/70" data-testid={`text-activity-details-${log.id}`}>
                        {log.details}
                      </span>
                    )}
                  </div>
                  <div className="mt-1 text-[11px] text-muted-foreground ltr-numbers" data-testid={`text-activity-time-${log.id}`}>
                    {formatDistanceToNow(new Date(log.createdAt as any), { addSuffix: true, locale: ar })}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </AppShell>
  );
}
