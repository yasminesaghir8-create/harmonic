import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface ActiveTradesPanelProps {
  trades: any[];
}

export default function ActiveTradesPanel({ trades }: ActiveTradesPanelProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();

  const updateTradeMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: any }) => {
      const response = await fetch(`/api/trades/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      
      if (!response.ok) throw new Error('Failed to update trade');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/trades'] });
      toast({
        title: "Trade Updated",
        description: "Trade has been successfully closed",
      });
    },
    onError: () => {
      toast({
        title: "Update Failed",
        description: "Failed to update trade",
        variant: "destructive"
      });
    }
  });

  const closeTrade = (trade: any) => {
    updateTradeMutation.mutate({
      id: trade.id,
      updates: {
        status: 'closed',
        closedAt: new Date().toISOString()
      }
    });
  };

  const getDirectionColor = (direction: string) => {
    return direction === 'long' ? 'bg-success/20 text-success' : 'bg-error/20 text-error';
  };

  const getPnLColor = (pnl: number) => {
    return pnl >= 0 ? 'text-success' : 'text-error';
  };

  const formatPnL = (pnl: number, pnlPercentage: number) => {
    const sign = pnl >= 0 ? '+' : '';
    return `${sign}$${pnl.toFixed(2)} (${sign}${pnlPercentage.toFixed(2)}%)`;
  };

  const calculatePnL = (trade: any) => {
    const direction = trade.direction === 'long' ? 1 : -1;
    const priceDiff = trade.currentPrice - trade.entryPrice;
    const pnl = direction * priceDiff * trade.size;
    const pnlPercentage = (priceDiff / trade.entryPrice) * 100 * direction;
    
    return { pnl, pnlPercentage };
  };

  const activeTrades = trades.filter(t => t.status === 'open');
  const totalPnL = activeTrades.reduce((sum, trade) => {
    const { pnl } = calculatePnL(trade);
    return sum + pnl;
  }, 0);
  
  const totalPnLPercentage = activeTrades.length > 0 ? 
    activeTrades.reduce((sum, trade) => {
      const { pnlPercentage } = calculatePnL(trade);
      return sum + pnlPercentage;
    }, 0) / activeTrades.length : 0;

  return (
    <div className="bg-secondary border border-border rounded-xl p-6">
      <h3 className="font-semibold text-lg mb-4">Active Trades</h3>
      
      <div className="space-y-3">
        {activeTrades.length > 0 ? (
          activeTrades.map((trade) => {
            const { pnl, pnlPercentage } = calculatePnL(trade);
            
            return (
              <div key={trade.id} className="bg-primary border border-border rounded-lg p-4 fade-in">
                <div className="flex items-center justify-between mb-2">
                  <span className="font-medium">{trade.symbol}</span>
                  <span className={`text-xs px-2 py-1 rounded ${getDirectionColor(trade.direction)}`}>
                    {trade.direction.toUpperCase()}
                  </span>
                </div>
                
                <div className="text-sm text-muted mb-2">
                  Entry: {trade.entryPrice.toFixed(4)} | Current: {trade.currentPrice.toFixed(4)}
                </div>
                
                <div className="flex items-center justify-between text-xs">
                  <span className={getPnLColor(pnl)}>
                    {formatPnL(pnl, pnlPercentage)}
                  </span>
                  <Button
                    onClick={() => closeTrade(trade)}
                    disabled={updateTradeMutation.isPending}
                    variant="outline"
                    size="sm"
                    className="text-error hover:text-error/80 border-error/30 hover:border-error/50 h-6 px-2"
                  >
                    {updateTradeMutation.isPending ? (
                      <i className="fas fa-spinner fa-spin text-xs"></i>
                    ) : (
                      'Close'
                    )}
                  </Button>
                </div>
                
                {/* Trade details */}
                <div className="mt-2 pt-2 border-t border-border text-xs text-muted">
                  <div className="flex justify-between">
                    <span>Size: {trade.size.toFixed(4)}</span>
                    <span>Age: {Math.floor((Date.now() - new Date(trade.openedAt).getTime()) / (1000 * 60))}m</span>
                  </div>
                </div>
              </div>
            );
          })
        ) : (
          <div className="text-center text-muted py-8">
            <i className="fas fa-chart-line text-3xl mb-2 opacity-50"></i>
            <p>No active trades</p>
            <p className="text-xs">Open trades will appear here when signals are executed</p>
          </div>
        )}
      </div>
      
      {activeTrades.length > 0 && (
        <div className="mt-4 pt-4 border-t border-border">
          <div className="flex items-center justify-between text-sm">
            <span>Total P&L:</span>
            <span className={`font-medium ${getPnLColor(totalPnL)}`}>
              {formatPnL(totalPnL, totalPnLPercentage)}
            </span>
          </div>
          
          <div className="mt-2 text-xs text-muted">
            <div className="flex justify-between">
              <span>Active Positions:</span>
              <span>{activeTrades.length}</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
