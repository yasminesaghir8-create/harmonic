export interface CryptoInfo {
  symbol: string;
  name: string;
  description?: string;
  category?: string;
  website?: string;
}

export interface HalalAssessment {
  status: 'halal' | 'haram' | 'uncertain';
  reasoning: string;
  score: number; // 0-100, higher = more halal
  riskFactors: string[];
}

export class HalalScreeningService {
  // Categories that are generally considered Haram
  private static readonly HARAM_CATEGORIES = [
    'gambling',
    'casino',
    'lottery',
    'betting',
    'adult',
    'alcohol',
    'tobacco',
    'weapons',
    'interest-based',
    'riba',
    'conventional-banking'
  ];

  // Categories that are generally considered problematic
  private static readonly DOUBTFUL_CATEGORIES = [
    'gaming',
    'entertainment',
    'meme',
    'speculative',
    'derivative',
    'synthetic'
  ];

  // Utility and technology focused projects (generally more acceptable)
  private static readonly PREFERRED_CATEGORIES = [
    'blockchain-infrastructure',
    'payment',
    'utility',
    'supply-chain',
    'healthcare',
    'education',
    'charity',
    'islamic-finance',
    'real-estate',
    'commodity-backed'
  ];

  static assessCryptocurrency(cryptoInfo: CryptoInfo): HalalAssessment {
    let score = 50; // Start neutral
    const riskFactors: string[] = [];
    
    // Analyze based on name and symbol
    const nameAnalysis = this.analyzeNameAndSymbol(cryptoInfo.symbol, cryptoInfo.name);
    score += nameAnalysis.scoreAdjustment;
    riskFactors.push(...nameAnalysis.riskFactors);
    
    // Analyze description if available
    if (cryptoInfo.description) {
      const descriptionAnalysis = this.analyzeDescription(cryptoInfo.description);
      score += descriptionAnalysis.scoreAdjustment;
      riskFactors.push(...descriptionAnalysis.riskFactors);
    }
    
    // Analyze category if available
    if (cryptoInfo.category) {
      const categoryAnalysis = this.analyzeCategory(cryptoInfo.category);
      score += categoryAnalysis.scoreAdjustment;
      riskFactors.push(...categoryAnalysis.riskFactors);
    }
    
    // Special cases and well-known cryptocurrencies
    const specialCaseAnalysis = this.analyzeSpecialCases(cryptoInfo.symbol, cryptoInfo.name);
    score += specialCaseAnalysis.scoreAdjustment;
    riskFactors.push(...specialCaseAnalysis.riskFactors);
    
    // Determine status based on final score
    let status: 'halal' | 'haram' | 'uncertain';
    let reasoning: string;
    
    if (score >= 70) {
      status = 'halal';
      reasoning = 'Based on Islamic financial principles, this cryptocurrency appears to be permissible for trading.';
    } else if (score <= 30) {
      status = 'haram';
      reasoning = 'This cryptocurrency involves elements that are generally prohibited in Islamic finance.';
    } else {
      status = 'uncertain';
      reasoning = 'This cryptocurrency has mixed characteristics. Consult with a qualified Islamic scholar for guidance.';
    }
    
    // Add specific reasoning based on risk factors
    if (riskFactors.length > 0) {
      reasoning += ` Key concerns: ${riskFactors.join(', ')}.`;
    }
    
    return {
      status,
      reasoning,
      score: Math.max(0, Math.min(100, score)),
      riskFactors: [...new Set(riskFactors)] // Remove duplicates
    };
  }

  private static analyzeNameAndSymbol(symbol: string, name: string): { scoreAdjustment: number; riskFactors: string[] } {
    let scoreAdjustment = 0;
    const riskFactors: string[] = [];
    
    const lowerSymbol = symbol.toLowerCase();
    const lowerName = name.toLowerCase();
    
    // Check for gambling/casino related terms
    const gamblingTerms = ['casino', 'bet', 'gamble', 'lottery', 'dice', 'poker', 'slot'];
    if (gamblingTerms.some(term => lowerSymbol.includes(term) || lowerName.includes(term))) {
      scoreAdjustment -= 40;
      riskFactors.push('gambling-related');
    }
    
    // Check for adult/inappropriate content
    const adultTerms = ['adult', 'xxx', 'sex', 'porn'];
    if (adultTerms.some(term => lowerSymbol.includes(term) || lowerName.includes(term))) {
      scoreAdjustment -= 50;
      riskFactors.push('inappropriate-content');
    }
    
    // Check for alcohol/tobacco
    const substanceTerms = ['alcohol', 'beer', 'wine', 'tobacco', 'cigarette'];
    if (substanceTerms.some(term => lowerSymbol.includes(term) || lowerName.includes(term))) {
      scoreAdjustment -= 45;
      riskFactors.push('prohibited-substances');
    }
    
    // Check for interest-based terms
    const interestTerms = ['interest', 'riba', 'loan', 'debt'];
    if (interestTerms.some(term => lowerSymbol.includes(term) || lowerName.includes(term))) {
      scoreAdjustment -= 30;
      riskFactors.push('interest-based');
    }
    
    // Check for meme/speculative nature
    const memeTerms = ['meme', 'shib', 'doge', 'pepe', 'moon', 'safe', 'baby'];
    if (memeTerms.some(term => lowerSymbol.includes(term) || lowerName.includes(term))) {
      scoreAdjustment -= 20;
      riskFactors.push('highly-speculative');
    }
    
    // Check for positive terms
    const positiveTerms = ['pay', 'chain', 'coin', 'token', 'network', 'protocol', 'swap'];
    if (positiveTerms.some(term => lowerSymbol.includes(term) || lowerName.includes(term))) {
      scoreAdjustment += 10;
    }
    
    return { scoreAdjustment, riskFactors };
  }

  private static analyzeDescription(description: string): { scoreAdjustment: number; riskFactors: string[] } {
    let scoreAdjustment = 0;
    const riskFactors: string[] = [];
    const lowerDescription = description.toLowerCase();
    
    // Check for prohibited activities in description
    if (lowerDescription.includes('gambling') || lowerDescription.includes('betting')) {
      scoreAdjustment -= 40;
      riskFactors.push('gambling-platform');
    }
    
    if (lowerDescription.includes('lending') || lowerDescription.includes('interest')) {
      scoreAdjustment -= 30;
      riskFactors.push('interest-based-lending');
    }
    
    if (lowerDescription.includes('casino') || lowerDescription.includes('lottery')) {
      scoreAdjustment -= 45;
      riskFactors.push('casino-operations');
    }
    
    // Check for positive activities
    if (lowerDescription.includes('payment') || lowerDescription.includes('remittance')) {
      scoreAdjustment += 20;
    }
    
    if (lowerDescription.includes('supply chain') || lowerDescription.includes('logistics')) {
      scoreAdjustment += 15;
    }
    
    if (lowerDescription.includes('charity') || lowerDescription.includes('zakat')) {
      scoreAdjustment += 25;
    }
    
    if (lowerDescription.includes('islamic') || lowerDescription.includes('sharia')) {
      scoreAdjustment += 30;
    }
    
    return { scoreAdjustment, riskFactors };
  }

  private static analyzeCategory(category: string): { scoreAdjustment: number; riskFactors: string[] } {
    let scoreAdjustment = 0;
    const riskFactors: string[] = [];
    const lowerCategory = category.toLowerCase();
    
    // Check against haram categories
    if (this.HARAM_CATEGORIES.some(cat => lowerCategory.includes(cat))) {
      scoreAdjustment -= 45;
      riskFactors.push(`prohibited-category-${lowerCategory}`);
    }
    
    // Check against doubtful categories
    if (this.DOUBTFUL_CATEGORIES.some(cat => lowerCategory.includes(cat))) {
      scoreAdjustment -= 20;
      riskFactors.push(`doubtful-category-${lowerCategory}`);
    }
    
    // Check against preferred categories
    if (this.PREFERRED_CATEGORIES.some(cat => lowerCategory.includes(cat))) {
      scoreAdjustment += 25;
    }
    
    return { scoreAdjustment, riskFactors };
  }

  private static analyzeSpecialCases(symbol: string, name: string): { scoreAdjustment: number; riskFactors: string[] } {
    let scoreAdjustment = 0;
    const riskFactors: string[] = [];
    
    // Well-known cryptocurrencies analysis
    const cryptoRatings: Record<string, { score: number; factors?: string[] }> = {
      'BTC': { score: 20 }, // Bitcoin - utility but energy concerns
      'BTCUSDT': { score: 20 },
      'ETH': { score: 15 }, // Ethereum - utility but complexity
      'ETHUSDT': { score: 15 },
      'BNB': { score: 10 }, // Binance Coin - exchange utility
      'BNBUSDT': { score: 10 },
      'ADA': { score: 25 }, // Cardano - academic approach
      'ADAUSDT': { score: 25 },
      'DOT': { score: 20 }, // Polkadot - interoperability
      'DOTUSDT': { score: 20 },
      'XRP': { score: 15, factors: ['centralized-concerns'] }, // Ripple - payment but centralized
      'XRPUSDT': { score: 15, factors: ['centralized-concerns'] },
      'LINK': { score: 20 }, // Chainlink - oracle utility
      'LINKUSDT': { score: 20 },
      'UNI': { score: 5, factors: ['defi-protocols'] }, // Uniswap - DeFi complexity
      'UNIUSDT': { score: 5, factors: ['defi-protocols'] },
      'DOGE': { score: -25, factors: ['meme-coin', 'highly-speculative'] }, // Dogecoin
      'DOGEUSDT': { score: -25, factors: ['meme-coin', 'highly-speculative'] },
      'SHIB': { score: -30, factors: ['meme-coin', 'extreme-speculation'] }, // Shiba Inu
      'SHIBUSDT': { score: -30, factors: ['meme-coin', 'extreme-speculation'] }
    };
    
    const rating = cryptoRatings[symbol.toUpperCase()];
    if (rating) {
      scoreAdjustment += rating.score;
      if (rating.factors) {
        riskFactors.push(...rating.factors);
      }
    }
    
    return { scoreAdjustment, riskFactors };
  }

  static getHalalCryptocurrencyList(): CryptoInfo[] {
    return [
      {
        symbol: 'BTCUSDT',
        name: 'Bitcoin',
        category: 'digital-currency',
        description: 'Peer-to-peer digital currency and store of value'
      },
      {
        symbol: 'ETHUSDT',
        name: 'Ethereum',
        category: 'blockchain-platform',
        description: 'Decentralized platform for smart contracts and applications'
      },
      {
        symbol: 'ADAUSDT',
        name: 'Cardano',
        category: 'blockchain-platform',
        description: 'Academic blockchain platform focused on sustainability and peer-reviewed research'
      },
      {
        symbol: 'DOTUSDT',
        name: 'Polkadot',
        category: 'interoperability',
        description: 'Multi-chain protocol enabling blockchain interoperability'
      },
      {
        symbol: 'LINKUSDT',
        name: 'Chainlink',
        category: 'oracle-network',
        description: 'Decentralized oracle network connecting blockchains to real-world data'
      }
    ];
  }

  static async screenMultipleCryptocurrencies(symbols: string[]): Promise<Map<string, HalalAssessment>> {
    const results = new Map<string, HalalAssessment>();
    
    for (const symbol of symbols) {
      try {
        // In a real implementation, you would fetch detailed crypto info from APIs
        const cryptoInfo = await this.getCryptoInfo(symbol);
        const assessment = this.assessCryptocurrency(cryptoInfo);
        results.set(symbol, assessment);
      } catch (error) {
        console.error(`Error screening ${symbol}:`, error);
        results.set(symbol, {
          status: 'uncertain',
          reasoning: 'Unable to analyze - insufficient data available',
          score: 50,
          riskFactors: ['insufficient-data']
        });
      }
    }
    
    return results;
  }

  private static async getCryptoInfo(symbol: string): Promise<CryptoInfo> {
    // In a real implementation, you would fetch from APIs like CoinGecko
    // For now, return basic info based on symbol
    const knownCryptos: Record<string, CryptoInfo> = {
      'BTCUSDT': { symbol: 'BTCUSDT', name: 'Bitcoin', category: 'currency' },
      'ETHUSDT': { symbol: 'ETHUSDT', name: 'Ethereum', category: 'platform' },
      'BNBUSDT': { symbol: 'BNBUSDT', name: 'BNB', category: 'exchange' },
      'ADAUSDT': { symbol: 'ADAUSDT', name: 'Cardano', category: 'platform' },
      'DOGEUSDT': { symbol: 'DOGEUSDT', name: 'Dogecoin', category: 'meme' },
      'SHIBUSDT': { symbol: 'SHIBUSDT', name: 'Shiba Inu', category: 'meme' },
      'XRPUSDT': { symbol: 'XRPUSDT', name: 'XRP', category: 'payment' },
      'DOTUSDT': { symbol: 'DOTUSDT', name: 'Polkadot', category: 'platform' },
      'LINKUSDT': { symbol: 'LINKUSDT', name: 'Chainlink', category: 'oracle' },
      'UNIUSDT': { symbol: 'UNIUSDT', name: 'Uniswap', category: 'defi' }
    };
    
    return knownCryptos[symbol.toUpperCase()] || {
      symbol,
      name: symbol.replace('USDT', ''),
      category: 'unknown'
    };
  }
}
