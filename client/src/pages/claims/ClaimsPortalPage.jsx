import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

export default function ClaimsPortalPage() {
  const { user } = useAuth();
  const [items, setItems] = useState([]);
  const [myClaims, setMyClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const itemsRes = await apiRequest('/claims/items');
      setItems(itemsRes.items || []);
      if (user) {
        const claimsRes = await apiRequest('/claims/mine');
        setMyClaims(claimsRes.claims || []);
      } else {
        setMyClaims([]);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  if (loading) {
    return <div className="card">Loading Claims Portal...</div>;
  }

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <div className="card">
        <span className="badge badge-amber" style={{ marginBottom: '0.5rem' }}>
          Member 3 · F5 &amp; F6
        </span>
        <h1>Claims &amp; Verification Portal</h1>
        <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
          {user ? (
            <>
              Signed in as <strong>{user.name}</strong> ({user.email}). Submit claims on Found
              items (F5) or review claims on items you posted (F6). Hidden details are never shown
              here.
            </>
          ) : (
            <>
              Sign in to submit claims on Found items (F5) or review claims on your own posts (F6).{' '}
              <Link to="/login" style={{ textDecoration: 'underline', fontWeight: 600 }}>
                Sign In
              </Link>
            </>
          )}
        </p>
      </div>

      {error && (
        <div
          className="card"
          style={{
            backgroundColor: 'var(--status-danger-bg)',
            color: 'var(--status-danger-text)',
          }}
        >
          {error}
        </div>
      )}

      <section>
        <h2>Campus Items</h2>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
            gap: '1rem',
          }}
        >
          {items.map((item) => {
            const isPoster = user && item.posted_by === user.id;
            return (
              <div
                key={item.id}
                className="card"
                style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}
              >
                <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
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

                <h3 style={{ margin: 0 }}>{item.title}</h3>
                <p style={{ margin: 0, fontSize: '0.92rem' }}>{item.description}</p>
                <div style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                  {item.category} • {item.location}
                  <br />
                  Date: {item.item_date} • Posted by: <strong>{item.poster_name}</strong>
                </div>

                <div style={{ marginTop: 'auto', display: 'flex', gap: '0.5rem', flexWrap: 'wrap', paddingTop: '0.5rem' }}>
                  {item.type === 'found' && !isPoster && (
                    <Link className="btn btn-primary" to={`/items/${item.id}`}>
                      {item.status === 'open' ? 'Claim Item (F5)' : 'View Item (Closed)'}
                    </Link>
                  )}
                  {item.type === 'found' && isPoster && (
                    <Link className="btn btn-secondary" to={`/items/${item.id}/claims`}>
                      Review Claims ({item.claim_count}) (F6)
                    </Link>
                  )}
                  {item.type === 'lost' && (
                    <Link className="btn btn-secondary" to={`/items/${item.id}`}>
                      View Details
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {user && (
        <section className="card">
          <h2>My Submitted Claims ({myClaims.length})</h2>
          {myClaims.length === 0 ? (
            <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
              You have not submitted any claims yet.
            </p>
          ) : (
            <div style={{ display: 'grid', gap: '0.75rem', marginTop: '0.75rem' }}>
              {myClaims.map((claim) => (
                <div
                  key={claim.id}
                  style={{
                    border: '1px solid var(--border-sand)',
                    borderRadius: 'var(--radius-md)',
                    padding: '0.85rem 1rem',
                    backgroundColor: '#fff',
                  }}
                >
                  <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', flexWrap: 'wrap' }}>
                    <strong>{claim.item_title}</strong>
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
                      Claim: {claim.status}
                    </span>
                    <span className="badge badge-amber">Item: {claim.item_status}</span>
                  </div>
                  <p style={{ margin: '0.4rem 0 0', fontSize: '0.9rem', color: 'var(--text-secondary)' }}>
                    Proof: &ldquo;{claim.proof_text}&rdquo;
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
