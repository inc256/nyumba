import { useCallback, useEffect, useState } from "react";
import { useAuth } from "@/lib/auth-context";
import { getSupabase } from "@/lib/supabase";

type PendingLandlord = {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
};

export function DeveloperApprovals() {
  const { profile, signOut } = useAuth();
  const [accounts, setAccounts] = useState<PendingLandlord[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingOn, setActingOn] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase) throw new Error("Supabase is not configured.");
    const { data, error: queryError } = await supabase
      .from("profiles")
      .select("id,email,full_name,created_at")
      .eq("role", "landlord")
      .eq("landlord_status", "pending")
      .order("created_at");
    if (queryError) throw queryError;
    setAccounts((data ?? []) as PendingLandlord[]);
    setError(null);
  }, []);

  useEffect(() => {
    let active = true;
    void load()
      .catch((loadError: unknown) => {
        if (active)
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load landlord applications.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [load]);

  async function decide(id: string, decision: "approved" | "rejected") {
    const supabase = getSupabase();
    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }
    setActingOn(id);
    setError(null);
    try {
      const { error: decisionError } = await supabase.rpc("approve_landlord", {
        target_user: id,
        decision,
      });
      if (decisionError) {
        setError(decisionError.message);
      } else {
        await load();
      }
    } catch (decisionError) {
      setError(
        decisionError instanceof Error
          ? decisionError.message
          : "Could not update this application.",
      );
    } finally {
      setActingOn(null);
    }
  }

  async function handleSignOut() {
    try {
      await signOut();
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : "Could not sign out.");
    }
  }

  return (
    <main className="tenant-page">
      <header className="tenant-header">
        <a className="auth-brand" href="/developer">
          nyumba<span>.</span>
        </a>
        <div>
          <span>{profile?.full_name || profile?.email} · Developer</span>
          <button className="auth-link-button" onClick={() => void handleSignOut()}>
            Sign out
          </button>
        </div>
      </header>
      <section className="tenant-content">
        <p className="eyebrow">DEVELOPER CONSOLE</p>
        <h1>Landlord applications</h1>
        <p className="auth-description">
          Only a developer can approve or reject pending landlord accounts.
        </p>
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        {loading ? (
          <p>Loading applications…</p>
        ) : accounts.length === 0 ? (
          <section className="access-card">
            <h2>No pending applications</h2>
            <p>New landlord applications will appear here.</p>
          </section>
        ) : (
          <div className="approval-list">
            {accounts.map((account) => (
              <article className="panel approval-card" key={account.id}>
                <div>
                  <h2>{account.full_name || "Landlord applicant"}</h2>
                  <p>{account.email}</p>
                  <small>Applied {new Date(account.created_at).toLocaleDateString()}</small>
                </div>
                <div className="row-actions">
                  <button
                    className="btn btn-secondary"
                    disabled={actingOn !== null}
                    onClick={() => void decide(account.id, "rejected")}
                  >
                    Reject
                  </button>
                  <button
                    className="btn btn-primary"
                    disabled={actingOn !== null}
                    onClick={() => void decide(account.id, "approved")}
                  >
                    {actingOn === account.id ? "Saving…" : "Approve"}
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </section>
    </main>
  );
}
