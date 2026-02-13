import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { MapPin, Receipt, Wallet } from "lucide-react";
import type { DriverTripsListResponse } from "@shared/routes";
import { format } from "date-fns";

type Trip = DriverTripsListResponse[number];

export function TripCard({ trip, testId }: { trip: Trip; testId?: string }) {
  const created = trip.createdAt ? new Date(trip.createdAt as any) : null;

  return (
    <Card className="glass rounded-2xl p-4 transition-all duration-300 hover:shadow-premium" data-testid={testId}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2">
            <div className="grid h-10 w-10 place-items-center rounded-2xl bg-gradient-to-br from-primary/16 to-accent/10 ring-1 ring-border">
              <Receipt className="h-5 w-5 text-foreground/75" />
            </div>
            <div className="min-w-0">
              <div className="text-xs text-muted-foreground">رقم الفاتورة</div>
              <div className="truncate text-base font-semibold ltr-numbers">{trip.invoiceNumber}</div>
            </div>
          </div>

          <div className="mt-3 grid grid-cols-1 gap-2 text-sm">
            <div className="flex items-center gap-2 text-muted-foreground">
              <MapPin className="h-4 w-4" />
              <span className="truncate">
                {trip.origin || "—"}{" "}
                <span className="text-foreground/40">←</span>{" "}
                {trip.destination || "—"}
              </span>
            </div>

            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2 text-muted-foreground">
                <Wallet className="h-4 w-4" />
                <span>الأجرة</span>
              </div>
              <Badge className="bg-secondary text-foreground ring-1 ring-border ltr-numbers" data-testid={`${testId}-fare`}>
                {trip.fareAmount ?? 0} SAR
              </Badge>
            </div>
          </div>
        </div>

        <div className="text-left">
          <Badge className="bg-accent/16 text-accent-foreground ring-1 ring-accent/20">
            محفوظة
          </Badge>
          <div className="mt-2 text-xs text-muted-foreground ltr-numbers">
            {created ? format(created, "yyyy-MM-dd HH:mm") : "—"}
          </div>
        </div>
      </div>
    </Card>
  );
}
