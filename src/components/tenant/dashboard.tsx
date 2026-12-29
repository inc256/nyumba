import { useState } from "react";
import { Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { money, balanceFor, paidFor } from "@/components/rental/data";
import { useRental } from "@/components/rental/store";
import { getSupabase } from "@/lib/supabase";

export function TenantDashboard() {
  const { profile, signOut } = useAuth();
  const { properties, rooms, tenants, payments, loading, error, refresh } = useRental();
  const [linking, setLinking] = useState(false);
  const [linkError, setLinkError] = useState<string | null>(null);
  const [linkMessage, setLinkMessage] = useState<string | null>(null);
  const tenant = tenants[0];
  const room = tenant ? rooms.find((item) => item.id === tenant.roomId) : undefined;
  const property = room ? properties.find((item) => item.id === room.propertyId) : undefined;

  async function linkTenancy() {
    const supabase = getSupabase();
    if (!supabase) {
      setLinkError("Supabase is not configured. Add the required VITE_SUPABASE_* values to .env.");
      return;
    }
    setLinking(true);
    setLinkError(null);
    setLinkMessage(null);
    try {
      const { error: claimError } = await supabase.rpc("claim_tenancy");
      if (claimError) {
        setLinkError(claimError.message);
      } else {
        await refresh();
        setLinkMessage("Your verified email was linked to the matching tenancy.");
      }
    } catch (claimError) {
      setLinkError(
        claimError instanceof Error ? claimError.message : "Could not link your tenancy.",
      );
    } finally {
      setLinking(false);
    }
  }

  async function handleSignOut() {
    try {
      await signOut();
    } catch (signOutError) {
      setLinkError(signOutError instanceof Error ? signOutError.message : "Could not sign out.");
    }
  }

  if (loading)
    return (
      <main className="tenant-page">
        <section className="access-card">Loading your tenancy…</section>
      </main>
    );
  if (error) {
    return (
      <main className="tenant-page">
        <section className="access-card">
          <h1>Tenant data could not be loaded</h1>
          <p role="alert">{error}</p>
          <button className="btn btn-primary" onClick={() => void refresh()}>
            Try again
          </button>
        </section>
      </main>
    );
  }

  return (
    <main className="tenant-page">
      <header className="tenant-header">
        <a className="auth-brand" href="/tenant">
          nyumba<span>.</span>
        </a>
        <div>
          <span>{profile?.full_name || profile?.email}</span>
          <Link className="auth-link-button" to="/role-request">
            Request developer access
          </Link>
          <button className="auth-link-button" onClick={() => void handleSignOut()}>
            Sign out
          </button>
        </div>
      </header>
      <section className="tenant-content">
        <p className="eyebrow">TENANT PORTAL</p>
        <h1>Your home and rent account</h1>
        {!tenant ? (
          <section className="access-card tenant-link-card">
            <h2>Link your tenancy</h2>
            <p>
              Use your verified sign-in email. We’ll link it only when it matches exactly one
              active, unlinked tenancy.
            </p>
            {linkError && (
              <p className="auth-error" role="alert">
                {linkError}
              </p>
            )}
            {linkMessage && (
              <p className="auth-message" role="status">
                {linkMessage}
              </p>
            )}
            <button
              className="btn btn-primary"
              disabled={linking}
              onClick={() => void linkTenancy()}
            >
              {linking ? "Checking verified email…" : "Find and link my tenancy"}
            </button>
          </section>
        ) : (
          <>
            <div className="tenant-summary">
              <article className="financial-card">
                <span>Outstanding balance</span>
                <strong>{money(balanceFor(tenant, payments))}</strong>
              </article>
              <article className="financial-card">
                <span>Monthly rent</span>
                <strong>{money(tenant.rent)}</strong>
              </article>
              <article className="financial-card">
                <span>Additional charges</span>
                <strong>{money(tenant.charges)}</strong>
              </article>
            </div>
            <section className="panel tenant-property">
              <div>
                <h2>{property?.name ?? "Your property"}</h2>
                <p>{property?.location ?? ""}</p>
              </div>
              <div>
                <strong>
                  {room?.building} · {room?.number}
                </strong>
                <p>Rent due {tenant.due}</p>
              </div>
              <div>
                <small>Tenancy since</small>
                <strong>{tenant.start}</strong>
              </div>
            </section>
            <section className="panel tenant-history">
              <div className="panel-heading">
                <div>
                  <h2>Payment history</h2>
                  <p>{money(paidFor(tenant.id, payments))} recorded as paid</p>
                </div>
              </div>
              {payments
                .filter((payment) => payment.tenantId === tenant.id)
                .map((payment) => (
                  <div className="history-row" key={payment.id}>
                    <div>
                      {payment.date}
                      <small>
                        {payment.method}
                        {payment.reference ? ` · ${payment.reference}` : ""}
                      </small>
                    </div>
                    <strong>{money(payment.amount)}</strong>
                    <span
                      className={`status status-${payment.status === "Paid" ? "success" : "warning"}`}
                    >
                      {payment.status}
                    </span>
                  </div>
                ))}
              {payments.length === 0 && <p>No payment records yet.</p>}
              <p className="notice">
                Payments shown here are records only. No payment gateway is connected.
              </p>
            </section>
          </>
        )}
      </section>
    </main>
  );
}
