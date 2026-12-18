import { useEffect, useState } from 'react';
import { api } from '../api/client.js';
import { Badge, Field, Loading, Spinner } from '../components/ui.jsx';
import { timeAgo } from '../utils/format.js';

const EMPTY = { title: '', content: '', tags: '' };

export default function KnowledgeBase() {
  const [articles, setArticles] = useState(null);
  const [query, setQuery] = useState('');
  const [form, setForm] = useState(EMPTY);
  const [editingId, setEditingId] = useState(null);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const load = (q = query) => api.articles(q).then(setArticles);

  useEffect(() => {
    const id = setTimeout(() => load(query), 250);
    return () => clearTimeout(id);
  }, [query]);

  function edit(article) {
    setEditingId(article.id);
    setForm({ title: article.title, content: article.content, tags: (article.tags || []).join(', ') });
    setErrors({});
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function reset() {
    setEditingId(null);
    setForm(EMPTY);
    setErrors({});
  }

  async function save(e) {
    e.preventDefault();
    setSaving(true);
    const body = { ...form, tags: form.tags.split(',').map((t) => t.trim()).filter(Boolean) };
    try {
      editingId ? await api.updateArticle(editingId, body) : await api.createArticle(body);
      reset();
      await load();
    } catch (err) {
      setErrors(err.details || {});
    } finally {
      setSaving(false);
    }
  }

  async function remove(id) {
    if (!window.confirm('Delete this article?')) return;
    await api.deleteArticle(id);
    if (editingId === id) reset();
    await load();
  }

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Knowledge base</h1>
          <p>AI uses these articles as its source of truth when drafting replies, so answers stay accurate.</p>
        </div>
      </div>

      <div className="detail" style={{ gridTemplateColumns: '1fr 380px' }}>
        <div className="card">
          <div className="filters">
            <input className="input" style={{ maxWidth: 'none' }} placeholder="Search articles (ranked by relevance)..." value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
          {!articles ? <Loading /> : articles.length === 0 ? (
            <div className="empty">No articles found.</div>
          ) : articles.map((a) => (
            <div className="article" key={a.id}>
              <h4>{a.title}</h4>
              <p>{a.content}</p>
              <div className="article-footer">
                <div className="tags">
                  {(a.tags || []).map((t) => <Badge key={t} kind="tag">{t}</Badge>)}
                  {a.score != null && <Badge kind="ai">match {Math.round(a.score * 100)}%</Badge>}
                </div>
                <div className="row">
                  <span className="mono">updated {timeAgo(a.updatedAt)}</span>
                  <button className="btn" onClick={() => edit(a)}>Edit</button>
                  <button className="btn btn-danger" onClick={() => remove(a.id)}>Delete</button>
                </div>
              </div>
            </div>
          ))}
        </div>

        <form className="card" onSubmit={save}>
          <div className="card-header"><h3>{editingId ? 'Edit article' : 'New article'}</h3></div>
          <div className="card-body stack">
            <Field label="Title" error={errors.title}>
              <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. How to update billing details" />
            </Field>
            <Field label="Content" error={errors.content}>
              <textarea className="textarea" rows={10} value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Step-by-step answer your team would give..." />
            </Field>
            <Field label="Tags (comma separated)">
              <input className="input" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="billing, payment" />
            </Field>
            <div className="row" style={{ justifyContent: 'flex-end' }}>
              {editingId && <button type="button" className="btn" onClick={reset}>Cancel</button>}
              <button className="btn btn-primary" disabled={saving}>{saving && <Spinner />} {editingId ? 'Save changes' : 'Add article'}</button>
            </div>
          </div>
        </form>
      </div>
    </>
  );
}
