export interface CandlestickData {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MarketTicker {
  symbol: string;
  price: number;
  change24h: number;
  changePercent24h: number;
  volume24h: number;
  timestamp: number;
}

export class MarketDataService {
  private static readonly BINANCE_API_BASE = 'https://api.binance.com/api/v3';
  
  static async getCurrentPrice(symbol: string): Promise<number> {
    try {
      const response = await fetch(`${this.BINANCE_API_BASE}/ticker/price?symbol=${symbol.toUpperCase()}`);
      if (!response.ok) throw new Error(`Failed to fetch price for ${symbol}`);
      
      const data = await response.json();
      return parseFloat(data.price);
    } catch (error) {
      console.error(`Error fetching price for ${symbol}:`, error);
      throw error;
    }
  }

  static async getMarketTicker(symbol: string): Promise<MarketTicker> {
    try {
      const response = await fetch(`${this.BINANCE_API_BASE}/ticker/24hr?symbol=${symbol.toUpperCase()}`);
      if (!response.ok) throw new Error(`Failed to fetch ticker for ${symbol}`);
      
      const data = await response.json();
      return {
        symbol: data.symbol,
        price: parseFloat(data.lastPrice),
        change24h: parseFloat(data.priceChange),
        changePercent24h: parseFloat(data.priceChangePercent),
        volume24h: parseFloat(data.volume),
        timestamp: Date.now()
      };
    } catch (error) {
      console.error(`Error fetching ticker for ${symbol}:`, error);
      throw error;
    }
  }

  static async getCandlestickData(
    symbol: string, 
    interval: string = '1h', 
    limit: number = 500
  ): Promise<CandlestickData[]> {
    try {
      const response = await fetch(
        `${this.BINANCE_API_BASE}/klines?symbol=${symbol.toUpperCase()}&interval=${interval}&limit=${limit}`
      );
      if (!response.ok) throw new Error(`Failed to fetch candlestick data for ${symbol}`);
      
      const data = await response.json();
      return data.map((candle: any[]) => ({
        timestamp: candle[0],
        open: parseFloat(candle[1]),
        high: parseFloat(candle[2]),
        low: parseFloat(candle[3]),
        close: parseFloat(candle[4]),
        volume: parseFloat(candle[5])
      }));
    } catch (error) {
      console.error(`Error fetching candlestick data for ${symbol}:`, error);
      throw error;
    }
  }

  static async getAllTradingSymbols(): Promise<string[]> {
    try {
      const response = await fetch(`${this.BINANCE_API_BASE}/exchangeInfo`);
      if (!response.ok) throw new Error('Failed to fetch exchange info');
      
      const data = await response.json();
      
      // Filter active USDT trading pairs
      const activeUSDTPairs = data.symbols
        .filter((symbol: any) => 
          symbol.status === 'TRADING' && 
          symbol.symbol.endsWith('USDT') &&
          symbol.permissions.includes('SPOT')
        )
        .map((symbol: any) => symbol.symbol);
      
      console.log(`Found ${activeUSDTPairs.length} active USDT trading pairs`);
      return activeUSDTPairs;
    } catch (error) {
      console.error('Error fetching all trading symbols:', error);
      // Return a comprehensive fallback list of popular pairs
      return [
        'BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'ADAUSDT', 'DOTUSDT', 'LINKUSDT', 'XRPUSDT',
        'LTCUSDT', 'BCHUSDT', 'EOSUSDT', 'TRXUSDT', 'XLMUSDT', 'ATOMUSDT', 'MATICUSDT',
        'AVAXUSDT', 'FTMUSDT', 'ALGOUSDT', 'VETUSDT', 'ICXUSDT', 'ZILUSDT', 'ONTUSDT',
        'WAVESUSDT', 'QTUMUSDT', 'NEOUSDT', 'IOSTUSDT', 'KEYUSDT', 'NANOUSDT', 'DGBUSDT',
        'RVNUSDT', 'CELRUSDT', 'CTXCUSDT', 'ENJUSDT', 'FETUSDT', 'MANAUSDT', 'SANDUSDT',
        'GALAUSDT', 'AXSUSDT', 'CHZUSDT', 'HBARUSDT', 'NEARUSDT', 'FLOWUSDT', 'KLAYUSDT'
      ];
    }
  }

  static async getTopSymbols(limit: number = 50): Promise<string[]> {
    try {
      const response = await fetch(`${this.BINANCE_API_BASE}/ticker/24hr`);
      if (!response.ok) throw new Error('Failed to fetch market data');
      
      const data = await response.json();
      
      // Filter USDT pairs and sort by volume
      const usdtPairs = data
        .filter((ticker: any) => ticker.symbol.endsWith('USDT'))
        .sort((a: any, b: any) => parseFloat(b.quoteVolume) - parseFloat(a.quoteVolume))
        .slice(0, limit)
        .map((ticker: any) => ticker.symbol);
      
      return usdtPairs;
    } catch (error) {
      console.error('Error fetching top symbols:', error);
      return await this.getAllTradingSymbols(); // Use comprehensive fallback
    }
  }

  static calculateTechnicalIndicators(prices: number[]) {
    // Simple Moving Average
    const sma20 = this.calculateSMA(prices, 20);
    const sma50 = this.calculateSMA(prices, 50);
    
    // Relative Strength Index
    const rsi = this.calculateRSI(prices, 14);
    
    // MACD
    const { macd, signal, histogram } = this.calculateMACD(prices);
    
    return {
      sma20: sma20[sma20.length - 1],
      sma50: sma50[sma50.length - 1],
      rsi: rsi[rsi.length - 1],
      macd: macd[macd.length - 1],
      macdSignal: signal[signal.length - 1],
      macdHistogram: histogram[histogram.length - 1]
    };
  }

  private static calculateSMA(prices: number[], period: number): number[] {
    const sma: number[] = [];
    for (let i = period - 1; i < prices.length; i++) {
      const sum = prices.slice(i - period + 1, i + 1).reduce((a, b) => a + b, 0);
      sma.push(sum / period);
    }
    return sma;
  }

  private static calculateRSI(prices: number[], period: number = 14): number[] {
    const rsi: number[] = [];
    const changes = prices.slice(1).map((price, i) => price - prices[i]);
    
    let avgGain = 0;
    let avgLoss = 0;
    
    // Initial calculation
    for (let i = 0; i < period; i++) {
      if (changes[i] > 0) avgGain += changes[i];
      else avgLoss -= changes[i];
    }
    
    avgGain /= period;
    avgLoss /= period;
    
    if (avgLoss === 0) {
      rsi.push(100);
    } else {
      const rs = avgGain / avgLoss;
      rsi.push(100 - (100 / (1 + rs)));
    }
    
    // Subsequent calculations
    for (let i = period; i < changes.length; i++) {
      const change = changes[i];
      const gain = change > 0 ? change : 0;
      const loss = change < 0 ? -change : 0;
      
      avgGain = (avgGain * (period - 1) + gain) / period;
      avgLoss = (avgLoss * (period - 1) + loss) / period;
      
      if (avgLoss === 0) {
        rsi.push(100);
      } else {
        const rs = avgGain / avgLoss;
        rsi.push(100 - (100 / (1 + rs)));
      }
    }
    
    return rsi;
  }

  private static calculateMACD(prices: number[]) {
    const ema12 = this.calculateEMA(prices, 12);
    const ema26 = this.calculateEMA(prices, 26);
    
    const macd = ema12.map((val, i) => val - ema26[i]);
    const signal = this.calculateEMA(macd, 9);
    const histogram = macd.map((val, i) => val - signal[i]);
    
    return { macd, signal, histogram };
  }

  private static calculateEMA(prices: number[], period: number): number[] {
    const multiplier = 2 / (period + 1);
    const ema: number[] = [];
    
    // Start with SMA for first value
    ema[0] = prices[0];
    
    for (let i = 1; i < prices.length; i++) {
      ema[i] = (prices[i] * multiplier) + (ema[i - 1] * (1 - multiplier));
    }
    
    return ema;
  }
}
