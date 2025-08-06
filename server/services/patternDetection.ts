export interface PatternPoint {
  price: number;
  timestamp: number;
}

export interface FibonacciRatios {
  AB_XA: number;
  BC_AB: number;
  CD_BC?: number;
  AD_XA?: number;
}

export interface PatternValidation {
  isValid: boolean;
  score: number;
  ratios: FibonacciRatios;
}

export class PatternDetection {
  
  // Fibonacci levels for different pattern types
  private static readonly PATTERN_RATIOS = {
    gartley: {
      AB_XA: { min: 0.618, max: 0.618, tolerance: 0.05 },
      BC_AB: { min: 0.382, max: 0.886, tolerance: 0.05 },
      CD_BC: { min: 1.13, max: 1.618, tolerance: 0.05 },
      AD_XA: { min: 0.786, max: 0.786, tolerance: 0.05 }
    },
    bat: {
      AB_XA: { min: 0.382, max: 0.5, tolerance: 0.05 },
      BC_AB: { min: 0.382, max: 0.886, tolerance: 0.05 },
      CD_BC: { min: 1.618, max: 2.618, tolerance: 0.1 },
      AD_XA: { min: 0.886, max: 0.886, tolerance: 0.05 }
    },
    butterfly: {
      AB_XA: { min: 0.786, max: 0.786, tolerance: 0.05 },
      BC_AB: { min: 0.382, max: 0.886, tolerance: 0.05 },
      CD_BC: { min: 1.618, max: 2.618, tolerance: 0.1 },
      AD_XA: { min: 1.27, max: 1.618, tolerance: 0.05 }
    },
    crab: {
      AB_XA: { min: 0.382, max: 0.618, tolerance: 0.05 },
      BC_AB: { min: 0.382, max: 0.886, tolerance: 0.05 },
      CD_BC: { min: 2.24, max: 3.618, tolerance: 0.1 },
      AD_XA: { min: 1.618, max: 1.618, tolerance: 0.05 }
    },
    shark: {
      AB_XA: { min: 0.382, max: 0.618, tolerance: 0.05 },
      BC_AB: { min: 1.13, max: 1.618, tolerance: 0.05 },
      CD_BC: { min: 1.618, max: 2.24, tolerance: 0.1 },
      AD_XA: { min: 0.886, max: 1.13, tolerance: 0.05 }
    },
    cypher: {
      AB_XA: { min: 0.382, max: 0.618, tolerance: 0.05 },
      BC_AB: { min: 1.13, max: 1.414, tolerance: 0.05 },
      CD_BC: { min: 0.786, max: 0.786, tolerance: 0.05 },
      AD_XA: { min: 0.786, max: 0.786, tolerance: 0.05 }
    }
  };

  static calculateFibonacciRatio(point1: PatternPoint, point2: PatternPoint, point3: PatternPoint, point4: PatternPoint): number {
    const leg1 = Math.abs(point2.price - point1.price);
    const leg2 = Math.abs(point4.price - point3.price);
    return leg2 / leg1;
  }

  static validatePattern(
    patternType: string,
    pointX: PatternPoint,
    pointA: PatternPoint,
    pointB: PatternPoint,
    pointC: PatternPoint,
    pointD?: PatternPoint
  ): PatternValidation {
    const ratios: FibonacciRatios = {
      AB_XA: this.calculateFibonacciRatio(pointX, pointA, pointA, pointB),
      BC_AB: this.calculateFibonacciRatio(pointA, pointB, pointB, pointC),
    };

    if (pointD) {
      ratios.CD_BC = this.calculateFibonacciRatio(pointB, pointC, pointC, pointD);
      ratios.AD_XA = this.calculateFibonacciRatio(pointX, pointA, pointA, pointD);
    }

    const expectedRatios = this.PATTERN_RATIOS[patternType as keyof typeof this.PATTERN_RATIOS];
    if (!expectedRatios) {
      return { isValid: false, score: 0, ratios };
    }

    let score = 0;
    let validRatios = 0;
    let totalRatios = 0;

    // Check AB/XA ratio
    if (this.isRatioValid(ratios.AB_XA, expectedRatios.AB_XA)) {
      validRatios++;
      score += this.calculateRatioScore(ratios.AB_XA, expectedRatios.AB_XA);
    }
    totalRatios++;

    // Check BC/AB ratio
    if (this.isRatioValid(ratios.BC_AB, expectedRatios.BC_AB)) {
      validRatios++;
      score += this.calculateRatioScore(ratios.BC_AB, expectedRatios.BC_AB);
    }
    totalRatios++;

    // Check CD/BC ratio if point D exists
    if (pointD && ratios.CD_BC && expectedRatios.CD_BC) {
      if (this.isRatioValid(ratios.CD_BC, expectedRatios.CD_BC)) {
        validRatios++;
        score += this.calculateRatioScore(ratios.CD_BC, expectedRatios.CD_BC);
      }
      totalRatios++;
    }

    // Check AD/XA ratio if point D exists
    if (pointD && ratios.AD_XA && expectedRatios.AD_XA) {
      if (this.isRatioValid(ratios.AD_XA, expectedRatios.AD_XA)) {
        validRatios++;
        score += this.calculateRatioScore(ratios.AD_XA, expectedRatios.AD_XA);
      }
      totalRatios++;
    }

    const finalScore = totalRatios > 0 ? (score / totalRatios) * 100 : 0;
    const isValid = validRatios >= Math.ceil(totalRatios * 0.75); // At least 75% of ratios must be valid

    return { isValid, score: finalScore, ratios };
  }

  private static isRatioValid(actual: number, expected: { min: number; max: number; tolerance: number }): boolean {
    const targetRatio = expected.min === expected.max ? expected.min : (expected.min + expected.max) / 2;
    const tolerance = expected.tolerance;
    return Math.abs(actual - targetRatio) <= tolerance;
  }

  private static calculateRatioScore(actual: number, expected: { min: number; max: number; tolerance: number }): number {
    const targetRatio = expected.min === expected.max ? expected.min : (expected.min + expected.max) / 2;
    const tolerance = expected.tolerance;
    const error = Math.abs(actual - targetRatio);
    return Math.max(0, (tolerance - error) / tolerance) * 100;
  }

  static detectPatternType(
    pointX: PatternPoint,
    pointA: PatternPoint,
    pointB: PatternPoint,
    pointC: PatternPoint,
    pointD?: PatternPoint
  ): { patternType: string | null; score: number } {
    const patternTypes = Object.keys(this.PATTERN_RATIOS);
    let bestPattern: string | null = null;
    let bestScore = 0;

    for (const patternType of patternTypes) {
      const validation = this.validatePattern(patternType, pointX, pointA, pointB, pointC, pointD);
      if (validation.isValid && validation.score > bestScore) {
        bestPattern = patternType;
        bestScore = validation.score;
      }
    }

    return { patternType: bestPattern, score: bestScore };
  }

  static calculateTradingLevels(
    patternType: string,
    direction: 'bullish' | 'bearish',
    pointX: PatternPoint,
    pointA: PatternPoint,
    pointB: PatternPoint,
    pointC: PatternPoint,
    pointD: PatternPoint
  ) {
    const xaRange = Math.abs(pointA.price - pointX.price);
    const abRange = Math.abs(pointB.price - pointA.price);
    const bcRange = Math.abs(pointC.price - pointB.price);
    const cdRange = Math.abs(pointD.price - pointC.price);

    let entry = pointD.price;
    let stopLoss: number;
    let takeProfit1: number;
    let takeProfit2: number;

    if (direction === 'bullish') {
      // For bullish patterns, we expect price to move up from point D
      stopLoss = pointD.price - (xaRange * 0.1); // 10% of XA range below point D
      takeProfit1 = pointD.price + (cdRange * 0.618); // 61.8% retracement of CD
      takeProfit2 = pointD.price + (xaRange * 0.618); // 61.8% of XA range
    } else {
      // For bearish patterns, we expect price to move down from point D
      stopLoss = pointD.price + (xaRange * 0.1); // 10% of XA range above point D
      takeProfit1 = pointD.price - (cdRange * 0.618); // 61.8% retracement of CD
      takeProfit2 = pointD.price - (xaRange * 0.618); // 61.8% of XA range
    }

    return {
      entry,
      stopLoss,
      takeProfit1,
      takeProfit2
    };
  }

  static findPivotPoints(prices: number[], timestamps: number[], lookback: number = 5): PatternPoint[] {
    const pivots: PatternPoint[] = [];
    
    for (let i = lookback; i < prices.length - lookback; i++) {
      const currentPrice = prices[i];
      let isHighPivot = true;
      let isLowPivot = true;
      
      // Check if current point is a high pivot
      for (let j = i - lookback; j <= i + lookback; j++) {
        if (j !== i && prices[j] >= currentPrice) {
          isHighPivot = false;
          break;
        }
      }
      
      // Check if current point is a low pivot
      for (let j = i - lookback; j <= i + lookback; j++) {
        if (j !== i && prices[j] <= currentPrice) {
          isLowPivot = false;
          break;
        }
      }
      
      if (isHighPivot || isLowPivot) {
        pivots.push({
          price: currentPrice,
          timestamp: timestamps[i]
        });
      }
    }
    
    return pivots;
  }
}
