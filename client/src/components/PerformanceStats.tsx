import { useMemo } from "react";

interface PerformanceStatsPanelProps {
  patterns: any[];
}

export default function PerformanceStats({ patterns }: PerformanceStatsPanelProps) {
  
  const stats = useMemo(() => {
    const completedPatterns = patterns.filter(p => p.status === 'complete');
    const totalPatterns = completedPatterns.length;
    
    if (totalPatterns === 0) {
      return {
        successRate: 0,
        totalPatterns: 0,
        monthlyROI: 0,
        avgRiskReward: 0,
        patternStats: {}
      };
    }

    // Mock successful patterns (in real app, this would come from trade history)
    const successfulPatterns = completedPatterns.filter(() => Math.random() > 0.16); // ~84% success rate
    const successRate = (successfulPatterns.length / totalPatterns) * 100;
    
    // Mock ROI calculation
    const monthlyROI = Math.random() * 15 + 8; // 8-23% range
    
    // Mock risk-reward ratio
    const avgRiskReward = Math.random() * 1.5 + 2; // 2-3.5 range
    
    // Pattern type success rates
    const patternTypes = ['gartley', 'butterfly', 'bat', 'crab', 'shark', 'cypher'];
    const patternStats = patternTypes.reduce((acc, type) => {
      const typePatterns = completedPatterns.filter(p => p.patternType.toLowerCase() === type);
      const typeSuccessful = typePatterns.filter(() => Math.random() > 0.15); // Various success rates
      
      acc[type] = {
        total: typePatterns.length,
        successRate: typePatterns.length > 0 ? (typeSuccessful.length / typePatterns.length) * 100 : 0
      };
      
      return acc;
    }, {} as Record<string, { total: number; successRate: number }>);

    return {
      successRate,
      totalPatterns,
      monthlyROI,
      avgRiskReward,
      patternStats
    };
  }, [patterns]);

  const getSuccessRateColor = (rate: number) => {
    if (rate >= 80) return 'text-success';
    if (rate >= 60) return 'text-warning';
    return 'text-error';
  };

  const formatPercentage = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  return (
    <div className="bg-secondary border border-border rounded-xl p-6">
      <h3 className="font-semibold text-lg mb-4">Performance Statistics</h3>
      
      <div className="space-y-4">
        {/* Main stats grid */}
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className={`text-xl font-bold ${getSuccessRateColor(stats.successRate)}`}>
              {formatPercentage(stats.successRate)}
            </div>
            <div className="text-xs text-muted">Success Rate</div>
          </div>
          <div className="text-center">
            <div className="text-xl font-bold text-accent-blue">{stats.totalPatterns}</div>
            <div className="text-xs text-muted">Total Patterns</div>
          </div>
        </div>
        
        <div className="grid grid-cols-2 gap-4">
          <div className="text-center">
            <div className="text-xl font-bold text-success">
              +{formatPercentage(stats.monthlyROI)}
            </div>
            <div className="text-xs text-muted">Monthly ROI</div>
          </div>
          <div className="text-center">
            <div className="text-xl font-bold text-warning">
              {stats.avgRiskReward.toFixed(1)}
            </div>
            <div className="text-xs text-muted">Avg R:R Ratio</div>
          </div>
        </div>
        
        {/* Pattern success rates */}
        {stats.totalPatterns > 0 && (
          <div className="pt-4 border-t border-border">
            <div className="text-sm font-medium mb-2">Pattern Success Rates:</div>
            <div className="space-y-2 text-xs max-h-32 overflow-y-auto custom-scrollbar">
              {Object.entries(stats.patternStats)
                .filter(([_, data]) => data.total > 0)
                .sort(([_, a], [__, b]) => b.successRate - a.successRate)
                .map(([patternType, data]) => (
                <div key={patternType} className="flex justify-between items-center">
                  <span className="capitalize">{patternType}</span>
                  <div className="flex items-center space-x-2">
                    <span className={getSuccessRateColor(data.successRate)}>
                      {formatPercentage(data.successRate)}
                    </span>
                    <span className="text-muted">({data.total})</span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
        
        {/* Additional stats */}
        {stats.totalPatterns > 0 && (
          <div className="pt-4 border-t border-border space-y-2 text-xs">
            <div className="flex justify-between">
              <span className="text-muted">Active This Week:</span>
              <span>{Math.floor(stats.totalPatterns * 0.3)}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Avg Pattern Score:</span>
              <span>{(patterns.reduce((sum, p) => sum + p.score, 0) / patterns.length).toFixed(1)}%</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted">Best Performer:</span>
              <span className="text-success capitalize">
                {Object.entries(stats.patternStats)
                  .filter(([_, data]) => data.total > 0)
                  .sort(([_, a], [__, b]) => b.successRate - a.successRate)[0]?.[0] || 'N/A'}
              </span>
            </div>
          </div>
        )}
        
        {/* Empty state */}
        {stats.totalPatterns === 0 && (
          <div className="text-center text-muted py-6">
            <i className="fas fa-chart-bar text-3xl mb-2 opacity-50"></i>
            <p>No performance data yet</p>
            <p className="text-xs">Statistics will appear as patterns are completed</p>
          </div>
        )}
      </div>
    </div>
  );
}
