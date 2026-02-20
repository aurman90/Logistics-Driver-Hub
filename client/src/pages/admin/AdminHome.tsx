import { useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useAdminNotifications } from "@/hooks/use-admin-notifications";
import { useMessageLogs } from "@/hooks/use-admin-messaging";
import { SectionHeader } from "@/components/SectionHeader";
import { MetricCard } from "@/components/MetricCard";
import { Bell, MessageSquareText, ShieldCheck, Send } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { formatDistanceToNow } from "date-fns";
import { Link } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useToast } from "@/hooks/use-toast";

export default function AdminHome() {
  const { data: notifications, isLoading: nLoading, isError: nError } = useAdminNotifications({ limit: 30 });
  const { data: logs, isLoading: lLoading, isError: lError } = useMessageLogs({ limit: 30 });
  const { toast } = useToast();
  const [sendingSummary, setSendingSummary] = useState(false);

  const unread = (notifications ?? []).filter((n) => !n.isRead).length;

  const handleSendSummary = async () => {
    setSendingSummary(true);
    try {
      await apiRequest("POST", "/api/admin/daily-summary/send");
      toast({ title: "تم إرسال الملخص اليومي" });
    } catch (e: any) {
      toast({ title: "تعذر إرسال الملخص", description: e?.message, variant: "destructive" });
    } finally {
      setSendingSummary(false);
    }
  };

  return (
    <AppShell variant="admin" title="لوحة الإدارة">
      <div className="grid gap-4 md:grid-cols-3">
        <MetricCard
          testId="admin-metric-unread"
          title="إشعارات غير مقروءة"
          value={unread}
          hint="آخر 30 إشعار"
          icon={<Bell className="h-5 w-5 text-foreground/70" />}
          tone="accent"
        />
        <MetricCard
          testId="admin-metric-logs"
          title="سجل رسائل واتساب"
          value={(logs ?? []).length}
          hint="آخر 30 سجل"
          icon={<MessageSquareText className="h-5 w-5 text-foreground/70" />}
          tone="primary"
        />
        <MetricCard
          testId="admin-metric-status"
          title="حالة النظام"
          value={<span className="text-base font-semibold">جاهز</span>}
          hint="وضع محاكاة"
          icon={<ShieldCheck className="h-5 w-5 text-foreground/70" />}
          tone="neutral"
        />
      </div>

      <Card className="mt-4 glass rounded-3xl p-4 flex items-center justify-between gap-4" data-testid="admin-daily-summary-card">
        <div>
          <h3 className="text-sm font-semibold">الملخص اليومي</h3>
          <p className="text-xs text-muted-foreground">إرسال ملخص الرحلات والمصروفات عبر واتساب للإدارة (يُرسل تلقائياً الساعة 9 مساءً)</p>
        </div>
        <Button
          data-testid="btn-send-daily-summary"
          size="sm"
          onClick={handleSendSummary}
          disabled={sendingSummary}
          className="shrink-0 gap-2"
        >
          <Send className="h-4 w-4" />
          {sendingSummary ? "جارٍ الإرسال..." : "إرسال الآن"}
        </Button>
      </Card>

      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <Card className="glass rounded-3xl p-5">
          <SectionHeader
            testId="admin-recent-notifications"
            title="آخر الإشعارات"
            description="مراقبة الأحداث المهمة: رحلات جديدة، فواتير، نشاط السائق."
            right={
              <Link
                href="/admin/notifications"
                data-testid="admin-go-notifications"
                className="focus-ring rounded-2xl bg-background/70 px-3 py-2 text-sm font-semibold ring-1 ring-border transition-all duration-200 hover:bg-background hover:shadow-sm"
              >
                عرض الكل
              </Link>
            }
          />
          <div className="mt-4 grid gap-2">
            {nLoading ? (
              <SkeletonLines />
            ) : nError ? (
              <div className="text-sm text-destructive" data-testid="admin-notifications-error">
                تعذر تحميل الإشعارات.
              </div>
            ) : (notifications ?? []).length === 0 ? (
              <div className="text-sm text-muted-foreground" data-testid="admin-notifications-empty">
                لا توجد إشعارات بعد.
              </div>
            ) : (
              (notifications ?? []).slice(0, 6).map((n) => (
                <div
                  key={n.id}
                  className="rounded-2xl bg-background/60 p-3 ring-1 ring-border transition-all duration-200 hover:bg-background hover:shadow-sm"
                  data-testid={`admin-notification-${n.id}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="truncate text-sm font-semibold">{n.title}</div>
                      <div className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">{n.message}</div>
                    </div>
                    <Badge className="bg-secondary text-foreground ring-1 ring-border">
                      {n.severity}
                    </Badge>
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground ltr-numbers">
                    {formatDistanceToNow(new Date(n.createdAt as any), { addSuffix: true })}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>

        <Card className="glass rounded-3xl p-5">
          <SectionHeader
            testId="admin-recent-logs"
            title="آخر سجلات واتساب"
            description="تتبع إرسال الرسائل (queued/sent/failed) لكل رحلة."
            right={
              <Link
                href="/admin/logs"
                data-testid="admin-go-logs"
                className="focus-ring rounded-2xl bg-background/70 px-3 py-2 text-sm font-semibold ring-1 ring-border transition-all duration-200 hover:bg-background hover:shadow-sm"
              >
                عرض الكل
              </Link>
            }
          />
          <div className="mt-4 grid gap-2">
            {lLoading ? (
              <SkeletonLines />
            ) : lError ? (
              <div className="text-sm text-destructive" data-testid="admin-logs-error">
                تعذر تحميل السجل.
              </div>
            ) : (logs ?? []).length === 0 ? (
              <div className="text-sm text-muted-foreground" data-testid="admin-logs-empty">
                لا توجد رسائل مسجلة بعد.
              </div>
            ) : (
              (logs ?? []).slice(0, 6).map((m) => (
                <div
                  key={m.id}
                  className="rounded-2xl bg-background/60 p-3 ring-1 ring-border transition-all duration-200 hover:bg-background hover:shadow-sm"
                  data-testid={`admin-log-${m.id}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Badge className="bg-accent/16 text-accent-foreground ring-1 ring-accent/20">
                          {m.recipientType}
                        </Badge>
                        <div className="truncate text-sm font-semibold">{m.templateKey}</div>
                      </div>
                      <div className="mt-1 line-clamp-2 text-xs text-muted-foreground">{m.renderedBody}</div>
                    </div>
                    <Badge className="bg-secondary text-foreground ring-1 ring-border">
                      {m.status}
                    </Badge>
                  </div>
                  <div className="mt-2 text-xs text-muted-foreground ltr-numbers">
                    {formatDistanceToNow(new Date(m.createdAt as any), { addSuffix: true })}
                  </div>
                </div>
              ))
            )}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}

function SkeletonLines() {
  return (
    <div className="grid gap-2" data-testid="skeleton-lines">
      {Array.from({ length: 6 }).map((_, i) => (
        <div key={i} className="h-14 rounded-2xl bg-muted animate-pulse" />
      ))}
    </div>
  );
}
