import { createFileRoute } from "@tanstack/react-router";
import { DeveloperRoleRequest } from "@/components/developer/role-request";

export const Route = createFileRoute("/role-request")({
  head: () => ({ meta: [{ title: "Developer access | Nyumba" }] }),
  component: DeveloperRoleRequest,
});
