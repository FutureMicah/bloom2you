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
}

interface TradingPair {
  id: string;
  symbol: string;
  base_token_id: string;
  quote_token_id: string;
  status: string;
  maker_fee: number;
  taker_fee: number;
  min_order: number;
  max_order: number;
}

const AdminTradingPairs = () => {
  const [pairs, setPairs] = useState<TradingPair[]>([]);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPair, setEditingPair] = useState<TradingPair | null>(null);
  const [formData, setFormData] = useState({
    base_token_id: "",
    quote_token_id: "",
    status: "active",
    tick_size: 0.0001,
    lot_size: 0.0001,
    min_order: 0.0001,
    max_order: 1000,
    maker_fee: 0.001,
    taker_fee: 0.002
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchTokens();
    fetchPairs();
  }, []);

  const fetchTokens = async () => {
    try {
      const { data, error } = await supabase.from("tokens").select("id, symbol, name").eq("status", "active");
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

  const fetchPairs = async () => {
    try {
      const { data, error } = await supabase
        .from("trading_pairs")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setPairs(data || []);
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
      const baseToken = tokens.find(t => t.id === formData.base_token_id);
      const quoteToken = tokens.find(t => t.id === formData.quote_token_id);
      const symbol = `${baseToken?.symbol}/${quoteToken?.symbol}`;

      if (editingPair) {
        const { error } = await supabase
          .from("trading_pairs")
          .update({ ...formData, symbol })
          .eq("id", editingPair.id);
        if (error) throw error;
        toast({ title: "Success", description: "Trading pair updated successfully" });
      } else {
        const { error } = await supabase.from("trading_pairs").insert({ ...formData, symbol });
        if (error) throw error;
        toast({ title: "Success", description: "Trading pair created successfully" });
      }
      fetchPairs();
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
    if (!confirm("Are you sure you want to delete this trading pair?")) return;
    try {
      const { error } = await supabase.from("trading_pairs").delete().eq("id", id);
      if (error) throw error;
      toast({ title: "Success", description: "Trading pair deleted successfully" });
      fetchPairs();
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
      base_token_id: "",
      quote_token_id: "",
      status: "active",
      tick_size: 0.0001,
      lot_size: 0.0001,
      min_order: 0.0001,
      max_order: 1000,
      maker_fee: 0.001,
      taker_fee: 0.002
    });
    setEditingPair(null);
  };

  const openEditDialog = (pair: TradingPair) => {
    setEditingPair(pair);
    setFormData({
      base_token_id: pair.base_token_id,
      quote_token_id: pair.quote_token_id,
      status: pair.status,
      tick_size: 0.0001,
      lot_size: 0.0001,
      min_order: pair.min_order,
      max_order: pair.max_order,
      maker_fee: pair.maker_fee,
      taker_fee: pair.taker_fee
    });
    setIsDialogOpen(true);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Card className="glass-panel border-0">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-2xl">Trading Pairs Management</CardTitle>
            <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
              <DialogTrigger asChild>
                <Button className="glass-panel">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Trading Pair
                </Button>
              </DialogTrigger>
              <DialogContent className="glass-panel max-w-2xl">
                <DialogHeader>
                  <DialogTitle>{editingPair ? "Edit Trading Pair" : "Create New Trading Pair"}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Base Token</Label>
                      <Select value={formData.base_token_id} onValueChange={(value) => setFormData({ ...formData, base_token_id: value })}>
                        <SelectTrigger className="glass-panel">
                          <SelectValue placeholder="Select token" />
                        </SelectTrigger>
                        <SelectContent>
                          {tokens.map(token => (
                            <SelectItem key={token.id} value={token.id}>{token.symbol} - {token.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Quote Token</Label>
                      <Select value={formData.quote_token_id} onValueChange={(value) => setFormData({ ...formData, quote_token_id: value })}>
                        <SelectTrigger className="glass-panel">
                          <SelectValue placeholder="Select token" />
                        </SelectTrigger>
                        <SelectContent>
                          {tokens.map(token => (
                            <SelectItem key={token.id} value={token.id}>{token.symbol} - {token.name}</SelectItem>
                          ))}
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
                          <SelectItem value="maintenance">Maintenance</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Maker Fee (%)</Label>
                      <Input
                        type="number"
                        step="0.0001"
                        value={formData.maker_fee}
                        onChange={(e) => setFormData({ ...formData, maker_fee: parseFloat(e.target.value) })}
                        className="glass-panel"
                      />
                    </div>
                    <div>
                      <Label>Taker Fee (%)</Label>
                      <Input
                        type="number"
                        step="0.0001"
                        value={formData.taker_fee}
                        onChange={(e) => setFormData({ ...formData, taker_fee: parseFloat(e.target.value) })}
                        className="glass-panel"
                      />
                    </div>
                    <div>
                      <Label>Min Order</Label>
                      <Input
                        type="number"
                        step="0.00000001"
                        value={formData.min_order}
                        onChange={(e) => setFormData({ ...formData, min_order: parseFloat(e.target.value) })}
                        className="glass-panel"
                      />
                    </div>
                    <div>
                      <Label>Max Order</Label>
                      <Input
                        type="number"
                        step="0.00000001"
                        value={formData.max_order}
                        onChange={(e) => setFormData({ ...formData, max_order: parseFloat(e.target.value) })}
                        className="glass-panel"
                      />
                    </div>
                  </div>
                  <Button type="submit" className="w-full">
                    {editingPair ? "Update Trading Pair" : "Create Trading Pair"}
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
                  <TableHead>Pair</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Maker Fee</TableHead>
                  <TableHead>Taker Fee</TableHead>
                  <TableHead>Min Order</TableHead>
                  <TableHead>Max Order</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {pairs.map((pair) => (
                  <TableRow key={pair.id} className="hover:bg-primary/5">
                    <TableCell className="font-medium">{pair.symbol}</TableCell>
                    <TableCell>
                      <Badge variant={pair.status === "active" ? "default" : "secondary"}>
                        {pair.status}
                      </Badge>
                    </TableCell>
                    <TableCell>{(pair.maker_fee * 100).toFixed(2)}%</TableCell>
                    <TableCell>{(pair.taker_fee * 100).toFixed(2)}%</TableCell>
                    <TableCell>{pair.min_order}</TableCell>
                    <TableCell>{pair.max_order}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEditDialog(pair)} className="glass-panel">
                          <Edit className="w-3 h-3" />
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => handleDelete(pair.id)}>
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

export default AdminTradingPairs;
