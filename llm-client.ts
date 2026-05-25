// SOVEREIGN-NEXUS - Robust LLM Client
// Supports OpenAI, Local, Ollama, LMStudio and other OpenAI-compatible APIs
// Features: Circuit breaker, caching, retry logic, performance monitoring

import { config, getActiveProviderConfig, ProviderType } from './config';
import { 
  LLMRequest, 
  LLMResponse, 
  CircuitBreakerState, 
  CacheEntry,
  SkillExecution,
  PerformanceMetrics 
} from './types';

export class LLMClient {
  private circuitBreakers: Map<string, CircuitBreakerState> = new Map();
  private cache: Map<string, CacheEntry<any>> = new Map();
  private metrics: PerformanceMetrics = {
    avgResponseTime: 0,
    successRate: 100,
    totalRequests: 0,
    failedRequests: 0,
    cacheHitRate: 0,
    lastUpdated: Date.now(),
  };
  private activeSkills: Map<string, SkillExecution> = new Map();

  constructor() {
    this.initializeCircuitBreakers();
  }

  private initializeCircuitBreakers(): void {
    const providers = Object.keys(config.providers);
    providers.forEach(provider => {
      this.circuitBreakers.set(provider, {
        failures: 0,
        state: 'closed',
      });
    });
  }

  /**
   * Get current performance metrics
   */
  getMetrics(): PerformanceMetrics {
    return { ...this.metrics };
  }

  /**
   * Check if circuit breaker allows request
   */
  private canMakeRequest(provider: string): boolean {
    const cb = this.circuitBreakers.get(provider);
    if (!cb) return true;

    if (cb.state === 'open') {
      const timeSinceFailure = Date.now() - (cb.lastFailureTime || 0);
      if (timeSinceFailure > config.performance.circuitBreakerTimeout) {
        // Transition to half-open
        cb.state = 'half-open';
        console.log(`[CIRCUIT_BREAKER] ${provider} transitioning to half-open`);
        return true;
      }
      return false;
    }

    return true;
  }

  /**
   * Record successful request
   */
  private recordSuccess(provider: string): void {
    const cb = this.circuitBreakers.get(provider);
    if (cb) {
      cb.failures = 0;
      cb.state = 'closed';
    }
  }

  /**
   * Record failed request
   */
  private recordFailure(provider: string): void {
    const cb = this.circuitBreakers.get(provider);
    if (cb) {
      cb.failures++;
      cb.lastFailureTime = Date.now();
      
      if (cb.failures >= config.performance.circuitBreakerThreshold) {
        cb.state = 'open';
        console.warn(`[CIRCUIT_BREAKER] ${provider} opened after ${cb.failures} failures`);
      }
    }
    
    this.metrics.failedRequests++;
    this.updateMetrics();
  }

  /**
   * Generate cache key from request
   */
  private generateCacheKey(request: LLMRequest): string {
    const messagesHash = JSON.stringify(request.messages);
    return `${request.provider}:${request.model}:${messagesHash}`;
  }

  /**
   * Check cache for existing response
   */
  private getCachedResponse(key: string): any | null {
    if (!config.performance.cacheEnabled) return null;
    
    const entry = this.cache.get(key);
    if (!entry) return null;

    const age = Date.now() - entry.timestamp;
    if (age > entry.ttl) {
      this.cache.delete(key);
      return null;
    }

    return entry.data;
  }

  /**
   * Cache response
   */
  private cacheResponse(key: string, data: any): void {
    if (!config.performance.cacheEnabled) return;
    
    this.cache.set(key, {
      data,
      timestamp: Date.now(),
      ttl: config.performance.cacheTTL,
    });

    // Cleanup old entries
    if (this.cache.size > 1000) {
      const now = Date.now();
      for (const [k, v] of this.cache.entries()) {
        if (now - v.timestamp > config.performance.cacheTTL) {
          this.cache.delete(k);
        }
      }
    }
  }

  /**
   * Update performance metrics
   */
  private updateMetrics(): void {
    this.metrics.totalRequests++;
    this.metrics.successRate = ((this.metrics.totalRequests - this.metrics.failedRequests) / this.metrics.totalRequests) * 100;
    this.metrics.lastUpdated = Date.now();
    
    // Calculate cache hit rate
    const cacheHits = Array.from(this.cache.values()).filter(
      e => Date.now() - e.timestamp < e.ttl
    ).length;
    this.metrics.cacheHitRate = (cacheHits / Math.max(1, this.metrics.totalRequests)) * 100;
  }

  /**
   * Sleep utility
   */
  private async sleep(ms: number): Promise<void> {
    return new Promise(resolve => setTimeout(resolve, ms));
  }

  /**
   * Make request to LLM provider with retry logic
   */
  async execute(request: LLMRequest): Promise<LLMResponse> {
    const startTime = Date.now();
    const provider = request.provider;
    const cacheKey = this.generateCacheKey(request);

    // Check circuit breaker
    if (!this.canMakeRequest(provider)) {
      throw new Error(`Circuit breaker open for provider: ${provider}`);
    }

    // Check cache
    const cached = this.getCachedResponse(cacheKey);
    if (cached) {
      console.log(`[CACHE] Hit for ${provider}`);
      return {
        ...cached,
        latency: Date.now() - startTime,
      };
    }

    const maxRetries = config.skills.strategyFormulation.maxRetries || 3;
    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      try {
        const response = await this.makeProviderRequest(request);
        
        // Record success
        this.recordSuccess(provider);
        
        // Cache response
        this.cacheResponse(cacheKey, response);
        
        // Update metrics
        const latency = Date.now() - startTime;
        this.metrics.avgResponseTime = (this.metrics.avgResponseTime + latency) / 2;
        this.updateMetrics();

        console.log(`[LLM] Success from ${provider} (${latency}ms)`);
        return response;

      } catch (error) {
        lastError = error as Error;
        console.warn(`[LLM] Attempt ${attempt + 1} failed for ${provider}:`, error);
        
        this.recordFailure(provider);

        if (attempt < maxRetries) {
          const delay = config.performance.retryDelay * Math.pow(2, attempt);
          console.log(`[LLM] Retrying in ${delay}ms...`);
          await this.sleep(delay);
        }
      }
    }

    throw new Error(`Failed after ${maxRetries + 1} attempts: ${lastError?.message}`);
  }

  /**
   * Make request to specific provider
   */
  private async makeProviderRequest(request: LLMRequest): Promise<LLMResponse> {
    const providerConfig = config.providers[request.provider as keyof typeof config.providers];
    
    if (!providerConfig) {
      throw new Error(`Unknown provider: ${request.provider}`);
    }

    const baseUrl = providerConfig.baseUrl;
    const apiKey = providerConfig.apiKey;
    const model = request.model || providerConfig.model;

    // Build request payload (OpenAI-compatible format)
    const payload = {
      model,
      messages: request.messages,
      temperature: request.temperature ?? providerConfig.temperature,
      max_tokens: request.maxTokens ?? providerConfig.maxTokens,
      stream: false,
    };

    const headers: HeadersInit = {
      'Content-Type': 'application/json',
    };

    // Add API key header (most providers use Authorization)
    if (apiKey && apiKey !== 'local-key' && apiKey !== 'ollama' && apiKey !== 'lmstudio') {
      headers['Authorization'] = `Bearer ${apiKey}`;
    } else if (apiKey) {
      headers['Authorization'] = `Bearer ${apiKey}`;
    }

    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), providerConfig.timeout || 60000);

    try {
      const response = await fetch(`${baseUrl}/chat/completions`, {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errorText}`);
      }

      const data = await response.json();
      
      return {
        content: data.choices?.[0]?.message?.content || '',
        model: data.model || model,
        usage: data.usage ? {
          promptTokens: data.usage.prompt_tokens || 0,
          completionTokens: data.usage.completion_tokens || 0,
          totalTokens: data.usage.total_tokens || 0,
        } : undefined,
        latency: 0, // Will be set by caller
      };

    } catch (error) {
      clearTimeout(timeoutId);
      throw error;
    }
  }

  /**
   * Execute a skill with tracking
   */
  async executeSkill(skillName: string, payload: any): Promise<any> {
    const skillConfig = config.skills[skillName as keyof typeof config.skills];
    
    if (!skillConfig || !skillConfig.enabled) {
      throw new Error(`Skill not enabled: ${skillName}`);
    }

    const execution: SkillExecution = {
      name: skillName as any,
      status: 'running',
      startTime: Date.now(),
      retries: 0,
    };

    this.activeSkills.set(skillName, execution);

    try {
      // Build prompt based on skill
      const prompt = this.buildSkillPrompt(skillName, payload);
      
      const response = await this.execute({
        provider: config.activeProvider,
        model: getActiveProviderConfig().model,
        messages: [
          { role: 'system', content: this.getSystemPrompt(skillName) },
          { role: 'user', content: prompt },
        ],
      });

      execution.status = 'completed';
      execution.endTime = Date.now();
      execution.result = response.content;
      
      console.log(`[SKILL] ${skillName} completed in ${execution.endTime - execution.startTime}ms`);
      
      return response.content;

    } catch (error) {
      execution.status = 'failed';
      execution.endTime = Date.now();
      execution.error = (error as Error).message;
      
      console.error(`[SKILL] ${skillName} failed:`, error);
      throw error;
    }
  }

  /**
   * Get system prompt for skill
   */
  private getSystemPrompt(skillName: string): string {
    const prompts: Record<string, string> = {
      marketAnalysis: 'You are an expert financial market analyst. Provide detailed, data-driven insights.',
      sentimentAnalysis: 'You are a sentiment analysis expert. Analyze emotional tone and market sentiment accurately.',
      patternRecognition: 'You are a pattern recognition specialist. Identify meaningful patterns in data.',
      riskAssessment: 'You are a risk assessment expert. Evaluate risks comprehensively and conservatively.',
      technicalAnalysis: 'You are a technical analysis expert. Use indicators and chart patterns effectively.',
      portfolioOptimization: 'You are a portfolio optimization specialist. Balance risk and return optimally.',
      arbitrageDetection: 'You are an arbitrage detection expert. Identify price discrepancies across markets.',
      webResearch: 'You are a research specialist. Gather and synthesize information from multiple sources.',
      dataScraping: 'You are a data extraction expert. Structure and organize extracted data efficiently.',
      documentAnalysis: 'You are a document analysis expert. Extract key insights from documents.',
      codeGeneration: 'You are an expert programmer. Write clean, efficient, well-documented code.',
      contentCreation: 'You are a content creation expert. Produce engaging, high-quality content.',
      strategyFormulation: 'You are a strategic planning expert. Develop comprehensive, actionable strategies.',
    };

    return prompts[skillName] || 'You are a helpful AI assistant.';
  }

  /**
   * Build prompt for skill
   */
  private buildSkillPrompt(skillName: string, payload: any): string {
    // Customize prompt based on skill type
    switch (skillName) {
      case 'marketAnalysis':
        return `Analyze the following market data:\n${JSON.stringify(payload, null, 2)}\n\nProvide insights on trends, opportunities, and risks.`;
      
      case 'sentimentAnalysis':
        return `Analyze the sentiment of the following content:\n${JSON.stringify(payload, null, 2)}\n\nDetermine emotional tone and confidence level.`;
      
      case 'codeGeneration':
        return `Generate code for the following requirement:\n${JSON.stringify(payload, null, 2)}\n\nInclude comments and follow best practices.`;
      
      default:
        return `Process the following request:\n${JSON.stringify(payload, null, 2)}`;
    }
  }

  /**
   * Switch provider dynamically
   */
  switchProvider(provider: ProviderType): void {
    const providerConfig = config.providers[provider as keyof typeof config.providers];
    if (!providerConfig) {
      throw new Error(`Unknown provider: ${provider}`);
    }
    
    config.activeProvider = provider;
    console.log(`[CLIENT] Switched to provider: ${provider}`);
  }

  /**
   * Clear cache
   */
  clearCache(): void {
    const size = this.cache.size;
    this.cache.clear();
    console.log(`[CACHE] Cleared ${size} entries`);
  }

  /**
   * Reset circuit breakers
   */
  resetCircuitBreakers(): void {
    this.initializeCircuitBreakers();
    console.log('[CIRCUIT_BREAKER] All breakers reset');
  }
}

// Singleton instance
export const llmClient = new LLMClient();
