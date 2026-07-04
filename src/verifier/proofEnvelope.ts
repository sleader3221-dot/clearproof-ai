import { fingerprintArtifact, sha256Uri, stableStringify } from './artifactHasher';
import { verifyCode } from './codeVerifier';
import { verifyData } from './dataVerifier';
import { scoreRisk, type Verdict } from './riskScorer';
import { verifySchema, type ModuleCheck, type VerificationRequest } from './schemaVerifier';
import { verifySources } from './sourceVerifier';

export interface CapContext {
  order_id?: string;
  negotiation_id?: string;
  service_id?: string;
  requester_agent_id?: string;
  provider_agent_id?: string;
  upstream_order_id?: string;
  sdk_methods_used?: string[];
}

export interface ProofEnvelope {
  proof_id: string;
  proof_version: 'clearproof-envelope-v1';
  agent: {
    name: 'ClearProof AI';
    service: 'clearproof.clearing.v1';
  };
  cap: Required<Pick<CapContext, 'sdk_methods_used'>> & Omit<CapContext, 'sdk_methods_used'>;
  request: {
    deliverable_type: VerificationRequest['deliverable_type'];
    risk_tolerance: NonNullable<VerificationRequest['risk_tolerance']>;
    acceptance_criteria_hash: string;
  };
  verdict: Verdict;
  score: number;
  checks: Record<string, ModuleCheck>;
  hashes: {
    input_sha256: string;
    proof_sha256: string;
  };
  evidence: Array<Record<string, unknown>>;
  human_summary: string;
  limitations: string[];
  created_at: string;
}

export interface ProofOptions {
  createdAt?: string;
  proofId?: string;
}

export function runVerificationPipeline(request: VerificationRequest, cap: CapContext = {}, options: ProofOptions = {}): ProofEnvelope {
  const artifact = fingerprintArtifact(request.artifact);
  const artifactCheck: ModuleCheck = {
    name: 'artifacts',
    status: artifact.byteLength > 0 ? 'pass' : 'fail',
    score: artifact.byteLength > 0 ? 100 : 0,
    severity: artifact.byteLength > 0 ? 'info' : 'high',
    messages: artifact.byteLength > 0 ? ['Artifact fingerprint generated.'] : ['Artifact is empty.'],
    metrics: { ...artifact }
  };

  const preliminaryChecks = [
    verifySchema(request),
    verifySources(request),
    artifactCheck,
    verifyData(request),
    verifyCode(request)
  ];
  const risk = scoreRisk(preliminaryChecks, request.risk_tolerance ?? 'medium');
  const checks = [...preliminaryChecks, risk.check];

  return createProofEnvelope(request, checks, risk.verdict, risk.score, artifact.inputSha256, cap, options);
}

export function createProofEnvelope(
  request: VerificationRequest,
  checks: ModuleCheck[],
  verdict: Verdict,
  score: number,
  inputSha256: string,
  cap: CapContext,
  options: ProofOptions = {}
): ProofEnvelope {
  const createdAt = options.createdAt ?? new Date().toISOString();
  const acceptanceCriteriaHash = sha256Uri(stableStringify(request.acceptance_criteria ?? []));
  const checkRecord = Object.fromEntries(checks.map((check) => [check.name, check]));
  const proofSeed = sha256Uri(stableStringify({ inputSha256, createdAt, score, verdict })).slice(7, 19);
  const proofId = options.proofId ?? `cp_${createdAt.replace(/\D/g, '').slice(0, 14)}_${proofSeed}`;
  const sdkMethods = cap.sdk_methods_used ?? ['connectWebSocket', 'acceptNegotiation', 'deliverOrder'];

  const draft: Omit<ProofEnvelope, 'hashes'> & { hashes: ProofEnvelope['hashes'] } = {
    proof_id: proofId,
    proof_version: 'clearproof-envelope-v1',
    agent: {
      name: 'ClearProof AI',
      service: 'clearproof.clearing.v1'
    },
    cap: {
      ...cap,
      sdk_methods_used: sdkMethods
    },
    request: {
      deliverable_type: request.deliverable_type,
      risk_tolerance: request.risk_tolerance ?? 'medium',
      acceptance_criteria_hash: acceptanceCriteriaHash
    },
    verdict,
    score,
    checks: checkRecord,
    hashes: {
      input_sha256: inputSha256,
      proof_sha256: 'sha256:pending'
    },
    evidence: buildEvidence(checks),
    human_summary: humanSummary(verdict, score),
    limitations: [
      'Source availability can change after verification.',
      'Static code checks do not prove runtime safety unless sandbox execution is separately enabled.',
      'Mock mode demonstrates the CAP flow locally and is not live settlement evidence.'
    ],
    created_at: createdAt
  };

  const proofHash = sha256Uri(stableStringify({ ...draft, hashes: { ...draft.hashes, proof_sha256: null } }));
  return {
    ...draft,
    hashes: {
      ...draft.hashes,
      proof_sha256: proofHash
    }
  };
}

function buildEvidence(checks: ModuleCheck[]): Array<Record<string, unknown>> {
  return checks.map((check) => ({
    type: 'module_check',
    module: check.name,
    status: check.status,
    score: check.score,
    severity: check.severity
  }));
}

function humanSummary(verdict: Verdict, score: number): string {
  if (verdict === 'CLEAR') {
    return `The deliverable passed ClearProof verification with score ${score}. It is suitable to clear under the supplied risk policy.`;
  }

  if (verdict === 'REVIEW') {
    return `The deliverable needs review. ClearProof score ${score} indicates partial evidence or moderate risk.`;
  }

  return `The deliverable should be rejected or disputed. ClearProof score ${score} indicates serious verification risk.`;
}
