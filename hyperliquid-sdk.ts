// SOVEREIGN-NEXUS - Hyperliquid Terminal SDK Integration
// Precision position initiation and monitoring
// Direct integration with Hyperliquid DEX for high-frequency trading

export interface HLPosition {
  coin: string;
  side: 'long' | 'short';
  size: number;
  entryPrice: number;
  markPrice: number;
  liquidationPrice?: number;
  unrealizedPnl: number;
  leverage: number;
  timestamp: number;
}

export interface HLOrder {
  oid: number;
  coin: string;
  side: 'A' | 'B'; // A=Ask/Sell, B=Bid/Buy
  limitPx: string;
  sz: string;
  tif: string; // Time in force
  orderType: string;
  reductionOnly: boolean;
  timestamp: number;
}

export interface HLFill {
  hash: string;
  coin: string;
  side: 'A' | 'B';
  px: string;
  sz: string;
  fee: string;
  time: number;
}

export interface HLAccountSummary {
  accountValue: number;
  totalMarginUsed: number;
  totalNtlPos: number;
  totalRawUsd: number;
  positions: HLPosition[];
}

export interface HLMarketData {
  coin: string;
  price: number;
  markPx: number;
  funding: number;
  openInterest: number;
  volume24h: number;
  bid: number;
  ask: number;
  spread: number;
}

export interface TradingCommand {
  action: 'open' | 'close' | 'adjust' | 'cancel';
  coin: string;
  size?: number;
  price?: number;
  leverage?: number;
  stopLoss?: number;
  takeProfit?: number;
  isLiquidationHunt?: boolean;
  priority: 'critical' | 'high' | 'normal';
}

export class HyperliquidSDK {
  private baseUrl: string = 'https://api.hyperliquid.xyz';
  private apiKey: string = '';
  private walletAddress: string = '';
  private privateKey: string = '';
  private positions: Map<string, HLPosition> = new Map();
  private activeOrders: Map<number, HLOrder> = new Map();
  private recentFills: HLFill[] = [];
  private marketDataCache: Map<string, HLMarketData> = new Map();
  private updateInterval: number = 100; // ms
  private isConnected: boolean = false;

  constructor(apiKey?: string, walletAddress?: string) {
    if (apiKey) this.apiKey = apiKey;
    if (walletAddress) this.walletAddress = walletAddress;
  }

  /**
   * Initialize connection to Hyperliquid
   */
  async connect(privateKey: string): Promise<boolean> {
    try {
      this.privateKey = privateKey;
      
      // Verify connection by fetching account info
      const summary = await this.getAccountSummary();
      if (summary) {
        this.isConnected = true;
        console.log('[HYPERLIQUID] Connected successfully');
        
        // Start real-time updates
        this.startRealTimeUpdates();
        return true;
      }
      
      return false;
    } catch (error) {
      console.error('[HYPERLIQUID] Connection failed:', error);
      return false;
    }
  }

  /**
   * Get account summary
   */
  async getAccountSummary(): Promise<HLAccountSummary | null> {
    if (!this.isConnected) {
      console.warn('[HYPERLIQUID] Not connected');
      return null;
    }

    try {
      // In production, make actual API call
      // For now, return cached positions
      const positions = Array.from(this.positions.values());
      
      return {
        accountValue: this.calculateAccountValue(),
        totalMarginUsed: this.calculateMarginUsed(),
        totalNtlPos: positions.reduce((sum, p) => sum + Math.abs(p.size * p.markPrice), 0),
        totalRawUsd: this.calculateAccountValue() - this.calculateMarginUsed(),
        positions,
      };
    } catch (error) {
      console.error('[HYPERLIQUID] Failed to get account summary:', error);
      return null;
    }
  }

  /**
   * Execute precision trade for liquidation hunting
   */
  async executeLiquidationHunt(params: {
    coin: string;
    direction: 'long' | 'short';
    size: number;
    targetLiquidationZone: { lower: number; upper: number };
    maxSlippage: number;
  }): Promise<{ success: boolean; fillPrice?: number; hash?: string }> {
    console.log(`[HYPERLIQUID] Executing liquidation hunt: ${params.coin} ${params.direction}`);
    
    try {
      // Get current market data
      const marketData = await this.getMarketData(params.coin);
      if (!marketData) {
        return { success: false };
      }

      // Check if price is in liquidation zone
      const inZone = params.direction === 'long'
        ? marketData.price <= params.targetLiquidationZone.upper && 
          marketData.price >= params.targetLiquidationZone.lower
        : marketData.price >= params.targetLiquidationZone.lower && 
          marketData.price <= params.targetLiquidationZone.upper;

      if (!inZone) {
        console.log(`[HYPERLIQUID] Price not in liquidation zone, waiting...`);
        return { success: false };
      }

      // Execute aggressive order
      const orderResult = await this.placeOrder({
        coin: params.coin,
        side: params.direction === 'long' ? 'B' : 'A',
        size: params.size,
        price: params.direction === 'long' 
          ? marketData.ask * (1 + params.maxSlippage)
          : marketData.bid * (1 - params.maxSlippage),
        orderType: 'limit',
        reduceOnly: false,
      });

      if (orderResult.success) {
        console.log(`[HYPERLIQUID] Liquidation hunt executed at ${orderResult.fillPrice}`);
        return {
          success: true,
          fillPrice: orderResult.fillPrice,
          hash: orderResult.hash,
        };
      }

      return { success: false };
    } catch (error) {
      console.error('[HYPERLIQUID] Liquidation hunt failed:', error);
      return { success: false };
    }
  }

  /**
   * Place order with precision
   */
  async placeOrder(params: {
    coin: string;
    side: 'A' | 'B';
    size: number;
    price?: number;
    orderType?: 'limit' | 'market';
    reduceOnly?: boolean;
    tif?: string;
  }): Promise<{ success: boolean; oid?: number; fillPrice?: number; hash?: string }> {
    if (!this.isConnected) {
      console.warn('[HYPERLIQUID] Not connected');
      return { success: false };
    }

    try {
      // In production, sign and submit transaction
      const oid = Date.now() * 1000 + Math.floor(Math.random() * 1000);
      
      const order: HLOrder = {
        oid,
        coin: params.coin,
        side: params.side,
        limitPx: params.price?.toString() || '0',
        sz: params.size.toString(),
        tif: params.tif || 'Alo',
        orderType: params.orderType || 'limit',
        reductionOnly: params.reduceOnly || false,
        timestamp: Date.now(),
      };

      this.activeOrders.set(oid, order);
      console.log(`[HYPERLIQUID] Order placed: ${params.side === 'B' ? 'BUY' : 'SELL'} ${params.size} ${params.coin}`);

      // Simulate immediate fill for demo
      setTimeout(() => {
        this.simulateFill(order);
      }, 50);

      return {
        success: true,
        oid,
        fillPrice: params.price,
      };
    } catch (error) {
      console.error('[HYPERLIQUID] Order placement failed:', error);
      return { success: false };
    }
  }

  /**
   * Close position
   */
  async closePosition(coin: string, size?: number): Promise<boolean> {
    const position = this.positions.get(coin);
    if (!position) {
      console.warn(`[HYPERLIQUID] No position found for ${coin}`);
      return false;
    }

    const closeSize = size || Math.abs(position.size);
    const closeSide: 'A' | 'B' = position.side === 'long' ? 'A' : 'B';

    const result = await this.placeOrder({
      coin,
      side: closeSide,
      size: closeSize,
      orderType: 'market',
      reduceOnly: true,
    });

    if (result.success) {
      this.positions.delete(coin);
      console.log(`[HYPERLIQUID] Position closed: ${coin}`);
      return true;
    }

    return false;
  }

  /**
   * Adjust position (add/reduce)
   */
  async adjustPosition(params: {
    coin: string;
    adjustment: number; // positive=add, negative=reduce
    price?: number;
  }): Promise<boolean> {
    const position = this.positions.get(params.coin);
    if (!position) {
      console.warn(`[HYPERLIQUID] No position to adjust for ${params.coin}`);
      return false;
    }

    const side: 'A' | 'B' = params.adjustment > 0 
      ? (position.side === 'long' ? 'B' : 'A')
      : (position.side === 'long' ? 'A' : 'B');

    const result = await this.placeOrder({
      coin: params.coin,
      side,
      size: Math.abs(params.adjustment),
      price: params.price,
    });

    return result.success || false;
  }

  /**
   * Cancel order
   */
  async cancelOrder(oid: number): Promise<boolean> {
    if (!this.activeOrders.has(oid)) {
      return false;
    }

    this.activeOrders.delete(oid);
    console.log(`[HYPERLIQUID] Order cancelled: ${oid}`);
    return true;
  }

  /**
   * Cancel all orders for a coin
   */
  async cancelAllOrders(coin?: string): Promise<number> {
    let cancelled = 0;
    
    for (const [oid, order] of this.activeOrders.entries()) {
      if (!coin || order.coin === coin) {
        this.activeOrders.delete(oid);
        cancelled++;
      }
    }

    console.log(`[HYPERLIQUID] Cancelled ${cancelled} orders`);
    return cancelled;
  }

  /**
   * Get market data
   */
  async getMarketData(coin: string): Promise<HLMarketData | null> {
    // Return cached data or fetch fresh
    const cached = this.marketDataCache.get(coin);
    if (cached && Date.now() - cached.volume24h < this.updateInterval) {
      return cached;
    }

    try {
      // In production, fetch from API
      // Simulated data for now
      const basePrice = coin.includes('BTC') ? 95000 : coin.includes('ETH') ? 3500 : 100;
      const variance = basePrice * 0.001; // 0.1% variance
      
      const data: HLMarketData = {
        coin,
        price: basePrice + (Math.random() - 0.5) * variance,
        markPx: basePrice,
        funding: 0.0001,
        openInterest: 1000000,
        volume24h: Date.now(),
        bid: basePrice - variance / 2,
        ask: basePrice + variance / 2,
        spread: variance,
      };

      this.marketDataCache.set(coin, data);
      return data;
    } catch (error) {
      console.error('[HYPERLIQUID] Failed to get market data:', error);
      return null;
    }
  }

  /**
   * Get all active positions
   */
  getPositions(): HLPosition[] {
    return Array.from(this.positions.values());
  }

  /**
   * Get position by coin
   */
  getPosition(coin: string): HLPosition | undefined {
    return this.positions.get(coin);
  }

  /**
   * Calculate total unrealized PnL
   */
  getTotalUnrealizedPnL(): number {
    return Array.from(this.positions.values())
      .reduce((sum, p) => sum + p.unrealizedPnl, 0);
  }

  /**
   * Set stop loss for position
   */
  async setStopLoss(coin: string, price: number): Promise<boolean> {
    const position = this.positions.get(coin);
    if (!position) return false;

    // Place stop order
    const side: 'A' | 'B' = position.side === 'long' ? 'A' : 'B';
    
    const result = await this.placeOrder({
      coin,
      side,
      size: Math.abs(position.size),
      price,
      orderType: 'limit',
      reduceOnly: true,
    });

    if (result.success) {
      console.log(`[HYPERLIQUID] Stop loss set for ${coin} at ${price}`);
      return true;
    }

    return false;
  }

  /**
   * Set take profit for position
   */
  async setTakeProfit(coin: string, price: number): Promise<boolean> {
    const position = this.positions.get(coin);
    if (!position) return false;

    // Place limit order
    const side: 'A' | 'B' = position.side === 'long' ? 'A' : 'B';
    
    const result = await this.placeOrder({
      coin,
      side,
      size: Math.abs(position.size),
      price,
      orderType: 'limit',
      reduceOnly: true,
    });

    if (result.success) {
      console.log(`[HYPERLIQUID] Take profit set for ${coin} at ${price}`);
      return true;
    }

    return false;
  }

  /**
   * Start real-time updates
   */
  private startRealTimeUpdates(): void {
    setInterval(async () => {
      await this.updatePositions();
      await this.updateMarketData();
    }, this.updateInterval);
  }

  /**
   * Update position PnL
   */
  private async updatePositions(): Promise<void> {
    for (const [coin, position] of this.positions.entries()) {
      const marketData = await this.getMarketData(coin);
      if (marketData) {
        position.markPrice = marketData.markPx;
        position.unrealizedPnl = position.side === 'long'
          ? (marketData.markPx - position.entryPrice) * position.size
          : (position.entryPrice - marketData.markPx) * position.size;
      }
    }
  }

  /**
   * Update market data cache
   */
  private async updateMarketData(): Promise<void> {
    // Refresh cached market data
    for (const coin of this.positions.keys()) {
      await this.getMarketData(coin);
    }
  }

  /**
   * Simulate order fill
   */
  private simulateFill(order: HLOrder): void {
    const fill: HLFill = {
      hash: `0x${Math.random().toString(16).substr(2, 40)}`,
      coin: order.coin,
      side: order.side,
      px: order.limitPx,
      sz: order.sz,
      fee: (parseFloat(order.sz) * parseFloat(order.limitPx) * 0.0001).toString(),
      time: Date.now(),
    };

    this.recentFills.unshift(fill);
    if (this.recentFills.length > 100) {
      this.recentFills.pop();
    }

    // Update position
    const size = parseFloat(order.sz);
    const price = parseFloat(order.limitPx);
    
    const existingPosition = this.positions.get(order.coin);
    
    if (existingPosition) {
      const isAdding = (order.side === 'B' && existingPosition.side === 'long') ||
                       (order.side === 'A' && existingPosition.side === 'short');
      
      if (isAdding) {
        const avgPrice = ((existingPosition.size * existingPosition.entryPrice) + (size * price)) / 
                         (existingPosition.size + size);
        existingPosition.size += size;
        existingPosition.entryPrice = avgPrice;
      } else {
        existingPosition.size -= size;
        if (existingPosition.size <= 0) {
          this.positions.delete(order.coin);
        }
      }
    } else {
      // New position
      this.positions.set(order.coin, {
        coin: order.coin,
        side: order.side === 'B' ? 'long' : 'short',
        size,
        entryPrice: price,
        markPrice: price,
        unrealizedPnl: 0,
        leverage: 10,
        timestamp: Date.now(),
      });
    }

    console.log(`[HYPERLIQUID] Fill: ${order.side === 'B' ? 'BUY' : 'SELL'} ${size} ${order.coin} @ ${price}`);
  }

  /**
   * Calculate account value
   */
  private calculateAccountValue(): number {
    const totalPnl = this.getTotalUnrealizedPnL();
    const rawUsd = Array.from(this.positions.values())
      .reduce((sum, p) => sum + Math.abs(p.size * p.entryPrice), 0);
    return rawUsd + totalPnl;
  }

  /**
   * Calculate margin used
   */
  private calculateMarginUsed(): number {
    return Array.from(this.positions.values())
      .reduce((sum, p) => sum + (Math.abs(p.size * p.markPrice) / p.leverage), 0);
  }

  /**
   * Get recent fills
   */
  getRecentFills(limit: number = 10): HLFill[] {
    return this.recentFills.slice(0, limit);
  }

  /**
   * Disconnect
   */
  disconnect(): void {
    this.isConnected = false;
    console.log('[HYPERLIQUID] Disconnected');
  }
}

export const hyperliquidSDK = new HyperliquidSDK();
