import { Link, useRouterState } from "@tanstack/react-router";
import type { ReactNode } from "react";
import { toast } from "sonner";
import { canEnterArea, canManageLandlordData } from "@/lib/access";
import { useAuth } from "@/lib/auth-context";
import { useRental } from "@/components/rental/store";
import { RentalShell } from "@/components/rental/shell";
import { AuthPage } from "./auth-page";

function AccessMessage({ title, children }: { title: string; children: React.ReactNode }) {
  const { user, profile, signOut } = useAuth();

  async function handleSignOut() {
    try {
      await signOut();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Could not sign out.");
    }
  }

  return (
    <main className="access-page">
      <section className="access-card">
        <Link to="/" className="auth-brand">
          nyumba<span>.</span>
        </Link>
        <h1>{title}</h1>
        <p>{children}</p>
        <Link className="btn btn-secondary" to="/auth">
          Account options
        </Link>
        {user && profile && profile.role !== "developer" && (
          <Link className="auth-link-button" to="/role-request">
            Request developer access
          </Link>
        )}
        {user && (
          <button className="auth-link-button" onClick={() => void handleSignOut()}>
            Sign out
          </button>
        )}
      </section>
    </main>
  );
}

export function AppRouter({ children }: { children: ReactNode }) {
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const { loading: authLoading, user, profile, error: authError } = useAuth();
  const rental = useRental();

  if (authLoading)
    return (
      <AccessMessage title="Loading your account">
        Please wait while we check your saved session.
      </AccessMessage>
    );
  if (!user) return <AuthPage />;
  if (authError) {
    return <AccessMessage title="Account could not be loaded">{authError}</AccessMessage>;
  }
  if (!profile) {
    return (
      <AccessMessage title="Account profile unavailable">
        Your account profile was not returned by Supabase. Contact the project administrator.
      </AccessMessage>
    );
  }

  if (user.email?.toLowerCase() === "mubarakluutu20@gmail.com" && profile.role !== "developer") {
    return <AuthPage />;
  }

  if (pathname === "/role-request") return children;

  if (
    !canManageLandlordData(profile.role, profile.landlord_status) &&
    profile.role === "landlord"
  ) {
    return (
      <AccessMessage
        title={
          profile.landlord_status === "rejected"
            ? "Landlord application rejected"
            : "Landlord account pending"
        }
      >
        {profile.landlord_status === "rejected"
          ? "A developer has rejected this landlord application. Landlord features remain unavailable."
          : "A developer must approve your landlord account before you can access rental features."}
      </AccessMessage>
    );
  }

  if (pathname === "/auth") {
    return (
      <AccessMessage title="Already signed in">
        Your account is active. Sign out from the account menu before switching accounts.
      </AccessMessage>
    );
  }

  if (profile.role === "developer" && pathname === "/developer") return children;

  if (canEnterArea(profile, "landlord")) {
    if (profile.role === "developer" && pathname === "/tenant") {
      return (
        <AccessMessage title="Developer area only">
          Developers can review role requests or open their own landlord workspace.{" "}
          <Link to="/developer">Open role approvals</Link>.
        </AccessMessage>
      );
    }
    if (rental.loading)
      return (
        <AccessMessage title="Loading rental data">
          Your properties and records are being loaded.
        </AccessMessage>
      );
    if (rental.error) {
      return (
        <main className="access-page">
          <section className="access-card">
            <h1>Rental data could not be loaded</h1>
            <p role="alert">{rental.error}</p>
            <button className="btn btn-primary" onClick={() => void rental.refresh()}>
              Try again
            </button>
          </section>
        </main>
      );
    }
    return <RentalShell>{children}</RentalShell>;
  }

  if (profile.role === "tenant" && canEnterArea(profile, "tenant")) {
    return pathname === "/tenant" ? (
      children
    ) : (
      <AccessMessage title="Tenant area only">
        Your tenant account cannot open landlord or developer features.{" "}
        <Link to="/tenant">Open your tenant dashboard</Link>.
      </AccessMessage>
    );
  }

  if (profile.role === "developer" && canEnterArea(profile, "developer")) {
    return (
      <AccessMessage title="Developer area only">
        Developers can review role requests or open their own landlord workspace.{" "}
        <Link to="/developer">Open role approvals</Link>.
      </AccessMessage>
    );
  }

  return (
    <AccessMessage title="Access denied">
      Your account does not have permission to view this area.
    </AccessMessage>
  );
}
