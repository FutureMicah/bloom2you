import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft, Crown } from "lucide-react";

const Premium = () => {
  return (
    <div className="min-h-screen gradient-dark p-8">
      <div className="container mx-auto max-w-4xl">
        <Link to="/dashboard">
          <Button variant="ghost" className="mb-6"><ArrowLeft className="w-4 h-4 mr-2" />Back to Dashboard</Button>
        </Link>
        <Card className="bg-card border-primary">
          <CardHeader>
            <div className="flex items-center gap-3">
              <Crown className="w-8 h-8 text-primary" />
              <CardTitle className="text-3xl">Premium Membership</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            <div>
              <p className="text-5xl font-bold text-primary mb-2">$200</p>
              <p className="text-muted-foreground">One-time payment • Lifetime access</p>
            </div>
            <div className="space-y-2">
              <p className="font-semibold text-lg">Unlock all features:</p>
              <ul className="space-y-2 text-muted-foreground">
                <li>✓ Exchange (Spot Trading)</li>
                <li>✓ Multi-Wallets & API Keys</li>
                <li>✓ KYC Fast-Track</li>
                <li>✓ Advanced Charts</li>
                <li>✓ Priority Support</li>
              </ul>
            </div>
            <Button className="w-full bg-primary hover:bg-primary/90 text-primary-foreground" size="lg">
              Upgrade to Premium
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default Premium;
