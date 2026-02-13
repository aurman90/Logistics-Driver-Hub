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

export function useMessageTemplates() {
  return useQuery({
    queryKey: [api.admin.messageTemplates.list.path],
    queryFn: async () => {
      const res = await fetch(api.admin.messageTemplates.list.path, { credentials: "include" });
      if (res.status === 401) throw new Error("401: Unauthorized");
      if (!res.ok) throw new Error("Failed to fetch templates");
      return parseWithLogging(api.admin.messageTemplates.list.responses[200], await res.json(), "admin.messageTemplates.list.200");
    },
  });
}

export function useUpdateMessageTemplate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ key, ...updates }: { key: string } & z.infer<typeof api.admin.messageTemplates.update.input>) => {
      const validated = api.admin.messageTemplates.update.input.parse(updates);
      const url = buildUrl(api.admin.messageTemplates.update.path, { key });
      const res = await fetch(url, {
        method: api.admin.messageTemplates.update.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });

      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.admin.messageTemplates.update.responses[400], await res.json(), "admin.messageTemplates.update.400");
          throw new Error(err.message);
        }
        if (res.status === 404) {
          const err = parseWithLogging(api.admin.messageTemplates.update.responses[404], await res.json(), "admin.messageTemplates.update.404");
          throw new Error(err.message);
        }
        if (res.status === 401) {
          const err = parseWithLogging(api.admin.messageTemplates.update.responses[401], await res.json(), "admin.messageTemplates.update.401");
          throw new Error(err.message);
        }
        throw new Error("Failed to update template");
      }

      return parseWithLogging(api.admin.messageTemplates.update.responses[200], await res.json(), "admin.messageTemplates.update.200");
    },
    onSuccess: () => queryClient.invalidateQueries({ queryKey: [api.admin.messageTemplates.list.path] }),
  });
}
