import { makeCheck, type ModuleCheck, type RiskTolerance } from './schemaVerifier';

export type Verdict = 'CLEAR' | 'REVIEW' | 'REJECT';

export interface RiskResult {
  verdict: Verdict;
  score: number;
  check: ModuleCheck;
}

const WEIGHTS: Record<string, number> = {
  schema: 0.25,
  sources: 0.2,
  artifacts: 0.15,
  data: 0.15,
  code: 0.15,
  risk: 0.1
};

export function scoreRisk(checks: ModuleCheck[], tolerance: RiskTolerance = 'medium'): RiskResult {
  const activeChecks = checks.filter((check) => check.status !== 'skip');
  const weightedSum = activeChecks.reduce((sum, check) => sum + check.score * (WEIGHTS[check.name] ?? 0.1), 0);
  const totalWeight = activeChecks.reduce((sum, check) => sum + (WEIGHTS[check.name] ?? 0.1), 0);
  const highSeverityCount = checks.filter((check) => check.severity === 'high').length;
  const baseScore = totalWeight > 0 ? Math.round(weightedSum / totalWeight) : 100;
  const score = highSeverityCount > 0 ? Math.min(baseScore, 44) : baseScore;
  const thresholds = thresholdsFor(tolerance);
  const verdict: Verdict = highSeverityCount > 0 || score < thresholds.reject ? 'REJECT' : score >= thresholds.clear ? 'CLEAR' : 'REVIEW';
  const check = makeCheck(
    'risk',
    score,
    [
      `Weighted verification score is ${score}.`,
      `Risk tolerance is ${tolerance}.`,
      highSeverityCount > 0 ? `${highSeverityCount} high-severity check(s) force rejection.` : 'No high-severity forced rejection.'
    ],
    {
      tolerance,
      high_severity_count: highSeverityCount,
      clear_threshold: thresholds.clear,
      reject_threshold: thresholds.reject,
      verdict
    },
    verdict === 'CLEAR' ? 'info' : verdict === 'REVIEW' ? 'medium' : 'high',
    verdict === 'CLEAR' ? 'pass' : verdict === 'REVIEW' ? 'warn' : 'fail'
  );

  return { verdict, score, check };
}

function thresholdsFor(tolerance: RiskTolerance): { clear: number; reject: number } {
  if (tolerance === 'low') {
    return { clear: 90, reject: 70 };
  }

  if (tolerance === 'high') {
    return { clear: 75, reject: 45 };
  }

  return { clear: 85, reject: 60 };
}
