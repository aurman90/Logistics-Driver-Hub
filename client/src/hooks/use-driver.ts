import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, buildUrl } from "@shared/routes";
import { z } from "zod";

function parseWithLogging<T>(schema: z.ZodSchema<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

export function useDriverMe() {
  return useQuery({
    queryKey: [api.driver.me.path],
    queryFn: async () => {
      const res = await fetch(api.driver.me.path, { credentials: "include" });
      if (res.status === 401) return null;
      if (!res.ok) throw new Error("Failed to fetch driver profile");
      return parseWithLogging(api.driver.me.responses[200], await res.json(), "driver.me.200");
    },
    staleTime: 1000 * 30,
  });
}

export function useDriverTrips(params?: z.infer<typeof api.driver.trips.listMine.input>) {
  const queryKey = [api.driver.trips.listMine.path, params ?? {}] as const;
  return useQuery({
    queryKey,
    queryFn: async () => {
      const sp = new URLSearchParams();
      if (params?.limit != null) sp.set("limit", String(params.limit));
      if (params?.cursor != null) sp.set("cursor", String(params.cursor));
      const url = sp.toString()
        ? `${api.driver.trips.listMine.path}?${sp.toString()}`
        : api.driver.trips.listMine.path;

      const res = await fetch(url, { credentials: "include" });
      if (res.status === 401) throw new Error("401: Unauthorized");
      if (!res.ok) throw new Error("Failed to fetch trips");
      return parseWithLogging(api.driver.trips.listMine.responses[200], await res.json(), "driver.trips.listMine.200");
    },
  });
}

export function useCreateDriverTrip() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: z.infer<typeof api.driver.trips.create.input>) => {
      const validated = api.driver.trips.create.input.parse(input);
      const res = await fetch(api.driver.trips.create.path, {
        method: api.driver.trips.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.driver.trips.create.responses[400], await res.json(), "driver.trips.create.400");
          throw new Error(err.message);
        }
        if (res.status === 401) {
          const err = parseWithLogging(api.driver.trips.create.responses[401], await res.json(), "driver.trips.create.401");
          throw new Error(err.message);
        }
        throw new Error("Failed to create trip");
      }

      return parseWithLogging(api.driver.trips.create.responses[201], await res.json(), "driver.trips.create.201");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.driver.trips.listMine.path] });
      queryClient.invalidateQueries({ queryKey: [api.driver.trips.earningsSummary.path] });
      queryClient.invalidateQueries({ queryKey: [api.driver.notifications.unreadCount.path] });
      queryClient.invalidateQueries({ queryKey: [api.driver.notifications.listMine.path] });
      queryClient.invalidateQueries({ queryKey: [api.admin.messageLogs.list.path] });
      queryClient.invalidateQueries({ queryKey: [api.admin.notifications.list.path] });
    },
  });
}

export function useEarningsSummary(params?: z.infer<typeof api.driver.trips.earningsSummary.input>) {
  const queryKey = [api.driver.trips.earningsSummary.path, params ?? {}] as const;
  return useQuery({
    queryKey,
    queryFn: async () => {
      const sp = new URLSearchParams();
      if (params?.fromDate) sp.set("fromDate", params.fromDate);
      if (params?.toDate) sp.set("toDate", params.toDate);
      const url = sp.toString()
        ? `${api.driver.trips.earningsSummary.path}?${sp.toString()}`
        : api.driver.trips.earningsSummary.path;

      const res = await fetch(url, { credentials: "include" });
      if (res.status === 401) throw new Error("401: Unauthorized");
      if (!res.ok) throw new Error("Failed to fetch earnings");
      return parseWithLogging(api.driver.trips.earningsSummary.responses[200], await res.json(), "driver.earnings.200");
    },
  });
}

export function useDriverNotifications(params?: z.infer<typeof api.driver.notifications.listMine.input>) {
  const queryKey = [api.driver.notifications.listMine.path, params ?? {}] as const;
  return useQuery({
    queryKey,
    queryFn: async () => {
      const sp = new URLSearchParams();
      if (params?.limit != null) sp.set("limit", String(params.limit));
      const url = sp.toString()
        ? `${api.driver.notifications.listMine.path}?${sp.toString()}`
        : api.driver.notifications.listMine.path;

      const res = await fetch(url, { credentials: "include" });
      if (res.status === 401) throw new Error("401: Unauthorized");
      if (!res.ok) throw new Error("Failed to fetch notifications");
      return parseWithLogging(api.driver.notifications.listMine.responses[200], await res.json(), "driver.notifications.listMine.200");
    },
  });
}

export function useUnreadCount() {
  return useQuery({
    queryKey: [api.driver.notifications.unreadCount.path],
    queryFn: async () => {
      const res = await fetch(api.driver.notifications.unreadCount.path, { credentials: "include" });
      if (res.status === 401) throw new Error("401: Unauthorized");
      if (!res.ok) throw new Error("Failed to fetch unread count");
      return parseWithLogging(api.driver.notifications.unreadCount.responses[200], await res.json(), "driver.notifications.unreadCount.200");
    },
    refetchInterval: 1000 * 20,
  });
}

export function useDriverFuelRecords(params?: z.infer<typeof api.driver.fuel.listMine.input>) {
  const queryKey = [api.driver.fuel.listMine.path, params ?? {}] as const;
  return useQuery({
    queryKey,
    queryFn: async () => {
      const sp = new URLSearchParams();
      if (params?.limit != null) sp.set("limit", String(params.limit));
      const url = sp.toString()
        ? `${api.driver.fuel.listMine.path}?${sp.toString()}`
        : api.driver.fuel.listMine.path;

      const res = await fetch(url, { credentials: "include" });
      if (res.status === 401) throw new Error("401: Unauthorized");
      if (!res.ok) throw new Error("Failed to fetch fuel records");
      return parseWithLogging(api.driver.fuel.listMine.responses[200], await res.json(), "driver.fuel.listMine.200");
    },
  });
}

export function useCreateFuelRecord() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: z.infer<typeof api.driver.fuel.create.input>) => {
      const validated = api.driver.fuel.create.input.parse(input);
      const res = await fetch(api.driver.fuel.create.path, {
        method: api.driver.fuel.create.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.driver.fuel.create.responses[400], await res.json(), "driver.fuel.create.400");
          throw new Error(err.message);
        }
        if (res.status === 401) {
          const err = parseWithLogging(api.driver.fuel.create.responses[401], await res.json(), "driver.fuel.create.401");
          throw new Error(err.message);
        }
        throw new Error("Failed to create fuel record");
      }

      return parseWithLogging(api.driver.fuel.create.responses[201], await res.json(), "driver.fuel.create.201");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.driver.fuel.listMine.path] });
    },
  });
}

export function useMarkNotificationRead() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (id: number) => {
      const url = buildUrl(api.driver.notifications.markRead.path, { id });
      const res = await fetch(url, { method: api.driver.notifications.markRead.method, credentials: "include" });
      if (!res.ok) {
        if (res.status === 404) {
          const err = parseWithLogging(api.driver.notifications.markRead.responses[404], await res.json(), "driver.notifications.markRead.404");
          throw new Error(err.message);
        }
        if (res.status === 401) {
          const err = parseWithLogging(api.driver.notifications.markRead.responses[401], await res.json(), "driver.notifications.markRead.401");
          throw new Error(err.message);
        }
        throw new Error("Failed to mark as read");
      }
      return parseWithLogging(api.driver.notifications.markRead.responses[200], await res.json(), "driver.notifications.markRead.200");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.driver.notifications.listMine.path] });
      queryClient.invalidateQueries({ queryKey: [api.driver.notifications.unreadCount.path] });
    },
  });
}
