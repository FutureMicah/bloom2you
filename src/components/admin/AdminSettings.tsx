import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { Save } from "lucide-react";
import { motion } from "framer-motion";

const AdminSettings = () => {
  const [settings, setSettings] = useState({
    site_name: "",
    site_email: "",
    currency: "",
    logo: "",
  });
  const [settingsId, setSettingsId] = useState<string | null>(null);
  const { toast } = useToast();

  useEffect(() => {
    fetchSettings();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from("settings")
        .select("*")
        .single();

      if (error && error.code !== 'PGRST116') throw error;
      
      if (data) {
        setSettings({
          site_name: data.site_name || "",
          site_email: data.site_email || "",
          currency: data.currency || "",
          logo: data.logo || "",
        });
        setSettingsId(data.id);
      }
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  const saveSettings = async () => {
    try {
      if (settingsId) {
        const { error } = await supabase
          .from("settings")
          .update(settings)
          .eq("id", settingsId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from("settings")
          .insert(settings);

        if (error) throw error;
      }

      toast({
        title: "Success",
        description: "Settings updated successfully",
      });

      fetchSettings();
    } catch (error: any) {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    }
  };

  return (
    <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }}>
      <Card className="glass-panel border-0">
        <CardHeader>
          <CardTitle className="text-2xl">Platform Settings</CardTitle>
        </CardHeader>
        <CardContent className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <Label htmlFor="site_name">Site Name</Label>
              <Input
                id="site_name"
                value={settings.site_name}
                onChange={(e) => setSettings({ ...settings, site_name: e.target.value })}
                className="glass-panel"
              />
            </div>

            <div>
              <Label htmlFor="site_email">Support Email</Label>
              <Input
                id="site_email"
                type="email"
                value={settings.site_email}
                onChange={(e) => setSettings({ ...settings, site_email: e.target.value })}
                className="glass-panel"
              />
            </div>

            <div>
              <Label htmlFor="currency">Default Currency</Label>
              <Input
                id="currency"
                value={settings.currency}
                onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                placeholder="e.g., USDT, BTC"
                className="glass-panel"
              />
            </div>

            <div>
              <Label htmlFor="logo">Logo URL</Label>
              <Input
                id="logo"
                value={settings.logo}
                onChange={(e) => setSettings({ ...settings, logo: e.target.value })}
                placeholder="https://..."
                className="glass-panel"
              />
            </div>
          </div>

          <Button onClick={saveSettings} className="w-full md:w-auto">
            <Save className="w-4 h-4 mr-2" />
            Save Settings
          </Button>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default AdminSettings;
