import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2 } from "lucide-react";
import { motion } from "framer-motion";

interface PaymentGateway {
  id: string;
  name: string;
  currency: string;
  wallet_address: string | null;
  status: boolean;
}

const AdminPaymentGateways = () => {
  const [gateways, setGateways] = useState<PaymentGateway[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingGateway, setEditingGateway] = useState<PaymentGateway | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    currency: "",
    wallet_address: "",
    status: true,
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchGateways();
  }, []);

  const fetchGateways = async () => {
    try {
      const { data, error } = await supabase
        .from("payment_gateways")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setGateways(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const saveGateway = async () => {
    try {
      const gatewayData = {
        name: formData.name,
        currency: formData.currency,
        wallet_address: formData.wallet_address,
        status: formData.status,
      };

      if (editingGateway) {
        const { error } = await supabase
          .from("payment_gateways")
          .update(gatewayData)
          .eq("id", editingGateway.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("payment_gateways")
          .insert(gatewayData);

        if (error) throw error;
      }

      toast({
        title: "Success",
        description: `Gateway ${editingGateway ? "updated" : "created"} successfully`,
      });

      setIsDialogOpen(false);
      resetForm();
      fetchGateways();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const deleteGateway = async (id: string) => {
    try {
      const { error } = await supabase
        .from("payment_gateways")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Gateway deleted successfully",
      });

      fetchGateways();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const resetForm = () => {
    setFormData({
      name: "",
      currency: "",
      wallet_address: "",
      status: true,
    });
    setEditingGateway(null);
  };

  const openEditDialog = (gateway: PaymentGateway) => {
    setEditingGateway(gateway);
    setFormData({
      name: gateway.name,
      currency: gateway.currency,
      wallet_address: gateway.wallet_address || "",
      status: gateway.status,
    });
    setIsDialogOpen(true);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Card className="glass-panel border-0">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl">Payment Gateways</CardTitle>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={resetForm}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Gateway
                </Button>
              </DialogTrigger>
              <DialogContent className="glass-panel">
                <DialogHeader>
                  <DialogTitle>
                    {editingGateway ? "Edit" : "Create"} Payment Gateway
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="name">Gateway Name</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="e.g., Bitcoin, USDT TRC20"
                      className="glass-panel"
                    />
                  </div>
                  <div>
                    <Label htmlFor="currency">Currency</Label>
                    <Input
                      id="currency"
                      value={formData.currency}
                      onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                      placeholder="e.g., BTC, USDT"
                      className="glass-panel"
                    />
                  </div>
                  <div>
                    <Label htmlFor="wallet_address">Wallet Address</Label>
                    <Input
                      id="wallet_address"
                      value={formData.wallet_address}
                      onChange={(e) => setFormData({ ...formData, wallet_address: e.target.value })}
                      placeholder="Enter wallet address"
                      className="glass-panel"
                    />
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="status"
                      checked={formData.status}
                      onCheckedChange={(checked) => setFormData({ ...formData, status: checked })}
                    />
                    <Label htmlFor="status">Active</Label>
                  </div>
                  <Button onClick={saveGateway} className="w-full">
                    {editingGateway ? "Update" : "Create"} Gateway
                  </Button>
                </div>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Currency</TableHead>
                  <TableHead>Wallet Address</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {gateways.map((gateway) => (
                  <TableRow key={gateway.id} className="hover:bg-primary/5">
                    <TableCell className="font-medium">{gateway.name}</TableCell>
                    <TableCell>{gateway.currency}</TableCell>
                    <TableCell className="font-mono text-xs max-w-[200px] truncate">
                      {gateway.wallet_address || "N/A"}
                    </TableCell>
                    <TableCell>
                      <span className={gateway.status ? "text-green-500" : "text-red-500"}>
                        {gateway.status ? "Active" : "Inactive"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEditDialog(gateway)}
                          className="glass-panel"
                        >
                          <Edit className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deleteGateway(gateway.id)}
                        >
                          <Trash2 className="w-3 h-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default AdminPaymentGateways;
