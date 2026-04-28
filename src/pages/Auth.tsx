import { useEffect, useRef, useState } from "react";
import { useNavigate, Link } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { useToast } from "@/hooks/use-toast";
import { TrendingUp, Loader2, AlertCircle, CheckCircle2 } from "lucide-react";
import { FcGoogle } from "react-icons/fc";
import { z } from "zod";

const authSchema = z.object({
  email: z.string().email("Invalid email address"),
  password: z.string().min(6, "Password must be at least 6 characters"),
  fullName: z.string().min(2, "Name must be at least 2 characters").optional(),
});

const Auth = () => {
  const [isLogin, setIsLogin] = useState(true);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [fullName, setFullName] = useState("");
  const [loading, setLoading] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [readyTimeout, setReadyTimeout] = useState(false);
  const [statusMsg, setStatusMsg] = useState<string>("");
  const [errorMsg, setErrorMsg] = useState<string>("");
  const [debugLogs, setDebugLogs] = useState<string[]>([]);
  const [showDebug, setShowDebug] = useState(false);
  const navigate = useNavigate();
  const { toast } = useToast();
  const startedAt = useRef<number>(Date.now());

  const log = (msg: string) => {
    const t = Date.now() - startedAt.current;
    const line = `[${t}ms] ${msg}`;
    // eslint-disable-next-line no-console
    console.log("[auth]", line);
    setDebugLogs((prev) => [...prev.slice(-40), line]);
  };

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
      });

      if (!validation.success) {
        const msg = validation.error.errors[0].message;
        setErrorMsg(msg);
        setStatusMsg("");
        toast({ title: "Validation Error", description: msg, variant: "destructive" });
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
      const msg = error?.message || "An error occurred";
      log(`error: ${msg}`);
      setErrorMsg(msg);
      setStatusMsg("");
      toast({ title: "Error", description: msg, variant: "destructive" });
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
      const { error } = await supabase.auth.signInWithOAuth({
        provider: 'google',
        options: {
          redirectTo: `${window.location.origin}/dashboard`,
        },
      });

      if (error) throw error;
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
    <div className="min-h-screen gradient-dark flex items-center justify-center p-4">
      <div className="absolute top-6 left-6">
        <Link to="/" className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-primary/20 border-2 border-primary glow-effect flex items-center justify-center">
            <TrendingUp className="text-primary w-6 h-6" />
          </div>
          <span className="text-2xl font-bold text-primary">Future 2.0</span>
        </Link>
      </div>

      <Card className="w-full max-w-md bg-card border-border">
        <CardHeader className="text-center">
          <CardTitle className="text-3xl">{isLogin ? "Welcome Back" : "Create Account"}</CardTitle>
          <CardDescription>
            {isLogin ? "Sign in to access your dashboard" : "Join Future 2.0 today"}
          </CardDescription>
        </CardHeader>
        <CardContent>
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
                  className="bg-background border-border"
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
                className="bg-background border-border"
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
                className="bg-background border-border"
              />
            </div>

            <Button
              type="submit"
              className="w-full bg-primary hover:bg-primary/90 text-primary-foreground"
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
              <span className="bg-card px-2 text-muted-foreground">Or continue with</span>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            className="w-full bg-background border-border hover:bg-background/80"
            onClick={handleGoogleLogin}
            disabled={loading || !authReady}
            aria-busy={loading}
          >
            <FcGoogle className="w-5 h-5 mr-2" />
            Google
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
        </CardContent>
      </Card>
    </div>
  );
};

export default Auth;
