import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";

interface TradingSignalsPanelProps {
  signals: any[];
}

export default function TradingSignalsPanel({ signals }: TradingSignalsPanelProps) {
  const { toast } = useToast();
  const queryClient = useQueryClient();
  const [copiedSignalId, setCopiedSignalId] = useState<string | null>(null);

  // Mutation to update signal status
  const updateSignalMutation = useMutation({
    mutationFn: async ({ id, updates }: { id: string; updates: any }) => {
      const response = await fetch(`/api/signals/${id}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });
      
      if (!response.ok) throw new Error('Failed to update signal');
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['/api/signals'] });
    }
  });

  const getSignalTypeColor = (signalType: string) => {
    switch (signalType) {
      case 'buy': return 'bg-success/10 border-success/30';
      case 'sell': return 'bg-error/10 border-error/30';
      case 'reversal_alert': return 'bg-warning/10 border-warning/30';
      default: return 'bg-muted/10 border-muted/30';
    }
  };

  const getSignalTypeLabel = (signalType: string) => {
    switch (signalType) {
      case 'buy': return 'BUY SIGNAL';
      case 'sell': return 'SELL SIGNAL';
      case 'reversal_alert': return 'REVERSAL ALERT';
      default: return signalType.toUpperCase();
    }
  };

  const getSignalTypeLabelColor = (signalType: string) => {
    switch (signalType) {
      case 'buy': return 'text-success';
      case 'sell': return 'text-error';
      case 'reversal_alert': return 'text-warning';
      default: return 'text-muted';
    }
  };

  const formatSignalMessage = (signal: any) => {
    let message = `🚨 ${getSignalTypeLabel(signal.signalType)} 🚨\n\n`;
    message += `Symbol: ${signal.symbol}\n`;
    message += `Entry: ${signal.entry.toFixed(4)}\n`;
    
    if (signal.signalType !== 'reversal_alert') {
      message += `Stop Loss: ${signal.stopLoss.toFixed(4)}\n`;
      message += `Take Profit 1: ${signal.takeProfit1.toFixed(4)}\n`;
      
      if (signal.takeProfit2) {
        message += `Take Profit 2: ${signal.takeProfit2.toFixed(4)}\n`;
      }
      
      const riskReward = Math.abs(signal.takeProfit1 - signal.entry) / Math.abs(signal.entry - signal.stopLoss);
      message += `Risk/Reward: 1:${riskReward.toFixed(2)}\n`;
    }
    
    message += `Confidence: ${Math.round(signal.confidence * 100)}%\n`;
    message += `\nGenerated: ${new Date(signal.createdAt).toLocaleString()}`;
    
    return message;
  };

  const copyToClipboard = async (signal: any) => {
    try {
      const message = formatSignalMessage(signal);
      await navigator.clipboard.writeText(message);
      setCopiedSignalId(signal.id);
      
      toast({
        title: "Signal Copied",
        description: "Signal has been copied to clipboard",
      });
      
      setTimeout(() => setCopiedSignalId(null), 2000);
    } catch (error) {
      toast({
        title: "Copy Failed",
        description: "Failed to copy signal to clipboard",
        variant: "destructive"
      });
    }
  };

  const dismissSignal = (signal: any) => {
    updateSignalMutation.mutate({
      id: signal.id,
      updates: { status: 'expired' }
    });
  };

  const activeSignals = signals.filter(s => s.status === 'active').slice(0, 10);

  return (
    <div className="bg-secondary border border-border rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-lg">Live Trading Signals</h3>
        <Button
          variant="ghost"
          size="sm"
          className="text-accent-blue hover:text-accent-blue/80"
          onClick={() => window.location.reload()}
        >
          <i className="fas fa-sync-alt"></i>
        </Button>
      </div>
      
      <div className="space-y-4 max-h-80 overflow-y-auto custom-scrollbar">
        {activeSignals.length > 0 ? (
          activeSignals.map((signal) => (
            <div 
              key={signal.id}
              className={`${getSignalTypeColor(signal.signalType)} border rounded-lg p-4 slide-in`}
            >
              <div className="flex items-center justify-between mb-2">
                <span className={`font-medium ${getSignalTypeLabelColor(signal.signalType)}`}>
                  {getSignalTypeLabel(signal.signalType)}
                </span>
                <div className="flex items-center space-x-2">
                  <span className="text-xs text-muted">
                    {new Date(signal.createdAt).toLocaleTimeString()}
                  </span>
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => dismissSignal(signal)}
                    className="text-muted hover:text-error h-6 w-6 p-0"
                  >
                    <i className="fas fa-times text-xs"></i>
                  </Button>
                </div>
              </div>
              
              <div className="text-sm mb-2">
                {signal.symbol} - Confidence: {Math.round(signal.confidence * 100)}%
              </div>
              
              {signal.signalType !== 'reversal_alert' ? (
                <div className="text-xs space-y-1 text-muted">
                  <div>
                    <span className={signal.signalType === 'buy' ? 'text-accent-blue' : 'text-accent-pink'}>
                      Entry:
                    </span> {signal.entry.toFixed(4)}
                  </div>
                  <div>
                    <span className="text-success">TP1:</span> {signal.takeProfit1.toFixed(4)}
                    {signal.takeProfit2 && (
                      <>
                        {' | '}
                        <span className="text-success">TP2:</span> {signal.takeProfit2.toFixed(4)}
                      </>
                    )}
                  </div>
                  <div>
                    <span className="text-error">SL:</span> {signal.stopLoss.toFixed(4)}
                  </div>
                </div>
              ) : (
                <div className="text-xs text-muted">
                  Consider closing opposite positions for {signal.symbol}
                </div>
              )}
              
              <Button
                onClick={() => copyToClipboard(signal)}
                disabled={copiedSignalId === signal.id}
                className={`w-full mt-3 text-xs py-2 transition-colors ${
                  signal.signalType === 'buy' ? 
                    'bg-success hover:bg-success/80' :
                    signal.signalType === 'sell' ?
                      'bg-error hover:bg-error/80' :
                      'bg-warning hover:bg-warning/80 text-primary'
                } text-white`}
              >
                {copiedSignalId === signal.id ? (
                  <>
                    <i className="fas fa-check mr-2"></i>
                    Copied!
                  </>
                ) : (
                  <>
                    <i className="fas fa-copy mr-2"></i>
                    Copy to Telegram
                  </>
                )}
              </Button>
            </div>
          ))
        ) : (
          <div className="text-center text-muted py-8">
            <i className="fas fa-signal text-3xl mb-2 opacity-50"></i>
            <p>No active signals</p>
            <p className="text-xs">AI is monitoring patterns for trading opportunities...</p>
          </div>
        )}
      </div>
      
      {signals.length > activeSignals.length && (
        <div className="mt-4 text-center">
          <Button variant="outline" size="sm">
            View All Signals ({signals.length})
          </Button>
        </div>
      )}
    </div>
  );
}
