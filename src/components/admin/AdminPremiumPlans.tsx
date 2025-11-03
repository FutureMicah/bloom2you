import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2 } from "lucide-react";
import { motion } from "framer-motion";

interface PremiumPlan {
  id: string;
  name: string;
  price_usd: number;
  duration_days: number | null;
  features: string | null;
}

const AdminPremiumPlans = () => {
  const [plans, setPlans] = useState<PremiumPlan[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<PremiumPlan | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    price_usd: "",
    duration_days: "",
    features: "",
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const { data, error } = await supabase
        .from("premium_plans")
        .select("*")
        .order("price_usd", { ascending: true });

      if (error) throw error;
      setPlans(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const savePlan = async () => {
    try {
      const planData = {
        name: formData.name,
        price_usd: Number(formData.price_usd),
        duration_days: formData.duration_days ? Number(formData.duration_days) : null,
        features: formData.features,
      };

      if (editingPlan) {
        const { error } = await supabase
          .from("premium_plans")
          .update(planData)
          .eq("id", editingPlan.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("premium_plans")
          .insert(planData);

        if (error) throw error;
      }

      toast({
        title: "Success",
        description: `Plan ${editingPlan ? "updated" : "created"} successfully`,
      });

      setIsDialogOpen(false);
      resetForm();
      fetchPlans();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const deletePlan = async (id: string) => {
    try {
      const { error } = await supabase
        .from("premium_plans")
        .delete()
        .eq("id", id);

      if (error) throw error;

      toast({
        title: "Success",
        description: "Plan deleted successfully",
      });

      fetchPlans();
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
      price_usd: "",
      duration_days: "",
      features: "",
    });
    setEditingPlan(null);
  };

  const openEditDialog = (plan: PremiumPlan) => {
    setEditingPlan(plan);
    setFormData({
      name: plan.name,
      price_usd: plan.price_usd.toString(),
      duration_days: plan.duration_days?.toString() || "",
      features: plan.features || "",
    });
    setIsDialogOpen(true);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Card className="glass-panel border-0">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl">Premium Plans</CardTitle>
            <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
              <DialogTrigger asChild>
                <Button onClick={resetForm}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Plan
                </Button>
              </DialogTrigger>
              <DialogContent className="glass-panel">
                <DialogHeader>
                  <DialogTitle>
                    {editingPlan ? "Edit" : "Create"} Premium Plan
                  </DialogTitle>
                </DialogHeader>
                <div className="space-y-4">
                  <div>
                    <Label htmlFor="name">Plan Name</Label>
                    <Input
                      id="name"
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      className="glass-panel"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="price_usd">Price (USD)</Label>
                      <Input
                        id="price_usd"
                        type="number"
                        step="0.01"
                        value={formData.price_usd}
                        onChange={(e) => setFormData({ ...formData, price_usd: e.target.value })}
                        className="glass-panel"
                      />
                    </div>
                    <div>
                      <Label htmlFor="duration_days">Duration (Days)</Label>
                      <Input
                        id="duration_days"
                        type="number"
                        value={formData.duration_days}
                        onChange={(e) => setFormData({ ...formData, duration_days: e.target.value })}
                        placeholder="Leave empty for lifetime"
                        className="glass-panel"
                      />
                    </div>
                  </div>
                  <div>
                    <Label htmlFor="features">Features (one per line)</Label>
                    <Textarea
                      id="features"
                      value={formData.features}
                      onChange={(e) => setFormData({ ...formData, features: e.target.value })}
                      className="glass-panel min-h-[100px]"
                      placeholder="Feature 1&#10;Feature 2&#10;Feature 3"
                    />
                  </div>
                  <Button onClick={savePlan} className="w-full">
                    {editingPlan ? "Update" : "Create"} Plan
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
                  <TableHead>Price</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Features</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plans.map((plan) => (
                  <TableRow key={plan.id} className="hover:bg-primary/5">
                    <TableCell className="font-medium">{plan.name}</TableCell>
                    <TableCell>${Number(plan.price_usd).toFixed(2)}</TableCell>
                    <TableCell>
                      {plan.duration_days ? `${plan.duration_days} days` : "Lifetime"}
                    </TableCell>
                    <TableCell className="max-w-[300px] truncate">
                      {plan.features || "No features listed"}
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => openEditDialog(plan)}
                          className="glass-panel"
                        >
                          <Edit className="w-3 h-3" />
                        </Button>
                        <Button
                          size="sm"
                          variant="destructive"
                          onClick={() => deletePlan(plan.id)}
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

export default AdminPremiumPlans;
