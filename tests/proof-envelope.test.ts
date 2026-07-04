import { describe, expect, it } from 'vitest';
import clearSample from '../examples/proof-packages/sample-clear.json';
import rejectSample from '../examples/proof-packages/sample-reject.json';
import reviewSample from '../examples/proof-packages/sample-review.json';
import researchInput from '../examples/sample-research-input.json';
import type { ProofEnvelope } from '../src/verifier/proofEnvelope';
import { runVerificationPipeline } from '../src/verifier/proofEnvelope';
import { parseVerificationRequest } from '../src/verifier/schemaVerifier';

const sampleProofs = [clearSample, reviewSample, rejectSample] as ProofEnvelope[];
const sha256Pattern = /^sha256:[a-f0-9]{64}$/;

describe('proof envelope', () => {
  it('creates deterministic proof hashes when timestamp and proof id are fixed', () => {
    const request = parseVerificationRequest(researchInput);
    const first = runVerificationPipeline(request, { order_id: 'order_1' }, { createdAt: '2026-07-04T00:00:00.000Z', proofId: 'cp_fixed' });
    const second = runVerificationPipeline(request, { order_id: 'order_1' }, { createdAt: '2026-07-04T00:00:00.000Z', proofId: 'cp_fixed' });

    expect(first.hashes.proof_sha256).toBe(second.hashes.proof_sha256);
    expect(first.hashes.input_sha256).toBe(second.hashes.input_sha256);
  });

  it('changes the input hash when the deliverable changes', () => {
    const original = parseVerificationRequest(researchInput);
    const changed = parseVerificationRequest({
      ...researchInput,
      artifact: {
        ...researchInput.artifact,
        content: `${researchInput.artifact.content} Changed.`
      }
    });
    const first = runVerificationPipeline(original, {}, { createdAt: '2026-07-04T00:00:00.000Z', proofId: 'cp_a' });
    const second = runVerificationPipeline(changed, {}, { createdAt: '2026-07-04T00:00:00.000Z', proofId: 'cp_b' });

    expect(first.hashes.input_sha256).not.toBe(second.hashes.input_sha256);
  });

  it('returns a machine-readable settlement verdict', () => {
    const request = parseVerificationRequest(researchInput);
    const proof = runVerificationPipeline(request, {}, { createdAt: '2026-07-04T00:00:00.000Z', proofId: 'cp_verdict' });

    expect(['CLEAR', 'REVIEW', 'REJECT']).toContain(proof.verdict);
    expect(proof.cap.sdk_methods_used).toContain('deliverOrder');
  });

  it('ships CLEAR, REVIEW, and REJECT sample proof envelopes', () => {
    expect(sampleProofs.map((proof) => proof.verdict).sort()).toEqual(['CLEAR', 'REJECT', 'REVIEW']);

    for (const proof of sampleProofs) {
      expect(proof.proof_version).toBe('clearproof-envelope-v1');
      expect(proof.agent.service).toBe('clearproof.clearing.v1');
      expect(proof.cap.sdk_methods_used).toContain('deliverOrder');
      expect(proof.hashes.input_sha256).toMatch(sha256Pattern);
      expect(proof.hashes.proof_sha256).toMatch(sha256Pattern);
      expect(JSON.stringify(proof)).not.toContain('demo-clear-proof');
      expect(JSON.stringify(proof)).not.toContain('demo-review-proof');
      expect(JSON.stringify(proof)).not.toContain('demo-reject-proof');
    }
  });
});
