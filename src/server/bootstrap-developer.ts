import { createServerFn } from "@tanstack/react-start";
import { createClient } from "@supabase/supabase-js";
import { z } from "zod";

export const bootstrapInitialDeveloper = createServerFn({ method: "POST" })
  .validator(z.object({ accessToken: z.string().min(20) }))
  .handler(async ({ data }) => {
    const url = import.meta.env["VITE_SUPABASE_URL"];
    const anonKey = import.meta.env["VITE_SUPABASE_ANON_KEY"];
    if (!url || !anonKey) throw new Error("Supabase is not configured on the server.");

    const supabase = createClient(url, anonKey, {
      global: { headers: { Authorization: `Bearer ${data.accessToken}` } },
      auth: { autoRefreshToken: false, persistSession: false },
    });
    const { data: userData, error: userError } = await supabase.auth.getUser(data.accessToken);
    if (userError) throw new Error(`Could not verify the signed-in user: ${userError.message}`);
    if (!userData.user?.email_confirmed_at) {
      throw new Error("Verify your email address before bootstrapping the initial developer.");
    }

    const { error } = await supabase.rpc("bootstrap_initial_developer");
    if (error) throw new Error(`Developer bootstrap failed: ${error.message}`);
    return { success: true };
  });
