import { useQuery } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { z } from "zod";

function parseWithLogging<T>(schema: z.ZodSchema<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

export function useAdminNotifications(params?: z.infer<typeof api.admin.notifications.list.input>) {
  const queryKey = [api.admin.notifications.list.path, params ?? {}] as const;
  return useQuery({
    queryKey,
    queryFn: async () => {
      const sp = new URLSearchParams();
      if (params?.limit != null) sp.set("limit", String(params.limit));
      const url = sp.toString()
        ? `${api.admin.notifications.list.path}?${sp.toString()}`
        : api.admin.notifications.list.path;

      const res = await fetch(url, { credentials: "include" });
      if (res.status === 401) throw new Error("401: Unauthorized");
      if (!res.ok) throw new Error("Failed to fetch admin notifications");
      return parseWithLogging(api.admin.notifications.list.responses[200], await res.json(), "admin.notifications.list.200");
    },
  });
}
