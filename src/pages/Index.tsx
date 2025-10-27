import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowRight, TrendingUp, Shield, Zap } from "lucide-react";

const Index = () => {
  return (
    <div className="min-h-screen gradient-dark">
      {/* Header */}
      <header className="container mx-auto px-4 py-6 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <div className="w-10 h-10 rounded-full bg-primary/20 border-2 border-primary glow-effect flex items-center justify-center">
            <TrendingUp className="text-primary w-6 h-6" />
          </div>
          <span className="text-2xl font-bold text-primary">Future 2.0</span>
        </div>
        <Link to="/auth">
          <Button variant="outline" className="border-primary text-primary hover:bg-primary hover:text-primary-foreground">
            Sign In
          </Button>
        </Link>
      </header>

      {/* Hero Section */}
      <main className="container mx-auto px-4 py-20">
        <div className="text-center max-w-4xl mx-auto space-y-8">
          <h1 className="text-5xl md:text-7xl font-bold leading-tight">
            The Future of
            <span className="text-primary block mt-2">Smart Investing</span>
          </h1>
          <p className="text-xl text-muted-foreground max-w-2xl mx-auto">
            Join the next generation investment platform with secure crypto trading,
            premium features, and AI-powered insights.
          </p>
          <div className="flex gap-4 justify-center">
            <Link to="/auth">
              <Button size="lg" className="bg-primary hover:bg-primary/90 text-primary-foreground gap-2">
                Get Started <ArrowRight className="w-5 h-5" />
              </Button>
            </Link>
          </div>
        </div>

        {/* Features */}
        <div className="grid md:grid-cols-3 gap-8 mt-20">
          <div className="bg-card border border-border rounded-lg p-6 space-y-4">
            <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center">
              <TrendingUp className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-xl font-semibold">Smart Investment Plans</h3>
            <p className="text-muted-foreground">
              Choose from Bronze, Silver, and Gold plans with ROI up to 10% over 30 days.
            </p>
          </div>

          <div className="bg-card border border-border rounded-lg p-6 space-y-4">
            <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center">
              <Shield className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-xl font-semibold">Secure & Transparent</h3>
            <p className="text-muted-foreground">
              Bank-grade security with full transaction tracking and admin verification.
            </p>
          </div>

          <div className="bg-card border border-border rounded-lg p-6 space-y-4">
            <div className="w-12 h-12 rounded-lg bg-primary/20 flex items-center justify-center">
              <Zap className="w-6 h-6 text-primary" />
            </div>
            <h3 className="text-xl font-semibold">Premium Features</h3>
            <p className="text-muted-foreground">
              Unlock exchange trading, KYC fast-track, and multi-wallet support for $200.
            </p>
          </div>
        </div>
      </main>
    </div>
  );
};

export default Index;
