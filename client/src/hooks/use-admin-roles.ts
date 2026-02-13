import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { apiRequest } from "@/lib/queryClient";
import type { User } from "@shared/models/auth";
import type { ActivityLog } from "@shared/schema";

const USERS_KEY = "/api/admin/users";
const ACTIVITY_KEY = "/api/admin/activity-logs";
const PERMISSIONS_KEY = "/api/admin/my-permissions";

export function useMyPermissions() {
  return useQuery<{ role: string; permissions: string[] }>({
    queryKey: [PERMISSIONS_KEY],
    queryFn: async () => {
      const res = await fetch(PERMISSIONS_KEY, { credentials: "include" });
      if (!res.ok) return { role: "accountant", permissions: [] };
      return res.json();
    },
    staleTime: 1000 * 60 * 5,
  });
}

export function useAdminUsers() {
  return useQuery<User[]>({
    queryKey: [USERS_KEY],
    queryFn: async () => {
      const res = await fetch(USERS_KEY, { credentials: "include" });
      if (res.status === 401) throw new Error("401: Unauthorized");
      if (res.status === 403) throw new Error("403: Forbidden");
      if (!res.ok) throw new Error("Failed to fetch users");
      return res.json();
    },
  });
}

export function useUpdateUserRole() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ userId, role }: { userId: string; role: string }) => {
      const res = await apiRequest("PATCH", `${USERS_KEY}/${userId}/role`, { role });
      return res.json() as Promise<User>;
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: [USERS_KEY] });
    },
  });
}

export function useActivityLogs(limit = 200) {
  return useQuery<ActivityLog[]>({
    queryKey: [ACTIVITY_KEY, limit],
    queryFn: async () => {
      const res = await fetch(`${ACTIVITY_KEY}?limit=${limit}`, { credentials: "include" });
      if (res.status === 401) throw new Error("401: Unauthorized");
      if (!res.ok) throw new Error("Failed to fetch activity logs");
      return res.json();
    },
  });
}
