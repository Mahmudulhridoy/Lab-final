import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

const CATEGORIES = [
  'Electronics',
  'Books & Notes',
  'Bags & Wallets',
  'ID & Cards',
  'Keys',
  'Clothing',
  'Accessories',
  'Other',
];

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

const inputStyle = {
  width: '100%',
  padding: '0.65rem 0.85rem',
  borderRadius: 'var(--radius-sm)',
  border: '1px solid var(--border-sand)',
  backgroundColor: '#fff',
  fontFamily: 'inherit',
  fontSize: '0.95rem',
};

export default function PostItemPage() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const today = getTodayDateString();

  const [form, setForm] = useState({
    type: 'lost',
    title: '',
    description: '',
    category: CATEGORIES[0],
    location: '',
    item_date: today,
    hidden_detail: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [submitError, setSubmitError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  function updateField(name, value) {
    setForm((prev) => ({ ...prev, [name]: value }));
    if (fieldErrors[name]) {
      setFieldErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
    if (submitError) setSubmitError('');
  }

  function validate() {
    const errors = {};
    if (!form.title.trim()) errors.title = 'Title is required.';
    if (!form.description.trim()) errors.description = 'Description is required.';
    if (!form.category.trim()) errors.category = 'Category is required.';
    if (!form.location.trim()) errors.location = 'Location is required.';
    if (!form.item_date) {
      errors.item_date = 'Date is required.';
    } else if (form.item_date > today) {
      errors.item_date = 'Date cannot be in the future.';
    }
    if (form.type === 'found' && !form.hidden_detail.trim()) {
      errors.hidden_detail =
        'Hidden detail is required for Found items so claims can be verified.';
    }
    return errors;
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (!user) {
      setSubmitError('Please select or sign in as a user before posting an item.');
      return;
    }

    const errors = validate();
    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors);
      return;
    }

    setSubmitting(true);
    setSubmitError('');
    try {
      await apiRequest('/items', {
        method: 'POST',
        body: JSON.stringify({
          type: form.type,
          title: form.title.trim(),
          description: form.description.trim(),
          category: form.category,
          location: form.location.trim(),
          item_date: form.item_date,
          ...(form.type === 'found' ? { hidden_detail: form.hidden_detail.trim() } : {}),
        }),
      });
      navigate('/');
    } catch (err) {
      setFieldErrors(err.data?.errors || {});
      setSubmitError(err.message || 'Failed to post item.');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div
        className="card"
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: '1rem',
        }}
      >
        <div>
          <span className="badge badge-forest" style={{ marginBottom: '0.5rem' }}>
            Member 2 · F3
          </span>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>
            Post a Lost or Found Item
          </h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Provide accurate details and a date not in the future. Found posts require a private hidden detail.
          </p>
        </div>
        <Link className="btn btn-secondary" to="/">
          &larr; Back to Feed
        </Link>
      </div>

      {!user && (
        <div
          className="card"
          style={{
            backgroundColor: 'var(--status-amber-bg)',
            color: 'var(--status-amber-text)',
          }}
        >
          No active user selected. Switch the Active User in the top bar or sign in before posting.
        </div>
      )}

      {submitError && (
        <div
          className="card"
          style={{
            backgroundColor: 'var(--status-danger-bg)',
            color: 'var(--status-danger-text)',
          }}
        >
          {submitError}
        </div>
      )}

      <form className="card" onSubmit={handleSubmit} noValidate style={{ display: 'grid', gap: '1rem' }}>
        <div>
          <label style={{ display: 'block', fontWeight: 600, marginBottom: '0.4rem' }}>
            Item Type *
          </label>
          <div style={{ display: 'flex', gap: '0.6rem', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={`btn ${form.type === 'lost' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => updateField('type', 'lost')}
            >
              Lost Item
            </button>
            <button
              type="button"
              className={`btn ${form.type === 'found' ? 'btn-primary' : 'btn-secondary'}`}
              onClick={() => updateField('type', 'found')}
            >
              Found Item
            </button>
          </div>
          {fieldErrors.type && (
            <div style={{ color: 'var(--status-danger-text)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
              {fieldErrors.type}
            </div>
          )}
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
            gap: '1rem',
          }}
        >
          <div>
            <label htmlFor="post-title" style={{ display: 'block', fontWeight: 600, marginBottom: '0.35rem' }}>
              Title *
            </label>
            <input
              id="post-title"
              type="text"
              maxLength={150}
              style={inputStyle}
              placeholder={form.type === 'lost' ? 'e.g. DIU Student ID Card' : 'e.g. Black Leather Wallet'}
              value={form.title}
              onChange={(e) => updateField('title', e.target.value)}
            />
            {fieldErrors.title && (
              <div style={{ color: 'var(--status-danger-text)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                {fieldErrors.title}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="post-category" style={{ display: 'block', fontWeight: 600, marginBottom: '0.35rem' }}>
              Category *
            </label>
            <select
              id="post-category"
              style={inputStyle}
              value={form.category}
              onChange={(e) => updateField('category', e.target.value)}
            >
              {CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
            {fieldErrors.category && (
              <div style={{ color: 'var(--status-danger-text)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                {fieldErrors.category}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="post-location" style={{ display: 'block', fontWeight: 600, marginBottom: '0.35rem' }}>
              Location *
            </label>
            <input
              id="post-location"
              type="text"
              maxLength={150}
              style={inputStyle}
              placeholder="e.g. Knowledge Tower, Room 504"
              value={form.location}
              onChange={(e) => updateField('location', e.target.value)}
            />
            {fieldErrors.location && (
              <div style={{ color: 'var(--status-danger-text)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                {fieldErrors.location}
              </div>
            )}
          </div>

          <div>
            <label htmlFor="post-date" style={{ display: 'block', fontWeight: 600, marginBottom: '0.35rem' }}>
              Date {form.type === 'lost' ? 'Lost' : 'Found'} *
            </label>
            <input
              id="post-date"
              type="date"
              max={today}
              style={inputStyle}
              value={form.item_date}
              onChange={(e) => updateField('item_date', e.target.value)}
            />
            {fieldErrors.item_date && (
              <div style={{ color: 'var(--status-danger-text)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                {fieldErrors.item_date}
              </div>
            )}
          </div>
        </div>

        <div>
          <label htmlFor="post-description" style={{ display: 'block', fontWeight: 600, marginBottom: '0.35rem' }}>
            Public Description *
          </label>
          <textarea
            id="post-description"
            rows={4}
            style={inputStyle}
            placeholder="Describe color, model, or visible marks..."
            value={form.description}
            onChange={(e) => updateField('description', e.target.value)}
          />
          {fieldErrors.description && (
            <div style={{ color: 'var(--status-danger-text)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
              {fieldErrors.description}
            </div>
          )}
        </div>

        {form.type === 'found' && (
          <div
            style={{
              backgroundColor: 'var(--surface-sand)',
              border: '1px dashed var(--border-sand)',
              borderRadius: 'var(--radius-md)',
              padding: '1rem',
            }}
          >
            <label htmlFor="post-hidden-detail" style={{ display: 'block', fontWeight: 600, marginBottom: '0.35rem' }}>
              Hidden Detail (Private — never shown publicly) *
            </label>
            <textarea
              id="post-hidden-detail"
              rows={3}
              style={inputStyle}
              placeholder='e.g. "What is inside the bag" or a secret mark only the owner knows'
              value={form.hidden_detail}
              onChange={(e) => updateField('hidden_detail', e.target.value)}
            />
            <p style={{ margin: '0.4rem 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
              Never returned in public feed or detail responses for other users. Only visible to you when reviewing claims.
            </p>
            {fieldErrors.hidden_detail && (
              <div style={{ color: 'var(--status-danger-text)', fontSize: '0.85rem', marginTop: '0.25rem' }}>
                {fieldErrors.hidden_detail}
              </div>
            )}
          </div>
        )}

        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem' }}>
          <Link className="btn btn-secondary" to="/">
            Cancel
          </Link>
          <button type="submit" className="btn btn-primary" disabled={submitting || !user}>
            {submitting ? 'Posting...' : `Post ${form.type === 'lost' ? 'Lost' : 'Found'} Item`}
          </button>
        </div>
      </form>
    </div>
  );
}
