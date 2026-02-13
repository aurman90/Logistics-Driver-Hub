import { useMemo } from "react";
import { AppShell } from "@/components/AppShell";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { useAdminUsers, useUpdateUserRole } from "@/hooks/use-admin-roles";
import { useAuth } from "@/hooks/use-auth";
import { Shield, ShieldCheck, ShieldAlert, Loader2, Users, ChevronDown } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import type { User } from "@shared/models/auth";

const ROLE_LABELS: Record<string, string> = {
  super_admin: "مدير عام",
  supervisor: "مشرف",
  accountant: "محاسب",
};

const ROLE_DESCRIPTIONS: Record<string, string> = {
  super_admin: "صلاحيات كاملة — إدارة الأدوار والسائقين والقوالب والسجلات",
  supervisor: "إدارة السائقين والقوالب وعرض السجلات",
  accountant: "عرض السجلات والأرباح والإشعارات فقط",
};

function RoleIcon({ role }: { role: string }) {
  if (role === "super_admin") return <ShieldCheck className="h-5 w-5 text-foreground/70" />;
  if (role === "accountant") return <ShieldAlert className="h-5 w-5 text-foreground/70" />;
  return <Shield className="h-5 w-5 text-foreground/70" />;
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

  return (
    <Card
      className="flex items-center justify-between gap-3 p-4"
      data-testid={`card-user-${user.id}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary ring-1 ring-border">
          <RoleIcon role={role} />
        </div>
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
        </div>
      </div>

      <div className="flex items-center gap-2 shrink-0">
        <Badge
          variant={role === "super_admin" ? "default" : "secondary"}
          data-testid={`badge-role-${user.id}`}
        >
          {ROLE_LABELS[role] ?? role}
        </Badge>

        {!isSelf && (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                size="sm"
                variant="outline"
                disabled={isPending}
                data-testid={`btn-change-role-${user.id}`}
              >
                {isPending ? <Loader2 className="h-3 w-3 animate-spin" /> : <ChevronDown className="h-3 w-3" />}
                <span className="mr-1">تغيير</span>
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end">
              {(["super_admin", "supervisor", "accountant"] as const).map((r) => (
                <DropdownMenuItem
                  key={r}
                  onClick={() => onChangeRole(r)}
                  disabled={r === role}
                  data-testid={`menu-role-${r}-${user.id}`}
                >
                  <RoleIcon role={r} />
                  <div className="min-w-0">
                    <div className="font-semibold text-sm">{ROLE_LABELS[r]}</div>
                    <div className="text-xs text-muted-foreground">{ROLE_DESCRIPTIONS[r]}</div>
                  </div>
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
    </Card>
  );
}

export default function AdminRoles() {
  const { data, isLoading, isError } = useAdminUsers();
  const { user: currentUser } = useAuth();
  const updateRole = useUpdateUserRole();
  const { toast } = useToast();

  const users = useMemo(() => data ?? [], [data]);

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

      <div className="mt-4 grid gap-3 md:grid-cols-3">
        {(["super_admin", "supervisor", "accountant"] as const).map((r) => (
          <Card key={r} className="p-4 space-y-2" data-testid={`info-role-${r}`}>
            <div className="flex items-center gap-2">
              <RoleIcon role={r} />
              <span className="font-semibold text-sm">{ROLE_LABELS[r]}</span>
            </div>
            <p className="text-xs text-muted-foreground">{ROLE_DESCRIPTIONS[r]}</p>
          </Card>
        ))}
      </div>

      <div className="mt-6 space-y-3">
        {isLoading && (
          <Card className="p-8 text-center">
            <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
            <p className="mt-2 text-sm text-muted-foreground">جارٍ التحميل...</p>
          </Card>
        )}

        {isError && (
          <Card className="p-8 text-center">
            <p className="text-sm text-destructive" data-testid="roles-error">
              ليس لديك صلاحية لعرض المستخدمين أو حدث خطأ
            </p>
          </Card>
        )}

        {!isLoading && !isError && users.length === 0 && (
          <Card className="p-8 text-center">
            <Users className="h-8 w-8 mx-auto text-muted-foreground/50" />
            <p className="mt-2 text-sm text-muted-foreground">لا يوجد مستخدمون بعد</p>
          </Card>
        )}

        {users.map((u) => (
          <UserCard
            key={u.id}
            user={u}
            isSelf={u.id === currentUser?.id}
            onChangeRole={(role) => handleChangeRole(u.id, role)}
            isPending={updateRole.isPending}
          />
        ))}
      </div>
    </AppShell>
  );
}
