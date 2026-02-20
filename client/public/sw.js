const CACHE_NAME = "homais-v2";
const DB_NAME = "hemays_offline";
const DB_VERSION = 1;
const STORE_NAME = "pending_trips";

self.addEventListener("install", (event) => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((keys) =>
      Promise.all(
        keys.filter((k) => k !== CACHE_NAME).map((k) => caches.delete(k))
      )
    )
  );
  self.clients.claim();
});

self.addEventListener("fetch", (event) => {
  const { request } = event;
  if (request.method !== "GET") return;

  const url = new URL(request.url);

  if (url.pathname.startsWith("/api/")) return;

  const isNavigationRequest =
    request.mode === "navigate" ||
    request.headers.get("accept")?.includes("text/html");

  event.respondWith(
    fetch(request)
      .then((response) => {
        if (response.ok) {
          const clone = response.clone();
          caches.open(CACHE_NAME).then((cache) => cache.put(request, clone));
        }
        return response;
      })
      .catch(() => {
        if (isNavigationRequest) {
          return caches.match("/driver") || caches.match("/driver/login") || new Response("Offline", { status: 503 });
        }
        return caches.match(request) || new Response("Offline", { status: 503 });
      })
  );
});

self.addEventListener("message", (event) => {
  if (event.data && event.data.type === "SYNC_PENDING_TRIPS") {
    event.waitUntil(syncPendingTrips().then((result) => {
      self.clients.matchAll().then((clients) => {
        clients.forEach((client) => {
          client.postMessage({ type: "SYNC_RESULT", ...result });
        });
      });
    }));
  }
});

function openDB() {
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

async function syncPendingTrips() {
  let synced = 0;
  let failed = 0;

  try {
    const db = await openDB();
    const pending = await new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, "readonly");
      const req = tx.objectStore(STORE_NAME).index("synced").getAll(IDBKeyRange.only(false));
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });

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
          const txw = db.transaction(STORE_NAME, "readwrite");
          txw.objectStore(STORE_NAME).put({ ...trip, synced: true });
          synced++;
        } else {
          failed++;
        }
      } catch {
        failed++;
      }
    }
  } catch (err) {
    console.error("[SW] Sync error:", err);
  }

  return { synced, failed };
}
