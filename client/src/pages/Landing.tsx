import { Link } from "wouter";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Shield, Sparkles, Bell, MessageSquareText, ArrowLeft } from "lucide-react";

export default function Landing() {
  return (
    <div className="min-h-dvh app-ambient">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="pt-6 sm:pt-10">
          <div className="glass animate-hemays-in rounded-3xl px-5 py-5 sm:px-8 sm:py-7 shadow-float">
            <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
              <div className="max-w-2xl">
                <div className="inline-flex items-center gap-2 rounded-full bg-secondary/70 px-3 py-1.5 ring-1 ring-border">
                  <img src="/logo.png" alt="Homais" className="h-4 w-4 rounded object-contain" />
                  <span className="text-xs font-semibold text-foreground/80">
                    Homais Logistics — WhatsApp & إشعارات ذكية
                  </span>
                </div>

                <h1 className="mt-4 text-3xl sm:text-4xl leading-[1.08]">
                  لوحة تحكم أنيقة للسائقين والإدارة — سريعة، واضحة، ومصممة للعربية.
                </h1>
                <p className="mt-3 text-sm sm:text-base text-muted-foreground">
                  تسجيل رحلات بضغطة، رسائل واتساب تلقائية (وضع محاكاة)، وتنبيهات ذكية تتبع نشاط السائقين والفواتير.
                </p>

                <div className="mt-5 flex flex-col gap-2 sm:flex-row sm:items-center">
                  <Button
                    data-testid="landing-admin-login"
                    className="btn-shimmer h-12 rounded-2xl px-5 shadow-premium"
                    onClick={() => (window.location.href = "/api/login")}
                  >
                    دخول الإدارة
                    <ArrowLeft className="h-4 w-4" />
                  </Button>

                  <Link
                    href="/driver/login"
                    data-testid="landing-driver"
                    className="focus-ring inline-flex h-12 items-center justify-center rounded-2xl bg-background/70 px-5 font-semibold ring-1 ring-border transition-all duration-200 hover:bg-background hover:shadow-sm"
                  >
                    دخول السائق (OTP)
                  </Link>
                </div>

                <div className="mt-6 grid grid-cols-1 gap-2 sm:grid-cols-3">
                  <Feature
                    icon={<Sparkles className="h-4 w-4" />}
                    title="تسجيل سريع"
                    desc="واجهة موبايل بأزرار كبيرة وإدخال مختصر."
                  />
                  <Feature
                    icon={<MessageSquareText className="h-4 w-4" />}
                    title="واتساب جاهز"
                    desc="قوالب قابلة للتعديل + سجل إرسال."
                  />
                  <Feature
                    icon={<Bell className="h-4 w-4" />}
                    title="تنبيهات ذكية"
                    desc="عداد غير مقروء ولوحات إشعار لكل دور."
                  />
                </div>
              </div>

              <div className="lg:w-[420px]">
                <Card className="glass rounded-3xl p-5 sm:p-6">
                  <h2 className="text-xl">ابدأ الآن</h2>
                  <p className="mt-1 text-sm text-muted-foreground">
                    اختر مسارك: إدارة أو سائق. جميع الواجهات متوافقة مع الهاتف.
                  </p>

                  <div className="mt-4 grid gap-2">
                    <Button
                      data-testid="landing-cta-admin"
                      className="h-12 rounded-2xl justify-between px-5 shadow-premium"
                      onClick={() => (window.location.href = "/api/login")}
                    >
                      <span>لوحة الإدارة</span>
                      <span className="text-xs text-primary-foreground/85">Replit Auth</span>
                    </Button>

                    <Link
                      href="/driver/login"
                      data-testid="landing-cta-driver"
                      className="focus-ring inline-flex h-12 items-center justify-between rounded-2xl bg-gradient-to-br from-accent/18 to-accent/8 px-5 font-semibold ring-1 ring-accent/20 transition-all duration-200 hover:shadow-sm"
                    >
                      <span>واجهة السائق</span>
                      <span className="text-xs text-foreground/70">OTP محاكاة</span>
                    </Link>
                  </div>

                  <div className="mt-5 rounded-2xl bg-secondary/60 p-4 ring-1 ring-border">
                    <div className="text-xs font-semibold text-muted-foreground">ملاحظة</div>
                    <p className="mt-1 text-xs text-muted-foreground">
                      وضع المحاكاة يتيح اختبار الرسائل والتنبيهات محليًا بدون تكامل حقيقي مع واتساب.
                    </p>
                  </div>
                </Card>
              </div>
            </div>
          </div>

          <div className="py-8 text-center text-xs text-muted-foreground">
            © {new Date().getFullYear()} Homais — واجهة تجريبية جاهزة للتطوير
          </div>
        </div>
      </div>
    </div>
  );
}

function Feature({ icon, title, desc }: { icon: React.ReactNode; title: string; desc: string }) {
  return (
    <div className="rounded-2xl bg-background/60 p-4 ring-1 ring-border transition-all duration-200 hover:bg-background hover:shadow-sm">
      <div className="flex items-center gap-2">
        <span className="grid h-9 w-9 place-items-center rounded-2xl bg-secondary ring-1 ring-border">
          {icon}
        </span>
        <div className="text-sm font-semibold">{title}</div>
      </div>
      <div className="mt-2 text-xs text-muted-foreground">{desc}</div>
    </div>
  );
}
