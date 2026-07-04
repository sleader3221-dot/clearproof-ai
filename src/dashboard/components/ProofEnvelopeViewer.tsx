import type { ProofEnvelope } from '../../verifier/proofEnvelope';

export function ProofEnvelopeViewer({ proof }: { proof: ProofEnvelope }) {
  const proofJson = JSON.stringify(proof, null, 2);

  const copyProofHash = async () => {
    await navigator.clipboard.writeText(proof.hashes.proof_sha256);
  };

  const downloadProof = () => {
    const blob = new Blob([proofJson], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = `${proof.proof_id}.json`;
    anchor.click();
    URL.revokeObjectURL(url);
  };

  return (
    <section className="panel">
      <div className="viewerHeader">
        <h2>ProofEnvelope JSON</h2>
        <div className="actions">
          <button type="button" onClick={copyProofHash}>
            Copy Proof Hash
          </button>
          <button type="button" onClick={downloadProof}>
            Download Proof JSON
          </button>
        </div>
      </div>
      <pre className="json">{proofJson}</pre>
    </section>
  );
}
