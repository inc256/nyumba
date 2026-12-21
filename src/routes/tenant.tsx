import { createFileRoute } from "@tanstack/react-router";
import { TenantDashboard } from "@/components/tenant/dashboard";

export const Route = createFileRoute("/tenant")({
  head: () => ({ meta: [{ title: "Tenant dashboard | Nyumba" }] }),
  component: TenantDashboard,
});
