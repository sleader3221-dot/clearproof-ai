import Ajv, { type ErrorObject, type ValidateFunction } from 'ajv';

export type DeliverableType = 'research' | 'code' | 'data' | 'json' | 'mixed';
export type RiskTolerance = 'low' | 'medium' | 'high';
export type CheckStatus = 'pass' | 'warn' | 'fail' | 'skip';
export type Severity = 'info' | 'low' | 'medium' | 'high';

export interface VerificationArtifact {
  kind: 'inline_text' | 'inline_json' | 'inline_code' | 'url' | 'file';
  content?: unknown;
  url?: string;
  fileName?: string;
  mediaType?: string;
}

export interface SourceRequirements {
  min_sources?: number;
  allowed_domains?: string[];
  require_primary_sources?: boolean;
}

export interface VerificationRequest {
  deliverable_type: DeliverableType;
  artifact: VerificationArtifact;
  expected_schema?: Record<string, unknown>;
  acceptance_criteria?: string[];
  source_requirements?: SourceRequirements;
  risk_tolerance?: RiskTolerance;
  upstream_cap_order_id?: string;
}

export interface ModuleCheck {
  name: string;
  status: CheckStatus;
  score: number;
  severity: Severity;
  messages: string[];
  metrics: Record<string, unknown>;
}

export const verificationRequestSchema = {
  type: 'object',
  required: ['deliverable_type', 'artifact'],
  additionalProperties: false,
  properties: {
    deliverable_type: { enum: ['research', 'code', 'data', 'json', 'mixed'] },
    artifact: {
      type: 'object',
      required: ['kind'],
      additionalProperties: true,
      properties: {
        kind: { enum: ['inline_text', 'inline_json', 'inline_code', 'url', 'file'] },
        content: {},
        url: { type: 'string' },
        fileName: { type: 'string' },
        mediaType: { type: 'string' }
      }
    },
    expected_schema: { type: 'object' },
    acceptance_criteria: { type: 'array', items: { type: 'string' } },
    source_requirements: {
      type: 'object',
      additionalProperties: false,
      properties: {
        min_sources: { type: 'integer', minimum: 0 },
        allowed_domains: { type: 'array', items: { type: 'string' } },
        require_primary_sources: { type: 'boolean' }
      }
    },
    risk_tolerance: { enum: ['low', 'medium', 'high'] },
    upstream_cap_order_id: { type: 'string' }
  }
} as const;

const ajv = new Ajv({ allErrors: true, strict: false });
const validateRequest = ajv.compile(verificationRequestSchema);

export function makeCheck(
  name: string,
  score: number,
  messages: string[],
  metrics: Record<string, unknown> = {},
  severity: Severity = score >= 85 ? 'info' : score >= 70 ? 'low' : score >= 45 ? 'medium' : 'high',
  explicitStatus?: CheckStatus
): ModuleCheck {
  const status = explicitStatus ?? (score >= 85 ? 'pass' : score >= 60 ? 'warn' : 'fail');
  return {
    name,
    status,
    score: Math.max(0, Math.min(100, Math.round(score))),
    severity,
    messages,
    metrics
  };
}

export function parseVerificationRequest(raw: string | unknown): VerificationRequest {
  const parsed = typeof raw === 'string' ? JSON.parse(raw) : raw;
  const ok = validateRequest(parsed);

  if (!ok) {
    const message = formatAjvErrors(validateRequest.errors);
    throw new Error(`Invalid ClearProof request: ${message}`);
  }

  return parsed as VerificationRequest;
}

export function verifySchema(request: VerificationRequest): ModuleCheck {
  const messages: string[] = [];
  const metrics: Record<string, unknown> = {};

  const requestOk = validateRequest(request);
  if (!requestOk) {
    return makeCheck('schema', 0, [`Request contract failed: ${formatAjvErrors(validateRequest.errors)}`], {
      errors: validateRequest.errors ?? []
    });
  }

  messages.push('Request contract is valid.');
  metrics.request_contract = 'valid';

  if (!request.expected_schema) {
    return makeCheck('schema', 88, [...messages, 'No expected output schema supplied; checked request contract only.'], metrics, 'low');
  }

  let artifactValue = request.artifact.content;
  if (typeof artifactValue === 'string') {
    try {
      artifactValue = JSON.parse(artifactValue);
      metrics.artifact_json_parse = 'valid';
    } catch {
      metrics.artifact_json_parse = 'not_json';
    }
  }

  const expectedValidator: ValidateFunction = ajv.compile(request.expected_schema);
  const expectedOk = expectedValidator(artifactValue);
  metrics.expected_schema_checked = true;

  if (!expectedOk) {
    return makeCheck('schema', 45, [...messages, `Artifact failed expected schema: ${formatAjvErrors(expectedValidator.errors)}`], {
      ...metrics,
      errors: expectedValidator.errors ?? []
    });
  }

  return makeCheck('schema', 100, [...messages, 'Artifact matches expected schema.'], metrics);
}

function formatAjvErrors(errors: ErrorObject[] | null | undefined): string {
  if (!errors?.length) {
    return 'unknown schema error';
  }

  return errors.map((error) => `${error.instancePath || '/'} ${error.message ?? 'is invalid'}`).join('; ');
}
