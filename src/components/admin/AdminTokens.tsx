import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2 } from "lucide-react";
import { motion } from "framer-motion";

interface Token {
  id: string;
  symbol: string;
  name: string;
  network: string;
  contract_address: string | null;
  decimals: number;
  logo_url: string | null;
  status: string;
  min_deposit: number;
  min_withdraw: number;
  withdraw_fee: number;
  withdraw_fee_type: string;
  confirmations_required: number;
}

const AdminTokens = () => {
  const [tokens, setTokens] = useState<Token[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingToken, setEditingToken] = useState<Token | null>(null);
  const [formData, setFormData] = useState({
    symbol: "",
    name: "",
    network: "ERC20",
    contract_address: "",
    decimals: 18,
    logo_url: "",
    status: "active",
    min_deposit: 0,
    min_withdraw: 0,
    withdraw_fee: 0,
    withdraw_fee_type: "fixed",
    confirmations_required: 1
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchTokens();
  }, []);

  const fetchTokens = async () => {
    try {
      const { data, error } = await supabase
        .from("tokens")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setTokens(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      if (editingToken) {
        const { error } = await supabase
          .from("tokens")
          .update(formData)
          .eq("id", editingToken.id);
        if (error) throw error;
        toast({ title: "Success", description: "Token updated successfully" });
      } else {
        const { error } = await supabase.from("tokens").insert(formData);
        if (error) throw error;
        toast({ title: "Success", description: "Token created successfully" });
      }
      fetchTokens();
      setIsDialogOpen(false);
      resetForm();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Are you sure you want to delete this token?")) return;
    try {
      const { error } = await supabase.from("tokens").delete().eq("id", id);
      if (error) throw error;
      toast({ title: "Success", description: "Token deleted successfully" });
      fetchTokens();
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
      symbol: "",
      name: "",
      network: "ERC20",
      contract_address: "",
      decimals: 18,
      logo_url: "",
      status: "active",
      min_deposit: 0,
      min_withdraw: 0,
      withdraw_fee: 0,
      withdraw_fee_type: "fixed",
      confirmations_required: 1
    });
    setEditingToken(null);
  };

  const openEditDialog = (token: Token) => {
    setEditingToken(token);
    setFormData({
      symbol: token.symbol,
      name: token.name,
      network: token.network,
      contract_address: token.contract_address || "",
      decimals: token.decimals,
      logo_url: token.logo_url || "",
      status: token.status,
      min_deposit: token.min_deposit,
      min_withdraw: token.min_withdraw,
      withdraw_fee: token.withdraw_fee,
      withdraw_fee_type: token.withdraw_fee_type,
      confirmations_required: token.confirmations_required
    });
    setIsDialogOpen(true);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Card className="glass-panel border-0">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-2xl">Token Management</CardTitle>
            <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
              <DialogTrigger asChild>
                <Button className="glass-panel">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Token
                </Button>
              </DialogTrigger>
              <DialogContent className="glass-panel max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editingToken ? "Edit Token" : "Create New Token"}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Symbol</Label>
                      <Input
                        value={formData.symbol}
                        onChange={(e) => setFormData({ ...formData, symbol: e.target.value })}
                        placeholder="BTC"
                        required
                        className="glass-panel"
                      />
                    </div>
                    <div>
                      <Label>Name</Label>
                      <Input
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Bitcoin"
                        required
                        className="glass-panel"
                      />
                    </div>
                    <div>
                      <Label>Network</Label>
                      <Select value={formData.network} onValueChange={(value) => setFormData({ ...formData, network: value })}>
                        <SelectTrigger className="glass-panel">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="BTC">Bitcoin</SelectItem>
                          <SelectItem value="ERC20">Ethereum (ERC20)</SelectItem>
                          <SelectItem value="TRC20">Tron (TRC20)</SelectItem>
                          <SelectItem value="BEP20">BSC (BEP20)</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Status</Label>
                      <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                        <SelectTrigger className="glass-panel">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="active">Active</SelectItem>
                          <SelectItem value="disabled">Disabled</SelectItem>
                          <SelectItem value="deposit-only">Deposit Only</SelectItem>
                          <SelectItem value="withdraw-only">Withdraw Only</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="col-span-2">
                      <Label>Contract Address</Label>
                      <Input
                        value={formData.contract_address}
                        onChange={(e) => setFormData({ ...formData, contract_address: e.target.value })}
                        placeholder="0x..."
                        className="glass-panel"
                      />
                    </div>
                    <div>
                      <Label>Decimals</Label>
                      <Input
                        type="number"
                        value={formData.decimals}
                        onChange={(e) => setFormData({ ...formData, decimals: parseInt(e.target.value) })}
                        className="glass-panel"
                      />
                    </div>
                    <div>
                      <Label>Confirmations Required</Label>
                      <Input
                        type="number"
                        value={formData.confirmations_required}
                        onChange={(e) => setFormData({ ...formData, confirmations_required: parseInt(e.target.value) })}
                        className="glass-panel"
                      />
                    </div>
                    <div>
                      <Label>Min Deposit</Label>
                      <Input
                        type="number"
                        step="0.00000001"
                        value={formData.min_deposit}
                        onChange={(e) => setFormData({ ...formData, min_deposit: parseFloat(e.target.value) })}
                        className="glass-panel"
                      />
                    </div>
                    <div>
                      <Label>Min Withdraw</Label>
                      <Input
                        type="number"
                        step="0.00000001"
                        value={formData.min_withdraw}
                        onChange={(e) => setFormData({ ...formData, min_withdraw: parseFloat(e.target.value) })}
                        className="glass-panel"
                      />
                    </div>
                    <div>
                      <Label>Withdraw Fee</Label>
                      <Input
                        type="number"
                        step="0.00000001"
                        value={formData.withdraw_fee}
                        onChange={(e) => setFormData({ ...formData, withdraw_fee: parseFloat(e.target.value) })}
                        className="glass-panel"
                      />
                    </div>
                    <div>
                      <Label>Fee Type</Label>
                      <Select value={formData.withdraw_fee_type} onValueChange={(value) => setFormData({ ...formData, withdraw_fee_type: value })}>
                        <SelectTrigger className="glass-panel">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="fixed">Fixed</SelectItem>
                          <SelectItem value="percent">Percent</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div className="col-span-2">
                      <Label>Logo URL</Label>
                      <Input
                        value={formData.logo_url}
                        onChange={(e) => setFormData({ ...formData, logo_url: e.target.value })}
                        placeholder="https://..."
                        className="glass-panel"
                      />
                    </div>
                  </div>
                  <Button type="submit" className="w-full">
                    {editingToken ? "Update Token" : "Create Token"}
                  </Button>
                </form>
              </DialogContent>
            </Dialog>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Symbol</TableHead>
                  <TableHead>Name</TableHead>
                  <TableHead>Network</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Min Deposit</TableHead>
                  <TableHead>Withdraw Fee</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tokens.map((token) => (
                  <TableRow key={token.id} className="hover:bg-primary/5">
                    <TableCell className="font-medium">{token.symbol}</TableCell>
                    <TableCell>{token.name}</TableCell>
                    <TableCell>{token.network}</TableCell>
                    <TableCell>
                      <Badge variant={token.status === "active" ? "default" : "secondary"}>
                        {token.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{token.min_deposit}</TableCell>
                    <TableCell>{token.withdraw_fee} {token.withdraw_fee_type === "percent" ? "%" : token.symbol}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEditDialog(token)} className="glass-panel">
                          <Edit className="w-3 h-3" />
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => handleDelete(token.id)}>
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

export default AdminTokens;
