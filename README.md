# SOVEREIGN-NEXUS v2.0 - Enhanced Trading Agent

## 🚀 New Capabilities

### Screen Vision Module
**Real-time screen analysis for proactive trading assistance**
- OCR and text extraction from trading terminals
- Chart pattern detection
- Order book visualization analysis
- Position monitoring displays
- Alert/notification detection
- Change tracking between frames
- Configurable sensitivity levels

```typescript
import { screenVision } from './screen-vision';

// Initialize and start monitoring
await screenVision.initialize();
await screenVision.startMonitoring('trading-terminal');

// Get current analysis
const status = screenVision.getStatus();
console.log(`Monitoring ${status.monitorsRunning} screens`);
```

### Memory Integration with MCP Support
**Long-term memory, experience learning, and Model Context Protocol**
- Vector-based semantic search
- Trade experience storage
- Pattern recognition memory
- Strategic lesson retention
- Importance-based pruning
- MCP network synchronization
- Export/import capabilities

```typescript
import { memoryModule } from './memory-module';

// Store trade experience
await memoryModule.storeTradeExperience({
  symbol: 'BTC/USD',
  strategy: 'liquidation-hunt',
  entryPrice: 94500,
  exitPrice: 95800,
  size: 1.5,
  pnl: 1950,
  outcome: 'profit',
  lessons: ['Entry timing was optimal', 'Size could be larger'],
  context: { marketCondition: 'high-volatility' },
});

// Find similar past experiences
const similar = await memoryModule.findSimilarExperiences(
  'BTC liquidation cascade long squeeze',
  5
);

// Connect to MCP network
await memoryModule.connectToMCP('trading-network');
await memoryModule.syncWithMCP();
```

### Anti-Hallucination Harness
**Validate LLM outputs and ensure factual accuracy**
- Multi-rule validation system
- Numerical consistency checks
- Temporal logic verification
- Price range validation
- Source attribution verification
- Internal contradiction detection
- Automatic correction attempts
- Risk level assessment

```typescript
import { antiHallucinationHarness } from './anti-hallucination';

// Validate LLM response
const report = await antiHallucinationHarness.validate(
  'Analyze BTC price action',
  'BTC is showing strong support at $94,000...'
);

if (report.hallucinationDetected) {
  console.warn('Hallucination detected!');
  console.log('Corrected output:', report.correctedOutput);
}

// Get validation statistics
const stats = antiHallucinationHarness.getStats();
console.log(`Accuracy: ${(stats.avgConfidence * 100).toFixed(1)}%`);
```

### Hyperliquid SDK Integration
**Precision position initiation and liquidation hunting**
- Direct DEX integration
- Ultra-low latency execution (<10ms)
- Liquidation zone targeting
- Real-time position monitoring
- Stop loss / take profit management
- Order book analysis
- Account summary tracking

```typescript
import { hyperliquidSDK } from './hyperliquid-sdk';

// Connect to Hyperliquid
await hyperliquidSDK.connect(privateKey);

// Execute liquidation hunt
const result = await hyperliquidSDK.executeLiquidationHunt({
  coin: 'BTC',
  direction: 'long',
  size: 2.5,
  targetLiquidationZone: { lower: 93500, upper: 94000 },
  maxSlippage: 0.001, // 0.1%
});

if (result.success) {
  console.log(`Executed at ${result.fillPrice}`);
}

// Monitor positions
const positions = hyperliquidSDK.getPositions();
const totalPnL = hyperliquidSDK.getTotalUnrealizedPnL();

// Set risk management
await hyperliquidSDK.setStopLoss('BTC', 93000);
await hyperliquidSDK.setTakeProfit('BTC', 97000);
```

## 🔧 Configuration

### Environment Variables

```bash
# LLM Provider Selection
LLM_PROVIDER=openai  # openai, local, ollama, lmstudio, custom

# OpenAI Configuration
OPENAI_API_KEY=your-key-here
OPENAI_BASE_URL=https://api.openai.com/v1
OPENAI_MODEL=gpt-4o
OPENAI_TEMPERATURE=0.7
OPENAI_MAX_TOKENS=4096

# Local/OpenAI-Compatible API
LOCAL_API_KEY=local-key
LOCAL_BASE_URL=http://localhost:1234/v1
LOCAL_MODEL=local-model

# Ollama Configuration
OLLAMA_API_KEY=ollama
OLLAMA_BASE_URL=http://localhost:11434/v1
OLLAMA_MODEL=llama3.1

# LM Studio Configuration
LMSTUDIO_API_KEY=lmstudio
LMSTUDIO_BASE_URL=http://localhost:1234/v1
LMSTUDIO_MODEL=local-model

# Custom Provider
CUSTOM_API_KEY=your-custom-key
CUSTOM_BASE_URL=https://your-api.com/v1
CUSTOM_MODEL=custom-model

# Screen Vision
SCREEN_VISION_ENABLED=true
VISION_INTERVAL=100  # ms between captures
VISION_SENSITIVITY=high  # low, medium, high

# Memory & MCP
MEMORY_ENABLED=true
MEMORY_MAX=10000
MCP_ENABLED=false

# Hyperliquid
HYPERLIQUID_ENABLED=false
HYPERLIQUID_API_KEY=your-api-key
HYPERLIQUID_WALLET=your-wallet-address

# Performance
CACHE_ENABLED=true
CACHE_TTL=300000
CIRCUIT_BREAKER_THRESHOLD=3
MAX_RETRIES=3
```

## ⚡ Performance Features

### Circuit Breaker Pattern
- Automatic failure detection
- Graceful degradation
- Self-healing recovery

### Intelligent Caching
- TTL-based expiration
- Semantic cache keys
- Automatic cleanup

### Exponential Backoff Retry
- Configurable retry limits
- Progressive delay increase
- Failure tracking

## 📊 Skills System (16 Total)

1. **marketAnalysis** - Market trend and opportunity analysis
2. **sentimentAnalysis** - Social/media sentiment evaluation
3. **patternRecognition** - Technical pattern identification
4. **riskAssessment** - Risk evaluation and mitigation
5. **technicalAnalysis** - Indicator-based analysis
6. **portfolioOptimization** - Asset allocation optimization
7. **arbitrageDetection** - Cross-market opportunity detection
8. **webResearch** - Information gathering
9. **dataScraping** - Data extraction
10. **documentAnalysis** - Document parsing and insights
11. **codeGeneration** - Code creation and modification
12. **contentCreation** - Content generation
13. **strategyFormulation** - Strategic planning
14. **screenAnalysis** ⭐ NEW - Real-time screen content analysis
15. **liquidationHunting** ⭐ NEW - Liquidation cascade targeting
16. **positionManagement** ⭐ NEW - Active position oversight

## 🛡️ Anti-Hallucination System

### Validation Rules
- **Numerical Consistency** - Verify calculations and values
- **Temporal Logic** - Check timeline coherence
- **Range Checks** - Validate realistic price ranges
- **Source Verification** - Confirm attributions
- **Contradiction Detection** - Find internal inconsistencies
- **Fact Checking** - Cross-reference claims

### Risk Levels
- **Low** - High confidence (>70%)
- **Medium** - Moderate confidence (50-70%)
- **High** - Low confidence (30-50%)
- **Critical** - Very low confidence (<30%)

## 💾 Memory System

### Memory Types
- **Trade** - Executed trades with outcomes
- **Pattern** - Recognized patterns and success rates
- **Strategy** - Strategic approaches and results
- **Observation** - Market observations
- **Lesson** - Learned lessons
- **Context** - Situational context

## 🎮 Quick Start

```typescript
import { screenVision } from './screen-vision';
import { memoryModule } from './memory-module';
import { antiHallucinationHarness } from './anti-hallucination';
import { hyperliquidSDK } from './hyperliquid-sdk';
import { llmClient } from './llm-client';

async function main() {
  // Initialize modules
  await screenVision.initialize();
  await screenVision.startMonitoring('main');
  await hyperliquidSDK.connect(process.env.HYPERLIQUID_PRIVATE_KEY);
  
  // Monitoring loop
  setInterval(async () => {
    const analysis = await analyzeScreen();
    
    if (analysis.liquidationZone) {
      const validated = await antiHallucinationHarness.validate(
        'Liquidation opportunity',
        analysis.liquidationZone
      );
      
      if (!validated.hallucinationDetected) {
        await hyperliquidSDK.executeLiquidationHunt(analysis.liquidationZone);
      }
    }
  }, 100);
}

main();
```

---

**SOVEREIGN-NEXUS v2.0** - Built for precision liquidation hunting and blazing-fast reaction times. No retail narratives, pure alpha.
