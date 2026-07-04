import { describe, expect, it } from 'vitest';
import dataInput from '../examples/sample-data-input.json';
import researchInput from '../examples/sample-research-input.json';
import { verifyCode } from '../src/verifier/codeVerifier';
import { verifyData } from '../src/verifier/dataVerifier';
import { verifySchema, parseVerificationRequest } from '../src/verifier/schemaVerifier';
import { verifySources } from '../src/verifier/sourceVerifier';

describe('verifier modules', () => {
  it('validates the ClearProof request contract and expected schema', () => {
    const request = parseVerificationRequest(researchInput);
    const check = verifySchema(request);
    expect(check.status).toBe('pass');
    expect(check.score).toBeGreaterThanOrEqual(85);
  });

  it('scores source coverage from research artifacts', () => {
    const request = parseVerificationRequest(researchInput);
    const check = verifySources(request);
    expect(check.status).toBe('pass');
    expect(check.metrics.discovered_count).toBe(2);
  });

  it('profiles JSON data quality', () => {
    const request = parseVerificationRequest(dataInput);
    const check = verifyData(request);
    expect(check.status).toBe('pass');
    expect(check.metrics.row_count).toBe(3);
  });

  it('flags risky code patterns', () => {
    const request = parseVerificationRequest({
      deliverable_type: 'code',
      artifact: {
        kind: 'inline_code',
        content: 'const secret = "TEST_SECRET_VALUE_1234567890"; eval("2+2");'
      },
      risk_tolerance: 'low'
    });
    const check = verifyCode(request);
    expect(check.status).toBe('fail');
    expect(check.score).toBeLessThan(70);
  });
});
