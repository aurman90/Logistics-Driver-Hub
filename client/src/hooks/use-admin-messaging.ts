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

export function useMessageLogs(params?: z.infer<typeof api.admin.messageLogs.list.input>) {
  const queryKey = [api.admin.messageLogs.list.path, params ?? {}] as const;
  return useQuery({
    queryKey,
    queryFn: async () => {
      const sp = new URLSearchParams();
      if (params?.limit != null) sp.set("limit", String(params.limit));
      const url = sp.toString()
        ? `${api.admin.messageLogs.list.path}?${sp.toString()}`
        : api.admin.messageLogs.list.path;

      const res = await fetch(url, { credentials: "include" });
      if (res.status === 401) throw new Error("401: Unauthorized");
      if (!res.ok) throw new Error("Failed to fetch message logs");
      return parseWithLogging(api.admin.messageLogs.list.responses[200], await res.json(), "admin.messageLogs.list.200");
    },
  });
}
