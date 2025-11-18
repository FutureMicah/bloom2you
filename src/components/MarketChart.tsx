import { useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { TrendingUp, TrendingDown, Activity } from "lucide-react";
import { motion } from "framer-motion";

interface MarketData {
  price: number;
  change24h: number;
  volume24h: number;
  high24h: number;
  low24h: number;
}

const MarketChart = () => {
  const [selectedCrypto, setSelectedCrypto] = useState("BTC");
  const [marketData, setMarketData] = useState<MarketData>({
    price: 45678.90,
    change24h: 3.45,
    volume24h: 28500000000,
    high24h: 46123.50,
    low24h: 44890.20,
  });
  const [priceHistory, setPriceHistory] = useState<number[]>([]);

  useEffect(() => {
    // Simulate real-time price updates
    const interval = setInterval(() => {
      setMarketData(prev => {
        const newPrice = prev.price + (Math.random() - 0.5) * 100;
        const newChange = ((newPrice - prev.price) / prev.price) * 100;
        
        return {
          ...prev,
          price: newPrice,
          change24h: newChange,
        };
      });
    }, 3000);

    // Generate initial price history
    const history = Array.from({ length: 50 }, (_, i) => {
      return 45000 + Math.sin(i / 5) * 1000 + Math.random() * 500;
    });
    setPriceHistory(history);

    return () => clearInterval(interval);
  }, []);

  const isPositive = marketData.change24h >= 0;

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      transition={{ duration: 0.5 }}
    >
      <Card className="glass-luxury border-border/50 overflow-hidden">
        <CardHeader className="border-b border-border/50 pb-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <Activity className="w-6 h-6 text-primary glow-primary" />
              <CardTitle className="gradient-text">Live Market</CardTitle>
            </div>
            <Select value={selectedCrypto} onValueChange={setSelectedCrypto}>
              <SelectTrigger className="w-32 glass-panel border-border/50">
                <SelectValue />
              </SelectTrigger>
              <SelectContent className="glass-luxury border-border/50">
                <SelectItem value="BTC">BTC/USD</SelectItem>
                <SelectItem value="ETH">ETH/USD</SelectItem>
                <SelectItem value="USDT">USDT/USD</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent className="pt-6 space-y-6">
          {/* Price Display */}
          <div className="flex items-baseline justify-between">
            <div>
              <div className="text-4xl font-bold gradient-text">
                ${marketData.price.toLocaleString('en-US', { 
                  minimumFractionDigits: 2, 
                  maximumFractionDigits: 2 
                })}
              </div>
              <div className={`flex items-center gap-2 mt-2 ${isPositive ? 'text-success' : 'text-danger'}`}>
                {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
                <span className="text-lg font-semibold">
                  {isPositive ? '+' : ''}{marketData.change24h.toFixed(2)}%
                </span>
              </div>
            </div>
            <div className="text-right text-sm text-muted-foreground space-y-1">
              <div>24h High: <span className="text-success">${marketData.high24h.toLocaleString()}</span></div>
              <div>24h Low: <span className="text-danger">${marketData.low24h.toLocaleString()}</span></div>
              <div>Volume: <span className="text-foreground">${(marketData.volume24h / 1e9).toFixed(2)}B</span></div>
            </div>
          </div>

          {/* Mini Chart */}
          <div className="relative h-32 w-full">
            <svg className="w-full h-full" viewBox="0 0 500 100" preserveAspectRatio="none">
              <defs>
                <linearGradient id="chartGradient" x1="0%" y1="0%" x2="0%" y2="100%">
                  <stop offset="0%" stopColor="hsl(var(--primary))" stopOpacity="0.3" />
                  <stop offset="100%" stopColor="hsl(var(--primary))" stopOpacity="0" />
                </linearGradient>
              </defs>
              
              {/* Chart Line */}
              <polyline
                fill="none"
                stroke="hsl(var(--primary))"
                strokeWidth="2"
                points={priceHistory
                  .map((price, i) => {
                    const x = (i / (priceHistory.length - 1)) * 500;
                    const y = 100 - ((price - 44000) / 3000) * 100;
                    return `${x},${y}`;
                  })
                  .join(' ')}
                className="drop-shadow-[0_0_8px_hsl(var(--primary))]"
              />
              
              {/* Chart Fill */}
              <polygon
                fill="url(#chartGradient)"
                points={
                  priceHistory
                    .map((price, i) => {
                      const x = (i / (priceHistory.length - 1)) * 500;
                      const y = 100 - ((price - 44000) / 3000) * 100;
                      return `${x},${y}`;
                    })
                    .join(' ') + ' 500,100 0,100'
                }
              />
            </svg>
            
            {/* Animated Pulse */}
            <motion.div
              className="absolute top-1/2 right-0 w-3 h-3 rounded-full bg-primary"
              animate={{
                scale: [1, 1.5, 1],
                opacity: [1, 0.5, 1],
              }}
              transition={{
                duration: 2,
                repeat: Infinity,
                ease: "easeInOut",
              }}
              style={{ boxShadow: '0 0 20px hsl(var(--primary))' }}
            />
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
};

export default MarketChart;
