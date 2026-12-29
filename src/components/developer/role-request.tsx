import { useCallback, useEffect, useState } from "react";
import { Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth-context";
import { getSupabase } from "@/lib/supabase";

type DeveloperRequest = {
  id: number;
  status: "pending" | "approved" | "rejected";
  created_at: string;
};

export function DeveloperRoleRequest() {
  const { profile, signOut } = useAuth();
  const [requests, setRequests] = useState<DeveloperRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    if (!profile || profile.role === "developer") {
      setRequests([]);
      setError(null);
      return;
    }
    const supabase = getSupabase();
    if (!supabase) throw new Error("Supabase is not configured.");
    const { data, error: queryError } = await supabase
      .from("developer_access_requests")
      .select("id,status,created_at")
      .eq("user_id", profile.id)
      .order("created_at", { ascending: false });
    if (queryError) throw queryError;
    setRequests((data ?? []) as DeveloperRequest[]);
    setError(null);
  }, [profile]);

  useEffect(() => {
    let active = true;
    void load()
      .catch((loadError: unknown) => {
        if (active)
          setError(
            loadError instanceof Error
              ? loadError.message
              : "Could not load your developer access requests.",
          );
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [load]);

  async function submitRequest() {
    const supabase = getSupabase();
    if (!supabase) {
      setError("Supabase is not configured.");
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      const { error: insertError } = await supabase.from("developer_access_requests").insert({});
      if (insertError) throw insertError;
      await load();
    } catch (submitError) {
      setError(
        submitError instanceof Error
          ? submitError.message
          : "Could not submit your developer access request.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSignOut() {
    try {
      await signOut();
    } catch (signOutError) {
      setError(signOutError instanceof Error ? signOutError.message : "Could not sign out.");
    }
  }

  const pendingRequest = requests.find((request) => request.status === "pending");
  const latestRequest = requests[0];

  return (
    <main className="tenant-page">
      <header className="tenant-header">
        <Link className="auth-brand" to="/">
          nyumba<span>.</span>
        </Link>
        <div>
          <span>{profile?.full_name || profile?.email}</span>
          <button className="auth-link-button" onClick={() => void handleSignOut()}>
            Sign out
          </button>
        </div>
      </header>
      <section className="tenant-content">
        <p className="eyebrow">ACCOUNT ACCESS</p>
        <h1>Developer access</h1>
        <p className="auth-description">
          A request does not change your role. An existing developer must approve it.
        </p>
        {error && (
          <p className="auth-error" role="alert">
            {error}
          </p>
        )}
        {loading ? (
          <p>Loading your request…</p>
        ) : profile?.role === "developer" ? (
          <section className="access-card">
            <h2>You already have developer access</h2>
            <p>You can review role requests or manage your own rentals.</p>
            <Link className="btn btn-primary" to="/developer">
              Open role approvals
            </Link>
          </section>
        ) : pendingRequest ? (
          <section className="access-card">
            <h2>Request pending</h2>
            <p>
              Submitted {new Date(pendingRequest.created_at).toLocaleDateString()}. A developer must
              approve or reject it.
            </p>
          </section>
        ) : latestRequest?.status === "approved" ? (
          <section className="access-card">
            <h2>Your request was approved</h2>
            <p>Sign out and back in to refresh your developer access.</p>
            <button className="btn btn-primary" onClick={() => void handleSignOut()}>
              Sign out
            </button>
          </section>
        ) : (
          <section className="access-card">
            {latestRequest?.status === "rejected" && (
              <p>Your previous request was rejected. You may submit a new request.</p>
            )}
            <button
              className="btn btn-primary"
              disabled={submitting}
              onClick={() => void submitRequest()}
            >
              {submitting ? "Submitting…" : "Request developer access"}
            </button>
          </section>
        )}
      </section>
    </main>
  );
}
