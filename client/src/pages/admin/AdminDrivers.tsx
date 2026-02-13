import { useState, useMemo } from "react";
import { AppShell } from "@/components/AppShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";
import { useAdminDrivers, useCreateDriver, useUpdateDriver } from "@/hooks/use-admin-drivers";
import { Plus, Pencil, Phone, User, Users, X, Check, Loader2 } from "lucide-react";
import type { Driver } from "@shared/schema";

function SectionHeader({ title, description, right }: { title: string; description: string; right?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold" data-testid="admin-drivers-title">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {right}
    </div>
  );
}

function DriverForm({
  driver,
  onClose,
}: {
  driver?: Driver;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const create = useCreateDriver();
  const update = useUpdateDriver();

  const [fullName, setFullName] = useState(driver?.fullName ?? "");
  const [phoneNumber, setPhoneNumber] = useState(driver?.phoneNumber ?? "");
  const [isActive, setIsActive] = useState(driver?.isActive ?? true);

  const isEdit = Boolean(driver);
  const isPending = create.isPending || update.isPending;

  const canSave = fullName.trim().length >= 2 && phoneNumber.trim().length >= 7;

  const onSubmit = async () => {
    try {
      if (isEdit && driver) {
        await update.mutateAsync({ id: driver.id, fullName, phoneNumber, isActive });
        toast({ title: "تم تحديث بيانات السائق" });
      } else {
        await create.mutateAsync({ fullName, phoneNumber, isActive });
        toast({ title: "تم إضافة السائق بنجاح" });
      }
      onClose();
    } catch (err: any) {
      const msg = err?.message?.includes("رقم الهاتف مسجل")
        ? "رقم الهاتف مسجل مسبقاً"
        : "حدث خطأ، حاول مرة أخرى";
      toast({ title: msg, variant: "destructive" });
    }
  };

  return (
    <Card className="p-5 space-y-4" data-testid="driver-form">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-base">{isEdit ? "تعديل السائق" : "إضافة سائق جديد"}</h3>
        <Button size="icon" variant="ghost" onClick={onClose} data-testid="btn-close-form">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <div className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="fullName">الاسم الكامل</Label>
          <Input
            id="fullName"
            data-testid="input-driver-name"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="مثال: أحمد محمد"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="phoneNumber">رقم الجوال</Label>
          <Input
            id="phoneNumber"
            data-testid="input-driver-phone"
            value={phoneNumber}
            onChange={(e) => setPhoneNumber(e.target.value)}
            placeholder="+966500000000"
            dir="ltr"
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="isActive">نشط</Label>
          <Switch
            id="isActive"
            data-testid="switch-driver-active"
            checked={isActive}
            onCheckedChange={setIsActive}
          />
        </div>
      </div>

      <div className="flex items-center gap-2 pt-1">
        <Button
          data-testid="btn-save-driver"
          disabled={!canSave || isPending}
          onClick={onSubmit}
        >
          {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
          {isEdit ? "حفظ التعديلات" : "إضافة"}
        </Button>
        <Button variant="outline" onClick={onClose} data-testid="btn-cancel-form">
          إلغاء
        </Button>
      </div>
    </Card>
  );
}

export default function AdminDrivers() {
  const { data, isLoading, isError } = useAdminDrivers();
  const [showForm, setShowForm] = useState(false);
  const [editDriver, setEditDriver] = useState<Driver | undefined>(undefined);

  const drivers = useMemo(() => data ?? [], [data]);
  const activeCount = useMemo(() => drivers.filter((d) => d.isActive).length, [drivers]);

  const openAdd = () => {
    setEditDriver(undefined);
    setShowForm(true);
  };

  const openEdit = (driver: Driver) => {
    setEditDriver(driver);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditDriver(undefined);
  };

  return (
    <AppShell variant="admin" title="إدارة السائقين">
      <SectionHeader
        title="السائقون"
        description={`إجمالي ${drivers.length} سائق — ${activeCount} نشط`}
        right={
          <Button data-testid="btn-add-driver" onClick={openAdd}>
            <Plus className="h-4 w-4" />
            إضافة سائق
          </Button>
        }
      />

      {showForm && (
        <div className="mt-4">
          <DriverForm driver={editDriver} onClose={closeForm} />
        </div>
      )}

      <div className="mt-4 space-y-3">
        {isLoading && (
          <Card className="p-8 text-center">
            <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
            <p className="mt-2 text-sm text-muted-foreground">جارٍ التحميل...</p>
          </Card>
        )}

        {isError && (
          <Card className="p-8 text-center">
            <p className="text-sm text-destructive">حدث خطأ في تحميل البيانات</p>
          </Card>
        )}

        {!isLoading && !isError && drivers.length === 0 && (
          <Card className="p-8 text-center">
            <Users className="h-8 w-8 mx-auto text-muted-foreground/50" />
            <p className="mt-2 text-sm text-muted-foreground">لا يوجد سائقون بعد</p>
          </Card>
        )}

        {drivers.map((driver) => (
          <Card
            key={driver.id}
            className="flex items-center justify-between gap-3 p-4"
            data-testid={`card-driver-${driver.id}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary ring-1 ring-border">
                <User className="h-5 w-5 text-foreground/70" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm truncate" data-testid={`text-driver-name-${driver.id}`}>
                    {driver.fullName}
                  </span>
                  <Badge
                    variant={driver.isActive ? "default" : "secondary"}
                    data-testid={`badge-driver-status-${driver.id}`}
                  >
                    {driver.isActive ? "نشط" : "غير نشط"}
                  </Badge>
                </div>
                <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5" dir="ltr">
                  <Phone className="h-3 w-3" />
                  <span data-testid={`text-driver-phone-${driver.id}`}>{driver.phoneNumber}</span>
                </div>
              </div>
            </div>

            <Button
              size="icon"
              variant="ghost"
              onClick={() => openEdit(driver)}
              data-testid={`btn-edit-driver-${driver.id}`}
            >
              <Pencil className="h-4 w-4" />
            </Button>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
