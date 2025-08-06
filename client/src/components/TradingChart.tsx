import { useQuery } from "@tanstack/react-query";
import { useState, useEffect, useMemo } from "react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Button } from "@/components/ui/button";

interface TradingChartProps {
  symbol: string;
  onSymbolChange: (symbol: string) => void;
  patterns: any[];
}

interface PatternPoint {
  price: number;
  timestamp: number;
}

export default function TradingChart({ symbol, onSymbolChange, patterns }: TradingChartProps) {
  const [selectedTimeframe, setSelectedTimeframe] = useState("1h");
  const [currentPrice, setCurrentPrice] = useState<number>(0);

  // Fetch market data
  const { data: ticker } = useQuery({
    queryKey: ['/api/market/ticker', symbol],
    refetchInterval: 5000, // Update every 5 seconds
  });

  const { data: candles } = useQuery({
    queryKey: ['/api/market/candles', symbol, selectedTimeframe],
  });

  // Update current price when ticker changes
  useEffect(() => {
    if (ticker?.price) {
      setCurrentPrice(ticker.price);
    }
  }, [ticker]);

  // Get active patterns for current symbol
  const activePatterns = useMemo(() => 
    patterns.filter(p => p.symbol === symbol && (p.status === 'complete' || p.status === 'forming')),
    [patterns, symbol]
  );

  const getPatternColor = (pattern: any) => {
    return pattern.direction === 'bullish' ? '#89B4FA' : '#F38BA8';
  };

  const formatPrice = (price: any) => {
    if (typeof price === 'object' && price?.price) {
      return price.price;
    }
    return typeof price === 'number' ? price : 0;
  };

  const renderPatternSVG = () => {
    if (activePatterns.length === 0) return null;

    const pattern = activePatterns[0]; // Show first active pattern
    
    if (!pattern.pointX || !pattern.pointA || !pattern.pointB || !pattern.pointC) {
      return null;
    }

    const pointX = { price: formatPrice(pattern.pointX), timestamp: pattern.pointX.timestamp || 0 };
    const pointA = { price: formatPrice(pattern.pointA), timestamp: pattern.pointA.timestamp || 0 };
    const pointB = { price: formatPrice(pattern.pointB), timestamp: pattern.pointB.timestamp || 0 };
    const pointC = { price: formatPrice(pattern.pointC), timestamp: pattern.pointC.timestamp || 0 };
    const pointD = pattern.pointD ? { price: formatPrice(pattern.pointD), timestamp: pattern.pointD.timestamp || 0 } : null;
    const predictedD = pattern.predictedPointD ? { price: formatPrice(pattern.predictedPointD), timestamp: pattern.predictedPointD.timestamp || 0 } : null;

    // Normalize coordinates for SVG (0-400 width, 0-300 height)
    const prices = [pointX.price, pointA.price, pointB.price, pointC.price];
    if (pointD) prices.push(pointD.price);
    if (predictedD) prices.push(predictedD.price);
    
    const minPrice = Math.min(...prices);
    const maxPrice = Math.max(...prices);
    const priceRange = maxPrice - minPrice;
    
    const getY = (price: number) => 250 - ((price - minPrice) / priceRange) * 200;
    const getX = (index: number) => 50 + (index * 70);

    const color = getPatternColor(pattern);

    return (
      <svg className="w-full h-full" viewBox="0 0 400 300" xmlns="http://www.w3.org/2000/svg">
        {/* Pattern lines */}
        <path 
          d={`M${getX(0)} ${getY(pointX.price)} L${getX(1)} ${getY(pointA.price)} L${getX(2)} ${getY(pointB.price)} L${getX(3)} ${getY(pointC.price)}${pointD ? ` L${getX(4)} ${getY(pointD.price)}` : ''}`}
          stroke={color} 
          strokeWidth="2" 
          fill="none" 
          opacity="0.8"
        />
        
        {/* Internal pattern lines */}
        <path 
          d={`M${getX(0)} ${getY(pointX.price)} L${getX(2)} ${getY(pointB.price)} M${getX(1)} ${getY(pointA.price)} L${getX(3)} ${getY(pointC.price)}${pointD ? ` M${getX(2)} ${getY(pointB.price)} L${getX(4)} ${getY(pointD.price)}` : ''}`}
          stroke={color} 
          strokeWidth="1" 
          fill="none" 
          opacity="0.6" 
          strokeDasharray="3,3"
        />
        
        {/* Predicted D if pattern is forming */}
        {!pointD && predictedD && (
          <>
            <path 
              d={`M${getX(3)} ${getY(pointC.price)} L${getX(4)} ${getY(predictedD.price)}`}
              stroke={color} 
              strokeWidth="2" 
              fill="none" 
              opacity="0.5" 
              strokeDasharray="5,5"
            />
            <circle cx={getX(4)} cy={getY(predictedD.price)} r="4" fill={color} opacity="0.7" />
            <text x={getX(4)} y={getY(predictedD.price) - 10} fill={color} fontSize="12" textAnchor="middle">
              Pred D
            </text>
          </>
        )}
        
        {/* Pattern points */}
        <circle cx={getX(0)} cy={getY(pointX.price)} r="4" fill="#A6E3A1" />
        <circle cx={getX(1)} cy={getY(pointA.price)} r="4" fill="#F38BA8" />
        <circle cx={getX(2)} cy={getY(pointB.price)} r="4" fill="#F9E2AF" />
        <circle cx={getX(3)} cy={getY(pointC.price)} r="4" fill="#89B4FA" />
        {pointD && <circle cx={getX(4)} cy={getY(pointD.price)} r="4" fill="#CDD6F4" />}
        
        {/* Labels */}
        <text x={getX(0)} y={getY(pointX.price) + 20} fill="#A6E3A1" fontSize="12" textAnchor="middle">X</text>
        <text x={getX(1)} y={getY(pointA.price) - 10} fill="#F38BA8" fontSize="12" textAnchor="middle">A</text>
        <text x={getX(2)} y={getY(pointB.price) + 20} fill="#F9E2AF" fontSize="12" textAnchor="middle">B</text>
        <text x={getX(3)} y={getY(pointC.price) - 10} fill="#89B4FA" fontSize="12" textAnchor="middle">C</text>
        {pointD && <text x={getX(4)} y={getY(pointD.price) + 20} fill="#CDD6F4" fontSize="12" textAnchor="middle">D</text>}
      </svg>
    );
  };

  const symbols = ["BTCUSDT", "ETHUSDT", "BNBUSDT", "ADAUSDT", "DOTUSDT", "LINKUSDT", "XRPUSDT"];
  const timeframes = ["1h", "4h", "1d"];

  return (
    <div className="bg-secondary border border-border rounded-xl p-6 h-[600px]">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center space-x-4">
          <Select value={symbol} onValueChange={onSymbolChange}>
            <SelectTrigger className="w-32">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {symbols.map((s) => (
                <SelectItem key={s} value={s}>{s}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          
          <div className="flex items-center space-x-2">
            {timeframes.map((tf) => (
              <Button
                key={tf}
                variant={selectedTimeframe === tf ? "default" : "outline"}
                size="sm"
                onClick={() => setSelectedTimeframe(tf)}
                className={selectedTimeframe === tf ? "bg-accent-blue text-white" : ""}
              >
                {tf.toUpperCase()}
              </Button>
            ))}
          </div>
        </div>
        
        <div className="flex items-center space-x-2">
          <span className="text-2xl font-bold">{currentPrice.toFixed(2)}</span>
          {ticker && (
            <span className={`text-sm ${ticker.changePercent24h >= 0 ? 'text-success' : 'text-error'}`}>
              {ticker.changePercent24h >= 0 ? '+' : ''}{ticker.changePercent24h.toFixed(2)}%
            </span>
          )}
        </div>
      </div>
      
      {/* Chart Container */}
      <div className="relative w-full h-full bg-primary rounded-lg border border-border overflow-hidden">
        {/* Chart background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-primary via-secondary to-primary opacity-90"></div>
        
        {/* Grid lines */}
        <div className="absolute inset-0 opacity-20">
          <div className="w-full h-full" style={{
            backgroundImage: `
              linear-gradient(to right, var(--border-color) 1px, transparent 1px),
              linear-gradient(to bottom, var(--border-color) 1px, transparent 1px)
            `,
            backgroundSize: '50px 40px'
          }} />
        </div>
        
        {/* Pattern overlay */}
        <div className="absolute inset-4 flex items-center justify-center">
          {activePatterns.length > 0 ? (
            renderPatternSVG()
          ) : (
            <div className="text-center text-muted">
              <i className="fas fa-chart-line text-4xl mb-3 opacity-50"></i>
              <p>No active patterns for {symbol}</p>
              <p className="text-sm">AI is analyzing price movements...</p>
            </div>
          )}
        </div>
        
        {/* Pattern info overlay */}
        {activePatterns.length > 0 && (
          <div className="absolute top-4 right-4 bg-secondary/90 border border-border rounded-lg p-3">
            <div className="text-sm font-medium mb-2">
              Active Pattern: {activePatterns[0].patternType}
            </div>
            <div className="text-xs space-y-1 text-muted">
              <div>Status: {activePatterns[0].status}</div>
              <div>Direction: {activePatterns[0].direction}</div>
              <div>Score: {Math.round(activePatterns[0].score)}%</div>
              {activePatterns[0].completionProbability && (
                <div>Completion: {Math.round(activePatterns[0].completionProbability * 100)}%</div>
              )}
            </div>
          </div>
        )}
        
        {/* AI prediction box for forming patterns */}
        {activePatterns.length > 0 && activePatterns[0].status === 'forming' && activePatterns[0].predictedPointD && (
          <div className="absolute bottom-4 left-4 bg-accent-blue/10 border border-accent-blue/30 rounded-lg p-3">
            <div className="text-sm font-medium text-accent-blue mb-1">AI Prediction</div>
            <div className="text-xs text-muted">
              <div>Predicted D: {formatPrice(activePatterns[0].predictedPointD).toFixed(4)}</div>
              {activePatterns[0].completionProbability && (
                <div>Probability: {Math.round(activePatterns[0].completionProbability * 100)}%</div>
              )}
            </div>
          </div>
        )}
        
        {/* Current price indicator */}
        <div className="absolute top-1/2 right-2 bg-accent-blue/20 border border-accent-blue/50 rounded px-2 py-1">
          <div className="text-xs font-medium text-accent-blue">
            ${currentPrice.toFixed(2)}
          </div>
        </div>
      </div>
    </div>
  );
}
