import { useState, type FormEvent } from "react";
import { Link } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import { bootstrapInitialDeveloper } from "@/server/bootstrap-developer";

export function AuthPage() {
  const {
    signIn,
    signUp,
    user,
    profile,
    session,
    refreshProfile,
    signOut,
    error: authError,
  } = useAuth();
  const bootstrap = useServerFn(bootstrapInitialDeveloper);
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email")).trim();
    const password = String(form.get("password"));
    try {
      if (mode === "login") {
        await signIn(email, password);
        setMessage("Signed in. Loading your account…");
      } else {
        await signUp({
          name: String(form.get("name")).trim(),
          email,
          password,
          role: String(form.get("role")) === "landlord" ? "landlord" : "tenant",
        });
        setMessage("Account created. Check your email to verify your address before signing in.");
      }
    } catch (submitError) {
      setError(
        submitError instanceof Error ? submitError.message : "Could not complete the request.",
      );
    } finally {
      setBusy(false);
    }
  }

  async function runBootstrap() {
    if (!session?.access_token) {
      setError("Sign in again before running developer bootstrap.");
      return;
    }
    setBusy(true);
    setError(null);
    try {
      await bootstrap({ data: { accessToken: session.access_token } });
      await refreshProfile();
      toast.success("Initial developer account is ready.");
    } catch (bootstrapError) {
      setError(
        bootstrapError instanceof Error ? bootstrapError.message : "Developer bootstrap failed.",
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="auth-page">
      <section className="auth-card">
        <Link to="/" className="auth-brand">
          nyumba<span>.</span>
        </Link>
        <p className="eyebrow">RENTAL MANAGEMENT</p>
        <h1>
          {user ? "Your Nyumba account" : mode === "login" ? "Welcome back" : "Create your account"}
        </h1>
        {authError && (
          <p className="auth-error" role="alert">
            {authError}
          </p>
        )}
        {user ? (
          <div className="auth-status">
            <p>
              Signed in as <strong>{user.email}</strong>.
            </p>
            {profile && (
              <p>
                Account type: <strong>{profile.role}</strong>
                {profile.role === "landlord" ? ` · ${profile.landlord_status}` : ""}
              </p>
            )}
            {user.email?.toLowerCase() === "mubarakluutu20@gmail.com" &&
              profile?.role !== "developer" && (
                <button
                  className="btn btn-primary auth-submit"
                  disabled={busy}
                  onClick={() => void runBootstrap()}
                >
                  {busy ? "Verifying…" : "Bootstrap initial developer"}
                </button>
              )}
            <button
              className="auth-link-button"
              disabled={busy}
              onClick={() =>
                void signOut().catch((signOutError: unknown) =>
                  setError(
                    signOutError instanceof Error ? signOutError.message : "Could not sign out.",
                  ),
                )
              }
            >
              Sign out
            </button>
          </div>
        ) : (
          <>
            <p className="auth-description">
              {mode === "login"
                ? "Sign in to securely access your rental account."
                : "Choose tenant or landlord. Landlord accounts require developer approval."}
            </p>
            <form className="auth-form" onSubmit={(event) => void submit(event)}>
              {mode === "signup" && (
                <>
                  <label>
                    Full name
                    <input name="name" autoComplete="name" required />
                  </label>
                  <label>
                    Account type
                    <select name="role" defaultValue="tenant">
                      <option value="tenant">Tenant</option>
                      <option value="landlord">Landlord — approval required</option>
                    </select>
                  </label>
                </>
              )}
              <label>
                Email address
                <input name="email" type="email" autoComplete="email" required />
              </label>
              <label>
                Password
                <input
                  name="password"
                  type="password"
                  minLength={8}
                  autoComplete={mode === "login" ? "current-password" : "new-password"}
                  required
                />
              </label>
              {error && (
                <p className="auth-error" role="alert">
                  {error}
                </p>
              )}
              {message && (
                <p className="auth-message" role="status">
                  {message}
                </p>
              )}
              <button className="btn btn-primary auth-submit" disabled={busy} type="submit">
                {busy ? "Please wait…" : mode === "login" ? "Sign in" : "Create account"}
              </button>
            </form>
            <button
              className="auth-link-button"
              onClick={() => {
                setMode(mode === "login" ? "signup" : "login");
                setError(null);
                setMessage(null);
              }}
            >
              {mode === "login"
                ? "New to Nyumba? Create an account"
                : "Already have an account? Sign in"}
            </button>
          </>
        )}
      </section>
    </main>
  );
}
