import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { AppShell } from "@/components/AppShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Pencil, Truck, X, Loader2 } from "lucide-react";
import { formatDistanceToNow } from "date-fns";

type Vehicle = {
  id: number;
  plateNumber: string;
  type: string;
  model: string | null;
  year: number | null;
  driverId: number | null;
  isActive: boolean;
  createdAt: string;
};

type Driver = {
  id: number;
  fullName: string;
  phoneNumber: string;
  isActive: boolean;
};

type VehicleFormValues = {
  plateNumber: string;
  type: string;
  model: string;
  year: string;
  driverId: string;
  isActive: boolean;
};

function SectionHeader({ title, description, right }: { title: string; description: string; right?: React.ReactNode }) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-3">
      <div>
        <h2 className="text-lg font-semibold" data-testid="admin-vehicles-title">{title}</h2>
        <p className="text-sm text-muted-foreground">{description}</p>
      </div>
      {right}
    </div>
  );
}

function VehicleForm({
  vehicle,
  drivers,
  onClose,
}: {
  vehicle?: Vehicle;
  drivers: Driver[];
  onClose: () => void;
}) {
  const { toast } = useToast();
  const isEdit = Boolean(vehicle);

  const form = useForm<VehicleFormValues>({
    defaultValues: {
      plateNumber: vehicle?.plateNumber ?? "",
      type: vehicle?.type ?? "",
      model: vehicle?.model ?? "",
      year: vehicle?.year?.toString() ?? "",
      driverId: vehicle?.driverId?.toString() ?? "",
      isActive: vehicle?.isActive ?? true,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiRequest("POST", "/api/admin/vehicles", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/vehicles"] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiRequest("PATCH", `/api/admin/vehicles/${vehicle!.id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/vehicles"] });
    },
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (values: VehicleFormValues) => {
    const body: Record<string, unknown> = {
      plateNumber: values.plateNumber,
      type: values.type,
      model: values.model || undefined,
      year: values.year ? parseInt(values.year, 10) : undefined,
      driverId: values.driverId && values.driverId !== "none" ? parseInt(values.driverId, 10) : null,
      isActive: values.isActive,
    };

    try {
      if (isEdit) {
        await updateMutation.mutateAsync(body);
        toast({ title: "تم تحديث بيانات المركبة" });
      } else {
        await createMutation.mutateAsync(body);
        toast({ title: "تم إضافة المركبة بنجاح" });
      }
      onClose();
    } catch {
      toast({ title: "حدث خطأ، حاول مرة أخرى", variant: "destructive" });
    }
  };

  const plateNumber = form.watch("plateNumber");
  const vehicleType = form.watch("type");
  const canSave = plateNumber.trim().length >= 2 && vehicleType.trim().length >= 1;

  return (
    <Card className="p-5 space-y-4" data-testid="vehicle-form">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-base">{isEdit ? "تعديل المركبة" : "إضافة مركبة جديدة"}</h3>
        <Button size="icon" variant="ghost" onClick={onClose} data-testid="btn-close-vehicle-form">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="plateNumber">رقم اللوحة</Label>
          <Input
            id="plateNumber"
            data-testid="input-vehicle-plate"
            {...form.register("plateNumber")}
            placeholder="مثال: أ ب ج 1234"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="vehicleType">نوع المركبة</Label>
          <Input
            id="vehicleType"
            data-testid="input-vehicle-type"
            {...form.register("type")}
            placeholder="مثال: شاحنة، سيدان"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="model">الموديل</Label>
          <Input
            id="model"
            data-testid="input-vehicle-model"
            {...form.register("model")}
            placeholder="مثال: تويوتا هايلكس"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="year">سنة الصنع</Label>
          <Input
            id="year"
            data-testid="input-vehicle-year"
            {...form.register("year")}
            placeholder="مثال: 2024"
            dir="ltr"
          />
        </div>

        <div className="space-y-1.5">
          <Label>السائق المعين</Label>
          <Select
            value={form.watch("driverId")}
            onValueChange={(val) => form.setValue("driverId", val)}
          >
            <SelectTrigger data-testid="select-vehicle-driver">
              <SelectValue placeholder="غير معين" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">غير معين</SelectItem>
              {drivers
                .filter((d) => d.isActive)
                .map((d) => (
                  <SelectItem key={d.id} value={d.id.toString()}>
                    {d.fullName}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>

        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="vehicleIsActive">نشط</Label>
          <Switch
            id="vehicleIsActive"
            data-testid="switch-vehicle-active"
            checked={form.watch("isActive")}
            onCheckedChange={(val) => form.setValue("isActive", val)}
          />
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Button
            type="submit"
            data-testid="btn-save-vehicle"
            disabled={!canSave || isPending}
          >
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? "حفظ التعديلات" : "إضافة"}
          </Button>
          <Button type="button" variant="outline" onClick={onClose} data-testid="btn-cancel-vehicle-form">
            إلغاء
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default function AdminVehicles() {
  const { data: vehiclesData, isLoading, isError } = useQuery<Vehicle[]>({
    queryKey: ["/api/admin/vehicles"],
  });
  const { data: driversData } = useQuery<Driver[]>({
    queryKey: ["/api/admin/drivers"],
  });

  const [showForm, setShowForm] = useState(false);
  const [editVehicle, setEditVehicle] = useState<Vehicle | undefined>(undefined);

  const vehicles = useMemo(() => vehiclesData ?? [], [vehiclesData]);
  const drivers = useMemo(() => driversData ?? [], [driversData]);
  const activeCount = useMemo(() => vehicles.filter((v) => v.isActive).length, [vehicles]);

  const driverMap = useMemo(() => {
    const map: Record<number, string> = {};
    drivers.forEach((d) => { map[d.id] = d.fullName; });
    return map;
  }, [drivers]);

  const openAdd = () => {
    setEditVehicle(undefined);
    setShowForm(true);
  };

  const openEdit = (vehicle: Vehicle) => {
    setEditVehicle(vehicle);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditVehicle(undefined);
  };

  return (
    <AppShell variant="admin" title="إدارة المركبات">
      <SectionHeader
        title="المركبات"
        description={`إجمالي ${vehicles.length} مركبة — ${activeCount} نشط`}
        right={
          <Button data-testid="btn-add-vehicle" onClick={openAdd}>
            <Plus className="h-4 w-4" />
            إضافة مركبة
          </Button>
        }
      />

      {showForm && (
        <div className="mt-4">
          <VehicleForm vehicle={editVehicle} drivers={drivers} onClose={closeForm} />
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

        {!isLoading && !isError && vehicles.length === 0 && (
          <Card className="p-8 text-center">
            <Truck className="h-8 w-8 mx-auto text-muted-foreground/50" />
            <p className="mt-2 text-sm text-muted-foreground">لا توجد مركبات</p>
          </Card>
        )}

        {vehicles.map((vehicle) => (
          <Card
            key={vehicle.id}
            className="flex items-center justify-between gap-3 p-4"
            data-testid={`card-vehicle-${vehicle.id}`}
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary ring-1 ring-border">
                <Truck className="h-5 w-5 text-foreground/70" />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="font-semibold text-sm truncate" data-testid={`text-vehicle-plate-${vehicle.id}`}>
                    {vehicle.plateNumber}
                  </span>
                  <Badge
                    variant={vehicle.isActive ? "default" : "secondary"}
                    data-testid={`badge-vehicle-status-${vehicle.id}`}
                  >
                    {vehicle.isActive ? "نشط" : "غير نشط"}
                  </Badge>
                </div>
                <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 flex-wrap">
                  <span data-testid={`text-vehicle-type-${vehicle.id}`}>{vehicle.type}</span>
                  {vehicle.model && (
                    <>
                      <span>·</span>
                      <span data-testid={`text-vehicle-model-${vehicle.id}`}>{vehicle.model}</span>
                    </>
                  )}
                  {vehicle.year && (
                    <>
                      <span>·</span>
                      <span data-testid={`text-vehicle-year-${vehicle.id}`}>{vehicle.year}</span>
                    </>
                  )}
                </div>
                <div className="text-xs text-muted-foreground mt-0.5">
                  <span data-testid={`text-vehicle-driver-${vehicle.id}`}>
                    السائق: {vehicle.driverId && driverMap[vehicle.driverId] ? driverMap[vehicle.driverId] : "غير معين"}
                  </span>
                </div>
                {vehicle.createdAt && (
                  <div className="text-[11px] text-muted-foreground/70 mt-0.5 ltr-numbers">
                    {formatDistanceToNow(new Date(vehicle.createdAt), { addSuffix: true })}
                  </div>
                )}
              </div>
            </div>

            <Button
              size="icon"
              variant="ghost"
              onClick={() => openEdit(vehicle)}
              data-testid={`btn-edit-vehicle-${vehicle.id}`}
            >
              <Pencil className="h-4 w-4" />
            </Button>
          </Card>
        ))}
      </div>
    </AppShell>
  );
}
