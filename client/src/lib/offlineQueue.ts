const DB_NAME = "hemays_offline";
const DB_VERSION = 1;
const STORE_NAME = "pending_trips";

export interface PendingTrip {
  id: string;
  driverId: number;
  invoiceNumber: string;
  origin?: string;
  destination?: string;
  weightTons?: string;
  purchaseOrder?: string;
  fareAmount: number;
  tripDate: string;
  createdAt: string;
  synced: boolean;
}

function openDB(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        const store = db.createObjectStore(STORE_NAME, { keyPath: "id" });
        store.createIndex("synced", "synced", { unique: false });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

export async function savePendingTrip(trip: Omit<PendingTrip, "id" | "createdAt" | "synced">): Promise<PendingTrip> {
  const db = await openDB();
  const entry: PendingTrip = {
    ...trip,
    id: `offline_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
    createdAt: new Date().toISOString(),
    synced: false,
  };
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    tx.objectStore(STORE_NAME).put(entry);
    tx.oncomplete = () => resolve(entry);
    tx.onerror = () => reject(tx.error);
  });
}

export async function getPendingTrips(): Promise<PendingTrip[]> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readonly");
    const request = tx.objectStore(STORE_NAME).index("synced").getAll(IDBKeyRange.only(false));
    request.onsuccess = () => resolve(request.result ?? []);
    request.onerror = () => reject(request.error);
  });
}

export async function markTripSynced(id: string): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const getReq = store.get(id);
    getReq.onsuccess = () => {
      if (getReq.result) {
        store.put({ ...getReq.result, synced: true });
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function removeSyncedTrips(): Promise<void> {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, "readwrite");
    const store = tx.objectStore(STORE_NAME);
    const request = store.index("synced").openCursor(IDBKeyRange.only(true));
    request.onsuccess = () => {
      const cursor = request.result;
      if (cursor) {
        cursor.delete();
        cursor.continue();
      }
    };
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error);
  });
}

export async function syncPendingTrips(): Promise<{ synced: number; failed: number }> {
  const pending = await getPendingTrips();
  let synced = 0;
  let failed = 0;

  for (const trip of pending) {
    try {
      const res = await fetch("/api/driver/trips", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          driverId: trip.driverId,
          invoiceNumber: trip.invoiceNumber,
          origin: trip.origin,
          destination: trip.destination,
          weightTons: trip.weightTons,
          purchaseOrder: trip.purchaseOrder,
          fareAmount: trip.fareAmount,
          tripDate: trip.tripDate,
        }),
        credentials: "include",
      });

      if (res.ok) {
        await markTripSynced(trip.id);
        synced++;
      } else {
        failed++;
      }
    } catch {
      failed++;
    }
  }

  if (synced > 0) {
    await removeSyncedTrips();
  }

  return { synced, failed };
}

export function isOnline(): boolean {
  return navigator.onLine;
}
