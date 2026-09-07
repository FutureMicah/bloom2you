import { useEffect, useRef, useState, lazy, Suspense } from "react";
import Logo from "@/components/bloom/Logo";

const TokenScene = lazy(() => import("@/components/three/TokenScene"));
import { useNavigate, Link, useSearchParams } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { TrendingUp, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { z } from "zod";
import {
  checkDbHealth,
  friendlySignupMessage,
  logSignupFailure,
  parseSignupError,
  type DbHealth,
} from "@/lib/signupDiagnostics";

const authSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  fullName: z.string().min(2, "Name must be at least 2 characters").optional(),
  referralCode: z.string().trim().max(32, "Referral code is too long").optional(),
  promoCode: z.string().trim().max(32, "Promo code is too long").optional(),
});

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [referralCode, setReferralCode] = useState("");
  const [promoCode, setPromoCode] = useState("");
  const [promoInfo, setPromoInfo] = useState<{ ok: boolean; msg: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [readyTimeout, setReadyTimeout] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [debugLogs, setDebugLogs] = useState<string[]>([]);
  const [showDebug, setShowDebug] = useState(false);
  const [dbHealth, setDbHealth] = useState<DbHealth | null>(null);
  const navigate = useNavigate();
  const { toast } = useToast();
  const [searchParams] = useSearchParams();
  const startedAt = useRef<number>(Date.now());

  const log = (msg: string) => {
    const t = Date.now() - startedAt.current;
    const line = `[${t}ms] ${msg}`;
    // eslint-disable-next-line no-console
    console.log("[auth]", line);
    setDebugLogs((prev) => [...prev.slice(-40), line]);
  };

  // Prefill referral / promo codes from the URL (?ref=CODE&promo=GET500)
  useEffect(() => {
    checkDbHealth().then((h) => {
      setDbHealth(h);
      if (!h.healthy) {
        log(`db health FAILED: ${JSON.stringify(h.missing)}`);
        // eslint-disable-next-line no-console
        console.error("[db-health] required database functions missing", h.missing);
      } else {
        log("db health ok");
      }
    });
    const ref = searchParams.get("ref");
    const promo = searchParams.get("promo");
    if (ref) {
      setReferralCode(ref);
      setIsLogin(false);
    }
    if (promo) {
      setPromoCode(promo.toUpperCase());
      setIsLogin(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Live-validate the promo code against the database
  useEffect(() => {
    const code = promoCode.trim().toUpperCase();
    if (!code) {
      setPromoInfo(null);
      return;
    }
    let active = true;
    const t = window.setTimeout(async () => {
      const { data } = await supabase
        .from("promo_codes")
        .select("code, bonus_amount, min_investment, is_active, expires_at")
        .eq("code", code)
        .eq("is_active", true)
        .maybeSingle();
      if (!active) return;
      if (!data || (data.expires_at && new Date(data.expires_at) < new Date())) {
        setPromoInfo({ ok: false, msg: "Promo code not recognised" });
      } else {
        setPromoInfo({
          ok: true,
          msg: `$${Number(data.bonus_amount).toLocaleString()} bonus after you invest $${Number(data.min_investment).toLocaleString()}`,
        });
      }
    }, 350);
    return () => {
      active = false;
      clearTimeout(t);
    };
  }, [promoCode]);

  // Session readiness + redirect-when-confirmed
  useEffect(() => {
    let cancelled = false;
    log("mount: subscribing to onAuthStateChange");

    const { data: { subscription } } = supabase.auth.onAuthStateChange((event, session) => {
      log(`event=${event} session=${session ? "present" : "null"}`);
      if (cancelled) return;
      setAuthReady(true);
      if (session) {
        setStatusMsg("Signed in. Redirecting…");
        navigate("/dashboard", { replace: true });
      }
    });

    supabase.auth.getSession().then(({ data: { session } }) => {
      if (cancelled) return;
      log(`getSession resolved session=${session ? "present" : "null"}`);
      setAuthReady(true);
      if (session) {
        setStatusMsg("Signed in. Redirecting…");
        navigate("/dashboard", { replace: true });
      }
    }).catch((e) => {
      log(`getSession error: ${e?.message || e}`);
      setAuthReady(true);
      setErrorMsg("Couldn't reach the auth service. Please retry.");
    });

    // Readiness timeout fallback
    const timer = window.setTimeout(() => {
      if (cancelled) return;
      setAuthReady((ready) => {
        if (!ready) {
          log("readiness timeout fired (5s)");
          setReadyTimeout(true);
          setErrorMsg("Auth is taking longer than expected.");
        }
        return true;
      });
    }, 5000);

    return () => {
      cancelled = true;
      clearTimeout(timer);
      subscription.unsubscribe();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const retryReady = () => {
    log("user requested retry");
    setReadyTimeout(false);
    setErrorMsg("");
    setAuthReady(false);
    startedAt.current = Date.now();
    supabase.auth.getSession().then(({ data: { session } }) => {
      log(`retry getSession session=${session ? "present" : "null"}`);
      setAuthReady(true);
      if (session) navigate("/dashboard", { replace: true });
    });
  };

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading) return;
    setLoading(true);
    setErrorMsg("");
    setStatusMsg(isLogin ? "Signing you in…" : "Creating your account…");
    log(`submit: ${isLogin ? "signIn" : "signUp"} email=${email}`);

    try {
      // Validate inputs
      const validation = authSchema.safeParse({
        email,
        password,
        fullName: isLogin ? undefined : fullName,
        referralCode: isLogin ? undefined : referralCode,
        promoCode: isLogin ? undefined : promoCode,
      });

      if (!validation.success) {
        const msg = validation.error.errors[0].message;
        setErrorMsg(msg);
        setStatusMsg("");
        toast({ title: "Validation Error", description: msg, variant: "destructive" });
        setLoading(false);
        return;
      }

      if (!isLogin && dbHealth && !dbHealth.healthy) {
        const msg = "Signups are temporarily unavailable while we restore a backend service. Please try again shortly.";
        setErrorMsg(msg);
        setStatusMsg("");
        await logSignupFailure({ email, step: "validate", detail: `db unhealthy: ${dbHealth.missing?.join(", ")}` });
        toast({ title: "Signup unavailable", description: msg, variant: "destructive" });
        setLoading(false);
        return;
      }

      if (isLogin) {
        const { error } = await supabase.auth.signInWithPassword({
          email,
          password,
        });

        if (error) throw error;

        log("signIn success — waiting for SIGNED_IN event to redirect");
        setStatusMsg("Signed in. Redirecting…");
        toast({ title: "Welcome back!", description: "Successfully signed in." });
        // Route guard / auth listener will redirect once session is confirmed.
      } else {
        const { error } = await supabase.auth.signUp({
          email,
          password,
          options: {
            data: {
              full_name: fullName,
              referral_code: referralCode.trim() || null,
              promo_code: promoCode.trim().toUpperCase() || null,
            },
            emailRedirectTo: `${window.location.origin}/dashboard`,
          },
        });

        if (error) throw error;

        log("signUp success");
        setStatusMsg("Account created. You can sign in now.");
        toast({ title: "Account created!", description: "Welcome to Bloom. You can now sign in." });
        setIsLogin(true);
      }
    } catch (error: any) {
      const raw = error?.message || "An error occurred";
      if (isLogin) {
        log(`error: ${raw}`);
        setErrorMsg(raw);
        setStatusMsg("");
        toast({ title: "Error", description: raw, variant: "destructive" });
      } else {
        const { step, code, detail } = parseSignupError(raw);
        const friendly = friendlySignupMessage(step, detail);
        log(`signup failed at step=${step} code=${code ?? "-"} detail=${detail}`);
        await logSignupFailure({
          email,
          step,
          code,
          detail,
          context: { hasReferral: !!referralCode.trim(), promoCode: promoCode.trim().toUpperCase() || null },
        });
        setErrorMsg(`${friendly} (step: ${step}${code ? `, code: ${code}` : ""})`);
        setStatusMsg("");
        toast({ title: "Couldn't create your account", description: friendly, variant: "destructive" });
      }
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleLogin = async () => {
    try {
      if (loading) return;
      setLoading(true);
      setErrorMsg("");
      setStatusMsg("Redirecting to Google…");
      log("submit: google oauth");
      const result = await lovable.auth.signInWithOAuth("google", {
        redirect_uri: window.location.origin,
      });
      if (result.error) throw result.error;
      if (result.redirected) return;
      // tokens already set on supabase client — auth listener will redirect
    } catch (error: any) {
      const msg = error?.message || "Failed to sign in with Google";
      log(`google error: ${msg}`);
      setErrorMsg(msg);
      setStatusMsg("");
      toast({ title: "Error", description: msg, variant: "destructive" });
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex flex-col lg:flex-row bg-background">
      {/* Hero panel — emerald, inspired by reference */}
      <div className="relative lg:w-1/2 lg:min-h-screen overflow-hidden bg-gradient-hero text-primary-foreground flex flex-col px-5 sm:px-8 lg:px-12 pt-5 sm:pt-8 lg:pt-10 pb-8 sm:pb-10 lg:pb-12">
        <Link to="/" className="relative z-10 flex items-center gap-2">
          <Logo size={36} showWordmark={false} />
          <span className="text-lg sm:text-xl font-extrabold tracking-tight">Bloom</span>
        </Link>
        <Suspense fallback={null}>
          <TokenScene className="absolute right-[-3rem] top-16 h-56 w-56 sm:h-72 sm:w-72 opacity-80 animate-float-3d" />
        </Suspense>
        <div className="relative z-10 flex-1 flex flex-col justify-center pt-6 sm:pt-10 lg:pt-0 pb-2 lg:pb-0 max-w-md lg:max-w-lg">
          <h1 className="text-[clamp(1.6rem,7vw,3.25rem)] font-extrabold leading-[1.05] tracking-tight">
            Trade & manage crypto from anywhere
          </h1>
          <p className="mt-3 sm:mt-4 text-sm sm:text-base lg:text-lg text-primary-foreground/80 max-w-sm">
            Real markets, instant swaps, and a wallet that feels effortless.
          </p>
          <ul className="hidden sm:flex flex-wrap gap-2 mt-6">
            {["Live BTC · ETH · USDT", "0.1% trading fee", "Bank-grade security"].map((t) => (
              <li key={t} className="text-[11px] font-semibold rounded-full bg-background/15 backdrop-blur px-3 py-1.5 border border-background/20">{t}</li>
            ))}
          </ul>
        </div>
        {/* Soft orbs */}
        <div className="pointer-events-none absolute -top-24 -right-20 w-72 h-72 sm:w-80 sm:h-80 rounded-full bg-primary-foreground/10 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-32 -left-20 w-80 h-80 sm:w-96 sm:h-96 rounded-full bg-primary-glow/30 blur-3xl" />
      </div>

      {/* Form panel */}
      <div className="flex-1 flex items-start lg:items-center justify-center px-5 sm:px-8 lg:px-10 py-8 lg:py-10">
        <div className="w-full max-w-md">
          <div className="mb-6 sm:mb-8">
            <h2 className="text-2xl sm:text-3xl font-extrabold tracking-tight">{isLogin ? "Welcome back" : "Create your account"}</h2>
            <p className="mt-1.5 text-sm text-muted-foreground">
              {isLogin ? "Sign in to access your wallet & trades" : "Start trading in less than a minute"}
            </p>
          </div>
          {/* Live region for status / errors (screen-reader friendly) */}
          <div aria-live="polite" aria-atomic="true" className="sr-only">
            {statusMsg || errorMsg}
          </div>

          {!authReady && !readyTimeout && (
            <div
              role="status"
              aria-live="polite"
              className="mb-4 flex items-center gap-2 rounded-lg border border-border bg-background/40 px-3 py-2 text-sm text-muted-foreground"
            >
              <Loader2 className="h-4 w-4 animate-spin" />
              Preparing secure session…
            </div>
          )}

          {readyTimeout && (
            <div
              role="alert"
              className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm"
            >
              <AlertCircle className="h-4 w-4 mt-0.5 text-destructive" />
              <div className="flex-1">
                <p className="font-medium">Auth is taking longer than expected.</p>
                <button onClick={retryReady} className="mt-1 text-primary hover:underline">Retry</button>
              </div>
            </div>
          )}

          {errorMsg && !readyTimeout && (
            <div role="alert" className="mb-4 flex items-start gap-2 rounded-lg border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
              <AlertCircle className="h-4 w-4 mt-0.5 text-destructive" />
              <span>{errorMsg}</span>
            </div>
          )}

          {statusMsg && !errorMsg && (
            <div className="mb-4 flex items-center gap-2 rounded-lg border border-primary/30 bg-primary/10 px-3 py-2 text-sm">
              {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <CheckCircle2 className="h-4 w-4 text-primary" />}
              <span>{statusMsg}</span>
            </div>
          )}

          <form onSubmit={handleAuth} className="space-y-4">
            {!isLogin && (
              <div className="space-y-2">
                <Label htmlFor="fullName">Full Name</Label>
                <Input
                  id="fullName"
                  type="text"
                  placeholder="John Doe"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  required={!isLogin}
                  disabled={loading}
                  className="h-12 rounded-xl bg-muted/60 border-0"
                />
              </div>
            )}
            
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                disabled={loading}
                className="h-12 rounded-xl bg-muted/60 border-0"
              />
            </div>
            
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                disabled={loading}
                className="h-12 rounded-xl bg-muted/60 border-0"
              />
            </div>

            {!isLogin && (
              <div className="grid gap-4 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="referralCode">Referral code <span className="text-muted-foreground font-normal">(optional)</span></Label>
                  <Input
                    id="referralCode"
                    type="text"
                    placeholder="Friend's code or Bloom ID"
                    value={referralCode}
                    onChange={(e) => setReferralCode(e.target.value)}
                    disabled={loading}
                    maxLength={32}
                    className="h-12 rounded-xl bg-muted/60 border-0"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="promoCode">Promo code <span className="text-muted-foreground font-normal">(optional)</span></Label>
                  <Input
                    id="promoCode"
                    type="text"
                    placeholder="e.g. GET500"
                    value={promoCode}
                    onChange={(e) => setPromoCode(e.target.value.toUpperCase())}
                    disabled={loading}
                    maxLength={32}
                    className="h-12 rounded-xl bg-muted/60 border-0 uppercase tracking-widest font-semibold"
                  />
                  {promoInfo && (
                    <p className={`text-xs ${promoInfo.ok ? "text-success" : "text-destructive"}`}>
                      {promoInfo.ok ? "🎁 " : ""}{promoInfo.msg}
                    </p>
                  )}
                </div>
              </div>
            )}

            <Button
              type="submit"
              className="w-full h-12 rounded-xl bg-primary hover:bg-primary/90 text-primary-foreground font-bold"
              disabled={loading || !authReady}
              aria-busy={loading}
            >
              {loading ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 className="h-4 w-4 animate-spin" />
                  {isLogin ? "Signing in…" : "Creating account…"}
                </span>
              ) : isLogin ? "Sign In" : "Sign Up"}
            </Button>
          </form>

          <div className="relative my-6">
            <div className="absolute inset-0 flex items-center">
              <div className="w-full border-t border-border"></div>
            </div>
            <div className="relative flex justify-center text-xs uppercase">
              <span className="bg-background px-2 text-muted-foreground tracking-widest">Or sign in with</span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full h-12 rounded-xl bg-card border-border hover:bg-muted/60 font-semibold"
            onClick={handleGoogleLogin}
            disabled={loading || !authReady}
            aria-busy={loading}
          >
            <FcGoogle className="w-5 h-5 mr-2" />
            Continue with Google
          </Button>

          <div className="mt-6 text-center">
            <button
              type="button"
              onClick={() => setIsLogin(!isLogin)}
              disabled={loading}
              className="text-primary hover:underline text-sm"
            >
              {isLogin ? "Don't have an account? Sign up" : "Already have an account? Sign in"}
            </button>
          </div>

          {/* Debug panel (dev aid) */}
          <div className="mt-6 border-t border-border pt-3">
            <button
              type="button"
              onClick={() => setShowDebug((s) => !s)}
              className="text-[10px] uppercase tracking-widest text-muted-foreground hover:text-foreground"
            >
              {showDebug ? "Hide" : "Show"} auth debug
            </button>
            {showDebug && (
              <pre className="mt-2 max-h-40 overflow-auto rounded bg-background/60 p-2 text-[10px] leading-relaxed text-muted-foreground">
{debugLogs.length ? debugLogs.join("\n") : "(no events yet)"}
              </pre>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default Auth;
