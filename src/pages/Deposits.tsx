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
import { Copy, CheckCircle, Clock } from "lucide-react";
import { QRCodeSVG } from "qrcode.react";
import { validateWalletAddress, getAddressExample } from "@/lib/walletValidation";

interface PaymentGateway {
  id: string;
  name: string;
  currency: string;
  wallet_address: string;
  status: boolean;
}

interface Deposit {
  id: string;
  amount: number;
  currency: string;
  status: string;
  txhash: string | null;
  created_at: string;
}

const Deposits = () => {
  const [gateways, setGateways] = useState<PaymentGateway[]>([]);
  const [selectedGateway, setSelectedGateway] = useState<string>("");
  const [amount, setAmount] = useState("");
  const [txHash, setTxHash] = useState("");
  const [deposits, setDeposits] = useState<Deposit[]>([]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState<1 | 2 | 3>(1);
  const [showSuccess, setShowSuccess] = useState(false);
  const { toast } = useToast();

  useEffect(() => {
    fetchGateways();
    fetchDeposits();
  }, []);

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

  const fetchDeposits = async () => {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data, error } = await supabase
      .from("deposits")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      setDeposits(data || []);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedGateway || !amount) {
      toast({ title: "Error", description: "Please select a crypto and enter an amount", variant: "destructive" });
      return;
    }

    // Validate wallet address before submission
    const gateway = gateways.find(g => g.id === selectedGateway);
    if (gateway?.wallet_address) {
      const validation = validateWalletAddress(gateway.wallet_address, gateway.currency);
      if (!validation.isValid) {
        toast({ 
          title: "Invalid Wallet Address", 
          description: validation.error || "The gateway wallet address is invalid. Please contact support.",
          variant: "destructive" 
        });
        return;
      }
    }

    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { error } = await supabase.from("deposits").insert({
      user_id: user.id,
      amount: parseFloat(amount),
      currency: gateway?.currency,
      txhash: txHash || null,
      status: "pending"
    });

    setLoading(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      setAmount("");
      setTxHash("");
      setStep(1);
      setShowSuccess(true);
      fetchDeposits();
    }
  };

  const copyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    toast({ title: "Copied", description: "Address copied to clipboard" });
  };

  const selectedGatewayData = gateways.find(g => g.id === selectedGateway);

  return (
    <AppShell>
      <div className="space-y-4 sm:space-y-6">
        <div>
          <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight">Deposit Funds</h1>
          <p className="text-xs sm:text-sm text-muted-foreground mt-1">Add crypto to your account in 3 simple steps</p>
        </div>

        <div className="flex items-center gap-2 text-[10px] sm:text-xs">
          {["Select asset","Send funds","Confirm"].map((label, i) => {
            const n = (i + 1) as 1 | 2 | 3;
            const active = step >= n;
            return (
              <div key={label} className="flex items-center gap-2 flex-1">
                <div className={`h-6 w-6 grid place-items-center rounded-full font-bold ${active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>{n}</div>
                <span className={active ? "font-semibold" : "text-muted-foreground"}>{label}</span>
                {i < 2 && <div className={`flex-1 h-0.5 ${step > n ? "bg-primary" : "bg-muted"}`} />}
              </div>
            );
          })}
        </div>

        <div className="grid lg:grid-cols-2 gap-4 sm:gap-6">
          <Card className="glass-panel border-gradient">
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">Make a Deposit</CardTitle>
              <CardDescription>Select cryptocurrency and send funds</CardDescription>
            </CardHeader>
            <CardContent className="px-3 sm:px-6">
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label>Select Cryptocurrency</Label>
                  <Select value={selectedGateway} onValueChange={(v) => { setSelectedGateway(v); setStep(2); }}>
                    <SelectTrigger>
                      <SelectValue placeholder="Choose crypto" />
                    </SelectTrigger>
                    <SelectContent>
                      {gateways.map(gateway => (
                        <SelectItem key={gateway.id} value={gateway.id}>
                          {gateway.currency} - {gateway.name}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                {selectedGatewayData && (
                  <div className="space-y-4 p-4 sm:p-6 rounded-2xl bg-card/50">
                    <div className="flex justify-center mb-4">
                      <div className="p-3 sm:p-4 bg-white rounded-2xl">
                        <QRCodeSVG value={selectedGatewayData.wallet_address} size={140} />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Wallet Address</Label>
                      <div className="flex gap-2">
                        <Input 
                          value={selectedGatewayData.wallet_address} 
                          readOnly 
                          className="font-mono text-xs sm:text-sm"
                        />
                        <Button 
                          type="button" 
                          variant="outline" 
                          size="icon"
                          onClick={() => copyAddress(selectedGatewayData.wallet_address)}
                        >
                          <Copy className="w-4 h-4" />
                        </Button>
                      </div>
                      <p className="text-xs text-muted-foreground">
                        Send only {selectedGatewayData.currency} to this address
                      </p>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label>Amount ({selectedGatewayData?.currency || "USD"})</Label>
                  <Input
                    type="number"
                    step="0.00000001"
                    placeholder="0.00"
                    value={amount}
                    onChange={(e) => { setAmount(e.target.value); if (e.target.value) setStep(3); }}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Transaction Hash <span className="text-muted-foreground font-normal">(optional)</span></Label>
                  <Input
                    placeholder="Paste your transaction hash (optional)"
                    value={txHash}
                    onChange={(e) => setTxHash(e.target.value)}
                  />
                  <p className="text-xs text-muted-foreground">
                    Submit after sending funds for verification
                  </p>
                </div>

                <Button type="submit" className="w-full" disabled={loading}>
                  {loading ? "Submitting..." : "Submit Deposit"}
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card className="glass-panel">
            <CardHeader>
              <CardTitle className="text-base sm:text-lg">Recent Deposits</CardTitle>
              <CardDescription>Your deposit history</CardDescription>
            </CardHeader>
            <CardContent className="px-3 sm:px-6">
              <div className="space-y-4">
                {deposits.length === 0 ? (
                  <p className="text-center text-muted-foreground py-8">No deposits yet</p>
                ) : (
                  deposits.map((deposit) => (
                    <div key={deposit.id} className="flex items-center justify-between p-4 rounded-xl glass-panel hover-lift">
                      <div className="flex items-center gap-3">
                        {deposit.status === "approved" ? (
                          <CheckCircle className="w-5 h-5 text-success" />
                        ) : (
                          <Clock className="w-5 h-5 text-accent" />
                        )}
                        <div>
                          <p className="font-semibold">{deposit.amount} {deposit.currency}</p>
                          <p className="text-xs text-muted-foreground">
                            {new Date(deposit.created_at).toLocaleDateString()}
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <span className={`text-xs px-3 py-1 rounded-full ${
                          deposit.status === "approved" ? "bg-success/20 text-success" :
                          deposit.status === "rejected" ? "bg-destructive/20 text-destructive" :
                          "bg-accent/20 text-accent"
                        }`}>
                          {deposit.status}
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
        title="Deposit Submitted"
        description="Your deposit is being verified. You'll be notified once it's approved."
      />
    </AppShell>
  );
};

export default Deposits;
