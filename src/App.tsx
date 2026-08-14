import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Session } from "@supabase/supabase-js";
import { ProtectedAdminRoute } from "@/components/ProtectedAdminRoute";
import BrandLoader from "@/components/bloom/BrandLoader";
import PageTransition from "@/components/bloom/PageTransition";
import Index from "./pages/Index";
import Auth from "./pages/Auth";
import Wallet from "./pages/Wallet";
import Markets from "./pages/Markets";
import AssetDetail from "./pages/AssetDetail";
import Trade from "./pages/Trade";
import Swap from "./pages/Swap";
import Send from "./pages/Send";
import Receive from "./pages/Receive";
import History from "./pages/History";
import Activity from "./pages/Activity";
import Alerts from "./pages/Alerts";
import Orders from "./pages/Orders";
import Earn from "./pages/Earn";
import Invest from "./pages/Invest";
import Referrals from "./pages/Referrals";
import Profile from "./pages/Profile";
import Security from "./pages/Security";
import KYC from "./pages/KYC";
import AdminPanel from "./pages/AdminPanel";
import Deposits from "./pages/Deposits";
import Withdrawals from "./pages/Withdrawals";
import Transfer from "./pages/Transfer";
import NotFound from "./pages/NotFound";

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
          </PageTransition>
        </BrowserRouter>
      </TooltipProvider>
    </QueryClientProvider>
  );
};

export default App;
