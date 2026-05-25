// SOVEREIGN-NEXUS - Enhanced Types

export interface SovereignState {
  isOnline: boolean;
  activeModule: 'chronoLock' | 'realityForge' | 'noosphericEcho' | 'godHand' | 'screenVision' | 'memory' | 'hyperliquid';
  commsLink: 'voice' | 'text' | 'dormant';
  activeProvider: 'openai' | 'local' | 'ollama' | 'lmstudio' | 'custom';
  activeSkills: string[];
  performanceMetrics?: PerformanceMetrics;
}

export interface MarketSnapshot {
  timestamp: number;
  price: number;
  volume: number;
  symbol?: string;
  source?: string;
}

export interface ChronoLockSession {
  id: string;
  timestamp: number;
  asset: string;
  simulations: number;
  results?: SimulationResult[];
}

export interface SimulationResult {
  scenario: string;
  outcome: number;
  probability: number;
  confidence: number;
}

// New enhanced types for robustness and skills

export type SkillName = 
  | 'marketAnalysis'
  | 'sentimentAnalysis'
  | 'patternRecognition'
  | 'riskAssessment'
  | 'technicalAnalysis'
  | 'portfolioOptimization'
  | 'arbitrageDetection'
  | 'webResearch'
  | 'dataScraping'
  | 'documentAnalysis'
  | 'codeGeneration'
  | 'contentCreation'
  | 'strategyFormulation'
  | 'screenAnalysis'
  | 'liquidationHunting'
  | 'positionManagement';

export interface SkillExecution {
  name: SkillName;
  status: 'pending' | 'running' | 'completed' | 'failed';
  startTime?: number;
  endTime?: number;
  result?: any;
  error?: string;
  retries: number;
}

export interface PerformanceMetrics {
  avgResponseTime: number;
  successRate: number;
  totalRequests: number;
  failedRequests: number;
  cacheHitRate: number;
  lastUpdated: number;
}

export interface LLMRequest {
  provider: 'openai' | 'local' | 'ollama' | 'lmstudio' | 'custom';
  model: string;
  messages: Array<{role: 'system' | 'user' | 'assistant'; content: string}>;
  temperature?: number;
  maxTokens?: number;
  stream?: boolean;
}

export interface LLMResponse {
  content: string;
  model: string;
  usage?: {
    promptTokens: number;
    completionTokens: number;
    totalTokens: number;
  };
  latency: number;
}

export interface CircuitBreakerState {
  failures: number;
  lastFailureTime?: number;
  state: 'closed' | 'open' | 'half-open';
}

export interface CacheEntry<T> {
  data: T;
  timestamp: number;
  ttl: number;
}

export type PriorityLevel = 'critical' | 'high' | 'normal' | 'low';

export interface TaskQueueItem {
  id: string;
  priority: PriorityLevel;
  skill: SkillName;
  payload: any;
  createdAt: number;
  retries: number;
}
