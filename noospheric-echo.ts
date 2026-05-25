// Noospheric-Echo Module - Enhanced sentiment analysis from multiple sources
import { config } from './config';

export type EmotionType = 'fear' | 'greed' | 'neutral' | 'optimism' | 'panic';

export interface EchoResult {
  emotion: EmotionType;
  confidence: number;
  sources: string[];
  timestamp: number;
  sentimentScore: number; // -1 (very negative) to 1 (very positive)
}

export class NoosphericEcho {
  private readonly sources: string[];
  private cache: Map<string, EchoResult> = new Map();

  constructor() {
    this.sources = config.modules.noosphericEcho.sources || ['news', 'social', 'forums'];
  }

  /**
   * Get comprehensive sentiment echo from multiple sources
   */
  getEcho(symbols?: string[]): EchoResult {
    if (!config.modules.noosphericEcho.enabled) {
      return this.getFallbackEcho();
    }

    const results: EchoResult[] = [];
    
    // Analyze each source
    for (const source of this.sources) {
      const result = this.analyzeSource(source, symbols);
      results.push(result);
    }

    // Aggregate results
    return this.aggregateResults(results);
  }

  /**
   * Analyze individual source
   */
  private analyzeSource(source: string, symbols?: string[]): EchoResult {
    const cacheKey = `${source}-${symbols?.join(',') || 'general'}`;
    
    // Check cache first
    const cached = this.cache.get(cacheKey);
    if (cached && Date.now() - cached.timestamp < 60000) {
      return cached;
    }

    // Simulate source-specific analysis
    const baseEmotions: EmotionType[] = ['fear', 'greed', 'neutral', 'optimism', 'panic'];
    const sourceWeights: Record<string, number> = {
      news: 0.4,
      social: 0.35,
      forums: 0.25,
    };

    // Generate realistic sentiment based on source type
    let emotion: EmotionType;
    let sentimentScore: number;

    switch (source) {
      case 'news':
        // News tends to be more balanced
        sentimentScore = (Math.random() - 0.5) * 0.6;
        emotion = this.scoreToEmotion(sentimentScore);
        break;
      case 'social':
        // Social media can be more extreme
        sentimentScore = (Math.random() - 0.5) * 1.2;
        sentimentScore = Math.max(-1, Math.min(1, sentimentScore));
        emotion = this.scoreToEmotion(sentimentScore);
        break;
      case 'forums':
        // Forums vary widely
        sentimentScore = (Math.random() - 0.5) * 0.8;
        emotion = this.scoreToEmotion(sentimentScore);
        break;
      default:
        sentimentScore = (Math.random() - 0.5) * 0.5;
        emotion = 'neutral';
    }

    const result: EchoResult = {
      emotion,
      confidence: 0.6 + Math.random() * 0.35,
      sources: [source],
      timestamp: Date.now(),
      sentimentScore: Number(sentimentScore.toFixed(3)),
    };

    // Cache result
    this.cache.set(cacheKey, result);

    return result;
  }

  /**
   * Convert sentiment score to emotion
   */
  private scoreToEmotion(score: number): EmotionType {
    if (score <= -0.7) return 'panic';
    if (score <= -0.3) return 'fear';
    if (score <= 0.3) return 'neutral';
    if (score <= 0.7) return 'optimism';
    return 'greed';
  }

  /**
   * Aggregate multiple results into single echo
   */
  private aggregateResults(results: EchoResult[]): EchoResult {
    const totalConfidence = results.reduce((sum, r) => sum + r.confidence, 0);
    const avgSentiment = results.reduce((sum, r) => sum + r.sentimentScore, 0) / results.length;
    const allSources = results.flatMap(r => r.sources);

    // Weight emotions by confidence
    const emotionWeights: Record<EmotionType, number> = {
      fear: 0,
      greed: 0,
      neutral: 0,
      optimism: 0,
      panic: 0,
    };

    results.forEach(r => {
      emotionWeights[r.emotion] += r.confidence;
    });

    // Find dominant emotion
    let dominantEmotion: EmotionType = 'neutral';
    let maxWeight = 0;

    (Object.keys(emotionWeights) as EmotionType[]).forEach(emotion => {
      if (emotionWeights[emotion] > maxWeight) {
        maxWeight = emotionWeights[emotion];
        dominantEmotion = emotion;
      }
    });

    return {
      emotion: dominantEmotion,
      confidence: totalConfidence / results.length,
      sources: allSources,
      timestamp: Date.now(),
      sentimentScore: Number(avgSentiment.toFixed(3)),
    };
  }

  /**
   * Get fallback echo when module is disabled
   */
  private getFallbackEcho(): EchoResult {
    const emotions: EmotionType[] = ['fear', 'greed', 'neutral'];
    const emotion = emotions[Math.floor(Math.random() * emotions.length)];
    
    return {
      emotion,
      confidence: 0.5,
      sources: ['fallback'],
      timestamp: Date.now(),
      sentimentScore: 0,
    };
  }

  /**
   * Get historical trend (simulated)
   */
  getTrend(period: number = 24): Array<{timestamp: number; score: number}> {
    const trend: Array<{timestamp: number; score: number}> = [];
    const now = Date.now();
    const interval = period * 60 * 60 * 1000 / 24; // Divide into 24 points

    for (let i = 24; i >= 0; i--) {
      trend.push({
        timestamp: now - (i * interval),
        score: Number(((Math.random() - 0.5) * 1.5).toFixed(3)),
      });
    }

    return trend;
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    const size = this.cache.size;
    this.cache.clear();
    console.log(`[ECHO] Cleared ${size} cached results`);
  }
}
