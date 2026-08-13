import { supabase } from "@/integrations/supabase/client";

export type SignupStep =
  | "validate"
  | "auth_signup"
  | "parse_metadata"
  | "resolve_referrer"
  | "create_profile"
  | "record_referral"
  | "assign_role"
  | "seed_wallets"
  | "welcome_notification"
  | "apply_promo"
  | "unknown";

const STEP_MESSAGES: Record<string, string> = {
  create_profile:
    "We couldn't finish setting up your Bloom profile (transfer ID assignment failed). Please try again in a moment.",
  resolve_referrer: "That referral code couldn't be verified. Remove it or check the code and try again.",
  assign_role: "We couldn't finish account setup (role assignment). Please try again.",
  seed_wallets: "We couldn't create your wallets. Please try again in a moment.",
  welcome_notification: "Your account was created but the welcome step failed. Try signing in.",
  apply_promo: "Your promo code couldn't be applied. Try signing up without it, then contact support.",
};

/** Extracts `signup_step=... code=... detail=...` from a database trigger error. */
export function parseSignupError(raw: string): { step: SignupStep; code?: string; detail: string } {
  const m = raw.match(/signup_step=(\w+)\s+code=(\w+)\s+detail=([\s\S]*)/);
  if (m) return { step: m[1] as SignupStep, code: m[2], detail: m[3].trim() };
  return { step: "unknown", detail: raw };
}

/** Human-friendly message shown to the person signing up. */
export function friendlySignupMessage(step: SignupStep, detail: string): string {
  if (STEP_MESSAGES[step]) return STEP_MESSAGES[step];
  if (/already registered|already exists/i.test(detail)) return "That email is already registered. Try signing in instead.";
  if (/bloom id/i.test(detail)) return "We couldn't generate a unique transfer ID for your account. Please try again.";
  if (/Database error saving new user/i.test(detail))
    return "Account setup failed on our side. We've logged the details — please try again shortly.";
  return detail || "Something went wrong creating your account. Please try again.";
}

/** Persists the failure so admins can diagnose it, and mirrors it to the console. */
export async function logSignupFailure(params: {
  email: string;
  step: SignupStep;
  detail: string;
  code?: string;
  context?: Record<string, unknown>;
}) {
  // eslint-disable-next-line no-console
  console.error("[signup-failure]", params.step, params.code ?? "", params.detail, params.context ?? {});
  try {
    await (supabase as any).from("signup_failures").insert({
      email: params.email || null,
      step: params.step,
      error_message: params.detail,
      error_code: params.code ?? null,
      context: { ...(params.context ?? {}), user_agent: navigator.userAgent, at: new Date().toISOString() },
    });
  } catch (e) {
    // eslint-disable-next-line no-console
    console.error("[signup-failure] could not persist log", e);
  }
}

export type DbHealth = { healthy: boolean; missing: string[]; sample_bloom_id?: string | null };

/** Startup check — verifies the required DB functions exist before allowing signup. */
export async function checkDbHealth(): Promise<DbHealth> {
  try {
    const { data, error } = await (supabase as any).rpc("db_health_check");
    if (error) return { healthy: false, missing: [error.message] };
    return data as DbHealth;
  } catch (e: any) {
    return { healthy: false, missing: [e?.message || "health check unreachable"] };
  }
}
