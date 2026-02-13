import { useMutation, useQueryClient } from "@tanstack/react-query";
import { api } from "@shared/routes";
import { z } from "zod";

const DRIVER_SESSION_KEY = "hemays_driver_session";

export type DriverSession = {
  phoneNumber: string;
  verifiedAt: number;
};

function parseWithLogging<T>(schema: z.ZodSchema<T>, data: unknown, label: string): T {
  const result = schema.safeParse(data);
  if (!result.success) {
    console.error(`[Zod] ${label} validation failed:`, result.error.format());
    throw result.error;
  }
  return result.data;
}

export function getDriverSession(): DriverSession | null {
  try {
    const raw = localStorage.getItem(DRIVER_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as DriverSession;
    if (!parsed?.phoneNumber || !parsed?.verifiedAt) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function setDriverSession(session: DriverSession) {
  localStorage.setItem(DRIVER_SESSION_KEY, JSON.stringify(session));
}

export function clearDriverSession() {
  localStorage.removeItem(DRIVER_SESSION_KEY);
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
    onSuccess: (_data, variables) => {
      setDriverSession({ phoneNumber: variables.phoneNumber, verifiedAt: Date.now() });
      queryClient.invalidateQueries({ queryKey: [api.driver.me.path] });
    },
  });
}
