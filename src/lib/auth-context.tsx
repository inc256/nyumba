import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import type { Session, User } from "@supabase/supabase-js";
import { getSupabase, getSupabaseSetupError } from "./supabase";

export type AppRole = "tenant" | "landlord" | "developer";
export type LandlordStatus = "pending" | "approved" | "rejected" | null;

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  role: AppRole;
  landlord_status: LandlordStatus;
};

type AuthContextValue = {
  loading: boolean;
  session: Session | null;
  user: User | null;
  profile: Profile | null;
  error: string | null;
  refreshProfile: () => Promise<void>;
  signUp: (values: {
    name: string;
    email: string;
    password: string;
    role: "tenant" | "landlord";
  }) => Promise<void>;
  signIn: (email: string, password: string) => Promise<void>;
  signOut: () => Promise<void>;
};

const AuthContext = createContext<AuthContextValue | null>(null);

function errorMessage(error: unknown, fallback: string) {
  if (error instanceof Error) return error.message;
  if (
    typeof error === "object" &&
    error !== null &&
    "message" in error &&
    typeof error.message === "string"
  ) {
    return error.message;
  }
  return fallback;
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const supabase = getSupabase();
  const sessionRefresh = useRef<Promise<void> | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(getSupabaseSetupError());

  const refreshExpiredSession = useCallback(async () => {
    if (!supabase) return;
    if (!sessionRefresh.current) {
      sessionRefresh.current = supabase.auth
        .refreshSession()
        .then(({ error: refreshError }) => {
          if (refreshError)
            throw new Error(`Could not refresh your session: ${refreshError.message}`);
        })
        .finally(() => {
          sessionRefresh.current = null;
        });
    }
    await sessionRefresh.current;
  }, [supabase]);

  const loadProfile = useCallback(
    async (user: User | null) => {
      if (!user || !supabase) {
        setProfile(null);
        return;
      }

      let result = await supabase
        .from("profiles")
        .select("id,email,full_name,role,landlord_status")
        .eq("id", user.id)
        .maybeSingle();

      if (result.error?.message === "JWT expired") {
        await refreshExpiredSession();
        result = await supabase
          .from("profiles")
          .select("id,email,full_name,role,landlord_status")
          .eq("id", user.id)
          .maybeSingle();
      }

      if (result.error) throw result.error;
      setProfile(result.data as Profile | null);
    },
    [refreshExpiredSession, supabase],
  );

  useEffect(() => {
    if (!supabase) {
      setLoading(false);
      return;
    }

    let active = true;
    void supabase.auth.getSession().then(async ({ data, error: sessionError }) => {
      if (!active) return;
      if (sessionError) {
        setError(sessionError.message);
        setLoading(false);
        return;
      }
      setSession(data.session);
      try {
        await loadProfile(data.session?.user ?? null);
      } catch (profileError) {
        if (active) setError(errorMessage(profileError, "Could not load your account."));
      } finally {
        if (active) setLoading(false);
      }
    });

    const { data: subscription } = supabase.auth.onAuthStateChange((event, nextSession) => {
      setSession(nextSession);
      if (event === "TOKEN_REFRESHED") return;
      setLoading(true);
      setProfile(null);
      setError(null);
      queueMicrotask(() => {
        void loadProfile(nextSession?.user ?? null)
          .catch((profileError: unknown) => {
            if (active) setError(errorMessage(profileError, "Could not load your account."));
          })
          .finally(() => {
            if (active) setLoading(false);
          });
      });
    });

    return () => {
      active = false;
      subscription.subscription.unsubscribe();
    };
  }, [loadProfile, supabase]);

  const refreshProfile = useCallback(async () => {
    try {
      await loadProfile(session?.user ?? null);
      setError(null);
    } catch (profileError) {
      const message = errorMessage(profileError, "Could not load your account.");
      setError(message);
      throw new Error(message);
    }
  }, [loadProfile, session]);

  const signUp = useCallback<AuthContextValue["signUp"]>(
    async ({ name, email, password, role }) => {
      if (!supabase) throw new Error(getSupabaseSetupError() ?? "Supabase is not configured.");
      const { error: authError } = await supabase.auth.signUp({
        email,
        password,
        options: { data: { full_name: name, requested_role: role } },
      });
      if (authError) throw authError;
    },
    [supabase],
  );

  const signIn = useCallback<AuthContextValue["signIn"]>(
    async (email, password) => {
      if (!supabase) throw new Error(getSupabaseSetupError() ?? "Supabase is not configured.");
      const { error: authError } = await supabase.auth.signInWithPassword({ email, password });
      if (authError) throw authError;
    },
    [supabase],
  );

  const signOut = useCallback(async () => {
    if (!supabase) throw new Error(getSupabaseSetupError() ?? "Supabase is not configured.");
    const { error: authError } = await supabase.auth.signOut();
    if (authError) throw authError;
  }, [supabase]);

  const value = useMemo<AuthContextValue>(
    () => ({
      loading,
      session,
      user: session?.user ?? null,
      profile,
      error,
      refreshProfile,
      signUp,
      signIn,
      signOut,
    }),
    [error, loading, profile, refreshProfile, session, signIn, signOut, signUp],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("AuthProvider is required");
  return value;
}
