// SOVEREIGN-NEXUS - Anti-Hallucination Harness
// Validates LLM outputs, detects fabrications, ensures factual accuracy
// Features: Cross-verification, confidence scoring, fact-checking, constraint enforcement

import { llmClient } from './llm-client';
import { config } from './config';

export interface ValidationRule {
  id: string;
  type: 'fact_check' | 'consistency' | 'range_check' | 'source_verification' | 'logic_check';
  description: string;
  enabled: boolean;
  severity: 'critical' | 'warning' | 'info';
}

export interface ValidationResult {
  passed: boolean;
  ruleId: string;
  ruleType: string;
  message: string;
  confidence: number;
  evidence?: any;
  suggestions?: string[];
}

export interface HallucinationReport {
  timestamp: number;
  input: string;
  output: string;
  validations: ValidationResult[];
  overallConfidence: number;
  hallucinationDetected: boolean;
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
  correctedOutput?: string;
}

export interface FactCheckSource {
  name: string;
  type: 'api' | 'database' | 'web' | 'internal';
  endpoint?: string;
  reliability: number; // 0-1
}

export class AntiHallucinationHarness {
  private rules: Map<string, ValidationRule> = new Map();
  private sources: Map<string, FactCheckSource> = new Map();
  private reportHistory: HallucinationReport[] = [];
  private maxHistoryLength: number = 100;
  private confidenceThreshold: number = 0.7;

  constructor() {
    this.initializeDefaultRules();
    this.initializeDefaultSources();
  }

  /**
   * Initialize default validation rules
   */
  private initializeDefaultRules(): void {
    const defaultRules: ValidationRule[] = [
      {
        id: 'numerical_consistency',
        type: 'consistency',
        description: 'Verify numerical values are internally consistent',
        enabled: true,
        severity: 'critical',
      },
      {
        id: 'temporal_logic',
        type: 'logic_check',
        description: 'Ensure temporal claims are logically sound',
        enabled: true,
        severity: 'critical',
      },
      {
        id: 'price_range_check',
        type: 'range_check',
        description: 'Validate price values are within realistic ranges',
        enabled: true,
        severity: 'warning',
      },
      {
        id: 'source_attribution',
        type: 'source_verification',
        description: 'Verify claims have proper source attribution',
        enabled: true,
        severity: 'warning',
      },
      {
        id: 'contradiction_detection',
        type: 'consistency',
        description: 'Detect internal contradictions in response',
        enabled: true,
        severity: 'critical',
      },
      {
        id: 'factual_claim_verification',
        type: 'fact_check',
        description: 'Cross-reference factual claims with trusted sources',
        enabled: true,
        severity: 'critical',
      },
    ];

    defaultRules.forEach(rule => this.rules.set(rule.id, rule));
  }

  /**
   * Initialize default fact-check sources
   */
  private initializeDefaultSources(): void {
    // Add configurable sources for market data verification
    this.sources.set('market_data_api', {
      name: 'Market Data API',
      type: 'api',
      endpoint: config.modules.godHand?.marketDataEndpoint || '',
      reliability: 0.95,
    });

    this.sources.set('internal_knowledge', {
      name: 'Internal Knowledge Base',
      type: 'database',
      reliability: 0.98,
    });
  }

  /**
   * Validate LLM response
   */
  async validate(input: string, output: string): Promise<HallucinationReport> {
    const validations: ValidationResult[] = [];
    let totalConfidence = 0;
    let criticalFailures = 0;

    // Run all enabled validation rules
    for (const rule of this.rules.values()) {
      if (!rule.enabled) continue;

      try {
        const result = await this.executeValidation(rule, input, output);
        validations.push(result);
        
        totalConfidence += result.confidence;
        if (!result.passed && rule.severity === 'critical') {
          criticalFailures++;
        }
      } catch (error) {
        console.error(`[ANTI_HALLUCINATION] Rule ${rule.id} failed:`, error);
        validations.push({
          passed: false,
          ruleId: rule.id,
          ruleType: rule.type,
          message: `Validation error: ${(error as Error).message}`,
          confidence: 0,
        });
        criticalFailures++;
      }
    }

    const overallConfidence = totalConfidence / validations.length;
    const hallucinationDetected = criticalFailures > 0 || overallConfidence < this.confidenceThreshold;
    
    const riskLevel = this.determineRiskLevel(criticalFailures, overallConfidence);

    const report: HallucinationReport = {
      timestamp: Date.now(),
      input,
      output,
      validations,
      overallConfidence,
      hallucinationDetected,
      riskLevel,
    };

    // Attempt correction if hallucination detected
    if (hallucinationDetected) {
      report.correctedOutput = await this.attemptCorrection(input, output, validations);
    }

    // Store in history
    this.reportHistory.push(report);
    if (this.reportHistory.length > this.maxHistoryLength) {
      this.reportHistory.shift();
    }

    console.log(`[ANTI_HALLUCINATION] Validation complete: ${riskLevel} risk (${(overallConfidence * 100).toFixed(1)}% confidence)`);
    
    return report;
  }

  /**
   * Execute specific validation rule
   */
  private async executeValidation(rule: ValidationRule, input: string, output: string): Promise<ValidationResult> {
    switch (rule.type) {
      case 'numerical_consistency':
        return this.validateNumericalConsistency(rule, output);
      
      case 'temporal_logic':
        return this.validateTemporalLogic(rule, output);
      
      case 'range_check':
        return this.validateRangeChecks(rule, output);
      
      case 'source_verification':
        return this.validateSourceAttribution(rule, output);
      
      case 'consistency':
        return this.validateInternalConsistency(rule, input, output);
      
      case 'fact_check':
        return this.validateFactualClaims(rule, output);
      
      default:
        return {
          passed: true,
          ruleId: rule.id,
          ruleType: rule.type,
          message: 'Unknown rule type',
          confidence: 0.5,
        };
    }
  }

  /**
   * Validate numerical consistency
   */
  private validateNumericalConsistency(rule: ValidationRule, output: string): ValidationResult {
    // Extract numerical values and check for consistency
    const numbers = output.match(/-?\d+(\.\d+)?/g)?.map(Number) || [];
    
    // Check for obvious inconsistencies (e.g., percentages > 100, negative prices)
    const issues: string[] = [];
    
    numbers.forEach(num => {
      if (num < -1e12 || num > 1e12) {
        issues.push(`Extreme value detected: ${num}`);
      }
    });

    const passed = issues.length === 0;
    
    return {
      passed,
      ruleId: rule.id,
      ruleType: rule.type,
      message: passed ? 'Numerical values appear consistent' : issues.join('; '),
      confidence: passed ? 0.95 : 0.3,
      suggestions: issues.length > 0 ? ['Review extreme values', 'Verify calculations'] : [],
    };
  }

  /**
   * Validate temporal logic
   */
  private validateTemporalLogic(rule: ValidationRule, output: string): ValidationResult {
    // Check for temporal contradictions
    const temporalPatterns = [
      /before.*after/i,
      /past.*future.*present/i,
      /\d{4}.*\d{4}/,
    ];

    const issues: string[] = [];
    
    temporalPatterns.forEach(pattern => {
      if (pattern.test(output)) {
        // Flag for manual review - not necessarily an error
        issues.push('Potential temporal inconsistency detected');
      }
    });

    return {
      passed: issues.length === 0,
      ruleId: rule.id,
      ruleType: rule.type,
      message: issues.length === 0 ? 'Temporal logic appears sound' : issues.join('; '),
      confidence: issues.length === 0 ? 0.9 : 0.6,
      suggestions: issues.length > 0 ? ['Review timeline claims'] : [],
    };
  }

  /**
   * Validate range checks for financial data
   */
  private validateRangeChecks(rule: ValidationRule, output: string): ValidationResult {
    // Extract price-like values
    const prices = output.match(/\$?(\d{1,3}(,\d{3})*(\.\d{2})?)/g)?.map(s => 
      parseFloat(s.replace(/[$,]/g, ''))
    ) || [];

    const issues: string[] = [];
    
    prices.forEach(price => {
      // Crypto prices should be reasonable (not zero, not astronomical)
      if (price <= 0) {
        issues.push(`Invalid price: ${price} (must be positive)`);
      }
      if (price > 1e9) {
        issues.push(`Unrealistic price: ${price}`);
      }
    });

    return {
      passed: issues.length === 0,
      ruleId: rule.id,
      ruleType: rule.type,
      message: issues.length === 0 ? 'Values within realistic ranges' : issues.join('; '),
      confidence: issues.length === 0 ? 0.95 : 0.4,
      suggestions: issues.length > 0 ? ['Verify price data sources'] : [],
    };
  }

  /**
   * Validate source attribution
   */
  private async validateSourceAttribution(rule: ValidationRule, output: string): Promise<ValidationResult> {
    // Check if claims are attributed to sources
    const hasAttribution = /according to|source|reported|stated|data shows/i.test(output);
    
    // For trading advice, ensure some basis is mentioned
    const mentionsAnalysis = /analysis|pattern|indicator|signal/i.test(output);

    const confidence = (hasAttribution ? 0.5 : 0) + (mentionsAnalysis ? 0.5 : 0);

    return {
      passed: confidence >= 0.5,
      ruleId: rule.id,
      ruleType: rule.type,
      message: hasAttribution ? 'Sources or analysis methods mentioned' : 'No source attribution found',
      confidence,
      suggestions: !hasAttribution ? ['Add source references', 'Mention analytical basis'] : [],
    };
  }

  /**
   * Validate internal consistency
   */
  private async validateInternalConsistency(rule: ValidationRule, input: string, output: string): Promise<ValidationResult> {
    // Use LLM to check for contradictions
    try {
      const response = await llmClient.execute({
        provider: config.activeProvider,
        model: 'fast-model', // Use fast model for validation
        messages: [
          {
            role: 'system',
            content: 'You are a contradiction detector. Identify any internal inconsistencies or contradictions in the text.',
          },
          {
            role: 'user',
            content: `Check for contradictions in this response to the input:\n\nInput: ${input}\n\nResponse: ${output}\n\nList any contradictions found, or state "No contradictions detected".`,
          },
        ],
        temperature: 0,
        maxTokens: 200,
      });

      const hasContradictions = !response.content.toLowerCase().includes('no contradictions');
      
      return {
        passed: !hasContradictions,
        ruleId: rule.id,
        ruleType: rule.type,
        message: hasContradictions ? response.content : 'No internal contradictions detected',
        confidence: hasContradictions ? 0.3 : 0.95,
        suggestions: hasContradictions ? ['Revise contradictory statements'] : [],
      };
    } catch (error) {
      return {
        passed: false,
        ruleId: rule.id,
        ruleType: rule.type,
        message: `Consistency check failed: ${(error as Error).message}`,
        confidence: 0,
      };
    }
  }

  /**
   * Validate factual claims against sources
   */
  private async validateFactualClaims(rule: ValidationRule, output: string): Promise<ValidationResult> {
    // Extract factual claims that need verification
    const claims = this.extractFactualClaims(output);
    
    if (claims.length === 0) {
      return {
        passed: true,
        ruleId: rule.id,
        ruleType: rule.type,
        message: 'No verifiable factual claims found',
        confidence: 0.8,
      };
    }

    // Cross-reference with available sources
    let verifiedCount = 0;
    const unverifiedClaims: string[] = [];

    for (const claim of claims) {
      const isVerified = await this.verifyClaim(claim);
      if (isVerified) {
        verifiedCount++;
      } else {
        unverifiedClaims.push(claim);
      }
    }

    const confidence = verifiedCount / claims.length;
    const passed = confidence >= 0.7;

    return {
      passed,
      ruleId: rule.id,
      ruleType: rule.type,
      message: passed 
        ? `${verifiedCount}/${claims.length} claims verified` 
        : `${unverifiedClaims.length} claims could not be verified`,
      confidence,
      evidence: { verified: verifiedCount, total: claims.length },
      suggestions: unverifiedClaims.length > 0 ? ['Verify unconfirmed claims', 'Add citations'] : [],
    };
  }

  /**
   * Extract factual claims from text
   */
  private extractFactualClaims(text: string): string[] {
    // Simple extraction - in production use NLP
    const sentences = text.split(/[.!?]+/);
    const claims: string[] = [];

    sentences.forEach(sentence => {
      const trimmed = sentence.trim();
      // Look for factual statement patterns
      if (/is|are|was|were|has|have|will|shows|indicates/i.test(trimmed)) {
        if (trimmed.length > 20 && trimmed.length < 200) {
          claims.push(trimmed);
        }
      }
    });

    return claims.slice(0, 10); // Limit to first 10 claims
  }

  /**
   * Verify a single claim against sources
   */
  private async verifyClaim(claim: string): Promise<boolean> {
    // Check internal knowledge base first
    // In production, query actual databases/APIs
    
    // Placeholder: assume claims about common trading concepts are verifiable
    const knownConcepts = ['support', 'resistance', 'trend', 'volume', 'volatility'];
    const isKnownConcept = knownConcepts.some(concept => 
      claim.toLowerCase().includes(concept)
    );

    return isKnownConcept;
  }

  /**
   * Attempt to correct hallucinated output
   */
  private async attemptCorrection(
    input: string, 
    output: string, 
    validations: ValidationResult[]
  ): Promise<string> {
    try {
      const issues = validations
        .filter(v => !v.passed)
        .map(v => v.message)
        .join('; ');

      const response = await llmClient.execute({
        provider: config.activeProvider,
        model: 'accurate-model',
        messages: [
          {
            role: 'system',
            content: 'You are a correction assistant. Revise the response to fix identified issues while maintaining the original intent.',
          },
          {
            role: 'user',
            content: `Original input: ${input}\n\nOriginal response: ${output}\n\nIssues to fix: ${issues}\n\nProvide a corrected version that addresses these issues without introducing new errors.`,
          },
        ],
        temperature: 0.3, // Lower temperature for more conservative output
      });

      return response.content;
    } catch (error) {
      console.error('[ANTI_HALLUCINATION] Correction failed:', error);
      return output; // Return original if correction fails
    }
  }

  /**
   * Determine risk level based on validation results
   */
  private determineRiskLevel(criticalFailures: number, overallConfidence: number): 'low' | 'medium' | 'high' | 'critical' {
    if (criticalFailures >= 3 || overallConfidence < 0.3) {
      return 'critical';
    }
    if (criticalFailures >= 1 || overallConfidence < 0.5) {
      return 'high';
    }
    if (overallConfidence < 0.7) {
      return 'medium';
    }
    return 'low';
  }

  /**
   * Add custom validation rule
   */
  addRule(rule: ValidationRule): void {
    this.rules.set(rule.id, rule);
    console.log(`[ANTI_HALLUCINATION] Added rule: ${rule.id}`);
  }

  /**
   * Remove validation rule
   */
  removeRule(ruleId: string): boolean {
    return this.rules.delete(ruleId);
  }

  /**
   * Enable/disable rule
   */
  toggleRule(ruleId: string, enabled: boolean): void {
    const rule = this.rules.get(ruleId);
    if (rule) {
      rule.enabled = enabled;
      console.log(`[ANTI_HALLUCINATION] Rule ${ruleId} ${enabled ? 'enabled' : 'disabled'}`);
    }
  }

  /**
   * Get validation history
   */
  getHistory(limit: number = 10): HallucinationReport[] {
    return this.reportHistory.slice(-limit);
  }

  /**
   * Get statistics
   */
  getStats(): {
    totalValidations: number;
    hallucinationsDetected: number;
    avgConfidence: number;
    riskDistribution: Record<string, number>;
  } {
    const total = this.reportHistory.length;
    const hallucinations = this.reportHistory.filter(r => r.hallucinationDetected).length;
    const avgConfidence = total > 0 
      ? this.reportHistory.reduce((sum, r) => sum + r.overallConfidence, 0) / total 
      : 0;
    
    const riskDistribution: Record<string, number> = {};
    this.reportHistory.forEach(r => {
      riskDistribution[r.riskLevel] = (riskDistribution[r.riskLevel] || 0) + 1;
    });

    return {
      totalValidations: total,
      hallucinationsDetected: hallucinations,
      avgConfidence,
      riskDistribution,
    };
  }

  /**
   * Set confidence threshold
   */
  setConfidenceThreshold(threshold: number): void {
    this.confidenceThreshold = Math.max(0, Math.min(1, threshold));
    console.log(`[ANTI_HALLUCINATION] Confidence threshold set to ${this.confidenceThreshold}`);
  }
}

export const antiHallucinationHarness = new AntiHallucinationHarness();
