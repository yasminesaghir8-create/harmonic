interface ActivePatternsPanelProps {
  patterns: any[];
  onPatternSelect: (pattern: any) => void;
}

export default function ActivePatternsPanel({ patterns, onPatternSelect }: ActivePatternsPanelProps) {
  const getPatternStatusColor = (status: string) => {
    switch (status) {
      case 'complete': return 'bg-success/20 text-success';
      case 'forming': return 'bg-warning/20 text-warning';
      default: return 'bg-muted/20 text-muted';
    }
  };

  const getDirectionColor = (direction: string) => {
    return direction === 'bullish' ? 'text-success' : 'text-error';
  };

  const formatPrice = (price: any) => {
    if (typeof price === 'object' && price?.price) {
      return price.price.toFixed(4);
    }
    return typeof price === 'number' ? price.toFixed(4) : 'N/A';
  };

  const getPatternIcon = (patternType: string) => {
    const icons: Record<string, string> = {
      'gartley': '🦋',
      'bat': '🦇',
      'butterfly': '🦋',
      'crab': '🦀',
      'shark': '🦈',
      'cypher': '🔐'
    };
    return icons[patternType.toLowerCase()] || '📊';
  };

  const activePatterns = patterns.filter(p => p.status === 'complete' || p.status === 'forming');

  return (
    <div className="bg-secondary border border-border rounded-xl p-6">
      <h3 className="font-semibold text-lg mb-4">Active Harmonic Patterns</h3>
      
      <div className="space-y-3 max-h-80 overflow-y-auto">
        {activePatterns.length > 0 ? (
          activePatterns.map((pattern) => (
            <div 
              key={pattern.id}
              className="bg-primary border border-border rounded-lg p-4 hover:border-accent-blue/50 transition-colors cursor-pointer"
              onClick={() => onPatternSelect(pattern)}
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center space-x-2">
                  <span>{getPatternIcon(pattern.patternType)}</span>
                  <span className="font-medium">{pattern.symbol} - {pattern.patternType}</span>
                </div>
                <span className={`text-xs px-2 py-1 rounded ${getPatternStatusColor(pattern.status)}`}>
                  {pattern.status === 'complete' ? pattern.direction.toUpperCase() : 'FORMING'}
                </span>
              </div>
              
              <div className="flex items-center justify-between text-sm text-muted">
                <span>
                  {pattern.status === 'complete' && pattern.pointD ? 
                    `D: ${formatPrice(pattern.pointD)}` :
                    pattern.predictedPointD ? `Pred D: ${formatPrice(pattern.predictedPointD)}` :
                    `C: ${formatPrice(pattern.pointC)}`
                  }
                </span>
                <span>Score: {Math.round(pattern.score)}%</span>
              </div>
              
              {pattern.status === 'complete' && pattern.entry && (
                <div className="mt-2 text-xs">
                  <span className={getDirectionColor(pattern.direction)}>Entry: {pattern.entry.toFixed(4)}</span>
                  {pattern.takeProfit1 && (
                    <>
                      {' | '}
                      <span className="text-success">TP1: {pattern.takeProfit1.toFixed(4)}</span>
                    </>
                  )}
                  {pattern.stopLoss && (
                    <>
                      {' | '}
                      <span className="text-error">SL: {pattern.stopLoss.toFixed(4)}</span>
                    </>
                  )}
                </div>
              )}
              
              {pattern.status === 'forming' && pattern.completionProbability && (
                <div className="mt-2 text-xs">
                  <span className="text-muted">
                    AI Completion Prob: {Math.round(pattern.completionProbability * 100)}%
                  </span>
                </div>
              )}
            </div>
          ))
        ) : (
          <div className="text-center text-muted py-8">
            <i className="fas fa-chart-line text-3xl mb-2"></i>
            <p>No active patterns detected</p>
            <p className="text-xs">AI engine is scanning for new opportunities...</p>
          </div>
        )}
      </div>
      
      {activePatterns.length > 0 && (
        <button className="w-full mt-4 text-accent-blue hover:text-accent-blue/80 text-sm font-medium transition-colors">
          View All Patterns <i className="fas fa-arrow-right ml-1"></i>
        </button>
      )}
    </div>
  );
}
