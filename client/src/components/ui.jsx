import { capitalize, initials } from '../utils/format.js';

export const Badge = ({ kind, children }) => <span className={`badge badge-${kind}`}>{children}</span>;

export const PriorityBadge = ({ value }) => <Badge kind={value}>{capitalize(value)}</Badge>;
export const StatusBadge = ({ value }) => <Badge kind={value}>{capitalize(value)}</Badge>;
export const SentimentBadge = ({ value }) => <Badge kind={value}>{capitalize(value)}</Badge>;
export const CategoryBadge = ({ value }) => <Badge kind="category">{value}</Badge>;

export const Avatar = ({ name, agent }) => (
  <div className={`avatar ${agent ? 'avatar-agent' : 'avatar-customer'}`}>{agent ? 'SN' : initials(name)}</div>
);

export const Spinner = ({ dark }) => <span className={`spinner ${dark ? 'dark' : ''}`} />;

export const Loading = () => (
  <div className="loading"><Spinner dark /></div>
);

export function Field({ label, error, children }) {
  return (
    <div className="field">
      <label>{label}</label>
      {children}
      {error && <span className="field-error">{label} {error}</span>}
    </div>
  );
}
