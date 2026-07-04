import type { ProofEnvelope } from '../../verifier/proofEnvelope';

export function ModuleChecks({ checks }: { checks: ProofEnvelope['checks'] }) {
  return (
    <section className="panel">
      <h2>Module Checks</h2>
      <table className="checks">
        <thead>
          <tr>
            <th>Module</th>
            <th>Status</th>
            <th>Score</th>
            <th>Severity</th>
          </tr>
        </thead>
        <tbody>
          {Object.values(checks).map((check) => (
            <tr key={check.name}>
              <td>{check.name}</td>
              <td>{check.status}</td>
              <td>{check.score}</td>
              <td>{check.severity}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  );
}
