# Harmonic Pattern Trading System

## Overview

This is an advanced AI-powered cryptocurrency trading platform that specializes in detecting and trading harmonic patterns. The application combines technical analysis with Islamic finance principles, featuring real-time pattern detection, AI-driven price predictions, and halal/haram screening for cryptocurrencies. It provides comprehensive trading signals based on harmonic patterns like Gartley, Butterfly, Bat, Crab, Shark, and Cypher patterns.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### Frontend Architecture
The frontend is built using React with TypeScript, utilizing a modern component architecture:

- **Framework**: React 18 with TypeScript
- **Routing**: Wouter for lightweight client-side routing
- **State Management**: React Query for server state management and caching
- **UI Components**: Radix UI components with shadcn/ui styling system
- **Styling**: Tailwind CSS with custom design tokens for dark theme
- **Build Tool**: Vite for fast development and building

The frontend follows a component-based architecture with separation of concerns between data fetching, UI components, and business logic.

### Backend Architecture
The backend is an Express.js server with TypeScript:

- **Framework**: Express.js with TypeScript
- **Database ORM**: Drizzle ORM for type-safe database interactions
- **Real-time Communication**: WebSocket server for live updates
- **Services Architecture**: Modular service classes for different functionalities
  - Pattern Detection Service
  - AI Prediction Service
  - Market Data Service
  - Halal Screening Service
  - Signal Generation Service
- **Storage**: In-memory storage implementation with interface for easy database migration

### Data Storage Solutions
- **Database**: PostgreSQL (configured via Drizzle)
- **ORM**: Drizzle ORM with schema definitions in TypeScript
- **Migration Support**: Built-in migration system via drizzle-kit
- **Storage Interface**: Abstracted storage interface allowing for different implementations

The database schema includes tables for:
- Harmonic patterns with point data and predictions
- Trading signals with confidence scores
- Market conditions and AI analysis
- Halal screening results
- Active trades tracking

### Authentication and Authorization
The system includes basic user management:
- User authentication with username/password
- Session-based authentication
- User-specific data isolation

### External Service Integrations

#### Market Data Integration
- **Binance API**: Primary source for cryptocurrency market data
- Real-time price feeds and historical candlestick data
- 24-hour ticker information and volume data

#### AI and Machine Learning
- **Pattern Recognition**: Custom algorithms for detecting harmonic patterns
- **Price Prediction**: AI-based Point D completion predictions
- **Scenario Analysis**: Multiple prediction scenarios with probability scoring

#### Islamic Finance Compliance
- **Halal Screening Service**: Automated assessment of cryptocurrencies
- **Compliance Categories**: Classification based on Islamic finance principles
- **Risk Assessment**: Evaluation of Sharia compliance factors

#### Real-time Features
- **WebSocket Integration**: Live updates for patterns, signals, and market data
- **Auto-refresh**: Periodic data updates for market conditions
- **Real-time Notifications**: Instant alerts for new patterns and signals

The architecture is designed for scalability and modularity, allowing for easy extension of trading strategies and integration of additional data sources. The system maintains separation between trading logic, data persistence, and user interface concerns.