import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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

export default function ItemFeedPage() {
  const { user } = useAuth();
  const [keyword, setKeyword] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [page, setPage] = useState(1);

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 6,
    total: 0,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let ignore = false;
    setLoading(true);
    setError('');

    const params = new URLSearchParams();
    if (keyword.trim()) params.set('q', keyword.trim());
    if (typeFilter !== 'all') params.set('type', typeFilter);
    if (categoryFilter !== 'all') params.set('category', categoryFilter);
    params.set('page', String(page));

    apiRequest(`/items?${params.toString()}`)
      .then((data) => {
        if (!ignore) {
          setItems(data.items || []);
          setPagination(
            data.pagination || { page: 1, limit: 6, total: 0, totalPages: 1 }
          );
        }
      })
      .catch((err) => {
        if (!ignore) {
          setError(err.message || 'Failed to load open items.');
        }
      })
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [keyword, typeFilter, categoryFilter, page, user?.id]);

  const hasFilters = Boolean(keyword || typeFilter !== 'all' || categoryFilter !== 'all');
  const startIdx = pagination.total === 0 ? 0 : (pagination.page - 1) * pagination.limit + 1;
  const endIdx = Math.min(pagination.page * pagination.limit, pagination.total);

  function handleClear() {
    setKeyword('');
    setTypeFilter('all');
    setCategoryFilter('all');
    setPage(1);
  }

  return (
    <div style={{ display: 'grid', gap: '1.5rem' }}>
      <section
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
            Member 2 · F4
          </span>
          <h1 style={{ fontSize: '1.75rem', marginBottom: '0.25rem' }}>
            Campus Lost &amp; Found Feed
          </h1>
          <p style={{ color: 'var(--text-secondary)', margin: 0 }}>
            Showing open items, newest first (6 per page). Private hidden details are never shown publicly.
          </p>
        </div>
        <Link className="btn btn-primary" to="/post">
          + Post Item (F3)
        </Link>
      </section>

      <section className="card" style={{ display: 'grid', gap: '0.9rem' }}>
        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '0.75rem',
          }}
        >
          <input
            type="search"
            value={keyword}
            onChange={(e) => {
              setKeyword(e.target.value);
              setPage(1);
            }}
            placeholder="Search by keyword (title, description, location)..."
            aria-label="Search open items"
            style={{
              gridColumn: 'span 2',
              minWidth: '220px',
              padding: '0.65rem 0.85rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-sand)',
              backgroundColor: '#fff',
              fontFamily: 'inherit',
              fontSize: '0.95rem',
            }}
          />

          <select
            value={typeFilter}
            onChange={(e) => {
              setTypeFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by item type"
            style={{
              padding: '0.65rem 0.85rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-sand)',
              backgroundColor: '#fff',
              fontFamily: 'inherit',
              fontSize: '0.95rem',
            }}
          >
            <option value="all">All Types</option>
            <option value="lost">Lost</option>
            <option value="found">Found</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by category"
            style={{
              padding: '0.65rem 0.85rem',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-sand)',
              backgroundColor: '#fff',
              fontFamily: 'inherit',
              fontSize: '0.95rem',
            }}
          >
            <option value="all">All Categories</option>
            {CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat}
              </option>
            ))}
          </select>
        </div>

        <div
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center',
            flexWrap: 'wrap',
            gap: '0.75rem',
            fontSize: '0.88rem',
            color: 'var(--text-secondary)',
          }}
        >
          <span>
            {pagination.total === 0
              ? 'No matching open items found.'
              : `Showing ${startIdx}–${endIdx} of ${pagination.total} open items`}
          </span>
          {hasFilters && (
            <button type="button" className="btn btn-secondary" onClick={handleClear}>
              Clear Filters
            </button>
          )}
        </div>
      </section>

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

      {loading ? (
        <div className="card">Loading open items...</div>
      ) : items.length === 0 ? (
        <div className="card" style={{ textAlign: 'center', padding: '2.5rem 1.5rem' }}>
          <h3>No open items match your search</h3>
          <p style={{ color: 'var(--text-secondary)', marginBottom: '1rem' }}>
            Try another keyword or clear your filters to browse all open posts.
          </p>
          {hasFilters && (
            <button type="button" className="btn btn-secondary" onClick={handleClear}>
              Reset Filters
            </button>
          )}
        </div>
      ) : (
        <>
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fill, minmax(310px, 1fr))',
              gap: '1rem',
            }}
          >
            {items.map((item) => {
              const isOwner = user && item.posted_by === user.id;
              return (
                <article
                  key={item.id}
                  className="card"
                  style={{ display: 'flex', flexDirection: 'column', gap: '0.65rem' }}
                >
                  <div
                    style={{
                      display: 'flex',
                      justifyContent: 'space-between',
                      alignItems: 'center',
                      gap: '0.5rem',
                      flexWrap: 'wrap',
                    }}
                  >
                    <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                      <span
                        className={`badge ${
                          item.type === 'found' ? 'badge-forest' : 'badge-amber'
                        }`}
                      >
                        {item.type}
                      </span>
                      <span className="badge badge-amber">{item.category}</span>
                    </div>
                    {isOwner && <span className="badge badge-forest">Your Post</span>}
                  </div>

                  <h3 style={{ margin: 0 }}>{item.title}</h3>
                  <p style={{ margin: 0, fontSize: '0.92rem', color: 'var(--text-primary)' }}>
                    {item.description}
                  </p>

                  <div
                    style={{
                      fontSize: '0.84rem',
                      color: 'var(--text-secondary)',
                      borderTop: '1px solid var(--border-sand)',
                      paddingTop: '0.6rem',
                      marginTop: 'auto',
                    }}
                  >
                    <div>Location: {item.location}</div>
                    <div>Date: {item.item_date}</div>
                    <div>
                      Posted by: <strong>{item.poster_name}</strong>
                    </div>
                  </div>

                  <div
                    style={{
                      display: 'flex',
                      gap: '0.5rem',
                      flexWrap: 'wrap',
                      paddingTop: '0.35rem',
                    }}
                  >
                    <Link className="btn btn-primary" to={`/items/${item.id}`}>
                      View Details
                    </Link>
                    {item.type === 'found' && isOwner && (
                      <Link className="btn btn-secondary" to={`/items/${item.id}/claims`}>
                        Review Claims ({item.claim_count || 0})
                      </Link>
                    )}
                  </div>
                </article>
              );
            })}
          </div>

          {pagination.totalPages > 1 && (
            <nav
              aria-label="Feed pagination"
              style={{
                display: 'flex',
                justifyContent: 'center',
                alignItems: 'center',
                gap: '0.5rem',
                flexWrap: 'wrap',
              }}
            >
              <button
                type="button"
                className="btn btn-secondary"
                disabled={pagination.page <= 1}
                onClick={() => setPage(pagination.page - 1)}
              >
                Previous
              </button>

              {Array.from({ length: pagination.totalPages }, (_, i) => i + 1).map((p) => (
                <button
                  key={p}
                  type="button"
                  className={`btn ${p === pagination.page ? 'btn-primary' : 'btn-secondary'}`}
                  onClick={() => setPage(p)}
                >
                  {p}
                </button>
              ))}

              <button
                type="button"
                className="btn btn-secondary"
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => setPage(pagination.page + 1)}
              >
                Next
              </button>
            </nav>
          )}
        </>
      )}
    </div>
  );
}
