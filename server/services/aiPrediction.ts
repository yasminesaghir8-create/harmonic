import { PatternPoint } from './patternDetection';

export interface PredictionScenario {
  label: 'best_case' | 'most_likely' | 'worst_case';
  pointD: PatternPoint;
  probability: number;
  expectedReturn: number;
}

export interface AIPatternPrediction {
  scenarios: PredictionScenario[];
  overallConfidence: number;
  completionTimeframe: {
    min: number; // hours
    max: number; // hours
    most_likely: number; // hours
  };
  riskFactors: string[];
}

export class AIPredictionService {
  
  static predictPointDCompletion(
    patternType: string,
    direction: 'bullish' | 'bearish',
    pointX: PatternPoint,
    pointA: PatternPoint,
    pointB: PatternPoint,
    pointC: PatternPoint,
    marketVolatility: number = 0.5,
    volumeProfile: number[] = []
  ): AIPatternPrediction {
    
    const xaRange = Math.abs(pointA.price - pointX.price);
    const abRange = Math.abs(pointB.price - pointA.price);
    const bcRange = Math.abs(pointC.price - pointB.price);
    
    // Calculate expected Point D based on pattern type and Fibonacci ratios
    const expectedDLevels = this.calculateExpectedDLevels(
      patternType, 
      direction, 
      pointX, 
      pointA, 
      pointB, 
      pointC
    );
    
    // Generate prediction scenarios
    const scenarios: PredictionScenario[] = [
      {
        label: 'best_case',
        pointD: {
          price: expectedDLevels.optimal,
          timestamp: pointC.timestamp + (this.estimateCompletionTime(patternType, 'fast') * 60 * 60 * 1000)
        },
        probability: 0.25,
        expectedReturn: this.calculateExpectedReturn(pointC.price, expectedDLevels.optimal, direction)
      },
      {
        label: 'most_likely',
        pointD: {
          price: expectedDLevels.typical,
          timestamp: pointC.timestamp + (this.estimateCompletionTime(patternType, 'normal') * 60 * 60 * 1000)
        },
        probability: 0.60,
        expectedReturn: this.calculateExpectedReturn(pointC.price, expectedDLevels.typical, direction)
      },
      {
        label: 'worst_case',
        pointD: {
          price: expectedDLevels.conservative,
          timestamp: pointC.timestamp + (this.estimateCompletionTime(patternType, 'slow') * 60 * 60 * 1000)
        },
        probability: 0.15,
        expectedReturn: this.calculateExpectedReturn(pointC.price, expectedDLevels.conservative, direction)
      }
    ];
    
    // Calculate overall confidence based on pattern quality and market conditions
    const overallConfidence = this.calculateOverallConfidence(
      patternType,
      pointX,
      pointA,
      pointB,
      pointC,
      marketVolatility
    );
    
    // Estimate completion timeframe
    const completionTimeframe = {
      min: this.estimateCompletionTime(patternType, 'fast'),
      max: this.estimateCompletionTime(patternType, 'slow'),
      most_likely: this.estimateCompletionTime(patternType, 'normal')
    };
    
    // Identify risk factors
    const riskFactors = this.identifyRiskFactors(
      patternType,
      marketVolatility,
      volumeProfile,
      pointX,
      pointA,
      pointB,
      pointC
    );
    
    return {
      scenarios,
      overallConfidence,
      completionTimeframe,
      riskFactors
    };
  }

  private static calculateExpectedDLevels(
    patternType: string,
    direction: 'bullish' | 'bearish',
    pointX: PatternPoint,
    pointA: PatternPoint,
    pointB: PatternPoint,
    pointC: PatternPoint
  ) {
    const xaRange = Math.abs(pointA.price - pointX.price);
    const bcRange = Math.abs(pointC.price - pointB.price);
    
    // Pattern-specific D level calculations
    const patternRatios = this.getPatternDRatios(patternType);
    
    let basePrice = pointC.price;
    let directionMultiplier = direction === 'bullish' ? -1 : 1; // For bullish, D is typically below C
    
    if (direction === 'bearish') {
      directionMultiplier = 1; // For bearish, D is typically above C
    }
    
    const optimal = basePrice + (directionMultiplier * xaRange * patternRatios.optimal);
    const typical = basePrice + (directionMultiplier * xaRange * patternRatios.typical);
    const conservative = basePrice + (directionMultiplier * xaRange * patternRatios.conservative);
    
    return { optimal, typical, conservative };
  }

  private static getPatternDRatios(patternType: string) {
    const ratioMap: Record<string, { optimal: number; typical: number; conservative: number }> = {
      gartley: { optimal: 0.786, typical: 0.786, conservative: 0.786 },
      bat: { optimal: 0.886, typical: 0.886, conservative: 0.886 },
      butterfly: { optimal: 1.27, typical: 1.272, conservative: 1.618 },
      crab: { optimal: 1.618, typical: 1.618, conservative: 1.618 },
      shark: { optimal: 0.886, typical: 1.0, conservative: 1.13 },
      cypher: { optimal: 0.786, typical: 0.786, conservative: 0.786 }
    };
    
    return ratioMap[patternType] || ratioMap.gartley;
  }

  private static estimateCompletionTime(patternType: string, scenario: 'fast' | 'normal' | 'slow'): number {
    // Base completion times in hours for different pattern types
    const baseTimeMap: Record<string, { fast: number; normal: number; slow: number }> = {
      gartley: { fast: 4, normal: 8, slow: 16 },
      bat: { fast: 3, normal: 6, slow: 12 },
      butterfly: { fast: 6, normal: 12, slow: 24 },
      crab: { fast: 8, normal: 16, slow: 32 },
      shark: { fast: 4, normal: 8, slow: 16 },
      cypher: { fast: 3, normal: 6, slow: 12 }
    };
    
    const times = baseTimeMap[patternType] || baseTimeMap.gartley;
    return times[scenario];
  }

  private static calculateExpectedReturn(
    entryPrice: number, 
    targetPrice: number, 
    direction: 'bullish' | 'bearish'
  ): number {
    const priceDiff = targetPrice - entryPrice;
    const returnPct = direction === 'bullish' ? 
      (priceDiff / entryPrice) * 100 : 
      (-priceDiff / entryPrice) * 100;
    
    return parseFloat(returnPct.toFixed(2));
  }

  private static calculateOverallConfidence(
    patternType: string,
    pointX: PatternPoint,
    pointA: PatternPoint,
    pointB: PatternPoint,
    pointC: PatternPoint,
    marketVolatility: number
  ): number {
    // Base confidence by pattern type (some patterns are more reliable)
    const baseConfidence: Record<string, number> = {
      gartley: 0.85,
      bat: 0.82,
      butterfly: 0.78,
      crab: 0.80,
      shark: 0.75,
      cypher: 0.77
    };
    
    let confidence = baseConfidence[patternType] || 0.75;
    
    // Adjust for market volatility (high volatility reduces confidence)
    confidence *= (1 - (marketVolatility * 0.3));
    
    // Adjust for pattern timing (older patterns are less reliable)
    const patternAge = Date.now() - pointC.timestamp;
    const ageInHours = patternAge / (1000 * 60 * 60);
    if (ageInHours > 24) {
      confidence *= 0.9; // Reduce confidence for patterns older than 24 hours
    }
    
    // Adjust for price action symmetry
    const xaRange = Math.abs(pointA.price - pointX.price);
    const bcRange = Math.abs(pointC.price - pointB.price);
    const symmetry = Math.min(xaRange, bcRange) / Math.max(xaRange, bcRange);
    confidence *= (0.8 + (symmetry * 0.2)); // Better symmetry increases confidence
    
    return Math.max(0.3, Math.min(0.95, confidence)); // Clamp between 30% and 95%
  }

  private static identifyRiskFactors(
    patternType: string,
    marketVolatility: number,
    volumeProfile: number[],
    pointX: PatternPoint,
    pointA: PatternPoint,
    pointB: PatternPoint,
    pointC: PatternPoint
  ): string[] {
    const riskFactors: string[] = [];
    
    // High volatility risk
    if (marketVolatility > 0.7) {
      riskFactors.push('High market volatility may cause false breakouts');
    }
    
    // Pattern age risk
    const patternAge = Date.now() - pointC.timestamp;
    const ageInHours = patternAge / (1000 * 60 * 60);
    if (ageInHours > 48) {
      riskFactors.push('Pattern is aging - effectiveness may decrease');
    }
    
    // Volume profile risk
    if (volumeProfile.length > 0) {
      const avgVolume = volumeProfile.reduce((a, b) => a + b, 0) / volumeProfile.length;
      const recentVolume = volumeProfile.slice(-5).reduce((a, b) => a + b, 0) / 5;
      
      if (recentVolume < avgVolume * 0.7) {
        riskFactors.push('Decreasing volume may indicate weakening momentum');
      }
    }
    
    // Pattern-specific risks
    if (patternType === 'butterfly' || patternType === 'crab') {
      riskFactors.push('Extended patterns have higher failure rates in volatile markets');
    }
    
    // Price level risks
    const currentRange = Math.abs(pointC.price - pointB.price);
    const previousRange = Math.abs(pointB.price - pointA.price);
    
    if (currentRange > previousRange * 1.5) {
      riskFactors.push('Irregular price movement detected - pattern validity uncertain');
    }
    
    return riskFactors;
  }

  static analyzeMarketSentiment(
    prices: number[],
    volumes: number[],
    technicalIndicators: any
  ): { sentiment: 'bullish' | 'bearish' | 'neutral'; confidence: number; aiScore: number } {
    let bullishSignals = 0;
    let bearishSignals = 0;
    let totalSignals = 0;
    
    // Price trend analysis
    const recentPrices = prices.slice(-20);
    const priceDirection = recentPrices[recentPrices.length - 1] - recentPrices[0];
    
    if (priceDirection > 0) bullishSignals++;
    else if (priceDirection < 0) bearishSignals++;
    totalSignals++;
    
    // Moving average analysis
    if (technicalIndicators.sma20 && technicalIndicators.sma50) {
      if (technicalIndicators.sma20 > technicalIndicators.sma50) bullishSignals++;
      else bearishSignals++;
      totalSignals++;
    }
    
    // RSI analysis
    if (technicalIndicators.rsi) {
      if (technicalIndicators.rsi < 30) bullishSignals++; // Oversold = bullish signal
      else if (technicalIndicators.rsi > 70) bearishSignals++; // Overbought = bearish signal
      totalSignals++;
    }
    
    // MACD analysis
    if (technicalIndicators.macd && technicalIndicators.macdSignal) {
      if (technicalIndicators.macd > technicalIndicators.macdSignal) bullishSignals++;
      else bearishSignals++;
      totalSignals++;
    }
    
    // Volume analysis
    if (volumes.length >= 10) {
      const recentVolume = volumes.slice(-5).reduce((a, b) => a + b, 0) / 5;
      const avgVolume = volumes.slice(-20).reduce((a, b) => a + b, 0) / 20;
      
      if (recentVolume > avgVolume * 1.2) {
        // High volume with price direction
        if (priceDirection > 0) bullishSignals++;
        else if (priceDirection < 0) bearishSignals++;
      }
      totalSignals++;
    }
    
    // Determine sentiment
    let sentiment: 'bullish' | 'bearish' | 'neutral' = 'neutral';
    let confidence = 0.5;
    
    if (bullishSignals > bearishSignals) {
      sentiment = 'bullish';
      confidence = bullishSignals / totalSignals;
    } else if (bearishSignals > bullishSignals) {
      sentiment = 'bearish';
      confidence = bearishSignals / totalSignals;
    } else {
      confidence = 0.5;
    }
    
    // Calculate AI score (0-10 scale)
    const aiScore = confidence * 10;
    
    return { sentiment, confidence, aiScore };
  }
}
