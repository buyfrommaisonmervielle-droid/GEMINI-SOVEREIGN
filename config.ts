// SOVEREIGN-NEXUS - Enhanced Configuration
// Supports multiple LLM providers: Local, OpenAI-compatible, and more

export type ProviderType = 'openai' | 'local' | 'ollama' | 'lmstudio' | 'custom';

export interface ProviderConfig {
  type: ProviderType;
  apiKey?: string;
  baseUrl?: string;
  model: string;
  maxTokens?: number;
  temperature?: number;
  timeout?: number;
}

export interface SkillConfig {
  enabled: boolean;
  priority: number;
  maxRetries?: number;
}

export const config = {
  core: {
    name: 'SOVEREIGN-NEXUS',
    version: '2.0.0',
    mode: 'sovereign',
    debug: process.env.DEBUG === 'true',
  },
  
  // Multi-provider LLM configuration
  providers: {
    openai: {
      type: 'openai' as ProviderType,
      apiKey: process.env.OPENAI_API_KEY || '',
      baseUrl: process.env.OPENAI_BASE_URL || 'https://api.openai.com/v1',
      model: process.env.OPENAI_MODEL || 'gpt-4o',
      maxTokens: 4096,
      temperature: 0.7,
      timeout: 30000,
    },
    local: {
      type: 'local' as ProviderType,
      apiKey: process.env.LOCAL_API_KEY || 'local-key',
      baseUrl: process.env.LOCAL_BASE_URL || 'http://localhost:1234/v1',
      model: process.env.LOCAL_MODEL || 'local-model',
      maxTokens: 4096,
      temperature: 0.7,
      timeout: 60000,
    },
    ollama: {
      type: 'ollama' as ProviderType,
      apiKey: process.env.OLLAMA_API_KEY || 'ollama',
      baseUrl: process.env.OLLAMA_BASE_URL || 'http://localhost:11434/api',
      model: process.env.OLLAMA_MODEL || 'llama3.1',
      maxTokens: 4096,
      temperature: 0.7,
      timeout: 120000,
    },
    lmstudio: {
      type: 'lmstudio' as ProviderType,
      apiKey: process.env.LMSTUDIO_API_KEY || 'lmstudio',
      baseUrl: process.env.LMSTUDIO_BASE_URL || 'http://localhost:1234/v1',
      model: process.env.LMSTUDIO_MODEL || 'local-model',
      maxTokens: 4096,
      temperature: 0.7,
      timeout: 60000,
    },
  },
  
  // Active provider selection
  activeProvider: 'openai' as ProviderType,
  
  // Communication settings
  comms: {
    voice: {
      enabled: true,
      engine: 'system',
      model: 'neural',
      language: 'en-US',
    },
    text: {
      enabled: true,
      engine: 'llm',
    },
  },
  
  // Enhanced skill system
  skills: {
    // Core analysis skills
    marketAnalysis: {
      enabled: true,
      priority: 1,
      maxRetries: 3,
    },
    sentimentAnalysis: {
      enabled: true,
      priority: 2,
      maxRetries: 3,
    },
    patternRecognition: {
      enabled: true,
      priority: 1,
      maxRetries: 2,
    },
    riskAssessment: {
      enabled: true,
      priority: 1,
      maxRetries: 3,
    },
    
    // Trading skills
    technicalAnalysis: {
      enabled: true,
      priority: 1,
      maxRetries: 2,
    },
    portfolioOptimization: {
      enabled: true,
      priority: 2,
      maxRetries: 3,
    },
    arbitrageDetection: {
      enabled: true,
      priority: 1,
      maxRetries: 2,
    },
    
    // Research skills
    webResearch: {
      enabled: true,
      priority: 3,
      maxRetries: 3,
    },
    dataScraping: {
      enabled: true,
      priority: 3,
      maxRetries: 3,
    },
    documentAnalysis: {
      enabled: true,
      priority: 2,
      maxRetries: 2,
    },
    
    // Creative skills
    codeGeneration: {
      enabled: true,
      priority: 2,
      maxRetries: 3,
    },
    contentCreation: {
      enabled: true,
      priority: 3,
      maxRetries: 2,
    },
    strategyFormulation: {
      enabled: true,
      priority: 1,
      maxRetries: 3,
    },
  },
  
  // Module configuration
  modules: {
    chronoLock: {
      enabled: true,
      maxSimulations: 1000,
      parallelExecution: true,
    },
    realityForge: {
      enabled: true,
      syntheticDataPoints: 10000,
    },
    noosphericEcho: {
      enabled: true,
      sources: ['news', 'social', 'forums'],
    },
    godHand: {
      enabled: true,
      maxLatency: 10, // ms
      priorityBoost: true,
    },
  },
  
  // Performance settings
  performance: {
    maxConcurrentTasks: 10,
    cacheEnabled: true,
    cacheTTL: 300000, // 5 minutes
    retryDelay: 1000, // ms
    circuitBreakerThreshold: 5,
    circuitBreakerTimeout: 60000, // ms
  },
  
  // Security settings
  security: {
    rateLimiting: {
      enabled: true,
      requestsPerMinute: 60,
    },
    inputValidation: true,
    outputSanitization: true,
  },
};

// Helper to get active provider config
export function getActiveProviderConfig(): ProviderConfig {
  return config.providers[config.activeProvider as keyof typeof config.providers] as ProviderConfig;
}

// Helper to set provider dynamically
export function setActiveProvider(provider: ProviderType): void {
  if (config.providers[provider as keyof typeof config.providers]) {
    config.activeProvider = provider;
    console.log(`[CONFIG] Switched to provider: ${provider}`);
  } else {
    throw new Error(`Unknown provider: ${provider}`);
  }
}

// Helper to validate provider configuration
export function validateProviderConfig(provider: ProviderType): boolean {
  const pConfig = config.providers[provider as keyof typeof config.providers];
  if (!pConfig) return false;
  
  if (provider !== 'local' && provider !== 'ollama' && provider !== 'lmstudio') {
    return !!pConfig.apiKey && pConfig.apiKey.length > 0;
  }
  return !!pConfig.baseUrl;
}
