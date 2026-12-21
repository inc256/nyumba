import { createFileRoute } from "@tanstack/react-router";
import { DeveloperApprovals } from "@/components/developer/approvals";

export const Route = createFileRoute("/developer")({
  head: () => ({ meta: [{ title: "Landlord approvals | Nyumba" }] }),
  component: DeveloperApprovals,
});
