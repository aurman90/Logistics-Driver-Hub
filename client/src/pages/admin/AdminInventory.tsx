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
import { Plus, Pencil, Package, X, Loader2, AlertTriangle } from "lucide-react";

type InventoryItem = {
  id: number;
  name: string;
  category: string;
  sku: string | null;
  quantity: number;
  minQuantity: number;
  unit: string;
  unitPrice: string | null;
  location: string | null;
  notes: string | null;
  isActive: boolean;
  createdAt: string;
};

type FormValues = {
  name: string;
  category: string;
  sku: string;
  quantity: string;
  minQuantity: string;
  unit: string;
  unitPrice: string;
  location: string;
  notes: string;
  isActive: boolean;
};

const CATEGORIES = [
  { value: "spare_parts", label: "قطع غيار" },
  { value: "tires", label: "إطارات" },
  { value: "oils", label: "زيوت وسوائل" },
  { value: "filters", label: "فلاتر" },
  { value: "brakes", label: "فرامل" },
  { value: "electrical", label: "كهرباء" },
  { value: "body_parts", label: "قطع هيكل" },
  { value: "tools", label: "أدوات" },
  { value: "consumables", label: "مستهلكات" },
  { value: "other", label: "أخرى" },
];

function InventoryForm({
  item,
  onClose,
}: {
  item?: InventoryItem;
  onClose: () => void;
}) {
  const { toast } = useToast();
  const isEdit = Boolean(item);

  const form = useForm<FormValues>({
    defaultValues: {
      name: item?.name ?? "",
      category: item?.category ?? "",
      sku: item?.sku ?? "",
      quantity: item?.quantity?.toString() ?? "0",
      minQuantity: item?.minQuantity?.toString() ?? "0",
      unit: item?.unit ?? "قطعة",
      unitPrice: item?.unitPrice ?? "",
      location: item?.location ?? "",
      notes: item?.notes ?? "",
      isActive: item?.isActive ?? true,
    },
  });

  const createMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiRequest("POST", "/api/admin/inventory", data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/inventory"] });
    },
  });

  const updateMutation = useMutation({
    mutationFn: async (data: Record<string, unknown>) => {
      const res = await apiRequest("PATCH", `/api/admin/inventory/${item!.id}`, data);
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/inventory"] });
    },
  });

  const isPending = createMutation.isPending || updateMutation.isPending;

  const onSubmit = async (values: FormValues) => {
    const body: Record<string, unknown> = {
      name: values.name,
      category: values.category,
      sku: values.sku || undefined,
      quantity: parseInt(values.quantity, 10) || 0,
      minQuantity: parseInt(values.minQuantity, 10) || 0,
      unit: values.unit,
      unitPrice: values.unitPrice || undefined,
      location: values.location || undefined,
      notes: values.notes || undefined,
      isActive: values.isActive,
    };

    try {
      if (isEdit) {
        await updateMutation.mutateAsync(body);
        toast({ title: "تم تحديث بيانات الصنف" });
      } else {
        await createMutation.mutateAsync(body);
        toast({ title: "تم إضافة الصنف بنجاح" });
      }
      onClose();
    } catch {
      toast({ title: "حدث خطأ، حاول مرة أخرى", variant: "destructive" });
    }
  };

  const name = form.watch("name");
  const category = form.watch("category");
  const canSave = name.trim().length >= 1 && category.length > 0;

  return (
    <Card className="p-5 space-y-4" data-testid="inventory-form">
      <div className="flex items-center justify-between gap-2">
        <h3 className="font-semibold text-base">{isEdit ? "تعديل الصنف" : "إضافة صنف جديد"}</h3>
        <Button size="icon" variant="ghost" onClick={onClose} data-testid="btn-close-inventory-form">
          <X className="h-4 w-4" />
        </Button>
      </div>

      <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-3">
        <div className="space-y-1.5">
          <Label htmlFor="itemName">اسم الصنف</Label>
          <Input
            id="itemName"
            data-testid="input-inventory-name"
            {...form.register("name")}
            placeholder="مثال: فلتر زيت تويوتا"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label>التصنيف</Label>
            <Select
              value={form.watch("category")}
              onValueChange={(val) => form.setValue("category", val)}
            >
              <SelectTrigger data-testid="select-inventory-category">
                <SelectValue placeholder="اختر التصنيف" />
              </SelectTrigger>
              <SelectContent>
                {CATEGORIES.map((c) => (
                  <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="itemSku">رمز الصنف (SKU)</Label>
            <Input
              id="itemSku"
              data-testid="input-inventory-sku"
              {...form.register("sku")}
              placeholder="مثال: OIL-FLT-001"
              dir="ltr"
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="itemQuantity">الكمية</Label>
            <Input
              id="itemQuantity"
              data-testid="input-inventory-quantity"
              {...form.register("quantity")}
              type="number"
              min="0"
              dir="ltr"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="itemMinQty">الحد الأدنى</Label>
            <Input
              id="itemMinQty"
              data-testid="input-inventory-min-quantity"
              {...form.register("minQuantity")}
              type="number"
              min="0"
              dir="ltr"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="itemUnit">الوحدة</Label>
            <Input
              id="itemUnit"
              data-testid="input-inventory-unit"
              {...form.register("unit")}
              placeholder="قطعة"
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="itemPrice">سعر الوحدة (ريال)</Label>
            <Input
              id="itemPrice"
              data-testid="input-inventory-price"
              {...form.register("unitPrice")}
              placeholder="0.00"
              dir="ltr"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="itemLocation">الموقع</Label>
            <Input
              id="itemLocation"
              data-testid="input-inventory-location"
              {...form.register("location")}
              placeholder="مثال: مستودع 1 - رف A"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="itemNotes">ملاحظات</Label>
          <Textarea
            id="itemNotes"
            data-testid="input-inventory-notes"
            {...form.register("notes")}
            placeholder="ملاحظات إضافية..."
            rows={2}
          />
        </div>

        <div className="flex items-center justify-between gap-2">
          <Label htmlFor="itemIsActive">نشط</Label>
          <Switch
            id="itemIsActive"
            data-testid="switch-inventory-active"
            checked={form.watch("isActive")}
            onCheckedChange={(val) => form.setValue("isActive", val)}
          />
        </div>

        <div className="flex items-center gap-2 pt-1">
          <Button type="submit" data-testid="btn-save-inventory" disabled={!canSave || isPending}>
            {isPending && <Loader2 className="h-4 w-4 animate-spin" />}
            {isEdit ? "حفظ التعديلات" : "إضافة"}
          </Button>
          <Button type="button" variant="outline" onClick={onClose} data-testid="btn-cancel-inventory-form">
            إلغاء
          </Button>
        </div>
      </form>
    </Card>
  );
}

export default function AdminInventory() {
  const { data: inventoryData, isLoading, isError } = useQuery<InventoryItem[]>({
    queryKey: ["/api/admin/inventory"],
  });

  const [showForm, setShowForm] = useState(false);
  const [editItem, setEditItem] = useState<InventoryItem | undefined>(undefined);
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const items = useMemo(() => inventoryData ?? [], [inventoryData]);

  const filteredItems = useMemo(() => {
    if (categoryFilter === "all") return items;
    return items.filter((i) => i.category === categoryFilter);
  }, [items, categoryFilter]);

  const lowStockItems = useMemo(() => items.filter((i) => i.isActive && i.quantity <= i.minQuantity), [items]);
  const totalValue = useMemo(() => {
    return items.reduce((sum, i) => {
      if (!i.unitPrice || !i.isActive) return sum;
      return sum + i.quantity * (parseFloat(i.unitPrice) || 0);
    }, 0);
  }, [items]);

  const getCategoryLabel = (cat: string) => {
    return CATEGORIES.find((c) => c.value === cat)?.label ?? cat;
  };

  const openAdd = () => {
    setEditItem(undefined);
    setShowForm(true);
  };

  const openEdit = (item: InventoryItem) => {
    setEditItem(item);
    setShowForm(true);
  };

  const closeForm = () => {
    setShowForm(false);
    setEditItem(undefined);
  };

  return (
    <AppShell variant="admin" title="إدارة المخزون">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold" data-testid="admin-inventory-title">المخزون والأصناف</h2>
          <p className="text-sm text-muted-foreground">
            إجمالي {items.length} صنف — القيمة الإجمالية: {totalValue.toFixed(2)} ريال
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="w-[140px]" data-testid="filter-inventory-category">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">الكل</SelectItem>
              {CATEGORIES.map((c) => (
                <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button data-testid="btn-add-inventory" onClick={openAdd}>
            <Plus className="h-4 w-4" />
            إضافة صنف
          </Button>
        </div>
      </div>

      {lowStockItems.length > 0 && (
        <Card className="mt-4 p-4 border-orange-200 dark:border-orange-800 bg-orange-50 dark:bg-orange-950/30">
          <div className="flex items-center gap-2 text-orange-700 dark:text-orange-400">
            <AlertTriangle className="h-5 w-5" />
            <span className="font-semibold text-sm">تنبيه: {lowStockItems.length} صنف وصل للحد الأدنى</span>
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            {lowStockItems.map((i) => (
              <Badge key={i.id} variant="outline" className="text-orange-700 dark:text-orange-400 border-orange-300 dark:border-orange-700">
                {i.name} ({i.quantity} {i.unit})
              </Badge>
            ))}
          </div>
        </Card>
      )}

      {showForm && (
        <div className="mt-4">
          <InventoryForm item={editItem} onClose={closeForm} />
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

        {!isLoading && !isError && filteredItems.length === 0 && (
          <Card className="p-8 text-center">
            <Package className="h-8 w-8 mx-auto text-muted-foreground/50" />
            <p className="mt-2 text-sm text-muted-foreground">لا توجد أصناف</p>
          </Card>
        )}

        {filteredItems.map((item) => {
          const isLowStock = item.isActive && item.quantity <= item.minQuantity;
          return (
            <Card
              key={item.id}
              className={`flex items-center justify-between gap-3 p-4 ${isLowStock ? "ring-1 ring-orange-300 dark:ring-orange-700" : ""}`}
              data-testid={`card-inventory-${item.id}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={`grid h-10 w-10 shrink-0 place-items-center rounded-xl ring-1 ring-border ${isLowStock ? "bg-orange-100 dark:bg-orange-900/30" : "bg-secondary"}`}>
                  <Package className={`h-5 w-5 ${isLowStock ? "text-orange-600 dark:text-orange-400" : "text-foreground/70"}`} />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm truncate" data-testid={`text-inventory-name-${item.id}`}>
                      {item.name}
                    </span>
                    <Badge
                      variant={item.isActive ? "default" : "secondary"}
                      data-testid={`badge-inventory-status-${item.id}`}
                    >
                      {item.isActive ? "نشط" : "غير نشط"}
                    </Badge>
                    {isLowStock && (
                      <Badge variant="outline" className="text-orange-600 dark:text-orange-400 border-orange-300">
                        مخزون منخفض
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 flex-wrap">
                    <span>{getCategoryLabel(item.category)}</span>
                    <span>·</span>
                    <span data-testid={`text-inventory-qty-${item.id}`}>
                      الكمية: {item.quantity} {item.unit}
                    </span>
                    {item.sku && (
                      <>
                        <span>·</span>
                        <span dir="ltr">{item.sku}</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-muted-foreground mt-0.5 flex-wrap">
                    {item.unitPrice && (
                      <span>السعر: {item.unitPrice} ريال/{item.unit}</span>
                    )}
                    {item.location && (
                      <>
                        {item.unitPrice && <span>·</span>}
                        <span>{item.location}</span>
                      </>
                    )}
                  </div>
                </div>
              </div>

              <Button
                size="icon"
                variant="ghost"
                onClick={() => openEdit(item)}
                data-testid={`btn-edit-inventory-${item.id}`}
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
