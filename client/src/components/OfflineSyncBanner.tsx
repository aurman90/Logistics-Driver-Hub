import { useState, useEffect, useCallback } from "react";
import { WifiOff, Wifi, RefreshCw, CloudUpload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { getPendingTrips, syncPendingTrips, type PendingTrip } from "@/lib/offlineQueue";
import { isOnline } from "@/lib/offlineQueue";
import { useToast } from "@/hooks/use-toast";
import { useQueryClient } from "@tanstack/react-query";
import { useT } from "@/lib/i18n";

export function OfflineSyncBanner() {
  const t = useT();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [online, setOnline] = useState(isOnline());
  const [pendingCount, setPendingCount] = useState(0);
  const [syncing, setSyncing] = useState(false);

  const loadPending = useCallback(async () => {
    try {
      const pending = await getPendingTrips();
      setPendingCount(pending.length);
    } catch {
      setPendingCount(0);
    }
  }, []);

  useEffect(() => {
    loadPending();
    const onOnline = () => {
      setOnline(true);
      loadPending();
    };
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);

    const handleSyncResult = (event: MessageEvent) => {
      if (event.data?.type === "SYNC_RESULT") {
        loadPending();
        if (event.data.synced > 0) {
          queryClient.invalidateQueries({ queryKey: ["/api/driver/trips"] });
        }
      }
    };
    navigator.serviceWorker?.addEventListener("message", handleSyncResult);

    const interval = setInterval(loadPending, 10000);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
      navigator.serviceWorker?.removeEventListener("message", handleSyncResult);
      clearInterval(interval);
    };
  }, [loadPending, queryClient]);

  useEffect(() => {
    if (online && pendingCount > 0) {
      handleSync();
    }
  }, [online, pendingCount]);

  const handleSync = async () => {
    if (syncing || pendingCount === 0) return;
    setSyncing(true);
    try {
      const result = await syncPendingTrips();
      if (result.synced > 0) {
        toast({
          title: t("syncComplete"),
          description: `${result.synced} ${t("tripsSynced")}`,
        });
        queryClient.invalidateQueries({ queryKey: ["/api/driver/trips"] });
        queryClient.invalidateQueries({ queryKey: ["/api/driver/trips/earnings"] });
      }
      if (result.failed > 0) {
        toast({
          title: t("syncPartialFail"),
          description: `${result.failed} ${t("tripsSyncFailed")}`,
          variant: "destructive",
        });
      }
      await loadPending();
    } catch {
      toast({ title: t("syncFailed"), variant: "destructive" });
    } finally {
      setSyncing(false);
    }
  };

  if (online && pendingCount === 0) return null;

  return (
    <div className="space-y-2">
      {!online && (
        <div className="flex items-center gap-2 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 p-3 text-sm text-amber-800 dark:text-amber-200" data-testid="offline-status-banner">
          <WifiOff className="h-4 w-4 shrink-0" />
          <span>{t("offlineMode")}</span>
        </div>
      )}

      {pendingCount > 0 && (
        <div className="flex items-center justify-between gap-2 rounded-xl bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 p-3 text-sm text-blue-800 dark:text-blue-200" data-testid="pending-sync-banner">
          <div className="flex items-center gap-2">
            <CloudUpload className="h-4 w-4 shrink-0" />
            <span>{pendingCount} {t("pendingTrips")}</span>
          </div>
          {online && (
            <Button
              data-testid="btn-sync-trips"
              size="sm"
              variant="outline"
              onClick={handleSync}
              disabled={syncing}
              className="h-7 text-xs"
            >
              <RefreshCw className={`h-3 w-3 ${syncing ? "animate-spin" : ""}`} />
              <span className="mr-1">{syncing ? t("syncing") : t("syncNow")}</span>
            </Button>
          )}
        </div>
      )}
    </div>
  );
}

export function useOnlineStatus() {
  const [online, setOnline] = useState(isOnline());
  useEffect(() => {
    const onOnline = () => setOnline(true);
    const onOffline = () => setOnline(false);
    window.addEventListener("online", onOnline);
    window.addEventListener("offline", onOffline);
    return () => {
      window.removeEventListener("online", onOnline);
      window.removeEventListener("offline", onOffline);
    };
  }, []);
  return online;
}
