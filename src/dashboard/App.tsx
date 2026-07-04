import clearProof from '../../examples/proof-packages/sample-clear.json';
import reviewProof from '../../examples/proof-packages/sample-review.json';
import rejectProof from '../../examples/proof-packages/sample-reject.json';
import { EventTimeline } from './components/EventTimeline';
import { ModuleChecks } from './components/ModuleChecks';
import { ProofEnvelopeViewer } from './components/ProofEnvelopeViewer';
import { TrustScore } from './components/TrustScore';
import { createMockEventLog } from '../cap/events';
import type { ProofEnvelope } from '../verifier/proofEnvelope';
import { useMemo, useState } from 'react';

type ProofKey = 'clear' | 'review' | 'reject';

const proofs: Record<ProofKey, ProofEnvelope> = {
  clear: clearProof as ProofEnvelope,
  review: reviewProof as ProofEnvelope,
  reject: rejectProof as ProofEnvelope
};

export function App() {
  const [selected, setSelected] = useState<ProofKey>('clear');
  const proof = proofs[selected];
  const events = useMemo(() => createMockEventLog(proof.cap.order_id, proof.cap.negotiation_id), [proof.cap.order_id, proof.cap.negotiation_id]);

  return (
    <main className="shell">
      <style>{styles}</style>
      <section className="topbar">
        <div>
          <p className="eyebrow">clearproof.clearing.v1</p>
          <h1>ClearProof AI</h1>
        </div>
        <div className="modeGroup">
          <div className="consoleTitle">CAP Proof Console</div>
          <div className="mode">Mock Demo / Live CAP Ready</div>
        </div>
      </section>

      <section className="controls" aria-label="Proof samples">
        {(['clear', 'review', 'reject'] as ProofKey[]).map((key) => (
          <button key={key} className={selected === key ? 'active' : ''} onClick={() => setSelected(key)}>
            {key.toUpperCase()}
          </button>
        ))}
      </section>

      <section className="evidence" aria-label="CAP evidence summary">
        <div>
          <span>Service</span>
          <strong>clearproof.clearing.v1</strong>
        </div>
        <div>
          <span>Order ID</span>
          <strong>{proof.cap.order_id ?? 'pending_live_order'}</strong>
        </div>
        <div>
          <span>Negotiation ID</span>
          <strong>{proof.cap.negotiation_id ?? 'pending_live_negotiation'}</strong>
        </div>
        <div>
          <span>Verdict</span>
          <strong>{proof.verdict}</strong>
        </div>
        <div>
          <span>Score</span>
          <strong>{proof.score}</strong>
        </div>
        <div>
          <span>Proof Hash</span>
          <strong className="shortHash">{proof.hashes.proof_sha256}</strong>
        </div>
      </section>

      <section className="grid">
        <TrustScore score={proof.score} verdict={proof.verdict} proofHash={proof.hashes.proof_sha256} />
        <EventTimeline events={events} />
        <ModuleChecks checks={proof.checks} />
        <ProofEnvelopeViewer proof={proof} />
      </section>
    </main>
  );
}

const styles = `
:root {
  color: #edf7f8;
  background: #07111f;
  font-family: Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif;
}
* { box-sizing: border-box; }
body { margin: 0; min-width: 320px; min-height: 100vh; background: #07111f; }
button { font: inherit; }
.shell { width: min(1180px, calc(100% - 32px)); margin: 0 auto; padding: 28px 0 40px; }
.topbar { display: flex; align-items: center; justify-content: space-between; gap: 16px; border-bottom: 1px solid rgba(122, 244, 206, 0.18); padding-bottom: 18px; }
.eyebrow { margin: 0 0 4px; color: #74ffd1; font-size: 12px; text-transform: uppercase; letter-spacing: 0; }
h1 { margin: 0; font-size: 32px; line-height: 1.1; }
.modeGroup { display: grid; gap: 6px; justify-items: end; }
.consoleTitle { color: #edf7f8; font-size: 15px; font-weight: 700; }
.mode { color: #9ec6d3; border: 1px solid rgba(158, 198, 211, 0.22); padding: 8px 10px; font-size: 13px; }
.controls { display: flex; gap: 8px; padding: 18px 0; flex-wrap: wrap; }
.controls button { border: 1px solid rgba(255,255,255,0.14); background: #0d1b2d; color: #d7eaef; padding: 9px 12px; cursor: pointer; }
.controls button.active { border-color: #74ffd1; color: #06111f; background: #74ffd1; }
.evidence { display: grid; grid-template-columns: repeat(6, minmax(0, 1fr)); gap: 10px; margin-bottom: 14px; }
.evidence div { background: #0b1728; border: 1px solid rgba(155, 214, 232, 0.16); padding: 12px; min-width: 0; }
.evidence span { display: block; color: #9ec6d3; font-size: 11px; margin-bottom: 6px; text-transform: uppercase; letter-spacing: 0; }
.evidence strong { display: block; color: #edf7f8; font-size: 13px; overflow-wrap: anywhere; }
.shortHash { font-family: Consolas, ui-monospace, monospace; }
.grid { display: grid; grid-template-columns: 0.85fr 1.15fr; gap: 14px; align-items: start; }
.panel { background: #0b1728; border: 1px solid rgba(155, 214, 232, 0.16); padding: 16px; min-width: 0; }
.panel h2 { margin: 0 0 12px; font-size: 16px; }
.score { font-size: 60px; line-height: 1; font-weight: 800; }
.verdict { display: inline-block; margin-top: 10px; padding: 6px 9px; background: #132b3a; color: #74ffd1; border: 1px solid rgba(116,255,209,0.35); }
.hash { overflow-wrap: anywhere; color: #9ec6d3; font-size: 12px; margin-top: 12px; }
.timeline { display: grid; gap: 9px; }
.event { display: grid; grid-template-columns: 150px 1fr; gap: 10px; border-top: 1px solid rgba(255,255,255,0.08); padding-top: 9px; }
.event code { color: #87cbff; font-size: 12px; }
.event p { margin: 0; color: #d5e5e8; font-size: 13px; }
.checks { width: 100%; border-collapse: collapse; }
.checks th, .checks td { padding: 8px; text-align: left; border-top: 1px solid rgba(255,255,255,0.08); font-size: 13px; }
.checks th { color: #9ec6d3; font-weight: 500; }
.viewerHeader { display: flex; align-items: center; justify-content: space-between; gap: 10px; margin-bottom: 12px; }
.viewerHeader h2 { margin: 0; }
.actions { display: flex; gap: 8px; flex-wrap: wrap; }
.actions button { border: 1px solid rgba(116,255,209,0.35); background: #102238; color: #d8f6ff; padding: 7px 9px; cursor: pointer; font-size: 12px; }
.actions button:hover { border-color: #74ffd1; }
.json { max-height: 520px; overflow: auto; margin: 0; padding: 12px; background: #07101c; color: #d8f6ff; font-size: 12px; line-height: 1.5; }
@media (max-width: 820px) {
  .topbar { align-items: flex-start; flex-direction: column; }
  .modeGroup { justify-items: start; }
  .evidence { grid-template-columns: 1fr 1fr; }
  .grid { grid-template-columns: 1fr; }
  .event { grid-template-columns: 1fr; }
}
@media (max-width: 560px) {
  .evidence { grid-template-columns: 1fr; }
  .viewerHeader { align-items: flex-start; flex-direction: column; }
}
`;
