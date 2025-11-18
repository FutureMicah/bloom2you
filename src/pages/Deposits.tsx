import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import { ArrowLeft, Copy, CheckCircle, Clock } from "lucide-react";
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
    if (!selectedGateway || !amount || !txHash) {
      toast({ title: "Error", description: "Please fill all fields", variant: "destructive" });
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
      txhash: txHash,
      status: "pending"
    });

    setLoading(false);
    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Success", description: "Deposit submitted for verification" });
      setAmount("");
      setTxHash("");
      fetchDeposits();
    }
  };

  const copyAddress = (address: string) => {
    navigator.clipboard.writeText(address);
    toast({ title: "Copied", description: "Address copied to clipboard" });
  };

  const selectedGatewayData = gateways.find(g => g.id === selectedGateway);

  return (
    <div className="min-h-screen gradient-dark p-8">
      <div className="container mx-auto max-w-6xl">
        <Link to="/dashboard">
          <Button variant="ghost" className="mb-6">
            <ArrowLeft className="w-4 h-4 mr-2" />Back to Dashboard
          </Button>
        </Link>

        <h1 className="text-4xl font-bold mb-2 text-gradient">Deposit Funds</h1>
        <p className="text-muted-foreground mb-8">Add crypto to your account</p>

        <div className="grid lg:grid-cols-2 gap-6">
          <Card className="glass-panel border-gradient">
            <CardHeader>
              <CardTitle>Make a Deposit</CardTitle>
              <CardDescription>Select cryptocurrency and send funds</CardDescription>
            </CardHeader>
            <CardContent>
              <form onSubmit={handleSubmit} className="space-y-6">
                <div className="space-y-2">
                  <Label>Select Cryptocurrency</Label>
                  <Select value={selectedGateway} onValueChange={setSelectedGateway}>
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
                  <div className="space-y-4 p-6 rounded-2xl bg-card/50">
                    <div className="flex justify-center mb-4">
                      <div className="p-4 bg-white rounded-2xl">
                        <QRCodeSVG value={selectedGatewayData.wallet_address} size={180} />
                      </div>
                    </div>
                    <div className="space-y-2">
                      <Label>Wallet Address</Label>
                      <div className="flex gap-2">
                        <Input 
                          value={selectedGatewayData.wallet_address} 
                          readOnly 
                          className="font-mono text-sm"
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
                    onChange={(e) => setAmount(e.target.value)}
                    required
                  />
                </div>

                <div className="space-y-2">
                  <Label>Transaction Hash</Label>
                  <Input
                    placeholder="Paste your transaction hash here"
                    value={txHash}
                    onChange={(e) => setTxHash(e.target.value)}
                    required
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
              <CardTitle>Recent Deposits</CardTitle>
              <CardDescription>Your deposit history</CardDescription>
            </CardHeader>
            <CardContent>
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
    </div>
  );
};

export default Deposits;
