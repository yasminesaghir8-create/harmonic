import { HarmonicPattern, TradingSignal } from '../../shared/schema.js';
import { nanoid } from 'nanoid';

export class DemoPatternGenerator {
  private static readonly DEMO_SYMBOLS = [
    'BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'ADAUSDT', 'DOTUSDT', 'LINKUSDT', 'XRPUSDT',
    'LTCUSDT', 'BCHUSDT', 'EOSUSDT', 'TRXUSDT', 'MATICUSDT', 'AVAXUSDT', 'SOLUSDT',
    'ATOMUSDT', 'FTMUSDT', 'ALGOUSDT', 'VETUSDT', 'HBARUSDT', 'NEARUSDT'
  ];

  private static readonly PATTERN_TYPES = ['gartley', 'bat', 'butterfly', 'crab', 'shark', 'cypher'];
  private static readonly TIMEFRAMES = ['1h', '4h', '1d'];

  static generateDemoPatterns(count: number = 25): HarmonicPattern[] {
    const patterns: HarmonicPattern[] = [];
    const now = Date.now();

    for (let i = 0; i < count; i++) {
      const symbol = this.DEMO_SYMBOLS[Math.floor(Math.random() * this.DEMO_SYMBOLS.length)];
      const patternType = this.PATTERN_TYPES[Math.floor(Math.random() * this.PATTERN_TYPES.length)];
      const timeframe = this.TIMEFRAMES[Math.floor(Math.random() * this.TIMEFRAMES.length)];
      const direction = Math.random() > 0.5 ? 'bullish' : 'bearish';
      
      // Generate realistic price data based on symbol
      const basePrice = this.getBasePriceForSymbol(symbol);
      const pattern = this.generateRealisticPattern(
        symbol, patternType, direction, timeframe, basePrice, now
      );
      
      patterns.push(pattern);
    }

    return patterns;
  }

  private static getBasePriceForSymbol(symbol: string): number {
    const priceMap: { [key: string]: number } = {
      'BTCUSDT': 43000,
      'ETHUSDT': 2600,
      'BNBUSDT': 320,
      'ADAUSDT': 0.52,
      'DOTUSDT': 7.8,
      'LINKUSDT': 14.5,
      'XRPUSDT': 0.58,
      'LTCUSDT': 75,
      'BCHUSDT': 280,
      'EOSUSDT': 1.2,
      'TRXUSDT': 0.11,
      'MATICUSDT': 0.85,
      'AVAXUSDT': 38,
      'SOLUSDT': 95,
      'ATOMUSDT': 11.5,
      'FTMUSDT': 0.45,
      'ALGOUSDT': 0.28,
      'VETUSDT': 0.035,
      'HBARUSDT': 0.12,
      'NEARUSDT': 3.8
    };
    
    return priceMap[symbol] || 1.0;
  }

  private static generateRealisticPattern(
    symbol: string,
    patternType: string,
    direction: 'bullish' | 'bearish',
    timeframe: string,
    basePrice: number,
    now: number
  ): HarmonicPattern {
    const timeOffset = this.getTimeOffsetForTimeframe(timeframe);
    const priceVariation = basePrice * 0.15; // 15% variation for pattern range
    
    // Generate pattern points with proper Fibonacci relationships
    const points = this.generatePatternPoints(basePrice, priceVariation, direction, patternType, now, timeOffset);
    
    // Calculate pattern score based on Fibonacci accuracy
    const score = this.calculatePatternScore(patternType, points);
    
    // Determine pattern status
    const status = Math.random() > 0.3 ? 'active' : 'forming';
    const completionProbability = status === 'active' ? 0.85 + (Math.random() * 0.15) : 0.65 + (Math.random() * 0.2);
    
    // Calculate trading levels
    const tradingLevels = this.calculateTradingLevels(points, direction, patternType);

    return {
      id: nanoid(),
      symbol,
      direction,
      status,
      patternType,
      timeframe,
      pointX: points.X,
      pointA: points.A,
      pointB: points.B,
      pointC: points.C,
      pointD: status === 'active' ? points.D : null,
      predictedPointD: points.D,
      completionProbability,
      score,
      entryPrice: tradingLevels.entry,
      stopLoss: tradingLevels.stopLoss,
      takeProfit1: tradingLevels.takeProfit1,
      takeProfit2: tradingLevels.takeProfit2,
      createdAt: new Date(now - Math.random() * 86400000 * 3), // Within last 3 days
      completedAt: status === 'active' ? new Date(now - Math.random() * 86400000) : null
    };
  }

  private static getTimeOffsetForTimeframe(timeframe: string): number {
    const offsets = {
      '1h': 3600000, // 1 hour in milliseconds
      '4h': 14400000, // 4 hours
      '1d': 86400000 // 1 day
    };
    return offsets[timeframe] || offsets['1h'];
  }

  private static generatePatternPoints(
    basePrice: number,
    variation: number,
    direction: 'bullish' | 'bearish',
    patternType: string,
    now: number,
    timeOffset: number
  ) {
    const directionMultiplier = direction === 'bullish' ? 1 : -1;
    
    // Generate X point (starting point)
    const X = {
      price: basePrice + (Math.random() - 0.5) * variation * 0.3,
      timestamp: now - (timeOffset * 10)
    };
    
    // Generate A point based on pattern direction
    const A = {
      price: X.price + (directionMultiplier * variation * 0.6),
      timestamp: now - (timeOffset * 8)
    };
    
    // Generate B point (retracement from A)
    const retraceB = this.getFibonacciRatio(patternType, 'AB_XA');
    const B = {
      price: A.price - (directionMultiplier * (A.price - X.price) * retraceB),
      timestamp: now - (timeOffset * 6)
    };
    
    // Generate C point
    const extendC = this.getFibonacciRatio(patternType, 'BC_AB');
    const C = {
      price: B.price + (directionMultiplier * Math.abs(A.price - B.price) * extendC),
      timestamp: now - (timeOffset * 4)
    };
    
    // Generate D point (completion point)
    const retractD = this.getFibonacciRatio(patternType, 'AD_XA');
    const D = {
      price: A.price - (directionMultiplier * Math.abs(A.price - X.price) * retractD),
      timestamp: now - (timeOffset * 2)
    };

    return { X, A, B, C, D };
  }

  private static getFibonacciRatio(patternType: string, ratioType: string): number {
    const ratios: { [key: string]: { [key: string]: number } } = {
      gartley: { AB_XA: 0.618, BC_AB: 0.618, AD_XA: 0.786 },
      bat: { AB_XA: 0.382, BC_AB: 0.5, AD_XA: 0.886 },
      butterfly: { AB_XA: 0.786, BC_AB: 0.618, AD_XA: 1.27 },
      crab: { AB_XA: 0.382, BC_AB: 0.618, AD_XA: 1.618 },
      shark: { AB_XA: 0.5, BC_AB: 1.13, AD_XA: 1.13 },
      cypher: { AB_XA: 0.382, BC_AB: 1.13, AD_XA: 0.786 }
    };
    
    const patternRatios = ratios[patternType] || ratios.gartley;
    const baseRatio = patternRatios[ratioType] || 0.618;
    
    // Add small random variation for realism
    return baseRatio + (Math.random() - 0.5) * 0.1;
  }

  private static calculatePatternScore(patternType: string, points: any): number {
    // Simulate pattern score based on Fibonacci accuracy
    const baseScore = 75 + Math.random() * 20; // 75-95 range
    
    // Adjust score based on pattern type popularity
    const popularityBonus: { [key: string]: number } = {
      gartley: 5,
      bat: 3,
      butterfly: 4,
      crab: 2,
      shark: 1,
      cypher: 3
    };
    
    const bonus = popularityBonus[patternType] || 0;
    return Math.min(95, Math.round(baseScore + bonus));
  }

  private static calculateTradingLevels(points: any, direction: 'bullish' | 'bearish', patternType: string) {
    const entry = points.D.price;
    const range = Math.abs(points.A.price - points.D.price);
    
    if (direction === 'bullish') {
      return {
        entry,
        stopLoss: entry - (range * 0.2),
        takeProfit1: entry + (range * 0.618),
        takeProfit2: entry + (range * 1.0)
      };
    } else {
      return {
        entry,
        stopLoss: entry + (range * 0.2),
        takeProfit1: entry - (range * 0.618),
        takeProfit2: entry - (range * 1.0)
      };
    }
  }

  static generateTradingSignals(patterns: HarmonicPattern[]): TradingSignal[] {
    const signals: TradingSignal[] = [];
    
    patterns.forEach(pattern => {
      if (pattern.status === 'active' && Math.random() > 0.4) {
        const signal: TradingSignal = {
          id: nanoid(),
          patternId: pattern.id,
          symbol: pattern.symbol,
          signalType: pattern.direction === 'bullish' ? 'buy' : 'sell',
          entry: pattern.entryPrice || 0,
          stopLoss: pattern.stopLoss || 0,
          takeProfit1: pattern.takeProfit1 || 0,
          takeProfit2: pattern.takeProfit2,
          confidence: pattern.score / 100,
          status: Math.random() > 0.7 ? 'triggered' : 'active',
          createdAt: new Date(pattern.createdAt.getTime() + Math.random() * 3600000)
        };
        
        signals.push(signal);
      }
    });
    
    return signals;
  }
}