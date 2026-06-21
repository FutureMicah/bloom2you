import { useState, useEffect } from "react";
import AppShell from "@/components/bloom/AppShell";
import SuccessDialog from "@/components/bloom/SuccessDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { Wallet, CheckCircle, Clock, XCircle } from "lucide-react";
import { validateWalletAddress, getAddressExample } from "@/lib/walletValidation";
import PremiumGate from "@/components/bloom/PremiumGate";

interface Profile {
  balance: number;
}

interface PaymentGateway {
  id: string;
  name: string;
  currency: string;
  status: boolean;
}

interface Withdrawal {
  id: string;
  amount: number;
  currency: string;
  wallet_address: string;
  status: string;
  created_at: string;
}

const Withdrawals = () => {
  const [profile, setProfile] = useState<Profile | null>(null);
  const [gateways, setGateways] = useState<PaymentGateway[]>([]);
  const [selectedCurrency, setSelectedCurrency] = useState<string>("");
  const [amount, setAmount] = useState("");
  const [walletAddress, setWalletAddress] = useState("");
  const [withdrawals, setWithdrawals] = useState<Withdrawal[]>([]);
  const [loading, setLoading] = useState(false);
  const [showSuccess, setShowSuccess] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchProfile();
    fetchGateways();
    fetchWithdrawals();
  }, []);

  const fetchProfile = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from("profiles")
      .select("balance")
      .eq("id", user.id)
      .single();

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      setProfile(data);
    }
  };

  const fetchGateways = async () => {
    const { data, error } = await supabase
      .from("payment_gateways")
      .select("*")
      .eq("status", true);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      setGateways(data || []);
    }
  };

  const fetchWithdrawals = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from("withdrawals")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      setWithdrawals(data || []);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCurrency || !amount || !walletAddress) {
      toast({ title: "Error", description: "Please fill all fields", variant: "destructive" });
      return;
    }

    const withdrawAmount = parseFloat(amount);
    if (withdrawAmount <= 0) {
      toast({ title: "Error", description: "Invalid amount", variant: "destructive" });
      return;
    }

    if (withdrawAmount > (profile?.balance || 0)) {
      toast({ title: "Error", description: "Insufficient balance", variant: "destructive" });
      return;
    }

    // Validate wallet address
    const validation = validateWalletAddress(walletAddress, selectedCurrency);
    if (!validation.isValid) {
      toast({ 
        title: "Invalid Wallet Address", 
        description: validation.error,
        variant: "destructive" 
      });
      return;
    }

    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from("withdrawals").insert({
      user_id: user.id,
      amount: withdrawAmount,
      currency: selectedCurrency,
      wallet_address: walletAddress.trim(),
      status: "pending"
    });

    setLoading(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      setAmount("");
      setWalletAddress("");
      setShowSuccess(true);
      fetchWithdrawals();
      fetchProfile();
    }
  };

  const setMaxAmount = () => {
    setAmount(profile?.balance.toString() || "0");
  };

  return (
    <AppShell>
      <PremiumGate feature="Withdrawals">
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Withdraw Funds</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">Transfer crypto to your external wallet</p>
        </div>

        <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
          <Card className="glass-panel border-gradient">
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">Withdrawal Request</CardTitle>
              <CardDescription>Send funds to your crypto wallet</CardDescription>
            </CardHeader>
            <CardContent className="px-3 sm:px-6">
              <div className="mb-6 p-4 rounded-xl glass-panel">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Wallet className="w-8 h-8 text-accent" />
                    <div>
                      <p className="text-sm text-muted-foreground">Available Balance</p>
                      <p className="text-xl sm:text-2xl font-bold">${profile?.balance?.toFixed(2) || "0.00"}</p>
                    </div>
                  </div>
                </div>
              </div>

              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label>Select Cryptocurrency</Label>
                  <Select value={selectedCurrency} onValueChange={setSelectedCurrency}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose crypto" />
                    </SelectTrigger>
                    <SelectContent>
                      {gateways.map(gateway => (
                        <SelectItem key={gateway.id} value={gateway.currency}>
                          {gateway.currency} - {gateway.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-2">
                  <div className="flex justify-between">
                    <Label>Amount (USD)</Label>
                    <Button 
                      type="button" 
                      variant="ghost" 
                      size="sm" 
                      onClick={setMaxAmount}
                      className="h-auto py-0 text-xs"
                    >
                      Max
                    </Button>
                  </div>
                  <Input
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                  <p className="text-xs text-muted-foreground">
                    Minimum withdrawal: $10.00
                  </p>
                </div>

                <div className="space-y-2">
                  <Label>Your Wallet Address</Label>
                  <Input
                    placeholder={selectedCurrency ? getAddressExample(selectedCurrency) : "Select currency first"}
                    value={walletAddress}
                    onChange={(e) => setWalletAddress(e.target.value)}
                    required
                    className="font-mono text-xs sm:text-sm"
                  />
                  <p className="text-xs text-muted-foreground">
                    Double-check your address. Withdrawals cannot be reversed.
                  </p>
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Submitting..." : "Request Withdrawal"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="glass-panel">
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">Recent Withdrawals</CardTitle>
              <CardDescription>Your withdrawal history</CardDescription>
            </CardHeader>
            <CardContent className="px-3 sm:px-6">
              <div className="space-y-4">
                {withdrawals.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No withdrawals yet</p>
                ) : (
                  withdrawals.map((withdrawal) => (
                    <div key={withdrawal.id} className="flex items-center justify-between p-4 rounded-xl glass-panel hover-lift">
                      <div className="flex items-center gap-3">
                        {withdrawal.status === "approved" ? (
                          <CheckCircle className="w-5 h-5 text-success" />
                        ) : withdrawal.status === "rejected" ? (
                          <XCircle className="w-5 h-5 text-destructive" />
                        ) : (
                          <Clock className="w-5 h-5 text-accent" />
                        )}
                        <div>
                          <p className="font-semibold">${withdrawal.amount} → {withdrawal.currency}</p>
                          <p className="text-xs text-muted-foreground font-mono">
                            {withdrawal.wallet_address.slice(0, 8)}...{withdrawal.wallet_address.slice(-6)}
                          </p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(withdrawal.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`text-xs px-3 py-1 rounded-full ${
                          withdrawal.status === "approved" ? "bg-success/20 text-success" :
                          withdrawal.status === "rejected" ? "bg-destructive/20 text-destructive" :
                          "bg-accent/20 text-accent"
                        }`}>
                          {withdrawal.status}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
      <SuccessDialog
        open={showSuccess}
        onClose={() => setShowSuccess(false)}
        title="Withdrawal Requested"
        description="Your request is in review. Funds will be sent once approved."
      />
      </PremiumGate>
    </AppShell>
  );
};

export default Withdrawals;
