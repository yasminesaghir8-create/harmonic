import { 
  type User, 
  type InsertUser, 
  type HarmonicPattern, 
  type InsertHarmonicPattern,
  type TradingSignal,
  type InsertTradingSignal,
  type MarketCondition,
  type InsertMarketCondition,
  type HalalScreening,
  type InsertHalalScreening,
  type ActiveTrade,
  type InsertActiveTrade
} from "@shared/schema";
import { randomUUID } from "crypto";

export interface IStorage {
  getUser(id: string): Promise<User | undefined>;
  getUserByUsername(username: string): Promise<User | undefined>;
  createUser(user: InsertUser): Promise<User>;
  
  // Harmonic Patterns
  getHarmonicPatterns(symbol?: string, status?: string): Promise<HarmonicPattern[]>;
  createHarmonicPattern(pattern: InsertHarmonicPattern): Promise<HarmonicPattern>;
  updateHarmonicPattern(id: string, updates: Partial<HarmonicPattern>): Promise<HarmonicPattern | undefined>;
  
  // Trading Signals
  getTradingSignals(status?: string): Promise<TradingSignal[]>;
  createTradingSignal(signal: InsertTradingSignal): Promise<TradingSignal>;
  updateTradingSignal(id: string, updates: Partial<TradingSignal>): Promise<TradingSignal | undefined>;
  
  // Market Conditions
  getMarketCondition(symbol: string): Promise<MarketCondition | undefined>;
  createOrUpdateMarketCondition(condition: InsertMarketCondition): Promise<MarketCondition>;
  
  // Halal Screening
  getHalalScreening(): Promise<HalalScreening[]>;
  createOrUpdateHalalScreening(screening: InsertHalalScreening): Promise<HalalScreening>;
  
  // Active Trades
  getActiveTrades(): Promise<ActiveTrade[]>;
  createActiveTrade(trade: InsertActiveTrade): Promise<ActiveTrade>;
  updateActiveTrade(id: string, updates: Partial<ActiveTrade>): Promise<ActiveTrade | undefined>;
}

export class MemStorage implements IStorage {
  private users: Map<string, User>;
  private harmonicPatterns: Map<string, HarmonicPattern>;
  private tradingSignals: Map<string, TradingSignal>;
  private marketConditions: Map<string, MarketCondition>;
  private halalScreenings: Map<string, HalalScreening>;
  private activeTrades: Map<string, ActiveTrade>;

  constructor() {
    this.users = new Map();
    this.harmonicPatterns = new Map();
    this.tradingSignals = new Map();
    this.marketConditions = new Map();
    this.halalScreenings = new Map();
    this.activeTrades = new Map();
  }

  async getUser(id: string): Promise<User | undefined> {
    return this.users.get(id);
  }

  async getUserByUsername(username: string): Promise<User | undefined> {
    return Array.from(this.users.values()).find(
      (user) => user.username === username,
    );
  }

  async createUser(insertUser: InsertUser): Promise<User> {
    const id = randomUUID();
    const user: User = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }

  async getHarmonicPatterns(symbol?: string, status?: string): Promise<HarmonicPattern[]> {
    let patterns = Array.from(this.harmonicPatterns.values());
    
    if (symbol) {
      patterns = patterns.filter(p => p.symbol === symbol);
    }
    
    if (status) {
      patterns = patterns.filter(p => p.status === status);
    }
    
    return patterns.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async createHarmonicPattern(insertPattern: InsertHarmonicPattern): Promise<HarmonicPattern> {
    const id = randomUUID();
    const pattern: HarmonicPattern = {
      ...insertPattern,
      id,
      createdAt: new Date(),
      completedAt: null,
    };
    this.harmonicPatterns.set(id, pattern);
    return pattern;
  }

  async updateHarmonicPattern(id: string, updates: Partial<HarmonicPattern>): Promise<HarmonicPattern | undefined> {
    const existing = this.harmonicPatterns.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...updates };
    this.harmonicPatterns.set(id, updated);
    return updated;
  }

  async getTradingSignals(status?: string): Promise<TradingSignal[]> {
    let signals = Array.from(this.tradingSignals.values());
    
    if (status) {
      signals = signals.filter(s => s.status === status);
    }
    
    return signals.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async createTradingSignal(insertSignal: InsertTradingSignal): Promise<TradingSignal> {
    const id = randomUUID();
    const signal: TradingSignal = {
      ...insertSignal,
      id,
      createdAt: new Date(),
    };
    this.tradingSignals.set(id, signal);
    return signal;
  }

  async updateTradingSignal(id: string, updates: Partial<TradingSignal>): Promise<TradingSignal | undefined> {
    const existing = this.tradingSignals.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...updates };
    this.tradingSignals.set(id, updated);
    return updated;
  }

  async getMarketCondition(symbol: string): Promise<MarketCondition | undefined> {
    return this.marketConditions.get(symbol);
  }

  async createOrUpdateMarketCondition(insertCondition: InsertMarketCondition): Promise<MarketCondition> {
    const existing = this.marketConditions.get(insertCondition.symbol);
    const id = existing?.id || randomUUID();
    
    const condition: MarketCondition = {
      ...insertCondition,
      id,
      lastAnalysis: new Date(),
    };
    
    this.marketConditions.set(insertCondition.symbol, condition);
    return condition;
  }

  async getHalalScreening(): Promise<HalalScreening[]> {
    return Array.from(this.halalScreenings.values())
      .sort((a, b) => a.symbol.localeCompare(b.symbol));
  }

  async createOrUpdateHalalScreening(insertScreening: InsertHalalScreening): Promise<HalalScreening> {
    const existing = this.halalScreenings.get(insertScreening.symbol);
    const id = existing?.id || randomUUID();
    
    const screening: HalalScreening = {
      ...insertScreening,
      id,
      lastUpdated: new Date(),
    };
    
    this.halalScreenings.set(insertScreening.symbol, screening);
    return screening;
  }

  async getActiveTrades(): Promise<ActiveTrade[]> {
    return Array.from(this.activeTrades.values())
      .filter(t => t.status === 'open')
      .sort((a, b) => new Date(b.openedAt).getTime() - new Date(a.openedAt).getTime());
  }

  async createActiveTrade(insertTrade: InsertActiveTrade): Promise<ActiveTrade> {
    const id = randomUUID();
    const trade: ActiveTrade = {
      ...insertTrade,
      id,
      openedAt: new Date(),
      closedAt: null,
    };
    this.activeTrades.set(id, trade);
    return trade;
  }

  async updateActiveTrade(id: string, updates: Partial<ActiveTrade>): Promise<ActiveTrade | undefined> {
    const existing = this.activeTrades.get(id);
    if (!existing) return undefined;
    
    const updated = { ...existing, ...updates };
    if (updates.status === 'closed' && !updated.closedAt) {
      updated.closedAt = new Date();
    }
    
    this.activeTrades.set(id, updated);
    return updated;
  }
}

export const storage = new MemStorage();
