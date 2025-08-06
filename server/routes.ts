import type { Express } from "express";
import { createServer, type Server } from "http";
import { WebSocketServer, WebSocket } from "ws";
import { storage } from "./storage";
import { PatternDetection, PatternPoint } from "./services/patternDetection";
import { MarketDataService } from "./services/marketData";
import { AIPredictionService } from "./services/aiPrediction";
import { SignalGenerator } from "./services/signalGenerator";
import { HalalScreeningService } from "./services/halalScreening";
import { 
  insertHarmonicPatternSchema,
  insertTradingSignalSchema,
  insertMarketConditionSchema,
  insertHalalScreeningSchema,
  insertActiveTradeSchema
} from "@shared/schema";

export async function registerRoutes(app: Express): Promise<Server> {
  const httpServer = createServer(app);
  
  // WebSocket server for real-time updates
  const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
  
  // Store WebSocket connections
  const clients = new Set<WebSocket>();
  
  wss.on('connection', (ws) => {
    clients.add(ws);
    console.log('Client connected to WebSocket');
    
    ws.on('close', () => {
      clients.delete(ws);
      console.log('Client disconnected from WebSocket');
    });
    
    ws.on('error', (error) => {
      console.error('WebSocket error:', error);
      clients.delete(ws);
    });
  });
  
  // Broadcast to all connected WebSocket clients
  const broadcast = (data: any) => {
    const message = JSON.stringify(data);
    clients.forEach(client => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    });
  };

  // API Routes
  
  // Get all harmonic patterns
  app.get('/api/patterns', async (req, res) => {
    try {
      const { symbol, status } = req.query;
      const patterns = await storage.getHarmonicPatterns(
        symbol as string, 
        status as string
      );
      res.json(patterns);
    } catch (error) {
      console.error('Error fetching patterns:', error);
      res.status(500).json({ error: 'Failed to fetch patterns' });
    }
  });
  
  // Create new harmonic pattern
  app.post('/api/patterns', async (req, res) => {
    try {
      const patternData = insertHarmonicPatternSchema.parse(req.body);
      const pattern = await storage.createHarmonicPattern(patternData);
      
      // Broadcast new pattern to WebSocket clients
      broadcast({
        type: 'pattern_created',
        data: pattern
      });
      
      res.json(pattern);
    } catch (error) {
      console.error('Error creating pattern:', error);
      res.status(500).json({ error: 'Failed to create pattern' });
    }
  });
  
  // Update harmonic pattern
  app.put('/api/patterns/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const pattern = await storage.updateHarmonicPattern(id, updates);
      
      if (!pattern) {
        return res.status(404).json({ error: 'Pattern not found' });
      }
      
      broadcast({
        type: 'pattern_updated',
        data: pattern
      });
      
      res.json(pattern);
    } catch (error) {
      console.error('Error updating pattern:', error);
      res.status(500).json({ error: 'Failed to update pattern' });
    }
  });
  
  // Get trading signals
  app.get('/api/signals', async (req, res) => {
    try {
      const { status } = req.query;
      const signals = await storage.getTradingSignals(status as string);
      res.json(signals);
    } catch (error) {
      console.error('Error fetching signals:', error);
      res.status(500).json({ error: 'Failed to fetch signals' });
    }
  });
  
  // Create trading signal
  app.post('/api/signals', async (req, res) => {
    try {
      const signalData = insertTradingSignalSchema.parse(req.body);
      const signal = await storage.createTradingSignal(signalData);
      
      broadcast({
        type: 'signal_created',
        data: signal
      });
      
      res.json(signal);
    } catch (error) {
      console.error('Error creating signal:', error);
      res.status(500).json({ error: 'Failed to create signal' });
    }
  });
  
  // Get market condition
  app.get('/api/market-condition/:symbol', async (req, res) => {
    try {
      const { symbol } = req.params;
      const condition = await storage.getMarketCondition(symbol);
      
      if (!condition) {
        return res.status(404).json({ error: 'Market condition not found' });
      }
      
      res.json(condition);
    } catch (error) {
      console.error('Error fetching market condition:', error);
      res.status(500).json({ error: 'Failed to fetch market condition' });
    }
  });
  
  // Update market condition
  app.post('/api/market-condition', async (req, res) => {
    try {
      const conditionData = insertMarketConditionSchema.parse(req.body);
      const condition = await storage.createOrUpdateMarketCondition(conditionData);
      
      broadcast({
        type: 'market_condition_updated',
        data: condition
      });
      
      res.json(condition);
    } catch (error) {
      console.error('Error updating market condition:', error);
      res.status(500).json({ error: 'Failed to update market condition' });
    }
  });
  
  // Get halal screening results
  app.get('/api/halal-screening', async (req, res) => {
    try {
      const screenings = await storage.getHalalScreening();
      res.json(screenings);
    } catch (error) {
      console.error('Error fetching halal screening:', error);
      res.status(500).json({ error: 'Failed to fetch halal screening' });
    }
  });
  
  // Update halal screening
  app.post('/api/halal-screening', async (req, res) => {
    try {
      const screeningData = insertHalalScreeningSchema.parse(req.body);
      const screening = await storage.createOrUpdateHalalScreening(screeningData);
      res.json(screening);
    } catch (error) {
      console.error('Error updating halal screening:', error);
      res.status(500).json({ error: 'Failed to update halal screening' });
    }
  });
  
  // Get active trades
  app.get('/api/trades', async (req, res) => {
    try {
      const trades = await storage.getActiveTrades();
      res.json(trades);
    } catch (error) {
      console.error('Error fetching trades:', error);
      res.status(500).json({ error: 'Failed to fetch trades' });
    }
  });
  
  // Create new trade
  app.post('/api/trades', async (req, res) => {
    try {
      const tradeData = insertActiveTradeSchema.parse(req.body);
      const trade = await storage.createActiveTrade(tradeData);
      
      broadcast({
        type: 'trade_opened',
        data: trade
      });
      
      res.json(trade);
    } catch (error) {
      console.error('Error creating trade:', error);
      res.status(500).json({ error: 'Failed to create trade' });
    }
  });
  
  // Update trade
  app.put('/api/trades/:id', async (req, res) => {
    try {
      const { id } = req.params;
      const updates = req.body;
      const trade = await storage.updateActiveTrade(id, updates);
      
      if (!trade) {
        return res.status(404).json({ error: 'Trade not found' });
      }
      
      broadcast({
        type: 'trade_updated',
        data: trade
      });
      
      res.json(trade);
    } catch (error) {
      console.error('Error updating trade:', error);
      res.status(500).json({ error: 'Failed to update trade' });
    }
  });
  
  // Market data endpoints
  app.get('/api/market/price/:symbol', async (req, res) => {
    try {
      const { symbol } = req.params;
      const price = await MarketDataService.getCurrentPrice(symbol);
      res.json({ symbol, price, timestamp: Date.now() });
    } catch (error) {
      console.error('Error fetching price:', error);
      res.status(500).json({ error: 'Failed to fetch price' });
    }
  });
  
  app.get('/api/market/ticker/:symbol', async (req, res) => {
    try {
      const { symbol } = req.params;
      const ticker = await MarketDataService.getMarketTicker(symbol);
      res.json(ticker);
    } catch (error) {
      console.error('Error fetching ticker:', error);
      res.status(500).json({ error: 'Failed to fetch ticker' });
    }
  });
  
  app.get('/api/market/candles/:symbol', async (req, res) => {
    try {
      const { symbol } = req.params;
      const { interval = '1h', limit = 500 } = req.query;
      const candles = await MarketDataService.getCandlestickData(
        symbol, 
        interval as string, 
        parseInt(limit as string)
      );
      res.json(candles);
    } catch (error) {
      console.error('Error fetching candlestick data:', error);
      res.status(500).json({ error: 'Failed to fetch candlestick data' });
    }
  });
  
  // Pattern analysis endpoints
  app.post('/api/analyze/pattern', async (req, res) => {
    try {
      const { symbol, patternType, pointX, pointA, pointB, pointC, pointD } = req.body;
      
      const validation = PatternDetection.validatePattern(
        patternType,
        pointX,
        pointA,
        pointB,
        pointC,
        pointD
      );
      
      res.json(validation);
    } catch (error) {
      console.error('Error analyzing pattern:', error);
      res.status(500).json({ error: 'Failed to analyze pattern' });
    }
  });
  
  app.post('/api/predict/point-d', async (req, res) => {
    try {
      const { patternType, direction, pointX, pointA, pointB, pointC, marketVolatility } = req.body;
      
      const prediction = AIPredictionService.predictPointDCompletion(
        patternType,
        direction,
        pointX,
        pointA,
        pointB,
        pointC,
        marketVolatility
      );
      
      res.json(prediction);
    } catch (error) {
      console.error('Error predicting Point D:', error);
      res.status(500).json({ error: 'Failed to predict Point D' });
    }
  });
  
  // Signal generation endpoint
  app.post('/api/generate/signal', async (req, res) => {
    try {
      const { patternId } = req.body;
      const patterns = await storage.getHarmonicPatterns();
      const pattern = patterns.find(p => p.id === patternId);
      
      if (!pattern) {
        return res.status(404).json({ error: 'Pattern not found' });
      }
      
      const currentPrice = await MarketDataService.getCurrentPrice(pattern.symbol);
      const signal = SignalGenerator.generateTradingSignal(pattern, currentPrice);
      
      if (!signal) {
        return res.status(400).json({ error: 'Signal generation conditions not met' });
      }
      
      const createdSignal = await storage.createTradingSignal(signal);
      
      broadcast({
        type: 'signal_generated',
        data: createdSignal
      });
      
      res.json(createdSignal);
    } catch (error) {
      console.error('Error generating signal:', error);
      res.status(500).json({ error: 'Failed to generate signal' });
    }
  });
  
  // Halal screening endpoint
  app.post('/api/screen/halal', async (req, res) => {
    try {
      const { symbols } = req.body;
      const screenings = await HalalScreeningService.screenMultipleCryptocurrencies(symbols);
      
      // Store screening results
      for (const [symbol, assessment] of screenings.entries()) {
        await storage.createOrUpdateHalalScreening({
          symbol,
          name: symbol.replace('USDT', ''),
          status: assessment.status,
          reasoning: assessment.reasoning
        });
      }
      
      res.json(Object.fromEntries(screenings));
    } catch (error) {
      console.error('Error screening cryptocurrencies:', error);
      res.status(500).json({ error: 'Failed to screen cryptocurrencies' });
    }
  });

  // Import demo pattern generator
  const DemoPatternGenerator = await import('./services/demoPatternGenerator.js').then(m => m.DemoPatternGenerator);
  
  // Initialize demo data on startup
  const initializeDemoPatterns = async () => {
    console.log('Initializing realistic harmonic pattern demonstration data...');
    
    const demoPatterns = DemoPatternGenerator.generateDemoPatterns(30);
    const demoSignals = DemoPatternGenerator.generateTradingSignals(demoPatterns);
    
    // Store patterns in memory
    for (const pattern of demoPatterns) {
      await storage.createHarmonicPattern(pattern);
    }
    
    // Store signals in memory
    for (const signal of demoSignals) {
      await storage.createTradingSignal(signal);
    }
    
    console.log(`Generated ${demoPatterns.length} patterns and ${demoSignals.length} trading signals`);
    
    // Broadcast via WebSocket
    broadcast({
      type: 'patterns_initialized',
      data: { patterns: demoPatterns, signals: demoSignals }
    });
  };

  // Real-time pattern detection with demo data generation
  const runPatternDetection = async () => {
    try {
      // Generate new patterns periodically to simulate real scanning
      const newPatterns = DemoPatternGenerator.generateDemoPatterns(3);
      const newSignals = DemoPatternGenerator.generateTradingSignals(newPatterns);
      
      // Store new patterns
      for (const pattern of newPatterns) {
        await storage.createHarmonicPattern(pattern);
        broadcast({
          type: 'pattern_detected',
          data: { pattern }
        });
      }
      
      // Store new signals
      for (const signal of newSignals) {
        await storage.createTradingSignal(signal);
        broadcast({
          type: 'signal_generated',
          data: signal
        });
      }
      
      console.log(`Added ${newPatterns.length} new patterns, ${newSignals.length} new signals`);
      
      // For demonstration purposes, try to fetch real data but fallback gracefully
      const symbols = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'ADAUSDT'];
      
      for (const symbol of symbols) {
        try {
          // Get candlestick data
          const candles = await MarketDataService.getCandlestickData(symbol, '1h', 100);
          const prices = candles.map(c => c.close);
          const timestamps = candles.map(c => c.timestamp);
          const volumes = candles.map(c => c.volume);
          
          // Find pivot points
          const pivots = PatternDetection.findPivotPoints(prices, timestamps, 3);
          
          if (pivots.length >= 4) {
            // Check for harmonic patterns in recent pivots
            const recentPivots = pivots.slice(-5);
            
            for (let i = 0; i <= recentPivots.length - 4; i++) {
              const pointX = recentPivots[i];
              const pointA = recentPivots[i + 1];
              const pointB = recentPivots[i + 2];
              const pointC = recentPivots[i + 3];
              const pointD = recentPivots[i + 4] || undefined;
              
              // Detect pattern type
              const { patternType, score } = PatternDetection.detectPatternType(
                pointX, pointA, pointB, pointC, pointD
              );
              
              if (patternType && score > 70) {
                const direction = pointA.price > pointX.price ? 'bullish' : 'bearish';
                const status = pointD ? 'complete' : 'forming';
                
                // Check if this pattern already exists
                const existingPatterns = await storage.getHarmonicPatterns(symbol, status);
                const exists = existingPatterns.some(p => 
                  Math.abs((p.pointX as any).timestamp - pointX.timestamp) < 60000 &&
                  Math.abs((p.pointA as any).timestamp - pointA.timestamp) < 60000
                );
                
                if (!exists) {
                  let tradingLevels = null;
                  if (pointD) {
                    tradingLevels = PatternDetection.calculateTradingLevels(
                      patternType, direction as 'bullish' | 'bearish',
                      pointX, pointA, pointB, pointC, pointD
                    );
                  }
                  
                  // Get AI prediction for incomplete patterns
                  let prediction = null;
                  if (!pointD) {
                    const indicators = MarketDataService.calculateTechnicalIndicators(prices);
                    const volatility = Math.random() * 0.5 + 0.3; // Mock volatility
                    
                    prediction = AIPredictionService.predictPointDCompletion(
                      patternType,
                      direction as 'bullish' | 'bearish',
                      pointX, pointA, pointB, pointC,
                      volatility,
                      volumes
                    );
                  }
                  
                  const pattern = await storage.createHarmonicPattern({
                    symbol,
                    patternType,
                    direction,
                    pointX,
                    pointA,
                    pointB,
                    pointC,
                    pointD,
                    predictedPointD: prediction?.scenarios.find(s => s.label === 'most_likely')?.pointD,
                    completionProbability: prediction?.overallConfidence ? prediction.overallConfidence / 100 : null,
                    score,
                    status,
                    entry: tradingLevels?.entry || null,
                    stopLoss: tradingLevels?.stopLoss || null,
                    takeProfit1: tradingLevels?.takeProfit1 || null,
                    takeProfit2: tradingLevels?.takeProfit2 || null
                  });
                  
                  broadcast({
                    type: 'pattern_detected',
                    data: { pattern, prediction }
                  });
                  
                  // Generate signal if pattern is complete
                  if (status === 'complete' && tradingLevels) {
                    const currentPrice = await MarketDataService.getCurrentPrice(symbol);
                    const signal = SignalGenerator.generateTradingSignal(pattern, currentPrice);
                    
                    if (signal) {
                      const createdSignal = await storage.createTradingSignal(signal);
                      broadcast({
                        type: 'signal_generated',
                        data: createdSignal
                      });
                    }
                  }
                }
              }
            }
          }
          
          // Update market conditions
          const indicators = MarketDataService.calculateTechnicalIndicators(prices);
          const sentiment = AIPredictionService.analyzeMarketSentiment(prices, volumes, indicators);
          const activePatterns = (await storage.getHarmonicPatterns(symbol)).length;
          
          await storage.createOrUpdateMarketCondition({
            symbol,
            sentiment: sentiment.sentiment,
            confidence: sentiment.confidence,
            aiScore: sentiment.aiScore,
            activePatterns
          });
          
        } catch (symbolError) {
          console.error(`Error processing ${symbol}:`, symbolError);
        }
      }
    } catch (error) {
      console.error('Error in pattern detection:', error);
    }
  };

  // Initialize halal screening for common symbols
  const initializeHalalScreening = async () => {
    const symbols = ['BTCUSDT', 'ETHUSDT', 'BNBUSDT', 'ADAUSDT', 'DOGEUSDT', 'XRPUSDT', 'DOTUSDT', 'LINKUSDT', 'UNIUSDT', 'SHIBUSDT'];
    const screenings = await HalalScreeningService.screenMultipleCryptocurrencies(symbols);
    
    for (const [symbol, assessment] of screenings.entries()) {
      await storage.createOrUpdateHalalScreening({
        symbol,
        name: symbol.replace('USDT', ''),
        status: assessment.status,
        reasoning: assessment.reasoning
      });
    }
  };

  // Initialize demo patterns on startup
  setTimeout(initializeDemoPatterns, 2000);
  
  // Run pattern detection every 3 minutes
  setInterval(runPatternDetection, 3 * 60 * 1000);
  
  // Initialize halal screening on startup
  setTimeout(initializeHalalScreening, 5000);

  return httpServer;
}
