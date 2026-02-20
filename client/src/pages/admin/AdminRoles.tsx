import { useMemo, useState } from "react";
import { AppShell } from "@/components/AppShell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAdminUsers, useUpdateUserRole } from "@/hooks/use-admin-roles";
import { useAuth } from "@/hooks/use-auth";
import {
  Shield,
  ShieldCheck,
  ShieldAlert,
  Loader2,
  Users,
  ChevronDown,
  Check,
  X,
  Filter,
  UserCog,
  Eye,
  Truck,
  ClipboardCheck,
  BarChart3,
  FileText,
  Bell,
  Activity,
  DollarSign,
  NotebookPen,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import type { User } from "@shared/models/auth";

const ROLES = ["super_admin", "supervisor", "accountant"] as const;

const ROLE_LABELS: Record<string, string> = {
  super_admin: "مدير عام",
  supervisor: "مشرف",
  accountant: "محاسب",
};

const ROLE_DESCRIPTIONS: Record<string, string> = {
  super_admin: "صلاحيات كاملة — إدارة الأدوار والسائقين والقوالب والسجلات والمركبات والموافقات والتقارير",
  supervisor: "إدارة السائقين والقوالب والمركبات والموافقات وعرض التقارير",
  accountant: "عرض السجلات والأرباح والإشعارات والتقارير فقط",
};

const ROLE_COLORS: Record<string, string> = {
  super_admin: "from-primary/18 to-primary/6 ring-primary/15",
  supervisor: "from-accent/18 to-accent/6 ring-accent/15",
  accountant: "from-foreground/10 to-foreground/5 ring-border",
};

const PERMISSION_LABELS: Record<string, { label: string; icon: typeof Shield }> = {
  manage_roles: { label: "إدارة الأدوار", icon: UserCog },
  manage_drivers: { label: "إدارة السائقين", icon: Users },
  manage_templates: { label: "إدارة القوالب", icon: NotebookPen },
  manage_vehicles: { label: "إدارة المركبات", icon: Truck },
  approve_trips: { label: "الموافقة على الرحلات", icon: ClipboardCheck },
  view_logs: { label: "عرض سجل الرسائل", icon: FileText },
  view_activity: { label: "عرض سجل النشاطات", icon: Activity },
  view_notifications: { label: "عرض الإشعارات", icon: Bell },
  view_earnings: { label: "عرض الأرباح", icon: DollarSign },
  view_reports: { label: "عرض التقارير", icon: BarChart3 },
};

const ALL_PERMISSIONS = Object.keys(PERMISSION_LABELS);

const ROLE_PERMISSIONS: Record<string, string[]> = {
  super_admin: ["manage_roles", "manage_drivers", "manage_templates", "view_logs", "view_activity", "view_notifications", "view_earnings", "manage_vehicles", "approve_trips", "view_reports"],
  supervisor: ["manage_drivers", "manage_templates", "view_logs", "view_activity", "view_notifications", "view_earnings", "approve_trips", "view_reports"],
  accountant: ["view_logs", "view_activity", "view_notifications", "view_earnings", "view_reports"],
};

function RoleIcon({ role, className }: { role: string; className?: string }) {
  const cls = className ?? "h-5 w-5 text-foreground/70";
  if (role === "super_admin") return <ShieldCheck className={cls} />;
  if (role === "accountant") return <ShieldAlert className={cls} />;
  return <Shield className={cls} />;
}

function UserCard({
  user,
  isSelf,
  onChangeRole,
  isPending,
}: {
  user: User;
  isSelf: boolean;
  onChangeRole: (role: string) => void;
  isPending: boolean;
}) {
  const role = (user as any).adminRole ?? "supervisor";
  const name = user.firstName
    ? `${user.firstName} ${user.lastName ?? ""}`.trim()
    : user.email ?? "—";
  const perms = ROLE_PERMISSIONS[role] ?? [];
  const initial = (user.firstName?.[0] ?? user.email?.[0] ?? "H").toUpperCase();

  return (
    <Card
      className="glass rounded-2xl p-4 transition-all duration-300 hover:shadow-premium animate-hemays-in"
      data-testid={`card-user-${user.id}`}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0 flex-wrap">
          <Avatar className="h-11 w-11 shrink-0">
            {user.profileImageUrl && <AvatarImage src={user.profileImageUrl} alt={name} />}
            <AvatarFallback className={`bg-gradient-to-br ${ROLE_COLORS[role] ?? ROLE_COLORS.accountant} text-sm font-bold`}>
              {initial}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="font-semibold text-sm truncate" data-testid={`text-user-name-${user.id}`}>
                {name}
              </span>
              {isSelf && (
                <Badge variant="secondary" data-testid="badge-self">أنت</Badge>
              )}
            </div>
            <div className="text-xs text-muted-foreground mt-0.5 truncate" data-testid={`text-user-email-${user.id}`}>
              {user.email ?? "—"}
            </div>
            <div className="flex flex-wrap gap-1 mt-2">
              {perms.slice(0, 5).map((p) => {
                const info = PERMISSION_LABELS[p];
                if (!info) return null;
                return (
                  <Badge
                    key={p}
                    variant="secondary"
                    data-testid={`badge-perm-${p}-${user.id}`}
                  >
                    {info.label}
                  </Badge>
                );
              })}
              {perms.length > 5 && (
                <Badge variant="secondary">
                  +{perms.length - 5}
                </Badge>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <Badge
            variant={role === "super_admin" ? "default" : "secondary"}
            className="text-xs"
            data-testid={`badge-role-${user.id}`}
          >
            <RoleIcon role={role} className="h-3 w-3 ml-1" />
            {ROLE_LABELS[role] ?? role}
          </Badge>

          {!isSelf && (
            <DropdownMenu>
              <DropdownMenuTrigger asChild>
                <Button
                  size="sm"
                  variant="outline"
                  disabled={isPending}
                  className="rounded-xl"
                  data-testid={`btn-change-role-${user.id}`}
                >
                  {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <ChevronDown className="h-3 w-3" />}
                  <span className="mr-1">تغيير</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent align="end" className="w-64">
                {ROLES.map((r) => (
                  <DropdownMenuItem
                    key={r}
                    onClick={() => onChangeRole(r)}
                    disabled={r === role}
                    data-testid={`menu-role-${r}-${user.id}`}
                    className="gap-2"
                  >
                    <RoleIcon role={r} className="h-4 w-4 shrink-0" />
                    <div className="min-w-0">
                      <div className="font-semibold text-sm">{ROLE_LABELS[r]}</div>
                      <div className="text-xs text-muted-foreground line-clamp-1">{ROLE_DESCRIPTIONS[r]}</div>
                    </div>
                    {r === role && <Check className="h-4 w-4 text-primary shrink-0" />}
                  </DropdownMenuItem>
                ))}
              </DropdownMenuContent>
            </DropdownMenu>
          )}
        </div>
      </div>
    </Card>
  );
}

function PermissionsMatrix() {
  return (
    <Card className="glass rounded-2xl overflow-hidden animate-hemays-in" data-testid="permissions-matrix">
      <div className="p-4 border-b border-border">
        <h3 className="text-sm font-semibold flex items-center gap-2">
          <Eye className="h-4 w-4 text-foreground/70" />
          مصفوفة الصلاحيات
        </h3>
        <p className="text-xs text-muted-foreground mt-1">عرض تفصيلي لصلاحيات كل دور في النظام</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full text-sm" data-testid="permissions-table">
          <thead>
            <tr className="border-b border-border bg-secondary/30">
              <th className="text-right p-3 font-semibold text-xs text-muted-foreground w-48">الصلاحية</th>
              {ROLES.map((r) => (
                <th key={r} className="p-3 text-center font-semibold text-xs min-w-[100px]">
                  <div className="flex flex-col items-center gap-1">
                    <RoleIcon role={r} className="h-4 w-4" />
                    <span>{ROLE_LABELS[r]}</span>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ALL_PERMISSIONS.map((perm, idx) => {
              const info = PERMISSION_LABELS[perm];
              const Icon = info.icon;
              return (
                <tr
                  key={perm}
                  className={`border-b border-border/50 ${idx % 2 === 0 ? "bg-background/30" : ""}`}
                  data-testid={`perm-row-${perm}`}
                >
                  <td className="p-3">
                    <div className="flex items-center gap-2">
                      <Icon className="h-4 w-4 text-muted-foreground shrink-0" />
                      <span className="text-xs font-medium">{info.label}</span>
                    </div>
                  </td>
                  {ROLES.map((r) => {
                    const has = ROLE_PERMISSIONS[r]?.includes(perm);
                    return (
                      <td key={r} className="p-3 text-center" data-testid={`perm-cell-${perm}-${r}`}>
                        {has ? (
                          <div className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-primary/15">
                            <Check className="h-3.5 w-3.5 text-primary" />
                          </div>
                        ) : (
                          <div className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-muted/50">
                            <X className="h-3.5 w-3.5 text-muted-foreground/40" />
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </Card>
  );
}

export default function AdminRoles() {
  const { data, isLoading, isError } = useAdminUsers();
  const { user: currentUser } = useAuth();
  const updateRole = useUpdateUserRole();
  const { toast } = useToast();
  const [roleFilter, setRoleFilter] = useState<string | null>(null);

  const users = useMemo(() => data ?? [], [data]);

  const filteredUsers = useMemo(
    () => roleFilter ? users.filter((u) => ((u as any).adminRole ?? "supervisor") === roleFilter) : users,
    [users, roleFilter],
  );

  const roleCounts = useMemo(() => {
    const counts: Record<string, number> = { super_admin: 0, supervisor: 0, accountant: 0 };
    for (const u of users) {
      const role = (u as any).adminRole ?? "supervisor";
      counts[role] = (counts[role] ?? 0) + 1;
    }
    return counts;
  }, [users]);

  const handleChangeRole = async (userId: string, role: string) => {
    try {
      await updateRole.mutateAsync({ userId, role });
      toast({ title: `تم تغيير الصلاحية إلى ${ROLE_LABELS[role]}` });
    } catch (err: any) {
      const msg = err?.message?.includes("صلاحيتك")
        ? "لا يمكنك تغيير صلاحيتك الخاصة"
        : "حدث خطأ، حاول مرة أخرى";
      toast({ title: msg, variant: "destructive" });
    }
  };

  return (
    <AppShell variant="admin" title="إدارة الصلاحيات">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold" data-testid="admin-roles-title">المستخدمون والصلاحيات</h2>
          <p className="text-sm text-muted-foreground">تحديد صلاحيات كل مستخدم في لوحة الإدارة</p>
        </div>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {ROLES.map((r) => (
          <Card
            key={r}
            className={`glass rounded-2xl p-4 space-y-2 cursor-pointer transition-all duration-300 hover:shadow-premium animate-hemays-in ${roleFilter === r ? "ring-2 ring-primary" : ""}`}
            data-testid={`info-role-${r}`}
            onClick={() => setRoleFilter(roleFilter === r ? null : r)}
          >
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className={`grid h-9 w-9 place-items-center rounded-xl bg-gradient-to-br ring-1 ${ROLE_COLORS[r]}`}>
                  <RoleIcon role={r} className="h-4 w-4" />
                </div>
                <span className="font-semibold text-sm">{ROLE_LABELS[r]}</span>
              </div>
              <Badge variant="secondary" className="text-xs ltr-numbers" data-testid={`count-role-${r}`}>
                {roleCounts[r]} مستخدم
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground">{ROLE_DESCRIPTIONS[r]}</p>
            <div className="flex flex-wrap gap-1 pt-1">
              {(ROLE_PERMISSIONS[r] ?? []).slice(0, 4).map((p) => (
                <Badge key={p} variant="secondary">
                  {PERMISSION_LABELS[p]?.label ?? p}
                </Badge>
              ))}
              {(ROLE_PERMISSIONS[r] ?? []).length > 4 && (
                <Badge variant="secondary">
                  +{(ROLE_PERMISSIONS[r] ?? []).length - 4}
                </Badge>
              )}
            </div>
          </Card>
        ))}
      </div>

      <div className="mt-6">
        <PermissionsMatrix />
      </div>

      <div className="mt-6">
        <div className="flex items-center justify-between gap-3 mb-3">
          <h3 className="text-sm font-semibold flex items-center gap-2">
            <Users className="h-4 w-4 text-foreground/70" />
            المستخدمون
            <Badge variant="secondary" className="text-xs ltr-numbers">{filteredUsers.length}</Badge>
          </h3>
          {roleFilter && (
            <Button
              size="sm"
              variant="outline"
              className="rounded-xl text-xs gap-1"
              onClick={() => setRoleFilter(null)}
              data-testid="btn-clear-filter"
            >
              <Filter className="h-3 w-3" />
              إلغاء الفلتر ({ROLE_LABELS[roleFilter]})
            </Button>
          )}
        </div>

        <div className="space-y-3">
          {isLoading && (
            <Card className="glass rounded-2xl p-8 text-center">
              <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
              <p className="mt-2 text-sm text-muted-foreground">جارٍ التحميل...</p>
            </Card>
          )}

          {isError && (
            <Card className="glass rounded-2xl p-8 text-center">
              <p className="text-sm text-destructive" data-testid="roles-error">
                ليس لديك صلاحية لعرض المستخدمين أو حدث خطأ
              </p>
            </Card>
          )}

          {!isLoading && !isError && filteredUsers.length === 0 && (
            <Card className="glass rounded-2xl p-8 text-center">
              <Users className="h-8 w-8 mx-auto text-muted-foreground/50" />
              <p className="mt-2 text-sm text-muted-foreground">
                {roleFilter ? `لا يوجد مستخدمون بدور "${ROLE_LABELS[roleFilter]}"` : "لا يوجد مستخدمون بعد"}
              </p>
            </Card>
          )}

          {filteredUsers.map((u) => (
            <UserCard
              key={u.id}
              user={u}
              isSelf={u.id === currentUser?.id}
              onChangeRole={(role) => handleChangeRole(u.id, role)}
              isPending={updateRole.isPending}
            />
          ))}
        </div>
      </div>
    </AppShell>
  );
}
