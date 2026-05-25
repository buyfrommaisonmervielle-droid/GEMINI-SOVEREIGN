// Reality-Forge Module - Enhanced synthetic data generation
import { MarketSnapshot } from './types';
import { config } from './config';

export class RealityForge {
  private generatedCount: number = 0;

  /**
   * Generate synthetic market data with various patterns
   */
  generateSyntheticData(
    startPrice: number,
    volatility: number,
    duration: number,
    pattern: 'random' | 'trend' | 'mean-revert' | 'volatile' = 'random'
  ): MarketSnapshot[] {
    const data: MarketSnapshot[] = [];
    let currentPrice = startPrice;
    const targetPoints = config.modules.realityForge.syntheticDataPoints || 10000;
    const actualDuration = Math.min(duration, targetPoints);

    // Pattern-specific parameters
    let trend = 0;
    let meanPrice = startPrice;
    
    switch (pattern) {
      case 'trend':
        trend = (Math.random() - 0.5) * volatility * 0.5;
        break;
      case 'mean-revert':
        meanPrice = startPrice;
        break;
      case 'volatile':
        volatility *= 2;
        break;
    }

    for (let i = 0; i < actualDuration; i++) {
      let change: number;

      switch (pattern) {
        case 'trend':
          change = trend + (Math.random() * 2 - 1) * volatility;
          break;
        case 'mean-revert':
          const deviation = (currentPrice - meanPrice) / meanPrice;
          change = -deviation * 0.1 + (Math.random() * 2 - 1) * volatility;
          break;
        case 'volatile':
          change = (Math.random() * 2 - 1) * volatility * (1 + Math.random());
          break;
        default:
          change = (Math.random() * 2 - 1) * volatility;
      }

      currentPrice = Math.max(0.01, currentPrice + change);
      
      data.push({
        timestamp: Date.now() + i * 1000,
        price: Number(currentPrice.toFixed(8)),
        volume: Math.floor(Math.random() * 1000000) + 100000,
        symbol: 'SYNTH',
        source: 'reality-forge',
      });
    }

    this.generatedCount += data.length;
    console.log(`[FORGE] Generated ${data.length} synthetic data points (${pattern} pattern)`);
    
    return data;
  }

  /**
   * Generate multi-asset correlated data
   */
  generateCorrelatedData(
    assets: string[],
    startPrices: number[],
    volatility: number,
    duration: number,
    correlation: number = 0.5
  ): Record<string, MarketSnapshot[]> {
    if (assets.length !== startPrices.length) {
      throw new Error('Assets and startPrices must have same length');
    }

    const result: Record<string, MarketSnapshot[]> = {};
    const commonFactor = new Array(duration).fill(0).map(() => (Math.random() * 2 - 1));

    assets.forEach((asset, idx) => {
      const assetData: MarketSnapshot[] = [];
      let price = startPrices[idx];

      for (let i = 0; i < duration; i++) {
        const idiosyncratic = (Math.random() * 2 - 1) * (1 - correlation);
        const combined = commonFactor[i] * correlation + idiosyncratic * (1 - correlation);
        price = Math.max(0.01, price * (1 + combined * volatility));

        assetData.push({
          timestamp: Date.now() + i * 1000,
          price: Number(price.toFixed(8)),
          volume: Math.floor(Math.random() * 1000000) + 100000,
          symbol: asset,
          source: 'reality-forge-correlated',
        });
      }

      result[asset] = assetData;
    });

    console.log(`[FORGE] Generated correlated data for ${assets.length} assets`);
    return result;
  }

  /**
   * Get generation statistics
   */
  getStats(): { totalGenerated: number } {
    return { totalGenerated: this.generatedCount };
  }

  /**
   * Reset counter
   */
  reset(): void {
    this.generatedCount = 0;
    console.log('[FORGE] Statistics reset');
  }
}
