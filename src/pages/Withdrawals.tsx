import { Link } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";

const Withdrawals = () => {
  return (
    <div className="min-h-screen gradient-dark p-8">
      <div className="container mx-auto max-w-4xl">
        <Link to="/dashboard">
          <Button variant="ghost" className="mb-6"><ArrowLeft className="w-4 h-4 mr-2" />Back to Dashboard</Button>
        </Link>
        <h1 className="text-4xl font-bold mb-8">Withdraw Funds</h1>
        <p className="text-muted-foreground">Withdrawal functionality coming soon...</p>
      </div>
    </div>
  );
};

export default Withdrawals;
