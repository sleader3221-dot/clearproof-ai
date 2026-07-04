import type { ProofEnvelope } from '../../verifier/proofEnvelope';

export function TrustScore({ score, verdict, proofHash }: { score: number; verdict: ProofEnvelope['verdict']; proofHash: string }) {
  return (
    <section className="panel">
      <h2>Trust Score</h2>
      <div className="score">{score}</div>
      <div className="verdict">{verdict}</div>
      <p className="hash">{proofHash}</p>
    </section>
  );
}
