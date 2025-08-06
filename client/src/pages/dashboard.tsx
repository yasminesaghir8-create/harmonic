import { useQuery } from "@tanstack/react-query";
import { useWebSocket } from "@/hooks/useWebSocket";
import { useEffect, useState } from "react";
import MarketConditionPanel from "@/components/MarketConditionPanel";
import ActivePatternsPanel from "@/components/ActivePatternsPanel";
import HalalScreeningPanel from "@/components/HalalScreeningPanel";
import TradingChart from "@/components/TradingChart";
import PatternPredictionPanel from "@/components/PatternPredictionPanel";
import TradingSignalsPanel from "@/components/TradingSignalsPanel";
import ActiveTradesPanel from "@/components/ActiveTradesPanel";
import PerformanceStats from "@/components/PerformanceStats";

export default function Dashboard() {
  const { isConnected, lastMessage } = useWebSocket();
  const [selectedSymbol, setSelectedSymbol] = useState("BTCUSDT");
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  // Fetch initial data
  const { data: patterns, refetch: refetchPatterns } = useQuery({
    queryKey: ['/api/patterns'],
  });

  const { data: signals, refetch: refetchSignals } = useQuery({
    queryKey: ['/api/signals'],
  });

  const { data: marketCondition, refetch: refetchMarketCondition } = useQuery({
    queryKey: ['/api/market-condition', selectedSymbol],
  });

  const { data: halalScreening, refetch: refetchHalalScreening } = useQuery({
    queryKey: ['/api/halal-screening'],
  });

  const { data: activeTrades, refetch: refetchTrades } = useQuery({
    queryKey: ['/api/trades'],
  });

  // Handle WebSocket messages
  useEffect(() => {
    if (lastMessage) {
      switch (lastMessage.type) {
        case 'pattern_created':
        case 'pattern_updated':
        case 'pattern_detected':
          refetchPatterns();
          break;
        case 'signal_created':
        case 'signal_generated':
          refetchSignals();
          break;
        case 'market_condition_updated':
          refetchMarketCondition();
          break;
        case 'trade_opened':
        case 'trade_updated':
          refetchTrades();
          break;
        default:
          // Trigger general refresh for unknown message types
          setRefreshTrigger(prev => prev + 1);
      }
    }
  }, [lastMessage, refetchPatterns, refetchSignals, refetchMarketCondition, refetchTrades]);

  return (
    <div className="min-h-screen bg-primary text-text-primary font-inter">
      {/* Header */}
      <header className="bg-secondary border-b border-border p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-4">
            <div className="bg-gradient-to-r from-accent-blue to-accent-pink p-2 rounded-lg">
              <i className="fas fa-chart-line text-white text-xl"></i>
            </div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-accent-blue to-accent-pink bg-clip-text text-transparent">
              HarmoniX AI
            </h1>
            <span className="text-sm text-muted bg-secondary px-3 py-1 rounded-full border border-border">
              v2.1 Pro
            </span>
          </div>
          
          <nav className="flex items-center space-x-6">
            <button className="text-text-primary hover:text-accent-blue transition-colors">
              <i className="fas fa-chart-area mr-2"></i>Charts
            </button>
            <button className="text-text-primary hover:text-accent-blue transition-colors">
              <i className="fas fa-robot mr-2"></i>AI Insights
            </button>
            <button className="text-text-primary hover:text-accent-blue transition-colors">
              <i className="fas fa-bell mr-2"></i>Signals
            </button>
            <button className="text-text-primary hover:text-accent-blue transition-colors">
              <i className="fas fa-cog mr-2"></i>Settings
            </button>
          </nav>
          
          <div className="flex items-center space-x-4">
            <div className="flex items-center space-x-2 bg-secondary px-3 py-2 rounded-lg border border-border">
              <div className={`w-2 h-2 rounded-full ${isConnected ? 'bg-success animate-pulse' : 'bg-error'}`}></div>
              <span className="text-sm">{isConnected ? 'Live' : 'Offline'}</span>
            </div>
            <button className="bg-accent-blue hover:bg-accent-blue/80 text-white px-4 py-2 rounded-lg transition-colors">
              <i className="fas fa-user mr-2"></i>Account
            </button>
          </div>
        </div>
      </header>

      {/* Main Dashboard */}
      <div className="max-w-7xl mx-auto p-6 grid grid-cols-12 gap-6">
        
        {/* Left Sidebar */}
        <div className="col-span-3 space-y-6">
          <MarketConditionPanel 
            condition={marketCondition} 
            symbol={selectedSymbol}
            refreshTrigger={refreshTrigger}
          />
          <ActivePatternsPanel 
            patterns={patterns || []} 
            onPatternSelect={(pattern) => setSelectedSymbol(pattern.symbol)}
          />
          <HalalScreeningPanel screenings={halalScreening || []} />
        </div>
        
        {/* Center - Chart */}
        <div className="col-span-6 space-y-6">
          <TradingChart 
            symbol={selectedSymbol}
            onSymbolChange={setSelectedSymbol}
            patterns={patterns || []}
          />
          <PatternPredictionPanel 
            symbol={selectedSymbol}
            patterns={patterns || []}
          />
        </div>
        
        {/* Right Sidebar */}
        <div className="col-span-3 space-y-6">
          <TradingSignalsPanel signals={signals || []} />
          <ActiveTradesPanel trades={activeTrades || []} />
          <PerformanceStats patterns={patterns || []} />
        </div>
      </div>
      
      {/* Bottom Status Bar */}
      <div className="fixed bottom-0 left-0 right-0 bg-secondary border-t border-border p-4">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center space-x-6">
            <div className="flex items-center space-x-2">
              <div className="w-2 h-2 bg-success rounded-full animate-pulse"></div>
              <span className="text-sm">Market Data Live</span>
            </div>
            <div className="flex items-center space-x-2">
              <i className="fas fa-robot text-accent-blue"></i>
              <span className="text-sm">AI Engine: Active</span>
            </div>
            <div className="flex items-center space-x-2">
              <i className="fas fa-telegram text-accent-blue"></i>
              <span className="text-sm">Telegram: Connected</span>
            </div>
          </div>
          
          <div className="flex items-center space-x-4 text-sm text-muted">
            <span>Last Update: {new Date().toLocaleTimeString()}</span>
            <span>Patterns Scanned: {patterns?.length || 0}</span>
            <span>CPU: 23%</span>
          </div>
        </div>
      </div>
    </div>
  );
}
