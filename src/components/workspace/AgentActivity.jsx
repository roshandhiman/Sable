import { Check, Minus, RotateCcw, X } from 'lucide-react';

const agents = [
  ['plan', 'Planner'],
  ['research', 'Researcher'],
  ['build', 'Builder'],
  ['review', 'Reviewer'],
  ['respond', 'Responder'],
];

const statusLabels = {
  pending: 'Queued',
  running: 'Working',
  done: 'Complete',
  retry: 'Retrying',
  stopped: 'Stopped',
};

function agentIndicator(status) {
  if (status === 'done') return <Check size={12} />;
  if (status === 'retry') return <RotateCcw size={11} />;
  if (status === 'stopped') return <X size={12} />;
  if (status === 'running') return <span className="ws-step-spinner" />;
  return <Minus size={11} />;
}

export default function AgentActivity({ activity, stopped }) {
  return (
    <ol className="ws-agent-activity" aria-label="Agent activity">
      {agents.map(([id, label]) => {
        const step = activity[id];
        const status = stopped && step?.status !== 'done' ? 'stopped' : step?.status || 'pending';
        return (
          <li key={id} className={`ws-thinking-step is-${status}`}>
            <span className="ws-step-indicator" aria-hidden="true">{agentIndicator(status)}</span>
            <div className="ws-agent-step">
              <div className="ws-agent-step__header">
                <span>{label}</span>
                <span>{statusLabels[status]}</span>
              </div>
              {step?.detail && <p>{step.detail}</p>}
              {!!step?.sources?.length && (
                <ul className="ws-agent-sources" aria-label="Research references">
                  {step.sources.map(({ title, url }) => (
                    <li key={url}><a href={url} target="_blank" rel="noreferrer">{title}</a></li>
                  ))}
                </ul>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
