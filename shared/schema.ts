import { sql } from "drizzle-orm";
import { pgTable, text, varchar, real, integer, timestamp, boolean, json } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
import { z } from "zod";

export const users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull(),
});

export const harmonicPatterns = pgTable("harmonic_patterns", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  symbol: text("symbol").notNull(),
  patternType: text("pattern_type").notNull(), // Gartley, Bat, Butterfly, etc.
  direction: text("direction").notNull(), // bullish, bearish
  timeframe: text("timeframe").notNull().default("1h"), // 1h, 4h, 1d
  pointX: json("point_x").notNull(), // {price: number, timestamp: number}
  pointA: json("point_a").notNull(),
  pointB: json("point_b").notNull(),
  pointC: json("point_c").notNull(),
  pointD: json("point_d"), // null for incomplete patterns
  predictedPointD: json("predicted_point_d"), // AI prediction
  completionProbability: real("completion_probability"),
  score: real("score").notNull(),
  status: text("status").notNull().default("forming"), // forming, complete, expired
  entryPrice: real("entry_price"),
  stopLoss: real("stop_loss"),
  takeProfit1: real("take_profit_1"),
  takeProfit2: real("take_profit_2"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at"),
});

export const tradingSignals = pgTable("trading_signals", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  patternId: varchar("pattern_id").references(() => harmonicPatterns.id),
  symbol: text("symbol").notNull(),
  signalType: text("signal_type").notNull(), // buy, sell, reversal_alert
  entry: real("entry").notNull(),
  stopLoss: real("stop_loss").notNull(),
  takeProfit1: real("take_profit_1").notNull(),
  takeProfit2: real("take_profit_2"),
  confidence: real("confidence").notNull(),
  status: text("status").notNull().default("active"), // active, triggered, expired
  createdAt: timestamp("created_at").defaultNow().notNull(),
});

export const marketConditions = pgTable("market_conditions", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  symbol: text("symbol").notNull(),
  sentiment: text("sentiment").notNull(), // bullish, bearish, neutral
  confidence: real("confidence").notNull(),
  aiScore: real("ai_score").notNull(),
  activePatterns: integer("active_patterns").notNull().default(0),
  lastAnalysis: timestamp("last_analysis").defaultNow().notNull(),
});

export const halalScreening = pgTable("halal_screening", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  symbol: text("symbol").notNull().unique(),
  name: text("name").notNull(),
  status: text("status").notNull(), // halal, haram, uncertain
  reasoning: text("reasoning"),
  lastUpdated: timestamp("last_updated").defaultNow().notNull(),
});

export const activeTrades = pgTable("active_trades", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  signalId: varchar("signal_id").references(() => tradingSignals.id),
  symbol: text("symbol").notNull(),
  direction: text("direction").notNull(), // long, short
  entryPrice: real("entry_price").notNull(),
  currentPrice: real("current_price").notNull(),
  pnl: real("pnl").notNull(),
  pnlPercentage: real("pnl_percentage").notNull(),
  size: real("size").notNull(),
  status: text("status").notNull().default("open"), // open, closed
  openedAt: timestamp("opened_at").defaultNow().notNull(),
  closedAt: timestamp("closed_at"),
});

export const insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true,
});

export const insertHarmonicPatternSchema = createInsertSchema(harmonicPatterns).omit({
  id: true,
  createdAt: true,
  completedAt: true,
});

export const insertTradingSignalSchema = createInsertSchema(tradingSignals).omit({
  id: true,
  createdAt: true,
});

export const insertMarketConditionSchema = createInsertSchema(marketConditions).omit({
  id: true,
  lastAnalysis: true,
});

export const insertHalalScreeningSchema = createInsertSchema(halalScreening).omit({
  id: true,
  lastUpdated: true,
});

export const insertActiveTradeSchema = createInsertSchema(activeTrades).omit({
  id: true,
  openedAt: true,
  closedAt: true,
});

export type InsertUser = z.infer<typeof insertUserSchema>;
export type User = typeof users.$inferSelect;
export type HarmonicPattern = typeof harmonicPatterns.$inferSelect;
export type InsertHarmonicPattern = z.infer<typeof insertHarmonicPatternSchema>;
export type TradingSignal = typeof tradingSignals.$inferSelect;
export type InsertTradingSignal = z.infer<typeof insertTradingSignalSchema>;
export type MarketCondition = typeof marketConditions.$inferSelect;
export type InsertMarketCondition = z.infer<typeof insertMarketConditionSchema>;
export type HalalScreening = typeof halalScreening.$inferSelect;
export type InsertHalalScreening = z.infer<typeof insertHalalScreeningSchema>;
export type ActiveTrade = typeof activeTrades.$inferSelect;
export type InsertActiveTrade = z.infer<typeof insertActiveTradeSchema>;
