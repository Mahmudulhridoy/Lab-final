import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';

function statusBadgeClass(status) {
  if (status === 'returned' || status === 'resolved') return 'badge badge-forest';
  return 'badge badge-amber';
}

function typeBadgeClass(type) {
  return type === 'found' ? 'badge badge-forest' : 'badge badge-sand';
}

export default function AdminDashboardPage() {
  const [stats, setStats] = useState(null);
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [deletingId, setDeletingId] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [statsData, postsData] = await Promise.all([
        apiRequest('/admin/stats'),
        apiRequest('/admin/posts'),
      ]);
      setStats(statsData);
      setPosts(postsData.posts || []);
    } catch (err) {
      setError(err.message || 'Failed to load admin dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const handleDeletePost = async (postId) => {
    setError('');
    setFeedback('');
    setDeletingId(postId);

    try {
      await apiRequest(`/admin/posts/${postId}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      setFeedback('Post removed successfully.');
      await loadDashboard();
    } catch (err) {
      setError(err.message || 'Failed to delete post');
    } finally {
      setDeletingId(null);
    }
  };

  if (loading) {
    return (
      <section className="card">
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Loading statistics...</p>
      </section>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Admin Statistics &amp; Moderation</h1>
          <p className="page-subtitle">Portal overview and post management</p>
        </div>
      </div>

      {error && (
        <div className="alert alert-error" role="alert">
          {error}
        </div>
      )}

      {feedback && (
        <div className="alert alert-success" role="status">
          {feedback}
        </div>
      )}

      {stats && (
        <>
          <section className="stats-grid" aria-label="Portal statistics">
            <div className="stat-card">
              <div className="stat-label">Registered Accounts</div>
              <div className="stat-value">{stats.users.total}</div>
              <div className="stat-meta">
                {stats.users.standard} users &middot; {stats.users.admins} admin
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-label">Total Posts</div>
              <div className="stat-value">{stats.items.total}</div>
              <div className="stat-meta">
                {stats.items.lost} lost &middot; {stats.items.found} found
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-label">Open vs Closed</div>
              <div className="stat-value">{stats.items.open}</div>
              <div className="stat-meta">
                {stats.items.returned} returned &middot; {stats.items.resolved} resolved
              </div>
            </div>

            <div className="stat-card">
              <div className="stat-label">Total Claims</div>
              <div className="stat-value">{stats.claims.total}</div>
              <div className="stat-meta">
                {stats.claims.pending} pending &middot; {stats.claims.approved} approved
              </div>
            </div>
          </section>

          <section className="card" style={{ marginBottom: '1.75rem' }}>
            <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>Items by Category</h2>
            {stats.categories.length === 0 ? (
              <p style={{ margin: 0, color: 'var(--text-secondary)' }}>No items recorded yet.</p>
            ) : (
              <div className="category-list">
                {stats.categories.map((entry) => (
                  <div key={entry.category} className="category-item">
                    <span>{entry.category}</span>
                    <span className="badge badge-forest">{entry.count}</span>
                  </div>
                ))}
              </div>
            )}
          </section>
        </>
      )}

      <section className="card">
        <h2 style={{ fontSize: '1.25rem', marginBottom: '1rem' }}>All Portal Posts</h2>

        {posts.length === 0 ? (
          <div className="empty-state">No posts available.</div>
        ) : (
          <div className="table-wrapper">
            <table className="data-table">
              <thead>
                <tr>
                  <th>Title</th>
                  <th>Type</th>
                  <th>Category</th>
                  <th>Status</th>
                  <th>Posted By</th>
                  <th>Claims</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {posts.map((post) => (
                  <tr key={post.id}>
                    <td>
                      <strong>{post.title}</strong>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {post.location} &middot; {post.item_date}
                      </div>
                    </td>
                    <td>
                      <span className={typeBadgeClass(post.type)}>{post.type}</span>
                    </td>
                    <td>{post.category}</td>
                    <td>
                      <span className={statusBadgeClass(post.status)}>{post.status}</span>
                    </td>
                    <td>
                      <div>{post.poster_name}</div>
                      <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                        {post.poster_email}
                      </div>
                    </td>
                    <td>{post.claim_count}</td>
                    <td>
                      {confirmDeleteId === post.id ? (
                        <div className="actions-row">
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            disabled={deletingId === post.id}
                            onClick={() => handleDeletePost(post.id)}
                          >
                            {deletingId === post.id ? 'Deleting...' : 'Confirm'}
                          </button>
                          <button
                            type="button"
                            className="btn btn-secondary btn-sm"
                            disabled={deletingId === post.id}
                            onClick={() => setConfirmDeleteId(null)}
                          >
                            Cancel
                          </button>
                        </div>
                      ) : (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => setConfirmDeleteId(post.id)}
                        >
                          Delete
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
