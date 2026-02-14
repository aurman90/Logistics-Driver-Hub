import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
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

export function useDriverSession() {
  return useQuery({
    queryKey: [api.driver.me.path],
    queryFn: async () => {
      const res = await fetch(api.driver.me.path, { credentials: "include" });
      if (res.status === 401) return null;
      if (!res.ok) throw new Error("Failed to fetch driver profile");
      return parseWithLogging(api.driver.me.responses[200], await res.json(), "driver.me.200");
    },
    staleTime: 1000 * 30,
    retry: false,
  });
}

export function useRequestOtp() {
  return useMutation({
    mutationFn: async (input: z.infer<typeof api.driver.requestOtp.input>) => {
      const validated = api.driver.requestOtp.input.parse(input);
      const res = await fetch(api.driver.requestOtp.path, {
        method: api.driver.requestOtp.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.driver.requestOtp.responses[400], await res.json(), "driver.requestOtp.400");
          throw new Error(err.message);
        }
        throw new Error("Failed to request OTP");
      }
      return parseWithLogging(api.driver.requestOtp.responses[200], await res.json(), "driver.requestOtp.200");
    },
  });
}

export function useVerifyOtp() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (input: z.infer<typeof api.driver.verifyOtp.input>) => {
      const validated = api.driver.verifyOtp.input.parse(input);
      const res = await fetch(api.driver.verifyOtp.path, {
        method: api.driver.verifyOtp.method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validated),
        credentials: "include",
      });
      if (!res.ok) {
        if (res.status === 400) {
          const err = parseWithLogging(api.driver.verifyOtp.responses[400], await res.json(), "driver.verifyOtp.400");
          throw new Error(err.message);
        }
        throw new Error("Failed to verify OTP");
      }
      return parseWithLogging(api.driver.verifyOtp.responses[200], await res.json(), "driver.verifyOtp.200");
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.driver.me.path] });
    },
  });
}

export function useDriverLogout() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async () => {
      const res = await fetch(api.driver.logout.path, {
        method: api.driver.logout.method,
        credentials: "include",
      });
      if (!res.ok) throw new Error("Failed to logout");
      return res.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: [api.driver.me.path] });
    },
  });
}
