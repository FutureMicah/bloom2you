import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, Users } from "lucide-react";
import { motion } from "framer-motion";

interface ReferralTier {
  id: string;
  name: string;
  level: number;
  commission_percent: number;
  min_referrals: number;
}

const AdminReferrals = () => {
  const [tiers, setTiers] = useState<ReferralTier[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingTier, setEditingTier] = useState<ReferralTier | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    level: 1,
    commission_percent: 0,
    min_referrals: 0
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchTiers();
  }, []);

  const fetchTiers = async () => {
    try {
      const { data, error } = await supabase
        .from("referral_tiers")
        .select("*")
        .order("level", { ascending: true });

      if (error) throw error;
      setTiers(data || []);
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
      if (editingTier) {
        const { error } = await supabase
          .from("referral_tiers")
          .update(formData)
          .eq("id", editingTier.id);
        if (error) throw error;
        toast({ title: "Success", description: "Tier updated successfully" });
      } else {
        const { error } = await supabase.from("referral_tiers").insert(formData);
        if (error) throw error;
        toast({ title: "Success", description: "Tier created successfully" });
      }
      fetchTiers();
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
    if (!confirm("Are you sure you want to delete this tier?")) return;
    try {
      const { error } = await supabase.from("referral_tiers").delete().eq("id", id);
      if (error) throw error;
      toast({ title: "Success", description: "Tier deleted successfully" });
      fetchTiers();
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
      level: 1,
      commission_percent: 0,
      min_referrals: 0
    });
    setEditingTier(null);
  };

  const openEditDialog = (tier: ReferralTier) => {
    setEditingTier(tier);
    setFormData({
      name: tier.name,
      level: tier.level,
      commission_percent: tier.commission_percent,
      min_referrals: tier.min_referrals
    });
    setIsDialogOpen(true);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Card className="glass-panel border-0">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Users className="w-6 h-6 text-primary" />
              <CardTitle className="text-2xl">Referral Program Management</CardTitle>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
              <DialogTrigger asChild>
                <Button className="glass-panel">
                  <Plus className="w-4 h-4 mr-2" />
                  Add Tier
                </Button>
              </DialogTrigger>
              <DialogContent className="glass-panel">
                <DialogHeader>
                  <DialogTitle>{editingTier ? "Edit Tier" : "Create New Referral Tier"}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label>Tier Name</Label>
                    <Input
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Bronze"
                      required
                      className="glass-panel"
                    />
                  </div>
                  <div>
                    <Label>Level</Label>
                    <Input
                      type="number"
                      value={formData.level}
                      onChange={(e) => setFormData({ ...formData, level: parseInt(e.target.value) })}
                      min={1}
                      required
                      className="glass-panel"
                    />
                  </div>
                  <div>
                    <Label>Commission Percentage (%)</Label>
                    <Input
                      type="number"
                      step="0.01"
                      value={formData.commission_percent}
                      onChange={(e) => setFormData({ ...formData, commission_percent: parseFloat(e.target.value) })}
                      min={0}
                      max={100}
                      required
                      className="glass-panel"
                    />
                  </div>
                  <div>
                    <Label>Minimum Referrals Required</Label>
                    <Input
                      type="number"
                      value={formData.min_referrals}
                      onChange={(e) => setFormData({ ...formData, min_referrals: parseInt(e.target.value) })}
                      min={0}
                      required
                      className="glass-panel"
                    />
                  </div>
                  <Button type="submit" className="w-full">
                    {editingTier ? "Update Tier" : "Create Tier"}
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
                  <TableHead>Level</TableHead>
                  <TableHead>Tier Name</TableHead>
                  <TableHead>Commission %</TableHead>
                  <TableHead>Min Referrals</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {tiers.map((tier) => (
                  <TableRow key={tier.id} className="hover:bg-primary/5">
                    <TableCell className="font-medium">{tier.level}</TableCell>
                    <TableCell>{tier.name}</TableCell>
                    <TableCell>{tier.commission_percent}%</TableCell>
                    <TableCell>{tier.min_referrals}</TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEditDialog(tier)} className="glass-panel">
                          <Edit className="w-3 h-3" />
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => handleDelete(tier.id)}>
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

export default AdminReferrals;
