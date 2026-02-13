import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { Driver } from "@shared/schema";

const DRIVERS_KEY = "/api/admin/drivers";

export function useAdminDrivers() {
  return useQuery<Driver[]>({
    queryKey: [DRIVERS_KEY],
    queryFn: async () => {
      const res = await fetch(DRIVERS_KEY, { credentials: "include" });
      if (res.status === 401) throw new Error("401: Unauthorized");
      if (!res.ok) throw new Error("Failed to fetch drivers");
      return res.json();
    },
  });
}

export function useCreateDriver() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (data: { fullName: string; phoneNumber: string; isActive?: boolean }) => {
      const res = await apiRequest("POST", DRIVERS_KEY, data);
      return res.json() as Promise<Driver>;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [DRIVERS_KEY] });
    },
  });
}

export function useUpdateDriver() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...data }: { id: number; fullName?: string; phoneNumber?: string; isActive?: boolean }) => {
      const res = await apiRequest("PATCH", `${DRIVERS_KEY}/${id}`, data);
      return res.json() as Promise<Driver>;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [DRIVERS_KEY] });
    },
  });
}
