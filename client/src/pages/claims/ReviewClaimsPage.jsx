import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function ReviewClaimsPage() {
  const { id } = useParams();
  const { user } = useAuth();
  const [item, setItem] = useState(null);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [approvingId, setApprovingId] = useState(null);

  const loadClaims = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/claims/item/${id}`);
      setItem(data.item);
      setClaims(data.claims || []);
    } catch (err) {
      setItem(null);
      setClaims([]);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setSuccessMsg('');
    loadClaims();
  }, [loadClaims, user?.id]);

  const handleApprove = async (claimId) => {
    setApprovingId(claimId);
    setError('');
    setSuccessMsg('');
    try {
      const data = await apiRequest(`/claims/${claimId}/approve`, {
        method: 'POST',
      });
      setItem(data.item);
      setClaims(data.claims || []);
      setSuccessMsg(data.message);
    } catch (err) {
      setError(err.message);
    } finally {
      setApprovingId(null);
    }
  };

  if (loading) {
    return <div className="card">Loading claims for review...</div>;
  }

  return (
    <div style={{ display: 'grid', gap: '1.25rem' }}>
      <div style={{ display: 'flex', gap: '0.75rem', flexWrap: 'wrap' }}>
        <Link className="btn btn-secondary" to="/claims">
          &larr; Back to Claims Portal
        </Link>
        <Link className="btn btn-secondary" to={`/items/${id}`}>
          View Item Details
        </Link>
      </div>

      {error && (
        <div
          className="card"
          style={{
            backgroundColor: 'var(--status-danger-bg)',
            color: 'var(--status-danger-text)',
            borderColor: 'transparent',
          }}
        >
          <h2 style={{ color: 'var(--status-danger-text)' }}>Access Restricted</h2>
          <p style={{ margin: 0 }}>{error}</p>
        </div>
      )}

      {successMsg && (
        <div
          className="card"
          style={{
            backgroundColor: 'var(--forest-100)',
            color: 'var(--forest-900)',
            borderColor: 'transparent',
          }}
        >
          {successMsg}
        </div>
      )}

      {item && (
        <>
          <div className="card">
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.6rem' }}>
              <span className="badge badge-forest">{item.type}</span>
              <span className={`badge ${item.status === 'open' ? 'badge-forest' : 'badge-amber'}`}>
                {item.status}
              </span>
            </div>
            <h1>F6: Review Claims — {item.title}</h1>
            <p style={{ color: 'var(--text-secondary)', marginTop: '0.25rem' }}>
              {item.location} • {item.item_date} • Posted by {item.poster_name}
            </p>

            <div
              style={{
                marginTop: '1rem',
                padding: '1rem',
                backgroundColor: 'var(--status-amber-bg)',
                color: 'var(--status-amber-text)',
                borderRadius: 'var(--radius-md)',
                border: '1px dashed var(--status-amber-text)',
              }}
            >
              <strong>Poster-Only Hidden Detail (Never Shown Publicly):</strong>
              <div style={{ marginTop: '0.3rem', color: 'var(--text-primary)' }}>
                {item.hidden_detail || 'No hidden detail recorded for this item.'}
              </div>
            </div>
          </div>

          <div className="card">
            <h2>Submitted Claims ({claims.length})</h2>
            {claims.length === 0 ? (
              <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
                No claims have been submitted for this item yet.
              </p>
            ) : (
              <div style={{ display: 'grid', gap: '0.9rem', marginTop: '0.9rem' }}>
                {claims.map((claim) => (
                  <div
                    key={claim.id}
                    style={{
                      border: '1px solid var(--border-sand)',
                      borderRadius: 'var(--radius-md)',
                      padding: '1rem',
                      backgroundColor: '#fff',
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'flex-start',
                      gap: '1rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ flex: 1, minWidth: '240px' }}>
                      <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', flexWrap: 'wrap' }}>
                        <strong>{claim.claimant_name}</strong>
                        <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>
                          ({claim.claimant_email})
                        </span>
                        <span
                          className="badge"
                          style={{
                            backgroundColor:
                              claim.status === 'approved'
                                ? 'var(--forest-100)'
                                : claim.status === 'rejected'
                                  ? 'var(--status-danger-bg)'
                                  : 'var(--status-amber-bg)',
                            color:
                              claim.status === 'approved'
                                ? 'var(--forest-800)'
                                : claim.status === 'rejected'
                                  ? 'var(--status-danger-text)'
                                  : 'var(--status-amber-text)',
                          }}
                        >
                          {claim.status}
                        </span>
                      </div>
                      <p style={{ margin: '0.5rem 0 0' }}>{claim.proof_text}</p>
                    </div>

                    {item.status === 'open' && claim.status === 'pending' && (
                      <button
                        type="button"
                        className="btn btn-primary"
                        disabled={approvingId !== null}
                        onClick={() => handleApprove(claim.id)}
                      >
                        {approvingId === claim.id ? 'Approving...' : 'Approve Claim'}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
