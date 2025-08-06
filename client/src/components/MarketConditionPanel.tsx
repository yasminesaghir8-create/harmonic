import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";

interface MarketConditionPanelProps {
  condition: any;
  symbol: string;
  refreshTrigger: number;
}

export default function MarketConditionPanel({ condition, symbol, refreshTrigger }: MarketConditionPanelProps) {
  const { data: ticker, refetch: refetchTicker } = useQuery({
    queryKey: ['/api/market/ticker', symbol],
  });

  useEffect(() => {
    refetchTicker();
  }, [symbol, refreshTrigger, refetchTicker]);

  const sentiment = condition?.sentiment || 'neutral';
  const confidence = condition?.confidence ? Math.round(condition.confidence * 100) : 50;
  const aiScore = condition?.aiScore || 5.0;
  const activePatterns = condition?.activePatterns || 0;

  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'bullish': return 'text-success';
      case 'bearish': return 'text-error';
      default: return 'text-warning';
    }
  };

  const getSentimentBg = (sentiment: string) => {
    switch (sentiment) {
      case 'bullish': return 'from-success/20 to-success/10 border-success/30';
      case 'bearish': return 'from-error/20 to-error/10 border-error/30';
      default: return 'from-warning/20 to-warning/10 border-warning/30';
    }
  };

  return (
    <div className="bg-secondary border border-border rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-lg">AI Market Analysis</h3>
        <div className="flex items-center space-x-2">
          <div className="w-2 h-2 bg-success rounded-full animate-pulse"></div>
          <span className="text-xs text-muted">Real-time</span>
        </div>
      </div>
      
      <div className="space-y-4">
        <div className={`bg-gradient-to-r ${getSentimentBg(sentiment)} border rounded-lg p-4`}>
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm font-medium">Overall Sentiment</span>
            <span className={`font-bold ${getSentimentColor(sentiment)} uppercase`}>
              {sentiment}
            </span>
          </div>
          <div className="w-full bg-border rounded-full h-2">
            <div 
              className="bg-gradient-to-r from-success to-accent-blue h-2 rounded-full transition-all duration-500" 
              style={{ width: `${confidence}%` }}
            ></div>
          </div>
          <div className="text-xs text-muted mt-1">Confidence: {confidence}%</div>
        </div>
        
        <div className="grid grid-cols-2 gap-3">
          <div className="text-center">
            <div className="text-2xl font-bold text-success">{aiScore.toFixed(1)}</div>
            <div className="text-xs text-muted">AI Score</div>
          </div>
          <div className="text-center">
            <div className="text-2xl font-bold text-accent-blue">{activePatterns}</div>
            <div className="text-xs text-muted">Active Patterns</div>
          </div>
        </div>
        
        {ticker && (
          <div className="mt-4 p-3 bg-primary border border-border rounded-lg">
            <div className="text-sm font-medium mb-1">{symbol}</div>
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold">${ticker.price?.toFixed(2)}</span>
              <span className={`text-sm ${ticker.changePercent24h >= 0 ? 'text-success' : 'text-error'}`}>
                {ticker.changePercent24h >= 0 ? '+' : ''}{ticker.changePercent24h?.toFixed(2)}%
              </span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
