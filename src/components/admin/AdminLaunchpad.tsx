import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { useToast } from "@/hooks/use-toast";
import { Plus, Edit, Trash2, Rocket } from "lucide-react";
import { motion } from "framer-motion";

interface Token {
  id: string;
  symbol: string;
  name: string;
}

interface LaunchpadProject {
  id: string;
  name: string;
  description: string;
  price: number;
  total_supply: number;
  allocation_per_user: number;
  start_at: string;
  end_at: string;
  status: string;
}

const AdminLaunchpad = () => {
  const [projects, setProjects] = useState<LaunchpadProject[]>([]);
  const [tokens, setTokens] = useState<Token[]>([]);
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingProject, setEditingProject] = useState<LaunchpadProject | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    token_id: "",
    description: "",
    price: 0,
    total_supply: 0,
    allocation_per_user: 0,
    start_at: "",
    end_at: "",
    status: "draft"
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchTokens();
    fetchProjects();
  }, []);

  const fetchTokens = async () => {
    try {
      const { data, error } = await supabase.from("tokens").select("id, symbol, name");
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

  const fetchProjects = async () => {
    try {
      const { data, error } = await supabase
        .from("launchpad_projects")
        .select("*")
        .order("created_at", { ascending: false });

      if (error) throw error;
      setProjects(data || []);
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
      if (editingProject) {
        const { error } = await supabase
          .from("launchpad_projects")
          .update(formData)
          .eq("id", editingProject.id);
        if (error) throw error;
        toast({ title: "Success", description: "Project updated successfully" });
      } else {
        const { error } = await supabase.from("launchpad_projects").insert(formData);
        if (error) throw error;
        toast({ title: "Success", description: "Project created successfully" });
      }
      fetchProjects();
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
    if (!confirm("Are you sure you want to delete this project?")) return;
    try {
      const { error } = await supabase.from("launchpad_projects").delete().eq("id", id);
      if (error) throw error;
      toast({ title: "Success", description: "Project deleted successfully" });
      fetchProjects();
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
      token_id: "",
      description: "",
      price: 0,
      total_supply: 0,
      allocation_per_user: 0,
      start_at: "",
      end_at: "",
      status: "draft"
    });
    setEditingProject(null);
  };

  const openEditDialog = (project: LaunchpadProject) => {
    setEditingProject(project);
    setFormData({
      name: project.name,
      token_id: "",
      description: project.description,
      price: project.price,
      total_supply: project.total_supply,
      allocation_per_user: project.allocation_per_user,
      start_at: project.start_at,
      end_at: project.end_at,
      status: project.status
    });
    setIsDialogOpen(true);
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Card className="glass-panel border-0">
        <CardHeader>
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Rocket className="w-6 h-6 text-primary" />
              <CardTitle className="text-2xl">Launchpad Management</CardTitle>
            </div>
            <Dialog open={isDialogOpen} onOpenChange={(open) => { setIsDialogOpen(open); if (!open) resetForm(); }}>
              <DialogTrigger asChild>
                <Button className="glass-panel">
                  <Plus className="w-4 h-4 mr-2" />
                  Create Project
                </Button>
              </DialogTrigger>
              <DialogContent className="glass-panel max-w-2xl max-h-[90vh] overflow-y-auto">
                <DialogHeader>
                  <DialogTitle>{editingProject ? "Edit Project" : "Create New Launchpad Project"}</DialogTitle>
                </DialogHeader>
                <form onSubmit={handleSubmit} className="space-y-4">
                  <div>
                    <Label>Project Name</Label>
                    <Input
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Future Token Sale"
                      required
                      className="glass-panel"
                    />
                  </div>
                  <div>
                    <Label>Token</Label>
                    <Select value={formData.token_id} onValueChange={(value) => setFormData({ ...formData, token_id: value })}>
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
                    <Label>Description</Label>
                    <Textarea
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Project description..."
                      className="glass-panel min-h-[100px]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <Label>Price (USDT)</Label>
                      <Input
                        type="number"
                        step="0.00000001"
                        value={formData.price}
                        onChange={(e) => setFormData({ ...formData, price: parseFloat(e.target.value) })}
                        className="glass-panel"
                      />
                    </div>
                    <div>
                      <Label>Total Supply</Label>
                      <Input
                        type="number"
                        step="0.00000001"
                        value={formData.total_supply}
                        onChange={(e) => setFormData({ ...formData, total_supply: parseFloat(e.target.value) })}
                        className="glass-panel"
                      />
                    </div>
                    <div>
                      <Label>Allocation Per User</Label>
                      <Input
                        type="number"
                        step="0.00000001"
                        value={formData.allocation_per_user}
                        onChange={(e) => setFormData({ ...formData, allocation_per_user: parseFloat(e.target.value) })}
                        className="glass-panel"
                      />
                    </div>
                    <div>
                      <Label>Status</Label>
                      <Select value={formData.status} onValueChange={(value) => setFormData({ ...formData, status: value })}>
                        <SelectTrigger className="glass-panel">
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectItem value="draft">Draft</SelectItem>
                          <SelectItem value="live">Live</SelectItem>
                          <SelectItem value="closed">Closed</SelectItem>
                          <SelectItem value="cancelled">Cancelled</SelectItem>
                        </SelectContent>
                      </Select>
                    </div>
                    <div>
                      <Label>Start Date</Label>
                      <Input
                        type="datetime-local"
                        value={formData.start_at}
                        onChange={(e) => setFormData({ ...formData, start_at: e.target.value })}
                        className="glass-panel"
                      />
                    </div>
                    <div>
                      <Label>End Date</Label>
                      <Input
                        type="datetime-local"
                        value={formData.end_at}
                        onChange={(e) => setFormData({ ...formData, end_at: e.target.value })}
                        className="glass-panel"
                      />
                    </div>
                  </div>
                  <Button type="submit" className="w-full">
                    {editingProject ? "Update Project" : "Create Project"}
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
                  <TableHead>Project</TableHead>
                  <TableHead>Price</TableHead>
                  <TableHead>Supply</TableHead>
                  <TableHead>Allocation</TableHead>
                  <TableHead>Start Date</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {projects.map((project) => (
                  <TableRow key={project.id} className="hover:bg-primary/5">
                    <TableCell className="font-medium">{project.name}</TableCell>
                    <TableCell>${Number(project.price).toFixed(4)}</TableCell>
                    <TableCell>{Number(project.total_supply).toLocaleString()}</TableCell>
                    <TableCell>{Number(project.allocation_per_user).toLocaleString()}</TableCell>
                    <TableCell>{new Date(project.start_at).toLocaleDateString()}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          project.status === "live"
                            ? "default"
                            : project.status === "closed"
                            ? "secondary"
                            : "destructive"
                        }
                      >
                        {project.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      <div className="flex gap-2">
                        <Button size="sm" variant="outline" onClick={() => openEditDialog(project)} className="glass-panel">
                          <Edit className="w-3 h-3" />
                        </Button>
                        <Button size="sm" variant="destructive" onClick={() => handleDelete(project.id)}>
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

export default AdminLaunchpad;
