import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { AppShell } from "@/components/AppShell";
import { MetricCard } from "@/components/MetricCard";
import { Card } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  TrendingUp,
  TrendingDown,
  Fuel,
  Truck,
  DollarSign,
  Droplets,
  Search,
  User,
  Download,
} from "lucide-react";
import { exportToExcel, exportToCSV } from "@/lib/export-utils";
import type { Driver } from "@shared/schema";

type DriverExpense = {
  driverId: number;
  driverName: string;
  totalTrips: number;
  totalEarnings: number;
  totalFuelCost: number;
  totalFuelLiters: number;
  netProfit: number;
};

type ExpenseReportData = {
  drivers: DriverExpense[];
  totals: {
    totalTrips: number;
    totalEarnings: number;
    totalFuelCost: number;
    totalFuelLiters: number;
    netProfit: number;
  };
};

export default function AdminExpenseReport() {
  const [fromDate, setFromDate] = useState("");
  const [toDate, setToDate] = useState("");
  const [driverId, setDriverId] = useState("all");

  const params = new URLSearchParams();
  if (fromDate) params.set("fromDate", fromDate);
  if (toDate) params.set("toDate", toDate);
  if (driverId && driverId !== "all") params.set("driverId", driverId);
  const queryString = params.toString();
  const url = `/api/admin/expense-report${queryString ? `?${queryString}` : ""}`;

  const { data, isLoading, isError } = useQuery<ExpenseReportData>({
    queryKey: ["/api/admin/expense-report", queryString],
    queryFn: async () => {
      const res = await fetch(url, { credentials: "include" });
      if (!res.ok) throw new Error("Failed to fetch expense report");
      return res.json();
    },
  });

  const { data: drivers } = useQuery<Driver[]>({
    queryKey: ["/api/admin/drivers"],
  });

  const totals = data?.totals;
  const driverRows = data?.drivers ?? [];

  return (
    <AppShell variant="admin" title="سجل المصروفات">
      <div className="space-y-6">
        <Card className="glass rounded-2xl p-4" data-testid="expense-filters">
          <div className="flex flex-wrap items-end gap-3">
            <div className="min-w-[140px]">
              <label className="mb-1 block text-sm text-muted-foreground" data-testid="label-from-date">
                من تاريخ
              </label>
              <Input
                type="date"
                value={fromDate}
                onChange={(e) => setFromDate(e.target.value)}
                data-testid="input-from-date"
              />
            </div>
            <div className="min-w-[140px]">
              <label className="mb-1 block text-sm text-muted-foreground" data-testid="label-to-date">
                إلى تاريخ
              </label>
              <Input
                type="date"
                value={toDate}
                onChange={(e) => setToDate(e.target.value)}
                data-testid="input-to-date"
              />
            </div>
            <div className="min-w-[180px]">
              <label className="mb-1 block text-sm text-muted-foreground" data-testid="label-driver-filter">
                السائق
              </label>
              <Select value={driverId} onValueChange={setDriverId}>
                <SelectTrigger data-testid="select-driver-filter">
                  <SelectValue placeholder="جميع السائقين" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all" data-testid="select-driver-all">جميع السائقين</SelectItem>
                  {(drivers ?? []).map((d) => (
                    <SelectItem
                      key={d.id}
                      value={String(d.id)}
                      data-testid={`select-driver-${d.id}`}
                    >
                      {d.fullName}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <Button
              variant="secondary"
              className="rounded-2xl"
              onClick={() => {
                setFromDate("");
                setToDate("");
                setDriverId("all");
              }}
              data-testid="button-reset-filters"
            >
              <Search className="h-4 w-4" />
              بحث
            </Button>
            {driverRows.length > 0 && (
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  className="rounded-2xl"
                  onClick={() => {
                    const rows = driverRows.map((dr) => ({
                      driverName: dr.driverName,
                      totalTrips: dr.totalTrips,
                      totalEarnings: dr.totalEarnings,
                      totalFuelCost: dr.totalFuelCost,
                      totalFuelLiters: dr.totalFuelLiters,
                      netProfit: dr.netProfit,
                    }));
                    exportToExcel(
                      rows,
                      [
                        { key: "driverName", label: "السائق" },
                        { key: "totalTrips", label: "عدد الرحلات" },
                        { key: "totalEarnings", label: "الإيرادات (ر.س)" },
                        { key: "totalFuelCost", label: "تكلفة الوقود (ر.س)" },
                        { key: "totalFuelLiters", label: "لترات الوقود" },
                        { key: "netProfit", label: "صافي الربح (ر.س)" },
                      ],
                      `hemays-expenses-${new Date().toISOString().slice(0, 10)}`,
                      "سجل المصروفات",
                    );
                  }}
                  data-testid="button-export-excel"
                >
                  <Download className="h-4 w-4" />
                  تصدير Excel
                </Button>
                <Button
                  variant="outline"
                  className="rounded-2xl"
                  onClick={() => {
                    const rows = driverRows.map((dr) => ({
                      driverName: dr.driverName,
                      totalTrips: dr.totalTrips,
                      totalEarnings: dr.totalEarnings,
                      totalFuelCost: dr.totalFuelCost,
                      totalFuelLiters: dr.totalFuelLiters,
                      netProfit: dr.netProfit,
                    }));
                    exportToCSV(
                      rows,
                      [
                        { key: "driverName", label: "السائق" },
                        { key: "totalTrips", label: "عدد الرحلات" },
                        { key: "totalEarnings", label: "الإيرادات (ر.س)" },
                        { key: "totalFuelCost", label: "تكلفة الوقود (ر.س)" },
                        { key: "totalFuelLiters", label: "لترات الوقود" },
                        { key: "netProfit", label: "صافي الربح (ر.س)" },
                      ],
                      `hemays-expenses-${new Date().toISOString().slice(0, 10)}`,
                    );
                  }}
                  data-testid="button-export-csv"
                >
                  <Download className="h-4 w-4" />
                  تصدير CSV
                </Button>
              </div>
            )}
          </div>
        </Card>

        {isLoading && (
          <div className="grid gap-4 md:grid-cols-5" data-testid="expense-loading">
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="h-28 rounded-2xl bg-muted animate-pulse" />
            ))}
          </div>
        )}

        {isError && (
          <div className="text-sm text-destructive text-center py-8" data-testid="expense-error">
            تعذر تحميل البيانات.
          </div>
        )}

        {totals && (
          <div className="grid gap-4 md:grid-cols-5 sm:grid-cols-2" data-testid="expense-totals">
            <MetricCard
              testId="metric-total-trips"
              title="إجمالي الرحلات"
              value={totals.totalTrips}
              icon={<Truck className="h-5 w-5 text-foreground/70" />}
              tone="neutral"
            />
            <MetricCard
              testId="metric-total-earnings"
              title="إجمالي الإيرادات"
              value={
                <span className="text-green-600 dark:text-green-400">
                  {Number(totals.totalEarnings).toLocaleString("ar-SA")} ر.س
                </span>
              }
              icon={<DollarSign className="h-5 w-5 text-green-600 dark:text-green-400" />}
              tone="primary"
            />
            <MetricCard
              testId="metric-total-fuel-cost"
              title="إجمالي تكلفة الوقود"
              value={
                <span className="text-red-600 dark:text-red-400">
                  {Number(totals.totalFuelCost).toLocaleString("ar-SA")} ر.س
                </span>
              }
              icon={<Fuel className="h-5 w-5 text-red-600 dark:text-red-400" />}
              tone="accent"
            />
            <MetricCard
              testId="metric-total-fuel-liters"
              title="إجمالي لترات الوقود"
              value={
                <span className="ltr-numbers">
                  {Number(totals.totalFuelLiters).toLocaleString("ar-SA")}
                </span>
              }
              icon={<Droplets className="h-5 w-5 text-foreground/70" />}
              tone="neutral"
            />
            <MetricCard
              testId="metric-net-profit"
              title="صافي الربح"
              value={
                <span className={totals.netProfit >= 0 ? "text-green-600 dark:text-green-400" : "text-red-600 dark:text-red-400"}>
                  {Number(totals.netProfit).toLocaleString("ar-SA")} ر.س
                </span>
              }
              icon={
                totals.netProfit >= 0
                  ? <TrendingUp className="h-5 w-5 text-green-600 dark:text-green-400" />
                  : <TrendingDown className="h-5 w-5 text-red-600 dark:text-red-400" />
              }
              tone={totals.netProfit >= 0 ? "primary" : "accent"}
            />
          </div>
        )}

        {data && (
          <div data-testid="expense-driver-breakdown">
            <h2 className="mb-3 text-lg font-semibold" data-testid="text-driver-breakdown-title">
              تفاصيل حسب السائق
            </h2>
            {driverRows.length === 0 ? (
              <Card className="glass rounded-2xl p-8 text-center" data-testid="expense-no-data">
                <div className="text-sm text-muted-foreground">لا توجد بيانات</div>
              </Card>
            ) : (
              <div className="grid gap-3">
                {driverRows.map((dr) => (
                  <Card
                    key={dr.driverId}
                    className="glass rounded-2xl p-4"
                    data-testid={`driver-row-${dr.driverId}`}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
                      <div className="flex items-center gap-2">
                        <div className="grid h-9 w-9 place-items-center rounded-xl bg-secondary ring-1 ring-border">
                          <User className="h-4 w-4 text-foreground/70" />
                        </div>
                        <span className="font-semibold" data-testid={`text-driver-name-${dr.driverId}`}>
                          {dr.driverName}
                        </span>
                      </div>
                      <Badge
                        className={
                          dr.netProfit >= 0
                            ? "bg-green-100 text-green-700 dark:bg-green-900/30 dark:text-green-400 ring-1 ring-green-200 dark:ring-green-800"
                            : "bg-red-100 text-red-700 dark:bg-red-900/30 dark:text-red-400 ring-1 ring-red-200 dark:ring-red-800"
                        }
                        data-testid={`badge-net-profit-${dr.driverId}`}
                      >
                        صافي الربح: {Number(dr.netProfit).toLocaleString("ar-SA")} ر.س
                      </Badge>
                    </div>
                    <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                      <div className="rounded-xl bg-background/60 p-3 ring-1 ring-border">
                        <div className="text-xs text-muted-foreground">إجمالي الرحلات</div>
                        <div className="mt-1 text-lg font-semibold ltr-numbers" data-testid={`text-trips-${dr.driverId}`}>
                          {dr.totalTrips}
                        </div>
                      </div>
                      <div className="rounded-xl bg-background/60 p-3 ring-1 ring-border">
                        <div className="text-xs text-muted-foreground">إجمالي الإيرادات</div>
                        <div
                          className="mt-1 text-lg font-semibold ltr-numbers text-green-600 dark:text-green-400"
                          data-testid={`text-earnings-${dr.driverId}`}
                        >
                          {Number(dr.totalEarnings).toLocaleString("ar-SA")} ر.س
                        </div>
                      </div>
                      <div className="rounded-xl bg-background/60 p-3 ring-1 ring-border">
                        <div className="text-xs text-muted-foreground">إجمالي تكلفة الوقود</div>
                        <div
                          className="mt-1 text-lg font-semibold ltr-numbers text-red-600 dark:text-red-400"
                          data-testid={`text-fuel-cost-${dr.driverId}`}
                        >
                          {Number(dr.totalFuelCost).toLocaleString("ar-SA")} ر.س
                        </div>
                      </div>
                      <div className="rounded-xl bg-background/60 p-3 ring-1 ring-border">
                        <div className="text-xs text-muted-foreground">إجمالي لترات الوقود</div>
                        <div className="mt-1 text-lg font-semibold ltr-numbers" data-testid={`text-fuel-liters-${dr.driverId}`}>
                          {Number(dr.totalFuelLiters).toLocaleString("ar-SA")}
                        </div>
                      </div>
                    </div>
                  </Card>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </AppShell>
  );
}
