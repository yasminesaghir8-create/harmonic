import { HarmonicPattern, TradingSignal } from '@shared/schema';
import { PatternDetection } from './patternDetection';
import { AIPredictionService } from './aiPrediction';

export interface SignalGenerationConfig {
  minPatternScore: number;
  minConfidence: number;
  riskRewardRatio: number;
  maxSignalsPerSymbol: number;
}

export class SignalGenerator {
  private static readonly DEFAULT_CONFIG: SignalGenerationConfig = {
    minPatternScore: 70,
    minConfidence: 60,
    riskRewardRatio: 2.0,
    maxSignalsPerSymbol: 3
  };

  static generateTradingSignal(
    pattern: HarmonicPattern,
    currentPrice: number,
    config: Partial<SignalGenerationConfig> = {}
  ): TradingSignal | null {
    const finalConfig = { ...this.DEFAULT_CONFIG, ...config };
    
    // Check if pattern meets minimum requirements
    if (pattern.score < finalConfig.minPatternScore) {
      return null;
    }

    if (!pattern.pointD || pattern.status !== 'complete') {
      return null;
    }

    const pointX = pattern.pointX as any;
    const pointA = pattern.pointA as any;
    const pointB = pattern.pointB as any;
    const pointC = pattern.pointC as any;
    const pointD = pattern.pointD as any;

    // Calculate trading levels using pattern detection
    const tradingLevels = PatternDetection.calculateTradingLevels(
      pattern.patternType,
      pattern.direction as 'bullish' | 'bearish',
      pointX,
      pointA,
      pointB,
      pointC,
      pointD
    );

    // Validate risk-reward ratio
    const riskReward = this.calculateRiskReward(
      tradingLevels.entry,
      tradingLevels.stopLoss,
      tradingLevels.takeProfit1
    );

    if (riskReward < finalConfig.riskRewardRatio) {
      return null;
    }

    // Determine signal type
    const signalType = pattern.direction === 'bullish' ? 'buy' : 'sell';

    // Calculate confidence based on pattern quality and market position
    const confidence = this.calculateSignalConfidence(
      pattern,
      currentPrice,
      tradingLevels
    );

    if (confidence < finalConfig.minConfidence) {
      return null;
    }

    return {
      id: '', // Will be set by storage
      patternId: pattern.id,
      symbol: pattern.symbol,
      signalType,
      entry: tradingLevels.entry,
      stopLoss: tradingLevels.stopLoss,
      takeProfit1: tradingLevels.takeProfit1,
      takeProfit2: tradingLevels.takeProfit2,
      confidence: confidence / 100,
      status: 'active',
      createdAt: new Date()
    };
  }

  private static calculateRiskReward(entry: number, stopLoss: number, takeProfit: number): number {
    const risk = Math.abs(entry - stopLoss);
    const reward = Math.abs(takeProfit - entry);
    return reward / risk;
  }

  private static calculateSignalConfidence(
    pattern: HarmonicPattern,
    currentPrice: number,
    tradingLevels: any
  ): number {
    let confidence = pattern.score; // Start with pattern score
    
    // Adjust based on current price position
    const entryDistance = Math.abs(currentPrice - tradingLevels.entry) / currentPrice;
    
    // Reduce confidence if price has moved significantly away from entry
    if (entryDistance > 0.02) { // More than 2% away
      confidence *= (1 - entryDistance);
    }
    
    // Boost confidence if price is very close to entry point
    if (entryDistance < 0.005) { // Less than 0.5% away
      confidence = Math.min(95, confidence * 1.1);
    }
    
    // Pattern-specific confidence adjustments
    const patternBoosts: Record<string, number> = {
      gartley: 1.0,
      bat: 0.95,
      butterfly: 0.90,
      crab: 0.92,
      shark: 0.88,
      cypher: 0.90
    };
    
    confidence *= (patternBoosts[pattern.patternType] || 0.85);
    
    return Math.max(30, Math.min(95, confidence));
  }

  static generateReversalAlert(
    symbol: string,
    currentPrice: number,
    direction: 'bullish' | 'bearish',
    indicators: any,
    activeTrades: any[]
  ): TradingSignal | null {
    // Check if there are active trades that might be affected
    const affectedTrades = activeTrades.filter(trade => 
      trade.symbol === symbol && trade.status === 'open'
    );

    if (affectedTrades.length === 0) {
      return null;
    }

    // Analyze reversal signals
    const reversalStrength = this.analyzeReversalSignals(indicators, direction);
    
    if (reversalStrength < 60) { // Minimum 60% confidence for reversal alerts
      return null;
    }

    return {
      id: '',
      patternId: null,
      symbol,
      signalType: 'reversal_alert',
      entry: currentPrice,
      stopLoss: currentPrice, // Not applicable for alerts
      takeProfit1: currentPrice, // Not applicable for alerts
      takeProfit2: null,
      confidence: reversalStrength / 100,
      status: 'active',
      createdAt: new Date()
    };
  }

  private static analyzeReversalSignals(indicators: any, direction: 'bullish' | 'bearish'): number {
    let reversalSignals = 0;
    let totalSignals = 0;

    // RSI reversal signals
    if (indicators.rsi) {
      if (direction === 'bearish' && indicators.rsi > 70) {
        reversalSignals++;
      } else if (direction === 'bullish' && indicators.rsi < 30) {
        reversalSignals++;
      }
      totalSignals++;
    }

    // MACD reversal signals
    if (indicators.macd && indicators.macdSignal && indicators.macdHistogram) {
      const macdCrossover = indicators.macd > indicators.macdSignal;
      const histogramDecreasing = indicators.macdHistogram < 0;
      
      if (direction === 'bearish' && !macdCrossover && histogramDecreasing) {
        reversalSignals++;
      } else if (direction === 'bullish' && macdCrossover && !histogramDecreasing) {
        reversalSignals++;
      }
      totalSignals++;
    }

    // Moving average reversal signals
    if (indicators.sma20 && indicators.sma50) {
      const shortTermTrend = indicators.sma20 > indicators.sma50;
      
      if (direction === 'bearish' && !shortTermTrend) {
        reversalSignals++;
      } else if (direction === 'bullish' && shortTermTrend) {
        reversalSignals++;
      }
      totalSignals++;
    }

    return totalSignals > 0 ? (reversalSignals / totalSignals) * 100 : 0;
  }

  static formatSignalMessage(signal: TradingSignal, pattern?: HarmonicPattern): string {
    let message = `🚨 ${signal.signalType.toUpperCase()} SIGNAL 🚨\n\n`;
    message += `Symbol: ${signal.symbol}\n`;
    
    if (pattern) {
      message += `Pattern: ${pattern.patternType.toUpperCase()}\n`;
      message += `Direction: ${pattern.direction.toUpperCase()}\n`;
      message += `Score: ${pattern.score.toFixed(1)}%\n`;
    }
    
    message += `\n📊 Trading Levels:\n`;
    message += `Entry: ${signal.entry.toFixed(4)}\n`;
    message += `Stop Loss: ${signal.stopLoss.toFixed(4)}\n`;
    message += `Take Profit 1: ${signal.takeProfit1.toFixed(4)}\n`;
    
    if (signal.takeProfit2) {
      message += `Take Profit 2: ${signal.takeProfit2.toFixed(4)}\n`;
    }
    
    const riskReward = this.calculateRiskReward(
      signal.entry,
      signal.stopLoss,
      signal.takeProfit1
    );
    
    message += `\n💰 Risk/Reward: 1:${riskReward.toFixed(2)}`;
    message += `\n🎯 Confidence: ${(signal.confidence * 100).toFixed(1)}%`;
    
    if (signal.signalType === 'reversal_alert') {
      message += `\n\n⚠️ REVERSAL ALERT: Consider closing opposite positions!`;
    }
    
    return message;
  }
}
