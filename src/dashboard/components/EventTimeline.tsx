import type { ClearProofEvent } from '../../cap/events';

export function EventTimeline({ events }: { events: ClearProofEvent[] }) {
  return (
    <section className="panel">
      <h2>CAP Event Timeline</h2>
      <div className="timeline">
        {events.map((event, index) => (
          <div className="event" key={`${event.type}-${index}`}>
            <code>{event.type}</code>
            <p>{event.detail}</p>
          </div>
        ))}
      </div>
    </section>
  );
}
