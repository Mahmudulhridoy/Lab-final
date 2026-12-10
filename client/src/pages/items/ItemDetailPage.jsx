import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function ItemDetailPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [item, setItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [proofText, setProofText] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadItem = useCallback(async () => {
    setLoading(true);
    try {
      const data = await apiRequest(`/items/${id}`);
      setItem(data.item);
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    loadItem();
    setFeedback(null);
    setProofText('');
  }, [loadItem, user?.id]);

  const handleSubmitClaim = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const data = await apiRequest(`/claims/items/${id}`, {
        method: 'POST',
        body: JSON.stringify({ proof_text: proofText }),
      });
      setFeedback({ type: 'success', text: data.message });
      setProofText('');
      await loadItem();
    } catch (err) {
      setFeedback({ type: 'error', text: err.message });
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="card">Loading item details...</div>;
  }

  if (!item) {
    return (
      <div className="card">
        <h2>Item Not Found</h2>
        <p style={{ color: 'var(--text-secondary)' }}>
          {feedback?.text || 'The requested item does not exist.'}
        </p>
        <Link className="btn btn-secondary" to="/claims">
          Back to Claims Portal
        </Link>
      </div>
    );
  }

  const isPoster = user && item.posted_by === user.id;
  const trimmedLen = proofText.trim().length;

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: '0.75rem' }}>
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
          <Link className="btn btn-secondary" to="/">
            &larr; Back to Feed
          </Link>
          <Link className="btn btn-secondary" to="/claims">
            Claims Portal
          </Link>
        </div>
        {item.type === 'found' && isPoster && (
          <Link className="btn btn-primary" to={`/items/${item.id}/claims`}>
            Review Claims ({item.claim_count}) &rarr;
          </Link>
        )}
      </div>

      <div className="card">
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', marginBottom: '0.75rem' }}>
          <span className={`badge ${item.type === 'found' ? 'badge-forest' : 'badge-amber'}`}>
            {item.type}
          </span>
          <span className={`badge ${item.status === 'open' ? 'badge-forest' : 'badge-amber'}`}>
            {item.status}
          </span>
          {item.my_claim_status && (
            <span className="badge badge-amber">My Claim: {item.my_claim_status}</span>
          )}
        </div>

        <h1 style={{ fontSize: '1.6rem' }}>{item.title}</h1>
        <p style={{ marginTop: '0.5rem' }}>{item.description}</p>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '0.75rem',
            marginTop: '1rem',
            padding: '0.9rem',
            backgroundColor: 'var(--surface-sand)',
            borderRadius: 'var(--radius-md)',
            fontSize: '0.9rem',
          }}
        >
          <div>
            <strong>Category:</strong> {item.category}
          </div>
          <div>
            <strong>Location:</strong> {item.location}
          </div>
          <div>
            <strong>Date:</strong> {item.item_date}
          </div>
          <div>
            <strong>Posted by:</strong> {item.poster_name}
          </div>
        </div>

        {item.type === 'found' && isPoster && item.hidden_detail && (
          <div
            style={{
              marginTop: '1rem',
              padding: '0.9rem 1rem',
              backgroundColor: 'var(--status-amber-bg)',
              color: 'var(--status-amber-text)',
              borderRadius: 'var(--radius-md)',
              border: '1px solid var(--border-sand)',
            }}
          >
            <strong>Private Hidden Detail (Visible only to you as poster):</strong>
            <p style={{ margin: '0.35rem 0 0', color: 'var(--text-primary)' }}>
              {item.hidden_detail}
            </p>
          </div>
        )}

        {item.type === 'found' && !isPoster && (
          <p style={{ margin: '0.85rem 0 0', fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            Hidden verification details are kept private and omitted for other users.
          </p>
        )}
      </div>

      {feedback && (
        <div
          className="card"
          style={{
            backgroundColor:
              feedback.type === 'success' ? 'var(--forest-100)' : 'var(--status-danger-bg)',
            color:
              feedback.type === 'success' ? 'var(--forest-900)' : 'var(--status-danger-text)',
            borderColor: 'transparent',
            padding: '0.9rem 1.25rem',
          }}
        >
          {feedback.text}
        </div>
      )}

      {/* F5: Claim Form */}
      {item.type === 'found' ? (
        <div className="card">
          <h2>F5: Claim This Found Item</h2>
          {isPoster ? (
            <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
              You posted this item, so you cannot claim it. Use the Review Claims page to inspect
              proofs and approve the rightful owner.
            </p>
          ) : (
            <form onSubmit={handleSubmitClaim} style={{ display: 'grid', gap: '0.85rem' }}>
              <p style={{ margin: 0, color: 'var(--text-secondary)', fontSize: '0.92rem' }}>
                Describe specific hidden details only the real owner would know (minimum 20
                characters).
              </p>

              <textarea
                rows={4}
                value={proofText}
                onChange={(e) => setProofText(e.target.value)}
                placeholder="Write your ownership proof (minimum 20 characters)..."
                style={{
                  width: '100%',
                  padding: '0.75rem',
                  borderRadius: 'var(--radius-sm)',
                  border: '1px solid var(--border-sand)',
                  fontFamily: 'inherit',
                  fontSize: '0.95rem',
                  backgroundColor: '#fff',
                }}
              />

              <div
                style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center',
                  flexWrap: 'wrap',
                  gap: '0.75rem',
                }}
              >
                <span
                  style={{
                    fontSize: '0.85rem',
                    color: trimmedLen >= 20 ? 'var(--forest-700)' : 'var(--text-secondary)',
                    fontWeight: trimmedLen >= 20 ? 600 : 400,
                  }}
                >
                  {trimmedLen} / 20 characters minimum
                </span>
                <button type="submit" className="btn btn-primary" disabled={submitting}>
                  {submitting ? 'Submitting...' : 'Submit Claim'}
                </button>
              </div>
            </form>
          )}
        </div>
      ) : (
        <div className="card">
          <h2>Lost Item Notice</h2>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Claims can only be submitted on <strong>Found</strong> items.
          </p>
        </div>
      )}
    </div>
  );
}
