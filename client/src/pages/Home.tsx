import { useEffect } from "react";
import { useLocation } from "wouter";
import { useAuth } from "@/hooks/use-auth";
import Landing from "@/pages/Landing";
import AdminHome from "@/pages/admin/AdminHome";

export default function Home() {
  const { isAuthenticated, isLoading } = useAuth();
  const [, navigate] = useLocation();

  useEffect(() => {
    // If user is logged in, keep them in admin home; otherwise landing
    // Provide explicit driver entry on landing.
    if (!isLoading && isAuthenticated) {
      // noop: AdminHome is rendered below
    }
  }, [isLoading, isAuthenticated, navigate]);

  if (isLoading) return <Landing />;
  if (!isAuthenticated) return <Landing />;
  return <AdminHome />;
}
