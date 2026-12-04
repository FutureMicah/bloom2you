import { useState } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { ArrowLeft } from "lucide-react";
import AdminUsers from "@/components/admin/AdminUsers";
import AdminDeposits from "@/components/admin/AdminDeposits";
import AdminWithdrawals from "@/components/admin/AdminWithdrawals";
import AdminInvestmentPlans from "@/components/admin/AdminInvestmentPlans";
import AdminInvestments from "@/components/admin/AdminInvestments";
import AdminPaymentGateways from "@/components/admin/AdminPaymentGateways";
import AdminPremiumPlans from "@/components/admin/AdminPremiumPlans";
import AdminPromoCodes from "@/components/admin/AdminPromoCodes";
import AdminKYC from "@/components/admin/AdminKYC";
import AdminSettings from "@/components/admin/AdminSettings";
import AdminAnalytics from "@/components/admin/AdminAnalytics";
import AdminTokens from "@/components/admin/AdminTokens";
import AdminTradingPairs from "@/components/admin/AdminTradingPairs";
import AdminLaunchpad from "@/components/admin/AdminLaunchpad";
import AdminCMS from "@/components/admin/AdminCMS";
import AdminThemeEditor from "@/components/admin/AdminThemeEditor";
import AdminReferrals from "@/components/admin/AdminReferrals";
import AdminAuditLogs from "@/components/admin/AdminAuditLogs";
import AdminLiveChat from "@/components/admin/AdminLiveChat";
import AdminAnnouncements from "@/components/admin/AdminAnnouncements";
import AdminTransfers from "@/components/admin/AdminTransfers";
import AdminFeeConfig from "@/components/admin/AdminFeeConfig";
import AdminBlacklist from "@/components/admin/AdminBlacklist";
import AdminRoleManager from "@/components/admin/AdminRoleManager";
import { useIsSuperAdmin } from "@/hooks/useIsSuperAdmin";
import { motion } from "framer-motion";

const AdminPanel = () => {
  const [activeTab, setActiveTab] = useState("analytics");
  const { isSuperAdmin } = useIsSuperAdmin();

  return (
    <div className="min-h-screen relative overflow-hidden transition-all duration-1000" 
         style={{ background: 'linear-gradient(135deg, hsl(var(--bg-0)), hsl(var(--bg-1)))' }}>
      <div className="particle-field" />
      
      <div className="container mx-auto px-4 py-8 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-8"
        >
          <Link to="/dashboard">
            <Button variant="ghost" className="mb-6 glass-panel">
              <ArrowLeft className="w-4 h-4 mr-2" />
              Back to Dashboard
            </Button>
          </Link>
          
          <h1 className="text-4xl md:text-5xl font-bold gradient-text mb-2">
            Super Admin Control Center
          </h1>
          <p className="text-muted-foreground">Complete platform management & control</p>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.1 }}
        >
          <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
            <div className="overflow-x-auto -mx-4 px-4 pb-2">
            <TabsList className="glass-panel p-2 inline-flex w-max gap-1">
              <TabsTrigger value="analytics" className="text-xs">Analytics</TabsTrigger>
              <TabsTrigger value="users" className="text-xs">Users</TabsTrigger>
              <TabsTrigger value="deposits" className="text-xs">Deposits</TabsTrigger>
              <TabsTrigger value="withdrawals" className="text-xs">Withdrawals</TabsTrigger>
              <TabsTrigger value="investments" className="text-xs">Investments</TabsTrigger>
              <TabsTrigger value="plans" className="text-xs">Plans</TabsTrigger>
              <TabsTrigger value="gateways" className="text-xs">Gateways</TabsTrigger>
              <TabsTrigger value="premium" className="text-xs">Premium</TabsTrigger>
             <TabsTrigger value="promos" className="text-xs">Promos</TabsTrigger>
              <TabsTrigger value="kyc" className="text-xs">KYC</TabsTrigger>
              <TabsTrigger value="tokens" className="text-xs">Tokens</TabsTrigger>
              <TabsTrigger value="trading" className="text-xs">Trading</TabsTrigger>
              <TabsTrigger value="launchpad" className="text-xs">Launchpad</TabsTrigger>
              <TabsTrigger value="cms" className="text-xs">CMS</TabsTrigger>
              <TabsTrigger value="theme" className="text-xs">Theme</TabsTrigger>
              <TabsTrigger value="referrals" className="text-xs">Referrals</TabsTrigger>
              <TabsTrigger value="audit" className="text-xs">Audit Logs</TabsTrigger>
              <TabsTrigger value="chat" className="text-xs">Live Chat</TabsTrigger>
              <TabsTrigger value="announcements" className="text-xs">Announcements</TabsTrigger>
              <TabsTrigger value="transfers" className="text-xs">Transfers</TabsTrigger>
              <TabsTrigger value="fees" className="text-xs">Fees</TabsTrigger>
              <TabsTrigger value="blacklist" className="text-xs">Blacklist</TabsTrigger>
              {isSuperAdmin && (
                <TabsTrigger value="roles" className="text-xs">Roles</TabsTrigger>
              )}
              <TabsTrigger value="settings" className="text-xs">Settings</TabsTrigger>
            </TabsList>
            </div>

            <TabsContent value="analytics" className="space-y-4">
              <AdminAnalytics />
            </TabsContent>

            <TabsContent value="users" className="space-y-4">
              <AdminUsers />
            </TabsContent>

            <TabsContent value="deposits" className="space-y-4">
              <AdminDeposits />
            </TabsContent>

            <TabsContent value="withdrawals" className="space-y-4">
              <AdminWithdrawals />
            </TabsContent>

            <TabsContent value="investments" className="space-y-4">
              <AdminInvestments />
            </TabsContent>

            <TabsContent value="plans" className="space-y-4">
              <AdminInvestmentPlans />
            </TabsContent>

            <TabsContent value="gateways" className="space-y-4">
              <AdminPaymentGateways />
            </TabsContent>

            <TabsContent value="premium" className="space-y-4">
              <AdminPremiumPlans />
           </TabsContent>

           <TabsContent value="promos" className="space-y-4">
             <AdminPromoCodes />
            </TabsContent>

            <TabsContent value="kyc" className="space-y-4">
              <AdminKYC />
            </TabsContent>

            <TabsContent value="tokens" className="space-y-4">
              <AdminTokens />
            </TabsContent>

            <TabsContent value="trading" className="space-y-4">
              <AdminTradingPairs />
            </TabsContent>

            <TabsContent value="launchpad" className="space-y-4">
              <AdminLaunchpad />
            </TabsContent>

            <TabsContent value="cms" className="space-y-4">
              <AdminCMS />
            </TabsContent>

            <TabsContent value="theme" className="space-y-4">
              <AdminThemeEditor />
            </TabsContent>

            <TabsContent value="referrals" className="space-y-4">
              <AdminReferrals />
            </TabsContent>

            <TabsContent value="audit" className="space-y-4">
              <AdminAuditLogs />
            </TabsContent>

            <TabsContent value="chat" className="space-y-4">
              <AdminLiveChat />
            </TabsContent>

            <TabsContent value="announcements" className="space-y-4">
              <AdminAnnouncements />
            </TabsContent>

            <TabsContent value="transfers" className="space-y-4">
              <AdminTransfers />
            </TabsContent>

            <TabsContent value="fees" className="space-y-4">
              <AdminFeeConfig />
            </TabsContent>

            <TabsContent value="blacklist" className="space-y-4">
              <AdminBlacklist />
            </TabsContent>

            {isSuperAdmin && (
              <TabsContent value="roles" className="space-y-4">
                <AdminRoleManager />
              </TabsContent>
            )}

            <TabsContent value="settings" className="space-y-4">
              <AdminSettings />
            </TabsContent>
          </Tabs>
        </motion.div>
      </div>
    </div>
  );
};

export default AdminPanel;
