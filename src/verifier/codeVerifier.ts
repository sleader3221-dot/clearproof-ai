import { artifactContentToString } from './artifactHasher';
import { makeCheck, type ModuleCheck, type VerificationRequest } from './schemaVerifier';

const RISK_PATTERNS = [
  { name: 'eval', regex: /\beval\s*\(/, weight: 30, message: 'Uses eval().' },
  { name: 'function_constructor', regex: /new\s+Function\s*\(/, weight: 25, message: 'Uses Function constructor.' },
  { name: 'child_process', regex: /child_process|execSync|spawnSync/, weight: 25, message: 'References child process execution.' },
  { name: 'private_key', regex: /PRIVATE KEY|BEGIN RSA|BEGIN EC PRIVATE KEY/i, weight: 50, message: 'Looks like a private key is embedded.' },
  { name: 'hardcoded_secret', regex: /(api[_-]?key|secret|token)\s*[:=]\s*['"][A-Za-z0-9_\-]{16,}/i, weight: 35, message: 'Potential hardcoded credential.' },
  { name: 'todo', regex: /\bTODO\b|\bFIXME\b/i, weight: 5, message: 'Contains TODO/FIXME marker.' }
];

export function verifyCode(request: VerificationRequest): ModuleCheck {
  if (!['code', 'mixed'].includes(request.deliverable_type)) {
    return makeCheck('code', 100, ['Code checks skipped for non-code deliverable.'], { skipped: true }, 'info', 'skip');
  }

  const content = artifactContentToString(request.artifact);
  const triggered = RISK_PATTERNS.filter((pattern) => pattern.regex.test(content));
  const score = 100 - triggered.reduce((sum, pattern) => sum + pattern.weight, 0);
  const messages = triggered.length ? triggered.map((pattern) => pattern.message) : ['No high-risk static code patterns detected.'];

  return makeCheck('code', score, messages, {
    static_only: true,
    triggered_patterns: triggered.map((pattern) => pattern.name),
    scanned_bytes: Buffer.byteLength(content, 'utf8')
  });
}
