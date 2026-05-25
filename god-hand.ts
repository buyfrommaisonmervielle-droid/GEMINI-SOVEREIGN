// God-Hand Module - Enhanced low-latency trading execution
import { config } from './config';

export type OrderType = 'market' | 'limit' | 'stop' | 'stop-limit';
export type OrderSide = 'buy' | 'sell';
export type OrderStatus = 'pending' | 'submitted' | 'filled' | 'cancelled' | 'rejected';

export interface Order {
  id: string;
  symbol: string;
  side: OrderSide;
  type: OrderType;
  size: number;
  price?: number;
  stopPrice?: number;
  status: OrderStatus;
  timestamp: number;
  fillPrice?: number;
  fillSize?: number;
  latency?: number; // Execution latency in ms
}

export interface OrderBookLevel {
  price: number;
  size: number;
}

export interface OrderBook {
  symbol: string;
  bids: OrderBookLevel[];
  asks: OrderBookLevel[];
  timestamp: number;
}

export class GodHand {
  private orders: Map<string, Order> = new Map();
  private maxLatency: number = 10; // Default 10ms
  private priorityBoost: boolean = true;
  private totalExecuted: number = 0;
  private totalVolume: number = 0;

  constructor() {
    if (config.modules.godHand) {
      this.maxLatency = config.modules.godHand.maxLatency || 10;
      this.priorityBoost = config.modules.godHand.priorityBoost !== false;
    }
  }

  /**
   * Execute trade with enhanced tracking and latency monitoring
   */
  executeTrade(
    direction: OrderSide,
    size: number,
    symbol: string = 'BTC/USD',
    type: OrderType = 'market'
  ): Order {
    const startTime = performance.now();
    
    // Check module enabled
    if (!config.modules.godHand.enabled) {
      throw new Error('GodHand module disabled');
    }

    // Create order
    const order: Order = {
      id: `gh-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`,
      symbol,
      side: direction,
      type,
      size,
      status: 'pending',
      timestamp: Date.now(),
    };

    // Simulate ultra-low latency execution
    this.simulateExecution(order);

    // Calculate actual latency
    const latency = performance.now() - startTime;
    order.latency = Number(latency.toFixed(2));

    // Track metrics
    this.totalExecuted++;
    this.totalVolume += size;

    // Log if latency exceeds threshold
    if (latency > this.maxLatency) {
      console.warn(`[GODHAND] High latency detected: ${latency.toFixed(2)}ms (threshold: ${this.maxLatency}ms)`);
    } else {
      console.log(`[GODHAND] Executed ${order.id} in ${latency.toFixed(2)}ms`);
    }

    return order;
  }

  /**
   * Simulate execution with realistic behavior
   */
  private simulateExecution(order: Order): void {
    // Simulate different latencies based on priority
    const baseLatency = this.priorityBoost ? 2 : 8;
    const variance = Math.random() * 5;
    const simulatedLatency = baseLatency + variance;

    // In real implementation, this would be actual API call
    // For now, simulate successful execution
    order.status = 'filled';
    order.fillPrice = order.size * (45000 + Math.random() * 1000); // Simulated price
    order.fillSize = order.size;
  }

  /**
   * Place limit order
   */
  placeLimitOrder(
    side: OrderSide,
    size: number,
    price: number,
    symbol: string = 'BTC/USD'
  ): Order {
    const order: Order = {
      id: `gh-limit-${Date.now()}`,
      symbol,
      side,
      type: 'limit',
      size,
      price,
      status: 'pending',
      timestamp: Date.now(),
    };

    this.orders.set(order.id, order);
    console.log(`[GODHAND] Limit order placed: ${order.id} @ ${price}`);
    
    return order;
  }

  /**
   * Place stop order
   */
  placeStopOrder(
    side: OrderSide,
    size: number,
    stopPrice: number,
    symbol: string = 'BTC/USD'
  ): Order {
    const order: Order = {
      id: `gh-stop-${Date.now()}`,
      symbol,
      side,
      type: 'stop',
      size,
      stopPrice,
      status: 'pending',
      timestamp: Date.now(),
    };

    this.orders.set(order.id, order);
    console.log(`[GODHAND] Stop order placed: ${order.id} @ ${stopPrice}`);
    
    return order;
  }

  /**
   * Cancel order
   */
  cancelOrder(orderId: string): boolean {
    const order = this.orders.get(orderId);
    if (!order) {
      console.warn(`[GODHAND] Order not found: ${orderId}`);
      return false;
    }

    if (order.status === 'filled' || order.status === 'cancelled') {
      console.warn(`[GODHAND] Cannot cancel ${order.status} order`);
      return false;
    }

    order.status = 'cancelled';
    console.log(`[GODHAND] Order cancelled: ${orderId}`);
    return true;
  }

  /**
   * Get order by ID
   */
  getOrder(orderId: string): Order | undefined {
    return this.orders.get(orderId);
  }

  /**
   * Get all active orders
   */
  getActiveOrders(): Order[] {
    return Array.from(this.orders.values()).filter(
      o => o.status === 'pending' || o.status === 'submitted'
    );
  }

  /**
   * Get execution statistics
   */
  getStats(): {
    totalExecuted: number;
    totalVolume: number;
    avgLatency?: number;
    ordersInSystem: number;
  } {
    const filledOrders = Array.from(this.orders.values()).filter(o => o.status === 'filled');
    const avgLatency = filledOrders.length > 0
      ? filledOrders.reduce((sum, o) => sum + (o.latency || 0), 0) / filledOrders.length
      : undefined;

    return {
      totalExecuted: this.totalExecuted,
      totalVolume: this.totalVolume,
      avgLatency: avgLatency ? Number(avgLatency.toFixed(2)) : undefined,
      ordersInSystem: this.orders.size,
    };
  }

  /**
   * Reset statistics
   */
  reset(): void {
    this.orders.clear();
    this.totalExecuted = 0;
    this.totalVolume = 0;
    console.log('[GODHAND] Statistics reset');
  }

  /**
   * Set max latency threshold
   */
  setMaxLatency(ms: number): void {
    this.maxLatency = ms;
    console.log(`[GODHAND] Max latency set to ${ms}ms`);
  }

  /**
   * Toggle priority boost
   */
  setPriorityBoost(enabled: boolean): void {
    this.priorityBoost = enabled;
    console.log(`[GODHAND] Priority boost ${enabled ? 'enabled' : 'disabled'}`);
  }
}
