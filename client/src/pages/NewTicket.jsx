import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api/client.js';
import { Field, Spinner } from '../components/ui.jsx';
import { SparkIcon } from '../components/Icons.jsx';

const EMPTY = { customerName: '', customerEmail: '', subject: '', body: '' };

export default function NewTicket() {
  const [form, setForm] = useState(EMPTY);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const navigate = useNavigate();

  const set = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setSaving(true);
    setErrors({});
    setError('');
    try {
      const ticket = await api.createTicket(form);
      navigate(`/tickets/${ticket.number}`);
    } catch (err) {
      setErrors(err.details || {});
      if (!err.details) setError(err.message);
      setSaving(false);
    }
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>New ticket</h1>
          <p>Log a customer request. AI will categorise it, set the priority and detect sentiment instantly.</p>
        </div>
      </div>

      <form className="card" onSubmit={submit} style={{ maxWidth: 820 }}>
        <div className="card-body form-grid">
          {error && <div className="alert alert-error full">{error}</div>}
          <Field label="Customer name" error={errors.customerName}>
            <input className="input" value={form.customerName} onChange={set('customerName')} placeholder="Jane Cooper" />
          </Field>
          <Field label="Customer email" error={errors.customerEmail}>
            <input className="input" type="email" value={form.customerEmail} onChange={set('customerEmail')} placeholder="jane@company.com" />
          </Field>
          <div className="full">
            <Field label="Subject" error={errors.subject}>
              <input className="input" value={form.subject} onChange={set('subject')} placeholder="Short summary of the issue" />
            </Field>
          </div>
          <div className="full">
            <Field label="Message" error={errors.body}>
              <textarea className="textarea" rows={7} value={form.body} onChange={set('body')} placeholder="Describe the problem in the customer's words..." />
            </Field>
          </div>
          <div className="full row" style={{ justifyContent: 'flex-end' }}>
            <button type="button" className="btn" onClick={() => navigate('/tickets')}>Cancel</button>
            <button type="submit" className="btn btn-ai" disabled={saving}>
              {saving ? <Spinner /> : <SparkIcon />} {saving ? 'Analysing with AI...' : 'Create & triage with AI'}
            </button>
          </div>
        </div>
      </form>
    </>
  );
}
