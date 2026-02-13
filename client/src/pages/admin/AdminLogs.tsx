import { AppShell } from "@/components/AppShell";
import { useMessageLogs } from "@/hooks/use-admin-messaging";
import { SectionHeader } from "@/components/SectionHeader";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MessageSquareText } from "lucide-react";
import { EmptyState } from "@/components/EmptyState";
import { format } from "date-fns";

export default function AdminLogs() {
  const { data, isLoading, isError, refetch, isFetching } = useMessageLogs({ limit: 200 });

  return (
    <AppShell variant="admin" title="سجل رسائل واتساب">
      <SectionHeader
        testId="admin-logs-header"
        title="سجل الإرسال"
        description="عرض الرسائل المُنشأة تلقائيًا عند حفظ الرحلات (محاكاة جاهزة للويبهوك لاحقًا)."
        right={
          <button
            data-testid="admin-logs-refresh"
            onClick={() => refetch()}
            className="focus-ring rounded-2xl bg-background/70 px-3 py-2 text-sm font-semibold ring-1 ring-border transition-all duration-200 hover:bg-background hover:shadow-sm"
          >
            {isFetching ? "جارٍ التحديث..." : "تحديث"}
          </button>
        }
      />

      <div className="mt-4">
        {isLoading ? (
          <div className="grid gap-2" data-testid="admin-logs-loading">
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="h-16 rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <Card className="glass rounded-3xl p-6" data-testid="admin-logs-error">
            <div className="text-sm text-destructive">تعذر تحميل السجل.</div>
          </Card>
        ) : (data ?? []).length === 0 ? (
          <EmptyState
            icon={<MessageSquareText className="h-6 w-6 text-foreground/70" />}
            title="لا توجد رسائل بعد"
            description="عند تسجيل رحلة جديدة، سيتم إنشاء رسائل واتساب تلقائيًا وتظهر هنا."
            testId="admin-logs-empty-action"
            actionLabel="تحديث"
            onAction={() => refetch()}
          />
        ) : (
          <div className="grid gap-2">
            {(data ?? []).map((m) => (
              <Card
                key={m.id}
                className="glass rounded-2xl p-4 transition-all duration-300 hover:shadow-premium"
                data-testid={`log-row-${m.id}`}
              >
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge className="bg-accent/16 text-accent-foreground ring-1 ring-accent/20">
                        {m.channel}
                      </Badge>
                      <Badge className="bg-secondary text-foreground ring-1 ring-border">
                        {m.recipientType}
                      </Badge>
                      <div className="truncate text-sm font-semibold">{m.templateKey}</div>
                      {m.relatedTripId != null && (
                        <Badge className="bg-background/70 text-foreground ring-1 ring-border ltr-numbers">
                          trip #{m.relatedTripId}
                        </Badge>
                      )}
                    </div>
                    <div className="mt-2 text-sm text-foreground/90 leading-relaxed">
                      {m.renderedBody}
                    </div>
                    {m.to && (
                      <div className="mt-2 text-xs text-muted-foreground ltr-numbers">
                        إلى: {m.to}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between gap-3 md:flex-col md:items-end">
                    <Badge className="bg-background/70 text-foreground ring-1 ring-border">
                      {m.status}
                    </Badge>
                    <div className="text-xs text-muted-foreground ltr-numbers">
                      {m.createdAt ? format(new Date(m.createdAt as any), "yyyy-MM-dd HH:mm") : "—"}
                    </div>
                  </div>
                </div>

                {m.error && (
                  <div className="mt-3 rounded-2xl bg-destructive/8 p-3 ring-1 ring-destructive/15">
                    <div className="text-xs font-semibold text-destructive">خطأ</div>
                    <div className="mt-1 text-xs text-destructive/90">{m.error}</div>
                  </div>
                )}
              </Card>
            ))}
          </div>
        )}
      </div>
    </AppShell>
  );
}
