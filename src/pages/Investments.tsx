import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { ArrowLeft } from "lucide-react";

const Investments = () => {
  return (
    <div className="min-h-screen gradient-dark p-8">
      <div className="container mx-auto max-w-6xl">
        <Link to="/dashboard">
          <Button variant="ghost" className="mb-6"><ArrowLeft className="w-4 h-4 mr-2" />Back to Dashboard</Button>
        </Link>
        <h1 className="text-4xl font-bold mb-8">Investment Plans</h1>
        <div className="grid md:grid-cols-3 gap-6">
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Bronze Plan</CardTitle>
              <CardDescription>$100 - $999</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-primary mb-4">5% ROI</p>
              <p className="text-muted-foreground">7 days duration</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Silver Plan</CardTitle>
              <CardDescription>$1,000 - $4,999</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-primary mb-4">7.5% ROI</p>
              <p className="text-muted-foreground">14 days duration</p>
            </CardContent>
          </Card>
          <Card className="bg-card border-border">
            <CardHeader>
              <CardTitle>Gold Plan</CardTitle>
              <CardDescription>$5,000 - $100,000</CardDescription>
            </CardHeader>
            <CardContent>
              <p className="text-3xl font-bold text-primary mb-4">10% ROI</p>
              <p className="text-muted-foreground">30 days duration</p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
};

export default Investments;
