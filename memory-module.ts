// SOVEREIGN-NEXUS - Memory Integration Module
// Long-term memory, context retention, and experience learning
// Features: Vector storage, semantic search, experience replay, MCP integration

export interface MemoryEntry {
  id: string;
  type: 'trade' | 'pattern' | 'strategy' | 'observation' | 'lesson' | 'context';
  content: any;
  embedding?: number[];
  timestamp: number;
  importance: number; // 0-1 scale
  tags: string[];
  metadata?: {
    symbol?: string;
    outcome?: 'profit' | 'loss' | 'neutral';
    pnl?: number;
    confidence?: number;
  };
}

export interface MemoryQuery {
  text?: string;
  type?: string;
  tags?: string[];
  timeRange?: { start: number; end: number };
  minImportance?: number;
  limit?: number;
}

export interface MemoryStats {
  totalEntries: number;
  entriesByType: Record<string, number>;
  avgImportance: number;
  oldestEntry: number;
  newestEntry: number;
}

export interface MCPConfig {
  enabled: boolean;
  servers: Array<{
    name: string;
    url: string;
    type: 'stdio' | 'sse' | 'websocket';
    config?: any;
  }>;
}

export class MemoryModule {
  private memories: Map<string, MemoryEntry> = new Map();
  private index: Map<string, Set<string>> = new Map(); // tag -> memory IDs
  private mcpConfig: MCPConfig;
  private maxMemories: number = 10000;
  private decayRate: number = 0.001; // Importance decay per hour

  constructor(mcpConfig?: Partial<MCPConfig>) {
    this.mcpConfig = {
      enabled: false,
      servers: [],
      ...mcpConfig,
    };
  }

  /**
   * Store a new memory
   */
  async store(entry: Omit<MemoryEntry, 'id' | 'timestamp'>): Promise<string> {
    const id = this.generateId();
    const memory: MemoryEntry = {
      ...entry,
      id,
      timestamp: Date.now(),
    };

    // Generate embedding if content is text
    if (typeof entry.content === 'string') {
      memory.embedding = await this.generateEmbedding(entry.content);
    }

    // Store in main map
    this.memories.set(id, memory);

    // Update tag index
    entry.tags.forEach(tag => {
      if (!this.index.has(tag)) {
        this.index.set(tag, new Set());
      }
      this.index.get(tag)!.add(id);
    });

    // Enforce memory limit
    if (this.memories.size > this.maxMemories) {
      this.pruneLeastImportant();
    }

    console.log(`[MEMORY] Stored ${entry.type} memory: ${id}`);
    return id;
  }

  /**
   * Query memories with filters
   */
  async query(query: MemoryQuery): Promise<MemoryEntry[]> {
    let results = Array.from(this.memories.values());

    // Filter by type
    if (query.type) {
      results = results.filter(m => m.type === query.type);
    }

    // Filter by tags
    if (query.tags && query.tags.length > 0) {
      results = results.filter(m => 
        query.tags!.some(tag => m.tags.includes(tag))
      );
    }

    // Filter by time range
    if (query.timeRange) {
      results = results.filter(m => 
        m.timestamp >= query.timeRange!.start && 
        m.timestamp <= query.timeRange!.end
      );
    }

    // Filter by importance
    if (query.minImportance !== undefined) {
      results = results.filter(m => m.importance >= query.minImportance!);
    }

    // Semantic search if text query provided
    if (query.text) {
      const queryEmbedding = await this.generateEmbedding(query.text);
      results = results
        .filter(m => m.embedding)
        .map(m => ({
          memory: m,
          similarity: this.cosineSimilarity(queryEmbedding!, m.embedding!),
        }))
        .sort((a, b) => b.similarity - a.similarity)
        .slice(0, query.limit || 10)
        .map(r => r.memory);
    } else {
      // Sort by importance and timestamp
      results.sort((a, b) => {
        const scoreA = a.importance * (1 + Math.log(b.timestamp));
        const scoreB = b.importance * (1 + Math.log(a.timestamp));
        return scoreB - scoreA;
      });
      
      if (query.limit) {
        results = results.slice(0, query.limit);
      }
    }

    return results;
  }

  /**
   * Get memory by ID
   */
  get(id: string): MemoryEntry | undefined {
    return this.memories.get(id);
  }

  /**
   * Delete memory
   */
  delete(id: string): boolean {
    const memory = this.memories.get(id);
    if (!memory) return false;

    // Remove from tag index
    memory.tags.forEach(tag => {
      const tagSet = this.index.get(tag);
      if (tagSet) {
        tagSet.delete(id);
        if (tagSet.size === 0) {
          this.index.delete(tag);
        }
      }
    });

    return this.memories.delete(id);
  }

  /**
   * Store trade experience
   */
  async storeTradeExperience(params: {
    symbol: string;
    strategy: string;
    entryPrice: number;
    exitPrice?: number;
    size: number;
    pnl?: number;
    outcome: 'profit' | 'loss' | 'neutral';
    lessons: string[];
    context: any;
  }): Promise<string> {
    return this.store({
      type: 'trade',
      content: {
        symbol: params.symbol,
        strategy: params.strategy,
        entryPrice: params.entryPrice,
        exitPrice: params.exitPrice,
        size: params.size,
        pnl: params.pnl,
        outcome: params.outcome,
        lessons: params.lessons,
        context: params.context,
      },
      importance: params.outcome === 'profit' ? 0.8 : 0.9, // Losses are more important to remember
      tags: ['trade', params.symbol, params.strategy, params.outcome],
      metadata: {
        symbol: params.symbol,
        outcome: params.outcome,
        pnl: params.pnl,
      },
    });
  }

  /**
   * Store pattern recognition
   */
  async storePattern(params: {
    patternName: string;
    symbol: string;
    characteristics: string[];
    successRate: number;
    examples: any[];
  }): Promise<string> {
    return this.store({
      type: 'pattern',
      content: params,
      importance: params.successRate,
      tags: ['pattern', params.patternName, params.symbol],
      metadata: {
        symbol: params.symbol,
        confidence: params.successRate,
      },
    });
  }

  /**
   * Store strategic lesson
   */
  async storeLesson(params: {
    title: string;
    description: string;
    category: string;
    applicability: string[];
  }): Promise<string> {
    return this.store({
      type: 'lesson',
      content: {
        title: params.title,
        description: params.description,
        category: params.category,
        applicability: params.applicability,
      },
      importance: 0.95, // Lessons are very important
      tags: ['lesson', params.category, ...params.applicability],
    });
  }

  /**
   * Get similar past experiences
   */
  async findSimilarExperiences(currentContext: any, limit: number = 5): Promise<MemoryEntry[]> {
    const queryString = typeof currentContext === 'string' 
      ? currentContext 
      : JSON.stringify(currentContext);

    return this.query({
      text: queryString,
      limit,
      minImportance: 0.5,
    });
  }

  /**
   * Apply importance decay over time
   */
  applyDecay(): void {
    const now = Date.now();
    const hoursPassed = 1; // Called hourly

    for (const memory of this.memories.values()) {
      memory.importance = Math.max(0.1, memory.importance - (this.decayRate * hoursPassed));
    }
  }

  /**
   * Prune least important memories
   */
  private pruneLeastImportant(): void {
    const sorted = Array.from(this.memories.values())
      .sort((a, b) => a.importance - b.importance);
    
    const toDelete = sorted.slice(0, Math.floor(this.maxMemories * 0.1));
    toDelete.forEach(m => this.delete(m.id));
    
    console.log(`[MEMORY] Pruned ${toDelete.length} low-importance memories`);
  }

  /**
   * Get memory statistics
   */
  getStats(): MemoryStats {
    const memories = Array.from(this.memories.values());
    const entriesByType: Record<string, number> = {};
    
    memories.forEach(m => {
      entriesByType[m.type] = (entriesByType[m.type] || 0) + 1;
    });

    const timestamps = memories.map(m => m.timestamp);
    const avgImportance = memories.reduce((sum, m) => sum + m.importance, 0) / memories.length;

    return {
      totalEntries: memories.length,
      entriesByType,
      avgImportance: avgImportance || 0,
      oldestEntry: Math.min(...timestamps) || 0,
      newestEntry: Math.max(...timestamps) || 0,
    };
  }

  /**
   * Connect to MCP server
   */
  async connectToMCP(serverName: string): Promise<boolean> {
    const server = this.mcpConfig.servers.find(s => s.name === serverName);
    if (!server) {
      console.error(`[MEMORY] MCP server not found: ${serverName}`);
      return false;
    }

    try {
      // MCP connection logic would go here
      // This is a placeholder for actual MCP protocol implementation
      console.log(`[MEMORY] Connected to MCP server: ${serverName}`);
      return true;
    } catch (error) {
      console.error(`[MEMORY] MCP connection failed:`, error);
      return false;
    }
  }

  /**
   * Sync memories with MCP network
   */
  async syncWithMCP(): Promise<void> {
    if (!this.mcpConfig.enabled) {
      console.log('[MEMORY] MCP not enabled, skipping sync');
      return;
    }

    // Sync logic would distribute/retrieve memories from MCP network
    console.log('[MEMORY] Syncing with MCP network...');
  }

  /**
   * Export memories for backup
   */
  exportMemories(filter?: MemoryQuery): string {
    let memories = Array.from(this.memories.values());
    
    if (filter) {
      // Apply filters (simplified)
      if (filter.type) {
        memories = memories.filter(m => m.type === filter.type);
      }
    }

    return JSON.stringify(memories, null, 2);
  }

  /**
   * Import memories from backup
   */
  importMemories(jsonData: string): number {
    try {
      const memories: MemoryEntry[] = JSON.parse(jsonData);
      let imported = 0;

      memories.forEach(m => {
        if (!this.memories.has(m.id)) {
          this.memories.set(m.id, m);
          
          // Rebuild index
          m.tags.forEach(tag => {
            if (!this.index.has(tag)) {
              this.index.set(tag, new Set());
            }
            this.index.get(tag)!.add(m.id);
          });
          
          imported++;
        }
      });

      console.log(`[MEMORY] Imported ${imported} memories`);
      return imported;
    } catch (error) {
      console.error('[MEMORY] Import failed:', error);
      return 0;
    }
  }

  /**
   * Clear all memories
   */
  clear(): void {
    this.memories.clear();
    this.index.clear();
    console.log('[MEMORY] All memories cleared');
  }

  /**
   * Generate simple embedding (placeholder)
   * In production, use actual embedding model
   */
  private async generateEmbedding(text: string): Promise<number[]> {
    // Simple hash-based embedding (512 dimensions)
    const dimensions = 512;
    const embedding: number[] = new Array(dimensions).fill(0);
    
    for (let i = 0; i < text.length; i++) {
      const charCode = text.charCodeAt(i);
      const index = (charCode + i) % dimensions;
      embedding[index] += (Math.random() - 0.5) * 0.1;
    }
    
    // Normalize
    const magnitude = Math.sqrt(embedding.reduce((sum, v) => sum + v * v, 0));
    return embedding.map(v => v / magnitude);
  }

  /**
   * Calculate cosine similarity
   */
  private cosineSimilarity(a: number[], b: number[]): number {
    const dotProduct = a.reduce((sum, val, i) => sum + val * b[i], 0);
    const magnitudeA = Math.sqrt(a.reduce((sum, val) => sum + val * val, 0));
    const magnitudeB = Math.sqrt(b.reduce((sum, val) => sum + val * val, 0));
    
    if (magnitudeA === 0 || magnitudeB === 0) return 0;
    return dotProduct / (magnitudeA * magnitudeB);
  }

  /**
   * Generate unique ID
   */
  private generateId(): string {
    return `mem-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
  }
}

export const memoryModule = new MemoryModule();
