import { useMemo, useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";

interface PatternPredictionPanelProps {
  symbol: string;
  patterns: any[];
}

interface PredictionScenario {
  label: string;
  displayLabel: string;
  price: number;
  probability: number;
  expectedReturn: number;
  timeframe: string;
}

export default function PatternPredictionPanel({ symbol, patterns }: PatternPredictionPanelProps) {
  const [selectedPatternId, setSelectedPatternId] = useState<string | null>(null);

  // Get forming patterns for the current symbol
  const formingPatterns = useMemo(() => 
    patterns.filter(p => p.symbol === symbol && p.status === 'forming'),
    [patterns, symbol]
  );

  // Select pattern to analyze
  const selectedPattern = selectedPatternId ? 
    formingPatterns.find(p => p.id === selectedPatternId) : 
    formingPatterns[0];

  // Fetch AI prediction if we have a forming pattern
  const { data: prediction, isLoading } = useQuery({
    queryKey: ['/api/predict/point-d', selectedPattern?.id],
    enabled: !!selectedPattern,
    queryFn: async () => {
      if (!selectedPattern) return null;
      
      const response = await fetch('/api/predict/point-d', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          patternType: selectedPattern.patternType,
          direction: selectedPattern.direction,
          pointX: selectedPattern.pointX,
          pointA: selectedPattern.pointA,
          pointB: selectedPattern.pointB,
          pointC: selectedPattern.pointC,
          marketVolatility: 0.4 // Default volatility
        })
      });
      
      if (!response.ok) throw new Error('Failed to fetch prediction');
      return response.json();
    }
  });

  const generateMockScenarios = (pattern: any): PredictionScenario[] => {
    if (!pattern.predictedPointD) return [];
    
    const predictedPrice = typeof pattern.predictedPointD === 'object' ? 
      pattern.predictedPointD.price : pattern.predictedPointD;
    const currentPrice = typeof pattern.pointC === 'object' ? 
      pattern.pointC.price : pattern.pointC;
    
    const direction = pattern.direction === 'bullish' ? 1 : -1;
    const baseReturn = ((predictedPrice - currentPrice) / currentPrice) * 100 * direction;
    
    return [
      {
        label: 'best_case',
        displayLabel: 'Best Case',
        price: predictedPrice * (1 + (direction * 0.02)),
        probability: 25,
        expectedReturn: baseReturn * 1.5,
        timeframe: '4-6 hours'
      },
      {
        label: 'most_likely',
        displayLabel: 'Most Likely',
        price: predictedPrice,
        probability: 60,
        expectedReturn: baseReturn,
        timeframe: '6-12 hours'
      },
      {
        label: 'worst_case',
        displayLabel: 'Worst Case',
        price: predictedPrice * (1 + (direction * -0.015)),
        probability: 15,
        expectedReturn: baseReturn * 0.5,
        timeframe: '8-16 hours'
      }
    ];
  };

  const scenarios = prediction?.scenarios ? 
    prediction.scenarios.map((s: any) => ({
      label: s.label,
      displayLabel: s.label.split('_').map((w: string) => 
        w.charAt(0).toUpperCase() + w.slice(1)
      ).join(' '),
      price: s.pointD.price,
      probability: s.probability * 100,
      expectedReturn: s.expectedReturn,
      timeframe: prediction.completionTimeframe ? 
        `${prediction.completionTimeframe.min}-${prediction.completionTimeframe.max} hours` :
        'TBD'
    })) :
    selectedPattern ? generateMockScenarios(selectedPattern) : [];

  const getScenarioColor = (label: string) => {
    switch (label) {
      case 'best_case': return 'text-success';
      case 'most_likely': return 'text-accent-blue';
      case 'worst_case': return 'text-warning';
      default: return 'text-muted';
    }
  };

  const getScenarioBg = (label: string) => {
    switch (label) {
      case 'best_case': return 'bg-primary border-border';
      case 'most_likely': return 'bg-accent-blue/10 border-accent-blue/30';
      case 'worst_case': return 'bg-primary border-border';
      default: return 'bg-primary border-border';
    }
  };

  if (formingPatterns.length === 0) {
    return (
      <div className="bg-secondary border border-border rounded-xl p-6">
        <h3 className="font-semibold text-lg mb-4">AI Pattern Completion Analysis</h3>
        <div className="text-center text-muted py-8">
          <i className="fas fa-robot text-3xl mb-3"></i>
          <p>No forming patterns detected for {symbol}</p>
          <p className="text-sm">AI predictions will appear when incomplete patterns are found</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-secondary border border-border rounded-xl p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="font-semibold text-lg">AI Pattern Completion Analysis</h3>
        {formingPatterns.length > 1 && (
          <select 
            className="bg-primary border border-border rounded px-3 py-1 text-sm"
            value={selectedPatternId || formingPatterns[0].id}
            onChange={(e) => setSelectedPatternId(e.target.value)}
          >
            {formingPatterns.map((pattern) => (
              <option key={pattern.id} value={pattern.id}>
                {pattern.patternType} - {Math.round(pattern.score)}%
              </option>
            ))}
          </select>
        )}
      </div>
      
      {selectedPattern && (
        <div className="space-y-4">
          {/* Pattern info */}
          <div className="bg-primary border border-border rounded-lg p-3">
            <div className="flex items-center justify-between text-sm">
              <span className="font-medium">
                {selectedPattern.patternType} ({selectedPattern.direction})
              </span>
              <span className="text-muted">
                Current at Point C: {
                  typeof selectedPattern.pointC === 'object' ? 
                  selectedPattern.pointC.price?.toFixed(4) : 
                  selectedPattern.pointC?.toFixed(4)
                }
              </span>
            </div>
          </div>

          {/* Prediction scenarios */}
          {isLoading ? (
            <div className="text-center py-8">
              <i className="fas fa-spinner fa-spin text-2xl text-accent-blue mb-2"></i>
              <p className="text-sm text-muted">Analyzing pattern with AI...</p>
            </div>
          ) : scenarios.length > 0 ? (
            <div className="grid grid-cols-3 gap-4">
              {scenarios.map((scenario) => (
                <Card key={scenario.label} className={`${getScenarioBg(scenario.label)} border rounded-lg p-4 text-center`}>
                  <CardContent className="p-0">
                    <div className={`${getScenarioColor(scenario.label)} text-xl font-bold mb-1`}>
                      {scenario.displayLabel}
                    </div>
                    <div className="text-sm text-muted mb-2">
                      D at {scenario.price.toFixed(4)}
                    </div>
                    <div className="text-xs mb-1">
                      Probability: {scenario.probability.toFixed(0)}%
                    </div>
                    <div className={`text-xs ${scenario.expectedReturn >= 0 ? 'text-success' : 'text-error'}`}>
                      {scenario.expectedReturn >= 0 ? '+' : ''}{scenario.expectedReturn.toFixed(1)}% Expected
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <div className="text-center text-muted py-4">
              <p>Unable to generate predictions</p>
              <p className="text-xs">Pattern data insufficient for AI analysis</p>
            </div>
          )}

          {/* Risk factors */}
          {prediction?.riskFactors && prediction.riskFactors.length > 0 && (
            <div className="bg-warning/10 border border-warning/30 rounded-lg p-3">
              <div className="text-sm font-medium text-warning mb-2">
                <i className="fas fa-exclamation-triangle mr-2"></i>
                Risk Factors
              </div>
              <ul className="text-xs text-muted space-y-1">
                {prediction.riskFactors.map((factor: string, index: number) => (
                  <li key={index}>• {factor}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Overall confidence */}
          {(prediction?.overallConfidence || selectedPattern.completionProbability) && (
            <div className="text-center">
              <div className="text-sm text-muted mb-1">Overall AI Confidence</div>
              <div className="text-2xl font-bold text-accent-blue">
                {prediction?.overallConfidence ? 
                  `${Math.round(prediction.overallConfidence * 100)}%` :
                  `${Math.round(selectedPattern.completionProbability * 100)}%`
                }
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
