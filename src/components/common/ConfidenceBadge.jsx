const LABELS = {
  1: 'Very low',
  2: 'Low',
  3: 'Moderate',
  4: 'Good',
  5: 'Strong',
};

export function ConfidenceBadge({ confidence }) {
  if (typeof confidence !== 'number') {
    return <span className="badge badge-neutral">No rating</span>;
  }

  let tone = 'badge-neutral';
  if (confidence >= 4) tone = 'badge-success';
  else if (confidence === 3) tone = 'badge-warning';
  else tone = 'badge-danger';

  return (
    <span className={`badge ${tone}`} title={LABELS[confidence] || ''}>
      {confidence}/5 · {LABELS[confidence] || ''}
    </span>
  );
}
