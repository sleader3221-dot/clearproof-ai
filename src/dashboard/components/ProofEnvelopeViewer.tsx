import type { ProofEnvelope } from '../../verifier/proofEnvelope';

export function ProofEnvelopeViewer({ proof }: { proof: ProofEnvelope }) {
  return (
    <section className="panel">
      <h2>ProofEnvelope JSON</h2>
      <pre className="json">{JSON.stringify(proof, null, 2)}</pre>
    </section>
  );
}
