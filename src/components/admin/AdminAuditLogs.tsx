import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Search, Download, Filter, Shield } from "lucide-react";
import { motion } from "framer-motion";
import { useToast } from "@/hooks/use-toast";

interface AuditLog {
  id: string;
  admin_id: string | null;
  action_key: string | null;
  old_value: string | null;
  new_value: string | null;
  note: string | null;
  created_at: string;
}

const AdminAuditLogs = () => {
  const [logs, setLogs] = useState<AuditLog[]>([]);
  const [searchTerm, setSearchTerm] = useState("");
  const [actionFilter, setActionFilter] = useState("all");
  const { toast } = useToast();

  useEffect(() => {
    fetchLogs();
  }, []);

  const fetchLogs = async () => {
    try {
      const { data, error } = await supabase
        .from("ncf_action_logs")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(500);

      if (error) throw error;
      setLogs(data || []);
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const exportLogs = () => {
    const csvContent = [
      ["Date", "Admin ID", "Action", "Old Value", "New Value", "Note"],
      ...filteredLogs.map(log => [
        new Date(log.created_at).toLocaleString(),
        log.admin_id || "System",
        log.action_key || "",
        log.old_value || "",
        log.new_value || "",
        log.note || "",
      ]),
    ]
      .map(row => row.map(cell => `"${cell}"`).join(","))
      .join("\n");

    const blob = new Blob([csvContent], { type: "text/csv" });
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `audit-logs-${new Date().toISOString()}.csv`;
    a.click();
  };

  const filteredLogs = logs.filter(log => {
    const matchesSearch = 
      log.action_key?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.note?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      log.admin_id?.toLowerCase().includes(searchTerm.toLowerCase());
    
    const matchesFilter = 
      actionFilter === "all" || 
      log.action_key?.includes(actionFilter);

    return matchesSearch && matchesFilter;
  });

  const getActionBadge = (action: string | null) => {
    if (!action) return <Badge variant="secondary">Unknown</Badge>;
    
    if (action.includes("balance")) return <Badge className="bg-primary/20 text-primary">Balance</Badge>;
    if (action.includes("withdrawal")) return <Badge className="bg-danger/20 text-danger">Withdrawal</Badge>;
    if (action.includes("premium")) return <Badge className="bg-premium-gold/20 text-premium-gold">Premium</Badge>;
    if (action.includes("deposit")) return <Badge className="bg-success/20 text-success">Deposit</Badge>;
    
    return <Badge variant="secondary">{action}</Badge>;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
    >
      <Card className="glass-luxury border-border/50">
        <CardHeader className="border-b border-border/50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Shield className="w-6 h-6 text-primary glow-primary" />
              <div>
                <CardTitle className="gradient-text">Audit Logs</CardTitle>
                <p className="text-sm text-muted-foreground mt-1">
                  Complete action history & compliance tracking
                </p>
              </div>
            </div>
            <Button onClick={exportLogs} className="gap-2" variant="outline">
              <Download className="w-4 h-4" />
              Export CSV
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-6">
          <div className="flex gap-4 mb-6">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-3 w-4 h-4 text-muted-foreground" />
              <Input
                placeholder="Search logs..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 glass-panel border-border/50"
              />
            </div>
            <Select value={actionFilter} onValueChange={setActionFilter}>
              <SelectTrigger className="w-48 glass-panel border-border/50">
                <Filter className="w-4 h-4 mr-2" />
                <SelectValue placeholder="Filter by action" />
              </SelectTrigger>
              <SelectContent className="glass-luxury border-border/50">
                <SelectItem value="all">All Actions</SelectItem>
                <SelectItem value="balance">Balance Changes</SelectItem>
                <SelectItem value="withdrawal">Withdrawals</SelectItem>
                <SelectItem value="deposit">Deposits</SelectItem>
                <SelectItem value="premium">Premium</SelectItem>
              </SelectContent>
            </Select>
          </div>

          <div className="rounded-lg border border-border/50 overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent border-border/50">
                  <TableHead>Timestamp</TableHead>
                  <TableHead>Action Type</TableHead>
                  <TableHead>Admin ID</TableHead>
                  <TableHead>Details</TableHead>
                  <TableHead>Note</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLogs.map((log) => (
                  <TableRow key={log.id} className="border-border/50 hover:bg-primary/5">
                    <TableCell className="font-mono text-xs">
                      {new Date(log.created_at).toLocaleString()}
                    </TableCell>
                    <TableCell>{getActionBadge(log.action_key)}</TableCell>
                    <TableCell className="font-mono text-xs">
                      {log.admin_id ? log.admin_id.substring(0, 8) + "..." : "System"}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-xs text-muted-foreground">
                      {log.old_value && <div>Old: {JSON.parse(log.old_value).balance || "N/A"}</div>}
                      {log.new_value && <div>New: {JSON.parse(log.new_value).balance || "N/A"}</div>}
                    </TableCell>
                    <TableCell className="max-w-xs truncate text-sm">
                      {log.note || "-"}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>

          {filteredLogs.length === 0 && (
            <div className="text-center py-12 text-muted-foreground">
              No audit logs found matching your criteria
            </div>
          )}
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default AdminAuditLogs;
