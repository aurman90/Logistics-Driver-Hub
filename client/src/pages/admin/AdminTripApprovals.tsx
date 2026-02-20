import { useState } from "react";
import { useQuery, useMutation } from "@tanstack/react-query";
import { AppShell } from "@/components/AppShell";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { apiRequest, queryClient } from "@/lib/queryClient";
import { Check, X, MapPin, FileText, User, Truck, Weight, Calendar, Loader2, Download } from "lucide-react";
import { formatDistanceToNow } from "date-fns";
import { exportToExcel, exportToCSV } from "@/lib/export-utils";

type TripStatus = "pending" | "approved" | "rejected";

type Trip = {
  id: number;
  invoiceNumber: string;
  origin: string;
  destination: string;
  fareAmount: number;
  weightTons: number;
  purchaseOrder: string;
  status: TripStatus;
  driverName: string;
  createdAt: string;
};

const STATUS_FILTERS = [
  { value: "", label: "الكل" },
  { value: "pending", label: "قيد المراجعة" },
  { value: "approved", label: "مقبول" },
  { value: "rejected", label: "مرفوض" },
] as const;

const STATUS_CONFIG: Record<TripStatus, { label: string; className: string }> = {
  pending: {
    label: "قيد المراجعة",
    className: "bg-amber-500/15 text-amber-700 dark:text-amber-400 ring-1 ring-amber-500/20",
  },
  approved: {
    label: "مقبول",
    className: "bg-green-500/15 text-green-700 dark:text-green-400 ring-1 ring-green-500/20",
  },
  rejected: {
    label: "مرفوض",
    className: "bg-red-500/15 text-red-700 dark:text-red-400 ring-1 ring-red-500/20",
  },
};

export default function AdminTripApprovals() {
  const [statusFilter, setStatusFilter] = useState("");
  const { toast } = useToast();

  const queryKey = ["/api/admin/trips", { status: statusFilter }] as const;

  const { data: trips, isLoading, isError } = useQuery<Trip[]>({
    queryKey,
    queryFn: async () => {
      const url = statusFilter
        ? `/api/admin/trips?status=${statusFilter}`
        : "/api/admin/trips";
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error(`${res.status}: ${await res.text()}`);
      return res.json();
    },
  });

  const approveMutation = useMutation({
    mutationFn: (tripId: number) =>
      apiRequest("PATCH", `/api/admin/trips/${tripId}/status`, { status: "approved" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/trips"] });
      toast({ title: "تمت الموافقة على الرحلة" });
    },
    onError: () => {
      toast({ title: "حدث خطأ أثناء الموافقة", variant: "destructive" });
    },
  });

  const rejectMutation = useMutation({
    mutationFn: (tripId: number) =>
      apiRequest("PATCH", `/api/admin/trips/${tripId}/status`, { status: "rejected" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["/api/admin/trips"] });
      toast({ title: "تم رفض الرحلة" });
    },
    onError: () => {
      toast({ title: "حدث خطأ أثناء الرفض", variant: "destructive" });
    },
  });

  return (
    <AppShell variant="admin" title="الموافقات على الرحلات">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-2" data-testid="trip-status-filters">
          {STATUS_FILTERS.map((filter) => (
            <Button
              key={filter.value}
              variant={statusFilter === filter.value ? "default" : "outline"}
              className="toggle-elevate"
              onClick={() => setStatusFilter(filter.value)}
              data-testid={`filter-${filter.value || "all"}`}
            >
              {filter.label}
            </Button>
          ))}
        </div>
        {(trips ?? []).length > 0 && (
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              className="rounded-2xl"
              onClick={() => {
                const rows = (trips ?? []).map((t) => ({
                  invoiceNumber: t.invoiceNumber,
                  driverName: t.driverName,
                  origin: t.origin,
                  destination: t.destination,
                  fareAmount: t.fareAmount,
                  weightTons: t.weightTons ?? "",
                  status: STATUS_CONFIG[t.status]?.label ?? t.status,
                  createdAt: new Date(t.createdAt).toLocaleDateString("ar-SA"),
                }));
                exportToExcel(
                  rows,
                  [
                    { key: "invoiceNumber", label: "رقم الفاتورة" },
                    { key: "driverName", label: "السائق" },
                    { key: "origin", label: "من" },
                    { key: "destination", label: "إلى" },
                    { key: "fareAmount", label: "الأجرة" },
                    { key: "weightTons", label: "الوزن (طن)" },
                    { key: "status", label: "الحالة" },
                    { key: "createdAt", label: "التاريخ" },
                  ],
                  `homais-trips-${new Date().toISOString().slice(0, 10)}`,
                  "الرحلات",
                );
              }}
              data-testid="button-export-trips-excel"
            >
              <Download className="h-4 w-4" />
              تصدير Excel
            </Button>
            <Button
              variant="outline"
              className="rounded-2xl"
              onClick={() => {
                const rows = (trips ?? []).map((t) => ({
                  invoiceNumber: t.invoiceNumber,
                  driverName: t.driverName,
                  origin: t.origin,
                  destination: t.destination,
                  fareAmount: t.fareAmount,
                  weightTons: t.weightTons ?? "",
                  status: STATUS_CONFIG[t.status]?.label ?? t.status,
                  createdAt: new Date(t.createdAt).toLocaleDateString("ar-SA"),
                }));
                exportToCSV(
                  rows,
                  [
                    { key: "invoiceNumber", label: "رقم الفاتورة" },
                    { key: "driverName", label: "السائق" },
                    { key: "origin", label: "من" },
                    { key: "destination", label: "إلى" },
                    { key: "fareAmount", label: "الأجرة" },
                    { key: "weightTons", label: "الوزن (طن)" },
                    { key: "status", label: "الحالة" },
                    { key: "createdAt", label: "التاريخ" },
                  ],
                  `homais-trips-${new Date().toISOString().slice(0, 10)}`,
                );
              }}
              data-testid="button-export-trips-csv"
            >
              <Download className="h-4 w-4" />
              تصدير CSV
            </Button>
          </div>
        )}
      </div>

      <div className="mt-4 space-y-3" data-testid="trips-list">
        {isLoading && (
          <Card className="p-8 text-center" data-testid="trips-loading">
            <Loader2 className="h-6 w-6 animate-spin mx-auto text-muted-foreground" />
            <p className="mt-2 text-sm text-muted-foreground">جارٍ التحميل...</p>
          </Card>
        )}

        {isError && (
          <Card className="p-8 text-center" data-testid="trips-error">
            <p className="text-sm text-destructive">حدث خطأ في تحميل الرحلات</p>
          </Card>
        )}

        {!isLoading && !isError && (trips ?? []).length === 0 && (
          <Card className="p-8 text-center" data-testid="trips-empty">
            <Truck className="h-8 w-8 mx-auto text-muted-foreground/50" />
            <p className="mt-2 text-sm text-muted-foreground">لا توجد رحلات</p>
          </Card>
        )}

        {(trips ?? []).map((trip) => {
          const statusCfg = STATUS_CONFIG[trip.status];
          const isPending = trip.status === "pending";
          const isMutating =
            (approveMutation.isPending && approveMutation.variables === trip.id) ||
            (rejectMutation.isPending && rejectMutation.variables === trip.id);

          return (
            <Card
              key={trip.id}
              className="p-4 space-y-3"
              data-testid={`card-trip-${trip.id}`}
            >
              <div className="flex items-start justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2 min-w-0 flex-wrap">
                  <div className="flex items-center gap-1.5 text-sm font-semibold">
                    <FileText className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span data-testid={`text-invoice-${trip.id}`}>
                      الفاتورة: {trip.invoiceNumber}
                    </span>
                  </div>
                  <Badge className={statusCfg.className} data-testid={`badge-status-${trip.id}`}>
                    {statusCfg.label}
                  </Badge>
                </div>
                <div className="text-xs text-muted-foreground ltr-numbers flex items-center gap-1" data-testid={`text-date-${trip.id}`}>
                  <Calendar className="h-3.5 w-3.5" />
                  {formatDistanceToNow(new Date(trip.createdAt), { addSuffix: true })}
                </div>
              </div>

              <div className="grid gap-2 sm:grid-cols-2">
                <div className="flex items-center gap-1.5 text-sm">
                  <User className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="text-muted-foreground">السائق:</span>
                  <span className="font-medium" data-testid={`text-driver-${trip.id}`}>
                    {trip.driverName}
                  </span>
                </div>
                <div className="flex items-center gap-1.5 text-sm">
                  <MapPin className="h-4 w-4 text-muted-foreground shrink-0" />
                  <span className="text-muted-foreground">من / إلى:</span>
                  <span className="font-medium" data-testid={`text-route-${trip.id}`}>
                    {trip.origin} → {trip.destination}
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-4 flex-wrap text-sm">
                <div className="flex items-center gap-1.5">
                  <span className="text-muted-foreground">الأجرة:</span>
                  <span className="font-semibold ltr-numbers" data-testid={`text-fare-${trip.id}`}>
                    {trip.fareAmount}
                  </span>
                </div>
                {trip.weightTons != null && (
                  <div className="flex items-center gap-1.5">
                    <Weight className="h-4 w-4 text-muted-foreground shrink-0" />
                    <span className="text-muted-foreground">الوزن:</span>
                    <span className="font-medium ltr-numbers" data-testid={`text-weight-${trip.id}`}>
                      {trip.weightTons} طن
                    </span>
                  </div>
                )}
              </div>

              {isPending && (
                <div className="flex items-center gap-2 pt-1" data-testid={`actions-${trip.id}`}>
                  <Button
                    data-testid={`btn-approve-${trip.id}`}
                    disabled={isMutating}
                    onClick={() => approveMutation.mutate(trip.id)}
                  >
                    {approveMutation.isPending && approveMutation.variables === trip.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Check className="h-4 w-4" />
                    )}
                    قبول
                  </Button>
                  <Button
                    variant="destructive"
                    data-testid={`btn-reject-${trip.id}`}
                    disabled={isMutating}
                    onClick={() => rejectMutation.mutate(trip.id)}
                  >
                    {rejectMutation.isPending && rejectMutation.variables === trip.id ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <X className="h-4 w-4" />
                    )}
                    رفض
                  </Button>
                </div>
              )}
            </Card>
          );
        })}
      </div>
    </AppShell>
  );
}
