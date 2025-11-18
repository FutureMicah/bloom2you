import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Trophy, Medal, Award, TrendingUp, Zap } from "lucide-react";
import { motion } from "framer-motion";

interface LeaderboardUser {
  id: string;
  full_name: string;
  balance: number;
  is_premium: boolean;
  rank: number;
}

const Leaderboard = () => {
  const [topUsers, setTopUsers] = useState<LeaderboardUser[]>([]);
  const [userRank, setUserRank] = useState<number | null>(null);

  useEffect(() => {
    fetchLeaderboard();
  }, []);

  const fetchLeaderboard = async () => {
    try {
      const { data: users, error } = await supabase
        .from("profiles")
        .select("id, full_name, balance, is_premium")
        .order("balance", { ascending: false })
        .limit(10);

      if (error) throw error;

      const rankedUsers = users?.map((user, index) => ({
        ...user,
        rank: index + 1,
      })) || [];

      setTopUsers(rankedUsers);

      // Get current user's rank
      const { data: { user } } = await supabase.auth.getUser();
      if (user) {
        const userIndex = rankedUsers.findIndex(u => u.id === user.id);
        setUserRank(userIndex >= 0 ? userIndex + 1 : null);
      }
    } catch (error) {
      console.error("Error fetching leaderboard:", error);
    }
  };

  const getRankIcon = (rank: number) => {
    switch (rank) {
      case 1:
        return <Trophy className="w-6 h-6 text-yellow-400" style={{ filter: 'drop-shadow(0 0 8px rgba(250, 204, 21, 0.5))' }} />;
      case 2:
        return <Medal className="w-6 h-6 text-gray-400" style={{ filter: 'drop-shadow(0 0 8px rgba(156, 163, 175, 0.5))' }} />;
      case 3:
        return <Medal className="w-6 h-6 text-amber-600" style={{ filter: 'drop-shadow(0 0 8px rgba(217, 119, 6, 0.5))' }} />;
      default:
        return <Award className="w-5 h-5 text-muted-foreground" />;
    }
  };

  const getRankBadge = (rank: number) => {
    if (rank === 1) return <Badge className="bg-yellow-400/20 text-yellow-400 border-yellow-400/30">Platinum</Badge>;
    if (rank <= 3) return <Badge className="bg-primary/20 text-primary border-primary/30">Gold</Badge>;
    if (rank <= 10) return <Badge className="bg-purple-400/20 text-purple-400 border-purple-400/30">Silver</Badge>;
    return <Badge variant="secondary">Bronze</Badge>;
  };

  return (
    <Card className="glass-luxury border-border/50">
      <CardHeader className="border-b border-border/50">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <TrendingUp className="w-6 h-6 text-primary glow-primary" />
            <div>
              <CardTitle className="gradient-text">Top Investors</CardTitle>
              <p className="text-sm text-muted-foreground mt-1">
                Global leaderboard rankings
              </p>
            </div>
          </div>
          {userRank && (
            <Badge className="glass-panel border-primary/50 text-primary gap-2">
              <Zap className="w-3 h-3" />
              Your Rank: #{userRank}
            </Badge>
          )}
        </div>
      </CardHeader>
      <CardContent className="pt-6">
        <div className="space-y-3">
          {topUsers.map((user, index) => (
            <motion.div
              key={user.id}
              initial={{ opacity: 0, x: -20 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: index * 0.05 }}
              className={`flex items-center gap-4 p-4 rounded-lg glass-panel border border-border/50 hover:border-primary/50 transition-all hover-lift ${
                user.rank <= 3 ? 'glow-primary' : ''
              }`}
            >
              {/* Rank Icon */}
              <div className="flex-shrink-0">
                {getRankIcon(user.rank)}
              </div>

              {/* User Info */}
              <Avatar className="w-10 h-10 border-2 border-primary/30">
                <AvatarFallback className="bg-gradient-to-br from-primary/20 to-accent/20 text-foreground font-bold">
                  {user.full_name?.substring(0, 2).toUpperCase() || "??"}
                </AvatarFallback>
              </Avatar>

              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <p className="font-semibold truncate">{user.full_name || "Anonymous"}</p>
                  {user.is_premium && (
                    <Badge className="bg-premium-gold/20 text-premium-gold border-premium-gold/30 text-xs">
                      Premium
                    </Badge>
                  )}
                </div>
                <p className="text-sm text-muted-foreground">Rank #{user.rank}</p>
              </div>

              {/* Balance & Badge */}
              <div className="text-right">
                <p className="font-bold text-lg gradient-text">
                  ${user.balance.toLocaleString()}
                </p>
                {getRankBadge(user.rank)}
              </div>
            </motion.div>
          ))}
        </div>

        {topUsers.length === 0 && (
          <div className="text-center py-12 text-muted-foreground">
            No data available
          </div>
        )}
      </CardContent>
    </Card>
  );
};

export default Leaderboard;
