import { useEffect, useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { useMessageTemplates, useUpdateMessageTemplate } from "@/hooks/use-message-templates";
import { SectionHeader } from "@/components/SectionHeader";
import { Card } from "@/components/ui/card";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Save, Wand2 } from "lucide-react";

type TemplateKey = "driver_trip_saved" | "admin_trip_saved" | "customer_trip_saved";

const defaults: Record<TemplateKey, string> = {
  driver_trip_saved: "تم تسجيل رحلتك بنجاح — رقم الفاتورة: {{invoiceNumber}}",
  admin_trip_saved: "تم تسجيل رحلة جديدة بواسطة {{driverName}}",
  customer_trip_saved: "تم شحن الطلب — رقم الفاتورة: {{invoiceNumber}}",
};

export default function AdminTemplates() {
  const { toast } = useToast();
  const { data, isLoading, isError } = useMessageTemplates();
  const update = useUpdateMessageTemplate();

  const ordered = useMemo(() => {
    const list = data ?? [];
    const index = new Map(list.map((t) => [t.key, t]));
    return (Object.keys(defaults) as TemplateKey[]).map((key) => index.get(key) ?? null);
  }, [data]);

  const [drafts, setDrafts] = useState<Record<string, { enabled: boolean; body: string }>>({});

  useEffect(() => {
    if (!data) return;
    const next: Record<string, { enabled: boolean; body: string }> = {};
    for (const t of data) {
      next[t.key] = { enabled: !!t.enabled, body: t.body ?? "" };
    }
    // Fill missing with defaults for a polished first render
    (Object.keys(defaults) as TemplateKey[]).forEach((k) => {
      next[k] = next[k] ?? { enabled: true, body: defaults[k] };
    });
    setDrafts(next);
  }, [data]);

  const onSave = async (key: string) => {
    const draft = drafts[key];
    if (!draft) return;
    try {
      await update.mutateAsync({ key, enabled: draft.enabled, body: draft.body });
      toast({ title: "تم الحفظ", description: `تم تحديث القالب: ${key}` });
    } catch (e: any) {
      toast({ title: "تعذر الحفظ", description: e?.message ?? "خطأ غير معروف", variant: "destructive" });
    }
  };

  const preview = (key: string) => {
    const body = drafts[key]?.body ?? defaults[key as TemplateKey] ?? "";
    return body
      .replaceAll("{{invoiceNumber}}", "INV-1042")
      .replaceAll("{{driverName}}", "أحمد السائق");
  };

  return (
    <AppShell variant="admin" title="قوالب رسائل واتساب">
      <SectionHeader
        testId="admin-templates-header"
        title="القوالب"
        description="تحكم بتفعيل/تعطيل الرسائل وتحرير نصوصها. جاهز لتكامل WhatsApp API لاحقًا."
      />

      <div className="mt-5 grid gap-4">
        {isLoading ? (
          <div className="grid gap-3" data-testid="admin-templates-loading">
            {Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="h-40 rounded-3xl bg-muted animate-pulse" />
            ))}
          </div>
        ) : isError ? (
          <Card className="glass rounded-3xl p-6" data-testid="admin-templates-error">
            <div className="text-sm text-destructive">تعذر تحميل القوالب.</div>
          </Card>
        ) : (
          (Object.keys(defaults) as TemplateKey[]).map((key) => {
            const enabled = drafts[key]?.enabled ?? true;
            const body = drafts[key]?.body ?? defaults[key];

            return (
              <Card key={key} className="glass rounded-3xl p-5" data-testid={`template-card-${key}`}>
                <div className="flex flex-col gap-4 md:flex-row md:items-start md:justify-between">
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <h3 className="text-lg">{labelForKey(key)}</h3>
                      <Badge className="bg-secondary text-foreground ring-1 ring-border ltr-numbers">
                        {key}
                      </Badge>
                    </div>
                    <p className="mt-1 text-sm text-muted-foreground">
                      المتغيرات المتاحة:{" "}
                      <span className="ltr-numbers font-semibold">
                        {"{{invoiceNumber}}"}{" "}
                      </span>
                      و{" "}
                      <span className="ltr-numbers font-semibold">
                        {"{{driverName}}"}
                      </span>
                    </p>
                  </div>

                  <div className="flex items-center justify-between gap-3 md:justify-end">
                    <div className="flex items-center gap-2 rounded-2xl bg-background/60 px-3 py-2 ring-1 ring-border">
                      <span className="text-sm font-semibold">تفعيل</span>
                      <Switch
                        data-testid={`template-enabled-${key}`}
                        checked={enabled}
                        onCheckedChange={(v) =>
                          setDrafts((prev) => ({
                            ...prev,
                            [key]: { enabled: !!v, body: prev[key]?.body ?? defaults[key] },
                          }))
                        }
                      />
                    </div>

                    <Button
                      data-testid={`template-save-${key}`}
                      className="btn-shimmer rounded-2xl"
                      disabled={update.isPending}
                      onClick={() => onSave(key)}
                    >
                      <Save className="h-4 w-4" />
                      {update.isPending ? "جارٍ الحفظ..." : "حفظ"}
                    </Button>
                  </div>
                </div>

                <div className="mt-4 grid gap-3 lg:grid-cols-2">
                  <div>
                    <div className="mb-2 flex items-center justify-between">
                      <div className="text-sm font-semibold">نص القالب</div>
                      <Button
                        data-testid={`template-reset-${key}`}
                        variant="secondary"
                        className="rounded-2xl"
                        onClick={() =>
                          setDrafts((prev) => ({
                            ...prev,
                            [key]: { enabled: prev[key]?.enabled ?? true, body: defaults[key] },
                          }))
                        }
                      >
                        <Wand2 className="h-4 w-4" />
                        إعادة افتراضي
                      </Button>
                    </div>
                    <Textarea
                      data-testid={`template-body-${key}`}
                      value={body}
                      onChange={(e) =>
                        setDrafts((prev) => ({
                          ...prev,
                          [key]: { enabled: prev[key]?.enabled ?? true, body: e.target.value },
                        }))
                      }
                      className="min-h-28 rounded-2xl bg-background/70 ring-1 ring-border focus:ring-4 focus:ring-ring/15"
                      placeholder={defaults[key]}
                    />
                  </div>

                  <div>
                    <div className="mb-2 text-sm font-semibold">معاينة (Simulation)</div>
                    <div
                      className="rounded-2xl bg-gradient-to-br from-primary/10 to-accent/8 p-4 ring-1 ring-border"
                      data-testid={`template-preview-${key}`}
                    >
                      <div className="text-xs text-muted-foreground">WhatsApp</div>
                      <div className="mt-1 text-sm leading-relaxed">{preview(key)}</div>
                    </div>
                  </div>
                </div>
              </Card>
            );
          })
        )}
      </div>
    </AppShell>
  );
}

function labelForKey(key: TemplateKey) {
  switch (key) {
    case "driver_trip_saved":
      return "رسالة السائق بعد حفظ الرحلة";
    case "admin_trip_saved":
      return "رسالة الإدارة عند تسجيل رحلة";
    case "customer_trip_saved":
      return "رسالة العميل (اختياري)";
  }
}
