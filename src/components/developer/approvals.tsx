import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { getSupabase } from "@/lib/supabase";

type PendingLandlord = {
  id: string;
  email: string;
  full_name: string;
  created_at: string;
};

type PendingDeveloper = {
  id: number;
  user_id: string;
  email: string;
  full_name: string;
  created_at: string;
};

export function DeveloperApprovals() {
  const { profile, signOut } = useAuth();
  const [landlords, setLandlords] = useState<PendingLandlord[]>([]);
  const [developers, setDevelopers] = useState<PendingDeveloper[]>([]);
  const [loading, setLoading] = useState(true);
  const [actingOn, setActingOn] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const supabase = getSupabase();
    if (!supabase) throw new Error("Supabase is not configured.");

    const [landlordResult, requestResult] = await Promise.all([
      supabase
        .from("profiles")
        .select("id,email,full_name,created_at")
        .eq("role", "landlord")
        .eq("landlord_status", "pending")
        .order("created_at"),
      supabase
        .from("developer_access_requests")
        .select("id,user_id,created_at")
        .eq("status", "pending")
        .order("created_at"),
    ]);
    if (landlordResult.error) throw landlordResult.error;
    if (requestResult.error) throw requestResult.error;

    const requests = requestResult.data ?? [];
    let requestProfiles: { id: string; email: string; full_name: string }[] = [];
    if (requests.length > 0) {
      const { data, error: profilesError } = await supabase
        .from("profiles")
        .select("id,email,full_name")
        .in(
          "id",
          requests.map((request) => request.user_id),
        );
      if (profilesError) throw profilesError;
      requestProfiles = data ?? [];
    }

    const profilesById = new Map(
      requestProfiles.map((requestProfile) => [requestProfile.id, requestProfile]),
    );
    setLandlords((landlordResult.data ?? []) as PendingLandlord[]);
    setDevelopers(
      requests.map((request) => {
        const requestProfile = profilesById.get(request.user_id);
        return {
          ...request,
          email: requestProfile?.email ?? "",
          full_name: requestProfile?.full_name ?? "",
        };
      }),
    );
    setError(null);
  }, []);

  useEffect(() => {
    let active = true;
    void load()
      .catch((loadError: unknown) => {
        if (active)
          setError(
            loadError instanceof Error ? loadError.message : "Could not load role applications.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [load]);

  async function decide(
    kind: "landlord" | "developer",
    id: string | number,
    decision: "approved" | "rejected",
  ) {
    const supabase = getSupabase();
    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }
    const actionId = `${kind}-${id}`;
    setActingOn(actionId);
    setError(null);
    try {
      const result =
        kind === "landlord"
          ? await supabase.rpc("approve_landlord", {
              target_user: id,
              decision,
            })
          : await supabase.rpc("approve_developer_access", {
              target_request: id,
              decision,
            });
      if (result.error) {
        setError(result.error.message);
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
        <Link className="auth-brand" to="/developer">
          nyumba<span>.</span>
        </Link>
        <div>
          <Link className="auth-link-button" to="/">
            Open landlord workspace
          </Link>
          <span>{profile?.full_name || profile?.email} · Developer</span>
          <button className="auth-link-button" onClick={() => void handleSignOut()}>
            Sign out
          </button>
        </div>
      </header>
      <section className="tenant-content">
        <p className="eyebrow">DEVELOPER CONSOLE</p>
        <h1>Role approvals</h1>
        <p className="auth-description">
          Review landlord applications and developer access requests. Applicants do not gain access
          until a developer approves them.
        </p>
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        {loading ? (
          <p>Loading applications…</p>
        ) : (
          <>
            <section className="approval-section">
              <h2>Landlord applications</h2>
              {landlords.length === 0 ? (
                <section className="access-card">
                  <p>No pending landlord applications.</p>
                </section>
              ) : (
                <div className="approval-list">
                  {landlords.map((account) => (
                    <article className="panel approval-card" key={account.id}>
                      <div>
                        <h3>{account.full_name || "Landlord applicant"}</h3>
                        <p>{account.email}</p>
                        <small>Applied {new Date(account.created_at).toLocaleDateString()}</small>
                      </div>
                      <div className="row-actions">
                        <button
                          className="btn btn-secondary"
                          disabled={actingOn !== null}
                          onClick={() => void decide("landlord", account.id, "rejected")}
                        >
                          Reject
                        </button>
                        <button
                          className="btn btn-primary"
                          disabled={actingOn !== null}
                          onClick={() => void decide("landlord", account.id, "approved")}
                        >
                          {actingOn === `landlord-${account.id}` ? "Saving…" : "Approve"}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
            <section className="approval-section">
              <h2>Developer access requests</h2>
              {developers.length === 0 ? (
                <section className="access-card">
                  <p>No pending developer access requests.</p>
                </section>
              ) : (
                <div className="approval-list">
                  {developers.map((request) => (
                    <article className="panel approval-card" key={request.id}>
                      <div>
                        <h3>{request.full_name || "Developer applicant"}</h3>
                        <p>{request.email}</p>
                        <small>Requested {new Date(request.created_at).toLocaleDateString()}</small>
                      </div>
                      <div className="row-actions">
                        <button
                          className="btn btn-secondary"
                          disabled={actingOn !== null}
                          onClick={() => void decide("developer", request.id, "rejected")}
                        >
                          Reject
                        </button>
                        <button
                          className="btn btn-primary"
                          disabled={actingOn !== null}
                          onClick={() => void decide("developer", request.id, "approved")}
                        >
                          {actingOn === `developer-${request.id}` ? "Saving…" : "Approve"}
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )}
            </section>
          </>
        )}
      </section>
    </main>
  );
}
