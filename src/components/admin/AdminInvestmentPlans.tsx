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

interface InvestmentPlan {
  id: string;
  name: string;
  min_amount: number;
  max_amount: number;
  roi_percent: number;
  duration_days: number;
  status: boolean;
}

const AdminInvestmentPlans = () => {
  const [plans, setPlans] = useState<InvestmentPlan[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingPlan, setEditingPlan] = useState<InvestmentPlan | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    min_amount: "",
    max_amount: "",
    roi_percent: "",
    duration_days: "",
    status: true,
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchPlans();
  }, []);

  const fetchPlans = async () => {
    try {
      const { data, error } = await supabase
        .from("investment_plans")
        .select("*")
        .order("min_amount", { ascending: true });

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
        min_amount: Number(formData.min_amount),
        max_amount: Number(formData.max_amount),
        roi_percent: Number(formData.roi_percent),
        duration_days: Number(formData.duration_days),
        status: formData.status,
      };

      if (editingPlan) {
        const { error } = await supabase
          .from("investment_plans")
          .update(planData)
          .eq("id", editingPlan.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("investment_plans")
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
        .from("investment_plans")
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
      min_amount: "",
      max_amount: "",
      roi_percent: "",
      duration_days: "",
      status: true,
    });
    setEditingPlan(null);
  };

  const openEditDialog = (plan: InvestmentPlan) => {
    setEditingPlan(plan);
    setFormData({
      name: plan.name,
      min_amount: plan.min_amount.toString(),
      max_amount: plan.max_amount.toString(),
      roi_percent: plan.roi_percent.toString(),
      duration_days: plan.duration_days.toString(),
      status: plan.status,
    });
    setIsDialogOpen(true);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Card className="glass-panel border-0">
        <CardHeader>
          <div className="flex items-center justify-between">
            <CardTitle className="text-2xl">Investment Plans</CardTitle>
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
                    {editingPlan ? "Edit" : "Create"} Investment Plan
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
                      <Label htmlFor="min_amount">Min Amount ($)</Label>
                      <Input
                        id="min_amount"
                        type="number"
                        value={formData.min_amount}
                        onChange={(e) => setFormData({ ...formData, min_amount: e.target.value })}
                        className="glass-panel"
                      />
                    </div>
                    <div>
                      <Label htmlFor="max_amount">Max Amount ($)</Label>
                      <Input
                        id="max_amount"
                        type="number"
                        value={formData.max_amount}
                        onChange={(e) => setFormData({ ...formData, max_amount: e.target.value })}
                        className="glass-panel"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label htmlFor="roi_percent">ROI (%)</Label>
                      <Input
                        id="roi_percent"
                        type="number"
                        step="0.01"
                        value={formData.roi_percent}
                        onChange={(e) => setFormData({ ...formData, roi_percent: e.target.value })}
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
                        className="glass-panel"
                      />
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <Switch
                      id="status"
                      checked={formData.status}
                      onCheckedChange={(checked) => setFormData({ ...formData, status: checked })}
                    />
                    <Label htmlFor="status">Active</Label>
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
                  <TableHead>Min - Max</TableHead>
                  <TableHead>ROI %</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {plans.map((plan) => (
                  <TableRow key={plan.id} className="hover:bg-primary/5">
                    <TableCell className="font-medium">{plan.name}</TableCell>
                    <TableCell>
                      ${Number(plan.min_amount).toFixed(2)} - ${Number(plan.max_amount).toFixed(2)}
                    </TableCell>
                    <TableCell>{Number(plan.roi_percent).toFixed(2)}%</TableCell>
                    <TableCell>{plan.duration_days} days</TableCell>
                    <TableCell>
                      <span className={plan.status ? "text-green-500" : "text-red-500"}>
                        {plan.status ? "Active" : "Inactive"}
                      </span>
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

export default AdminInvestmentPlans;
