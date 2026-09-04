import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Suspense, lazy, useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Session } from "@supabase/supabase-js";
import { ProtectedAdminRoute } from "@/components/ProtectedAdminRoute";
import BrandLoader from "@/components/bloom/BrandLoader";
import PageTransition from "@/components/bloom/PageTransition";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
const Wallet = lazy(() => import("./pages/Wallet"));
const Markets = lazy(() => import("./pages/Markets"));
const AssetDetail = lazy(() => import("./pages/AssetDetail"));
const Trade = lazy(() => import("./pages/Trade"));
const Swap = lazy(() => import("./pages/Swap"));
const Send = lazy(() => import("./pages/Send"));
const Receive = lazy(() => import("./pages/Receive"));
const History = lazy(() => import("./pages/History"));
const Activity = lazy(() => import("./pages/Activity"));
const Alerts = lazy(() => import("./pages/Alerts"));
const Orders = lazy(() => import("./pages/Orders"));
const Earn = lazy(() => import("./pages/Earn"));
const Invest = lazy(() => import("./pages/Invest"));
const Referrals = lazy(() => import("./pages/Referrals"));
const Profile = lazy(() => import("./pages/Profile"));
const Security = lazy(() => import("./pages/Security"));
const KYC = lazy(() => import("./pages/KYC"));
const AdminPanel = lazy(() => import("./pages/AdminPanel"));
const Deposits = lazy(() => import("./pages/Deposits"));
const Withdrawals = lazy(() => import("./pages/Withdrawals"));
const Transfer = lazy(() => import("./pages/Transfer"));
const NotFound = lazy(() => import("./pages/NotFound"));

const queryClient = new QueryClient();

const App = () => {
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // IMPORTANT: subscribe FIRST to avoid missing the initial auth event
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session);
      setLoading(false);
    });

    // Then fetch the existing session (restores from storage)
    supabase.auth.getSession().then(({ data: { session } }) => {
      setSession(session);
      setLoading(false);
    });

    return () => subscription.unsubscribe();
  }, []);

  if (loading) {
    return <BrandLoader />;
  }

  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <PageTransition>
          <Suspense fallback={<BrandLoader label="Loading" />}>
          <Routes>
            <Route path="/" element={<Index />} />
            <Route path="/auth" element={session ? <Navigate to="/wallet" /> : <Auth />} />
            <Route path="/wallet" element={session ? <Wallet /> : <Navigate to="/auth" />} />
            <Route path="/dashboard" element={<Navigate to="/wallet" />} />
            <Route path="/markets" element={session ? <Markets /> : <Navigate to="/auth" />} />
            <Route path="/asset/:symbol" element={session ? <AssetDetail /> : <Navigate to="/auth" />} />
            <Route path="/trade" element={session ? <Trade /> : <Navigate to="/auth" />} />
            <Route path="/trade/:pair" element={session ? <Trade /> : <Navigate to="/auth" />} />
            <Route path="/swap" element={session ? <Swap /> : <Navigate to="/auth" />} />
            <Route path="/send" element={session ? <Send /> : <Navigate to="/auth" />} />
            <Route path="/receive" element={session ? <Receive /> : <Navigate to="/auth" />} />
            <Route path="/history" element={session ? <History /> : <Navigate to="/auth" />} />
            <Route path="/activity" element={session ? <Activity /> : <Navigate to="/auth" />} />
            <Route path="/alerts" element={session ? <Alerts /> : <Navigate to="/auth" />} />
            <Route path="/orders" element={session ? <Orders /> : <Navigate to="/auth" />} />
            <Route path="/earn" element={session ? <Earn /> : <Navigate to="/auth" />} />
            <Route path="/invest" element={session ? <Invest /> : <Navigate to="/auth" />} />
            <Route path="/referrals" element={session ? <Referrals /> : <Navigate to="/auth" />} />
            <Route path="/profile" element={session ? <Profile /> : <Navigate to="/auth" />} />
            <Route path="/security" element={session ? <Security /> : <Navigate to="/auth" />} />
            <Route path="/kyc" element={session ? <KYC /> : <Navigate to="/auth" />} />
            <Route path="/deposits" element={session ? <Deposits /> : <Navigate to="/auth" />} />
            <Route path="/withdrawals" element={session ? <Withdrawals /> : <Navigate to="/auth" />} />
            <Route path="/transfer" element={session ? <Transfer /> : <Navigate to="/auth" />} />
            <Route
              path="/admin"
              element={session ? (<ProtectedAdminRoute><AdminPanel /></ProtectedAdminRoute>) : (<Navigate to="/auth" />)}
            />
            <Route path="*" element={<NotFound />} />
          </Routes>
          </Suspense>
          </PageTransition>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
