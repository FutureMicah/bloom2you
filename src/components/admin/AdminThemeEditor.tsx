import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Slider } from "@/components/ui/slider";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useToast } from "@/hooks/use-toast";
import { Palette, Save, RotateCcw } from "lucide-react";
import { motion } from "framer-motion";

const AdminThemeEditor = () => {
  const [themeTokens, setThemeTokens] = useState({
    primary_bg: "#06060a",
    surface: "rgba(255,255,255,0.03)",
    accent_gradient: ["#00E6C3", "#7C46FF"],
    premium_gold: "#F5C542",
    glass_blur: 18,
    font_primary: "Inter",
    font_heading: "Satoshi Variable",
    floating_coins_enabled: true,
    coin_count: { desktop: 24, mobile: 6 }
  });
  const [coinConfig, setCoinConfig] = useState({
    enabled: true,
    maxCoinsDesktop: 24,
    maxCoinsMobile: 6,
    cursorReaction: { strength: 0.4, radius: 180 }
  });
  const { toast } = useToast();

  useEffect(() => {
    fetchThemeSettings();
  }, []);

  const fetchThemeSettings = async () => {
    try {
      const { data: themeData } = await supabase
        .from("admin_ui_settings")
        .select("value_json")
        .eq("keyname", "theme_tokens")
        .single();

      const { data: coinData } = await supabase
        .from("admin_ui_settings")
        .select("value_json")
        .eq("keyname", "coin_canvas_config")
        .single();

      if (themeData) setThemeTokens(themeData.value_json as any);
      if (coinData) setCoinConfig(coinData.value_json as any);
    } catch (error: any) {
      console.error("Error fetching theme settings:", error);
    }
  };

  const saveThemeSettings = async () => {
    try {
      const { error: themeError } = await supabase
        .from("admin_ui_settings")
        .upsert({
          keyname: "theme_tokens",
          value_json: themeTokens
        });

      const { error: coinError } = await supabase
        .from("admin_ui_settings")
        .upsert({
          keyname: "coin_canvas_config",
          value_json: coinConfig
        });

      if (themeError || coinError) throw themeError || coinError;

      toast({
        title: "Success",
        description: "Theme settings saved successfully. Refresh to see changes.",
      });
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
          <div className="flex justify-between items-center">
            <div className="flex items-center gap-2">
              <Palette className="w-6 h-6 text-primary" />
              <CardTitle className="text-2xl">Theme & Visual Editor</CardTitle>
            </div>
            <div className="flex gap-2">
              <Button onClick={() => fetchThemeSettings()} variant="outline" className="glass-panel">
                <RotateCcw className="w-4 h-4 mr-2" />
                Reset
              </Button>
              <Button onClick={saveThemeSettings} className="glass-panel">
                <Save className="w-4 h-4 mr-2" />
                Save & Publish
              </Button>
            </div>
          </div>
        </CardHeader>
        <CardContent>
          <Tabs defaultValue="colors" className="space-y-6">
            <TabsList className="glass-panel grid w-full grid-cols-4">
              <TabsTrigger value="colors">Colors</TabsTrigger>
              <TabsTrigger value="effects">Effects</TabsTrigger>
              <TabsTrigger value="typography">Typography</TabsTrigger>
              <TabsTrigger value="animations">Animations</TabsTrigger>
            </TabsList>

            <TabsContent value="colors" className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div className="space-y-2">
                  <Label>Primary Background</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={themeTokens.primary_bg}
                      onChange={(e) => setThemeTokens({ ...themeTokens, primary_bg: e.target.value })}
                      className="w-20 h-10"
                    />
                    <Input
                      value={themeTokens.primary_bg}
                      onChange={(e) => setThemeTokens({ ...themeTokens, primary_bg: e.target.value })}
                      className="glass-panel"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Premium Gold</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={themeTokens.premium_gold}
                      onChange={(e) => setThemeTokens({ ...themeTokens, premium_gold: e.target.value })}
                      className="w-20 h-10"
                    />
                    <Input
                      value={themeTokens.premium_gold}
                      onChange={(e) => setThemeTokens({ ...themeTokens, premium_gold: e.target.value })}
                      className="glass-panel"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Accent Gradient Start</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={themeTokens.accent_gradient[0]}
                      onChange={(e) => setThemeTokens({
                        ...themeTokens,
                        accent_gradient: [e.target.value, themeTokens.accent_gradient[1]]
                      })}
                      className="w-20 h-10"
                    />
                    <Input
                      value={themeTokens.accent_gradient[0]}
                      onChange={(e) => setThemeTokens({
                        ...themeTokens,
                        accent_gradient: [e.target.value, themeTokens.accent_gradient[1]]
                      })}
                      className="glass-panel"
                    />
                  </div>
                </div>
                <div className="space-y-2">
                  <Label>Accent Gradient End</Label>
                  <div className="flex gap-2">
                    <Input
                      type="color"
                      value={themeTokens.accent_gradient[1]}
                      onChange={(e) => setThemeTokens({
                        ...themeTokens,
                        accent_gradient: [themeTokens.accent_gradient[0], e.target.value]
                      })}
                      className="w-20 h-10"
                    />
                    <Input
                      value={themeTokens.accent_gradient[1]}
                      onChange={(e) => setThemeTokens({
                        ...themeTokens,
                        accent_gradient: [themeTokens.accent_gradient[0], e.target.value]
                      })}
                      className="glass-panel"
                    />
                  </div>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="effects" className="space-y-6">
              <div className="space-y-4">
                <div>
                  <Label>Glass Blur Intensity: {themeTokens.glass_blur}px</Label>
                  <Slider
                    value={[themeTokens.glass_blur]}
                    onValueChange={([value]) => setThemeTokens({ ...themeTokens, glass_blur: value })}
                    min={0}
                    max={40}
                    step={1}
                    className="mt-2"
                  />
                </div>
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={themeTokens.floating_coins_enabled}
                    onCheckedChange={(checked) => setThemeTokens({ ...themeTokens, floating_coins_enabled: checked })}
                  />
                  <Label>Enable Floating Coins Effect</Label>
                </div>
              </div>
            </TabsContent>

            <TabsContent value="typography" className="space-y-6">
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <Label>Body Font</Label>
                  <Input
                    value={themeTokens.font_primary}
                    onChange={(e) => setThemeTokens({ ...themeTokens, font_primary: e.target.value })}
                    className="glass-panel mt-2"
                  />
                </div>
                <div>
                  <Label>Heading Font</Label>
                  <Input
                    value={themeTokens.font_heading}
                    onChange={(e) => setThemeTokens({ ...themeTokens, font_heading: e.target.value })}
                    className="glass-panel mt-2"
                  />
                </div>
              </div>
            </TabsContent>

            <TabsContent value="animations" className="space-y-6">
              <div className="space-y-4">
                <div className="flex items-center space-x-2">
                  <Switch
                    checked={coinConfig.enabled}
                    onCheckedChange={(checked) => setCoinConfig({ ...coinConfig, enabled: checked })}
                  />
                  <Label>Enable 3D Coin Animation</Label>
                </div>
                <div>
                  <Label>Desktop Coin Count: {coinConfig.maxCoinsDesktop}</Label>
                  <Slider
                    value={[coinConfig.maxCoinsDesktop]}
                    onValueChange={([value]) => setCoinConfig({ ...coinConfig, maxCoinsDesktop: value })}
                    min={0}
                    max={50}
                    step={1}
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label>Mobile Coin Count: {coinConfig.maxCoinsMobile}</Label>
                  <Slider
                    value={[coinConfig.maxCoinsMobile]}
                    onValueChange={([value]) => setCoinConfig({ ...coinConfig, maxCoinsMobile: value })}
                    min={0}
                    max={20}
                    step={1}
                    className="mt-2"
                  />
                </div>
                <div>
                  <Label>Cursor Reaction Strength: {coinConfig.cursorReaction.strength}</Label>
                  <Slider
                    value={[coinConfig.cursorReaction.strength]}
                    onValueChange={([value]) => setCoinConfig({
                      ...coinConfig,
                      cursorReaction: { ...coinConfig.cursorReaction, strength: value }
                    })}
                    min={0}
                    max={1}
                    step={0.1}
                    className="mt-2"
                  />
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <div className="mt-8 p-4 glass-panel rounded-lg">
            <h3 className="text-lg font-semibold mb-2">Live Preview</h3>
            <div 
              className="h-40 rounded-lg flex items-center justify-center"
              style={{
                background: `linear-gradient(135deg, ${themeTokens.accent_gradient[0]}, ${themeTokens.accent_gradient[1]})`,
              }}
            >
              <div className="text-white text-2xl font-bold" style={{ fontFamily: themeTokens.font_heading }}>
                Future 2.0
              </div>
            </div>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default AdminThemeEditor;
