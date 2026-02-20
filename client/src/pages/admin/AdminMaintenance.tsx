import { useState, useMemo } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { AppShell } from "@/components/AppShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Plus, Pencil, Wrench, X, Loader2, Calendar, AlertTriangle } from "lucide-react";

type MaintenanceRecord = {
  id: number;
  vehicleId: number | null;
  title: string;
  description: string | null;
  type: string;
  status: string;
  cost: string | null;
  scheduledDate: string | null;
  completedDate: string | null;
  notes: string | null;
  createdAt: string;
  vehiclePlate?: string;
};

type Vehicle = {
  id: number;
  plateNumber: string;
  type: string;
  isActive: boolean;
};

type FormValues = {
  title: string;
  description: string;
  type: string;
  status: string;
  cost: string;
  vehicleId: string;
  scheduledDate: string;
  completedDate: string;
  notes: string;
};

const MAINTENANCE_TYPES = [
  { value: "oil_change", label: "تغيير زيت" },
  { value: "tire_change", label: "تغيير إطارات" },
  { value: "brake_service", label: "صيانة فرامل" },
  { value: "engine_repair", label: "إصلاح محرك" },
  { value: "transmission", label: "ناقل حركة" },
  { value: "electrical", label: "كهرباء" },
  { value: "body_work", label: "سمكرة" },
  { value: "ac_service", label: "تكييف" },
  { value: "inspection", label: "فحص دوري" },
  { value: "other", label: "أخرى" },
];

const STATUS_MAP: Record<string, { label: string; variant: "default" | "secondary" | "destructive" | "outline" }> = {
  scheduled: { label: "مجدول", variant: "outline" },
  in_progress: { label: "جاري التنفيذ", variant: "default" },
  completed: { label: "مكتمل", variant: "secondary" },
  cancelled: { label: "ملغي", variant: "destructive" },
};

function MaintenanceForm({
  record,
  vehicles,
  onClose,
}: {
  record?: MaintenanceRecord;
  vehicles: Vehicle[];
  onClose: () => void;
}) {
  const { toast } = useToast();
  const isEdit = Boolean(record);

  const form = useForm<FormValues>({
    defaultValues: {
      title: record?.title ?? "",
      description: record?.description ?? "",
      type: record?.type ?? "",
      status: record?.status ?? "scheduled",
      cost: record?.cost ?? "",
      vehicleId: record?.vehicleId?.toString() ?? "",
      scheduledDate: record?.scheduledDate ? new Date(record.scheduledDate).toISOString().slice(0, 10) : "",
      completedDate: record?.completedDate ? new Date(record.completedDate).toISOString().slice(0, 10) : "",
      notes: record?.notes ?? "",
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiRequest("POST", "/api/admin/maintenance", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/maintenance"] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiRequest("PATCH", `/api/admin/maintenance/${record!.id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/maintenance"] });
    },
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (values: FormValues) => {
    const body: Record<string, unknown> = {
      title: values.title,
      description: values.description || undefined,
      type: values.type,
      status: values.status,
      cost: values.cost || undefined,
      vehicleId: values.vehicleId && values.vehicleId !== "none" ? parseInt(values.vehicleId, 10) : null,
      scheduledDate: values.scheduledDate ? new Date(values.scheduledDate).toISOString() : undefined,
      completedDate: values.completedDate ? new Date(values.completedDate).toISOString() : undefined,
      notes: values.notes || undefined,
    };

    try {
      if (isEdit) {
        await updateMutation.mutateAsync(body);
        toast({ title: "تم تحديث بيانات الصيانة" });
      } else {
        await createMutation.mutateAsync(body);
        toast({ title: "تم إضافة سجل الصيانة بنجاح" });
      }
      onClose();
    } catch {
      toast({ title: "حدث خطأ، حاول مرة أخرى", variant: "destructive" });
    }
  };

  const title = form.watch("title");
  const type = form.watch("type");
  const canSave = title.trim().length >= 1 && type.length > 0;

  return (
    <Card className="p-5 space-y-4" data-testid="maintenance-form">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-base">{isEdit ? "تعديل سجل الصيانة" : "إضافة سجل صيانة جديد"}</h3>
        <Button size="icon" variant="ghost" onClick={onClose} data-testid="btn-close-maintenance-form">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="maintenanceTitle">العنوان</Label>
          <Input
            id="maintenanceTitle"
            data-testid="input-maintenance-title"
            {...form.register("title")}
            placeholder="مثال: تغيير زيت المحرك"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>نوع الصيانة</Label>
            <Select
              value={form.watch("type")}
              onValueChange={(val) => form.setValue("type", val)}
            >
              <SelectTrigger data-testid="select-maintenance-type">
                <SelectValue placeholder="اختر النوع" />
              </SelectTrigger>
              <SelectContent>
                {MAINTENANCE_TYPES.map((t) => (
                  <SelectItem key={t.value} value={t.value}>{t.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label>الحالة</Label>
            <Select
              value={form.watch("status")}
              onValueChange={(val) => form.setValue("status", val)}
            >
              <SelectTrigger data-testid="select-maintenance-status">
                <SelectValue placeholder="اختر الحالة" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="scheduled">مجدول</SelectItem>
                <SelectItem value="in_progress">جاري التنفيذ</SelectItem>
                <SelectItem value="completed">مكتمل</SelectItem>
                <SelectItem value="cancelled">ملغي</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        <div className="space-y-1.5">
          <Label>المركبة</Label>
          <Select
            value={form.watch("vehicleId")}
            onValueChange={(val) => form.setValue("vehicleId", val)}
          >
            <SelectTrigger data-testid="select-maintenance-vehicle">
              <SelectValue placeholder="اختر المركبة" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">بدون مركبة</SelectItem>
              {vehicles
                .filter((v) => v.isActive)
                .map((v) => (
                  <SelectItem key={v.id} value={v.id.toString()}>
                    {v.plateNumber} — {v.type}
                  </SelectItem>
                ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="maintenanceDesc">الوصف</Label>
          <Textarea
            id="maintenanceDesc"
            data-testid="input-maintenance-description"
            {...form.register("description")}
            placeholder="وصف تفصيلي للصيانة..."
            rows={2}
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="maintenanceCost">التكلفة (ريال)</Label>
            <Input
              id="maintenanceCost"
              data-testid="input-maintenance-cost"
              {...form.register("cost")}
              placeholder="0.00"
              dir="ltr"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="scheduledDate">تاريخ الموعد</Label>
            <Input
              id="scheduledDate"
              data-testid="input-maintenance-scheduled"
              type="date"
              {...form.register("scheduledDate")}
              dir="ltr"
            />
          </div>
        </div>

        {form.watch("status") === "completed" && (
          <div className="space-y-1.5">
            <Label htmlFor="completedDate">تاريخ الإتمام</Label>
            <Input
              id="completedDate"
              data-testid="input-maintenance-completed"
              type="date"
              {...form.register("completedDate")}
              dir="ltr"
            />
          </div>
        )}

        <div className="space-y-1.5">
          <Label htmlFor="maintenanceNotes">ملاحظات</Label>
          <Textarea
            id="maintenanceNotes"
            data-testid="input-maintenance-notes"
            {...form.register("notes")}
            placeholder="ملاحظات إضافية..."
            rows={2}
          />
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Button type="submit" data-testid="btn-save-maintenance" disabled={!canSave || isPending}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? "حفظ التعديلات" : "إضافة"}
          </Button>
          <Button type="button" variant="outline" onClick={onClose} data-testid="btn-cancel-maintenance-form">
            إلغاء
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default function AdminMaintenance() {
  const { data: maintenanceData, isLoading, isError } = useQuery<MaintenanceRecord[]>({
    queryKey: ["/api/admin/maintenance"],
  });
  const { data: vehiclesData } = useQuery<Vehicle[]>({
    queryKey: ["/api/admin/vehicles"],
  });

  const [showForm, setShowForm] = useState(false);
  const [editRecord, setEditRecord] = useState<MaintenanceRecord | undefined>(undefined);
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const records = useMemo(() => maintenanceData ?? [], [maintenanceData]);
  const vehicles = useMemo(() => vehiclesData ?? [], [vehiclesData]);

  const filteredRecords = useMemo(() => {
    if (statusFilter === "all") return records;
    return records.filter((r) => r.status === statusFilter);
  }, [records, statusFilter]);

  const getTypeLabel = (type: string) => {
    return MAINTENANCE_TYPES.find((t) => t.value === type)?.label ?? type;
  };

  const openAdd = () => {
    setEditRecord(undefined);
    setShowForm(true);
  };

  const openEdit = (record: MaintenanceRecord) => {
    setEditRecord(record);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditRecord(undefined);
  };

  const scheduledCount = records.filter((r) => r.status === "scheduled").length;
  const inProgressCount = records.filter((r) => r.status === "in_progress").length;

  return (
    <AppShell variant="admin" title="إدارة الصيانة">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold" data-testid="admin-maintenance-title">الصيانة</h2>
          <p className="text-sm text-muted-foreground">
            إجمالي {records.length} سجل — {scheduledCount} مجدول — {inProgressCount} جاري التنفيذ
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[140px]" data-testid="filter-maintenance-status">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">الكل</SelectItem>
              <SelectItem value="scheduled">مجدول</SelectItem>
              <SelectItem value="in_progress">جاري التنفيذ</SelectItem>
              <SelectItem value="completed">مكتمل</SelectItem>
              <SelectItem value="cancelled">ملغي</SelectItem>
            </SelectContent>
          </Select>
          <Button data-testid="btn-add-maintenance" onClick={openAdd}>
            <Plus className="h-4 w-4" />
            إضافة صيانة
          </Button>
        </div>
      </div>

      {showForm && (
        <div className="mt-4">
          <MaintenanceForm record={editRecord} vehicles={vehicles} onClose={closeForm} />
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

        {!isLoading && !isError && filteredRecords.length === 0 && (
          <Card className="p-8 text-center">
            <Wrench className="h-8 w-8 mx-auto text-muted-foreground/50" />
            <p className="mt-2 text-sm text-muted-foreground">لا توجد سجلات صيانة</p>
          </Card>
        )}

        {filteredRecords.map((record) => {
          const statusInfo = STATUS_MAP[record.status] ?? STATUS_MAP.scheduled;
          return (
            <Card
              key={record.id}
              className="flex items-center justify-between gap-3 p-4"
              data-testid={`card-maintenance-${record.id}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-secondary ring-1 ring-border">
                  <Wrench className="h-5 w-5 text-foreground/70" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm truncate" data-testid={`text-maintenance-title-${record.id}`}>
                      {record.title}
                    </span>
                    <Badge variant={statusInfo.variant} data-testid={`badge-maintenance-status-${record.id}`}>
                      {statusInfo.label}
                    </Badge>
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 flex-wrap">
                    <span>{getTypeLabel(record.type)}</span>
                    {record.vehiclePlate && (
                      <>
                        <span>·</span>
                        <span>{record.vehiclePlate}</span>
                      </>
                    )}
                    {record.cost && (
                      <>
                        <span>·</span>
                        <span>{record.cost} ريال</span>
                      </>
                    )}
                  </div>
                  {record.scheduledDate && (
                    <div className="flex items-center gap-1 text-xs text-muted-foreground mt-0.5">
                      <Calendar className="h-3 w-3" />
                      <span>{new Date(record.scheduledDate).toLocaleDateString("ar-SA")}</span>
                    </div>
                  )}
                  {record.description && (
                    <p className="text-xs text-muted-foreground/80 mt-0.5 line-clamp-1">{record.description}</p>
                  )}
                </div>
              </div>

              <Button
                size="icon"
                variant="ghost"
                onClick={() => openEdit(record)}
                data-testid={`btn-edit-maintenance-${record.id}`}
              >
                <Pencil className="h-4 w-4" />
              </Button>
            </Card>
          );
        })}
      </div>
    </AppShell>
  );
}
