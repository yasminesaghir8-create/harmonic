import { PatternScanner } from './patternScanner.js';
import { HarmonicPattern } from '../../shared/schema.js';
import { WebSocketServer, WebSocket } from 'ws';

export class RealTimeScanner {
  private static instance: RealTimeScanner;
  private scanInterval: NodeJS.Timer | null = null;
  private wsServer: WebSocketServer | null = null;
  private clients: Set<WebSocket> = new Set();
  private isScanning = false;
  private lastScanResults: HarmonicPattern[] = [];

  private constructor() {}

  static getInstance(): RealTimeScanner {
    if (!RealTimeScanner.instance) {
      RealTimeScanner.instance = new RealTimeScanner();
    }
    return RealTimeScanner.instance;
  }

  setWebSocketServer(wsServer: WebSocketServer) {
    this.wsServer = wsServer;
    
    wsServer.on('connection', (ws) => {
      this.clients.add(ws);
      console.log('Pattern scanner client connected');
      
      // Send current scan results to new client
      this.sendToClient(ws, {
        type: 'scan_results',
        patterns: this.lastScanResults,
        isScanning: this.isScanning
      });

      ws.on('close', () => {
        this.clients.delete(ws);
        console.log('Pattern scanner client disconnected');
      });
    });
  }

  startScanning(intervalMinutes: number = 5) {
    if (this.scanInterval) {
      console.log('Pattern scanning already running');
      return;
    }

    console.log(`🚀 Starting real-time pattern scanning (every ${intervalMinutes} minutes)`);
    
    // Initial scan
    this.performScan();
    
    // Set up periodic scanning
    this.scanInterval = setInterval(() => {
      this.performScan();
    }, intervalMinutes * 60 * 1000);
  }

  stopScanning() {
    if (this.scanInterval) {
      clearInterval(this.scanInterval);
      this.scanInterval = null;
      console.log('Pattern scanning stopped');
    }
  }

  private async performScan() {
    if (this.isScanning) {
      console.log('Scan already in progress, skipping...');
      return;
    }

    this.isScanning = true;
    this.broadcastToClients({
      type: 'scan_started',
      timestamp: new Date().toISOString()
    });

    try {
      console.log('🔍 Starting comprehensive pattern scan...');
      const scanResult = await PatternScanner.scanAllSymbolsForPatterns();
      
      this.lastScanResults = scanResult.patterns;
      
      // Broadcast results to all connected clients
      this.broadcastToClients({
        type: 'scan_completed',
        patterns: scanResult.patterns,
        progress: scanResult.progress,
        timestamp: new Date().toISOString()
      });

      console.log(`✅ Scan completed: ${scanResult.patterns.length} patterns found`);
    } catch (error) {
      console.error('❌ Error during pattern scan:', error);
      
      this.broadcastToClients({
        type: 'scan_error',
        error: error.message,
        timestamp: new Date().toISOString()
      });
    } finally {
      this.isScanning = false;
    }
  }

  private broadcastToClients(message: any) {
    const jsonMessage = JSON.stringify(message);
    
    this.clients.forEach((client) => {
      if (client.readyState === WebSocket.OPEN) {
        client.send(jsonMessage);
      }
    });
  }

  private sendToClient(client: WebSocket, message: any) {
    if (client.readyState === WebSocket.OPEN) {
      client.send(JSON.stringify(message));
    }
  }

  getLastScanResults(): HarmonicPattern[] {
    return this.lastScanResults;
  }

  isCurrentlyScanning(): boolean {
    return this.isScanning;
  }

  async forceScan(): Promise<{ patterns: HarmonicPattern[], progress: any }> {
    if (this.isScanning) {
      throw new Error('Scan already in progress');
    }
    
    this.performScan();
    
    // Wait for scan to complete
    while (this.isScanning) {
      await new Promise(resolve => setTimeout(resolve, 1000));
    }
    
    const progress = PatternScanner.getScanProgress();
    return {
      patterns: this.lastScanResults,
      progress
    };
  }
}