import { useCallback, useEffect, useState } from 'react';
import { apiRequest } from '../../api/client';

const CATEGORIES = [
  'Bags & Wallets',
  'Books & Notes',
  'Electronics',
  'ID & Cards',
  'Keys',
  'Accessories',
  'Other',
];

function postStatusBadge(status) {
  if (status === 'returned' || status === 'resolved') return 'badge badge-forest';
  return 'badge badge-amber';
}

function claimStatusBadge(status) {
  if (status === 'approved') return 'badge badge-forest';
  if (status === 'rejected') return 'badge badge-danger';
  return 'badge badge-amber';
}

export default function MyActivityPage() {
  const [activeTab, setActiveTab] = useState('posts');
  const [posts, setPosts] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [editingPostId, setEditingPostId] = useState(null);
  const [editForm, setEditForm] = useState({
    title: '',
    description: '',
    category: 'Other',
    location: '',
    item_date: '',
    hidden_detail: '',
  });
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmDeleteId, setConfirmDeleteId] = useState(null);
  const [busyPostId, setBusyPostId] = useState(null);

  const today = new Date().toISOString().slice(0, 10);

  const loadActivity = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/activity');
      setPosts(data.posts || []);
      setClaims(data.claims || []);
    } catch (err) {
      setError(err.message || 'Failed to load activity');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadActivity();
  }, [loadActivity]);

  const startEditing = (post) => {
    setError('');
    setFeedback('');
    setConfirmDeleteId(null);
    setEditingPostId(post.id);
    setEditForm({
      title: post.title,
      description: post.description,
      category: post.category,
      location: post.location,
      item_date: post.item_date,
      hidden_detail: post.hidden_detail || '',
    });
  };

  const handleSaveEdit = async (e, post) => {
    e.preventDefault();
    setError('');
    setFeedback('');
    setSavingEdit(true);

    try {
      await apiRequest(`/activity/posts/${post.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          title: editForm.title,
          description: editForm.description,
          category: editForm.category,
          location: editForm.location,
          item_date: editForm.item_date,
          ...(post.type === 'found' ? { hidden_detail: editForm.hidden_detail } : {}),
        }),
      });
      setEditingPostId(null);
      setFeedback('Post updated successfully.');
      await loadActivity();
    } catch (err) {
      setError(err.message || 'Failed to update post');
    } finally {
      setSavingEdit(false);
    }
  };

  const handleResolveLostPost = async (postId) => {
    setError('');
    setFeedback('');
    setBusyPostId(postId);

    try {
      await apiRequest(`/activity/posts/${postId}/resolve`, { method: 'PATCH' });
      setFeedback('Lost post marked as resolved.');
      await loadActivity();
    } catch (err) {
      setError(err.message || 'Failed to mark post as resolved');
    } finally {
      setBusyPostId(null);
    }
  };

  const handleDeletePost = async (postId) => {
    setError('');
    setFeedback('');
    setBusyPostId(postId);

    try {
      await apiRequest(`/activity/posts/${postId}`, { method: 'DELETE' });
      setConfirmDeleteId(null);
      setFeedback('Post deleted successfully.');
      await loadActivity();
    } catch (err) {
      setError(err.message || 'Failed to delete post');
    } finally {
      setBusyPostId(null);
    }
  };

  if (loading) {
    return (
      <section className="card">
        <p style={{ margin: 0, color: 'var(--text-secondary)' }}>Loading your activity...</p>
      </section>
    );
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">My Activity</h1>
          <p className="page-subtitle">Manage your posted items and track submitted claims</p>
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

      <div className="tabs" role="tablist" aria-label="Activity sections">
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'posts'}
          className={`tab-btn ${activeTab === 'posts' ? 'active' : ''}`}
          onClick={() => setActiveTab('posts')}
        >
          My Posts ({posts.length})
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'claims'}
          className={`tab-btn ${activeTab === 'claims' ? 'active' : ''}`}
          onClick={() => setActiveTab('claims')}
        >
          My Claims ({claims.length})
        </button>
      </div>

      {activeTab === 'posts' && (
        <div className="post-list">
          {posts.length === 0 ? (
            <section className="card empty-state">
              You have not posted any Lost or Found items yet.
            </section>
          ) : (
            posts.map((post) => (
              <article key={post.id} className="card">
                {editingPostId === post.id ? (
                  <form onSubmit={(e) => handleSaveEdit(e, post)} className="form-grid">
                    <h2 style={{ fontSize: '1.2rem' }}>Edit Post</h2>

                    <div className="form-group">
                      <label htmlFor={`edit-title-${post.id}`} className="form-label">
                        Title
                      </label>
                      <input
                        id={`edit-title-${post.id}`}
                        type="text"
                        className="form-input"
                        value={editForm.title}
                        onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
                        required
                      />
                    </div>

                    <div className="form-row-2">
                      <div className="form-group">
                        <label htmlFor={`edit-category-${post.id}`} className="form-label">
                          Category
                        </label>
                        <select
                          id={`edit-category-${post.id}`}
                          className="form-select"
                          value={editForm.category}
                          onChange={(e) => setEditForm({ ...editForm, category: e.target.value })}
                        >
                          {CATEGORIES.map((cat) => (
                            <option key={cat} value={cat}>
                              {cat}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div className="form-group">
                        <label htmlFor={`edit-date-${post.id}`} className="form-label">
                          Date
                        </label>
                        <input
                          id={`edit-date-${post.id}`}
                          type="date"
                          className="form-input"
                          max={today}
                          value={editForm.item_date}
                          onChange={(e) => setEditForm({ ...editForm, item_date: e.target.value })}
                          required
                        />
                      </div>
                    </div>

                    <div className="form-group">
                      <label htmlFor={`edit-location-${post.id}`} className="form-label">
                        Location
                      </label>
                      <input
                        id={`edit-location-${post.id}`}
                        type="text"
                        className="form-input"
                        value={editForm.location}
                        onChange={(e) => setEditForm({ ...editForm, location: e.target.value })}
                        required
                      />
                    </div>

                    <div className="form-group">
                      <label htmlFor={`edit-description-${post.id}`} className="form-label">
                        Description
                      </label>
                      <textarea
                        id={`edit-description-${post.id}`}
                        className="form-textarea"
                        value={editForm.description}
                        onChange={(e) =>
                          setEditForm({ ...editForm, description: e.target.value })
                        }
                        required
                      />
                    </div>

                    {post.type === 'found' && (
                      <div className="form-group">
                        <label htmlFor={`edit-hidden-${post.id}`} className="form-label">
                          Hidden Verification Detail (Private)
                        </label>
                        <textarea
                          id={`edit-hidden-${post.id}`}
                          className="form-textarea"
                          value={editForm.hidden_detail}
                          onChange={(e) =>
                            setEditForm({ ...editForm, hidden_detail: e.target.value })
                          }
                          required
                        />
                      </div>
                    )}

                    <div className="actions-row">
                      <button type="submit" className="btn btn-primary btn-sm" disabled={savingEdit}>
                        {savingEdit ? 'Saving...' : 'Save Changes'}
                      </button>
                      <button
                        type="button"
                        className="btn btn-secondary btn-sm"
                        disabled={savingEdit}
                        onClick={() => setEditingPostId(null)}
                      >
                        Cancel
                      </button>
                    </div>
                  </form>
                ) : (
                  <>
                    <div className="post-card-header">
                      <div>
                        <div className="actions-row" style={{ marginBottom: '0.45rem' }}>
                          <span
                            className={`badge ${
                              post.type === 'found' ? 'badge-forest' : 'badge-sand'
                            }`}
                          >
                            {post.type}
                          </span>
                          <span className={postStatusBadge(post.status)}>{post.status}</span>
                        </div>
                        <h2 style={{ fontSize: '1.3rem', marginBottom: 0 }}>{post.title}</h2>
                      </div>

                      <div className="actions-row">
                        {post.type === 'lost' && post.status === 'open' && (
                          <button
                            type="button"
                            className="btn btn-primary btn-sm"
                            disabled={busyPostId === post.id}
                            onClick={() => handleResolveLostPost(post.id)}
                          >
                            {busyPostId === post.id ? 'Updating...' : 'Mark as Resolved'}
                          </button>
                        )}

                        <button
                          type="button"
                          className="btn btn-secondary btn-sm"
                          disabled={busyPostId === post.id}
                          onClick={() => startEditing(post)}
                        >
                          Edit
                        </button>

                        {confirmDeleteId === post.id ? (
                          <>
                            <button
                              type="button"
                              className="btn btn-danger btn-sm"
                              disabled={busyPostId === post.id}
                              onClick={() => handleDeletePost(post.id)}
                            >
                              {busyPostId === post.id ? 'Deleting...' : 'Confirm Delete'}
                            </button>
                            <button
                              type="button"
                              className="btn btn-secondary btn-sm"
                              disabled={busyPostId === post.id}
                              onClick={() => setConfirmDeleteId(null)}
                            >
                              Cancel
                            </button>
                          </>
                        ) : (
                          <button
                            type="button"
                            className="btn btn-danger btn-sm"
                            onClick={() => setConfirmDeleteId(post.id)}
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>

                    <p style={{ margin: '0.35rem 0 0', color: 'var(--text-primary)' }}>
                      {post.description}
                    </p>

                    {post.type === 'found' && post.hidden_detail && (
                      <p
                        style={{
                          margin: '0.6rem 0 0',
                          padding: '0.6rem 0.85rem',
                          backgroundColor: 'var(--surface-sand)',
                          borderRadius: 'var(--radius-sm)',
                          fontSize: '0.86rem',
                        }}
                      >
                        <strong>Private Verification Detail:</strong> {post.hidden_detail}
                      </p>
                    )}

                    <div className="post-meta">
                      <span>Category: {post.category}</span>
                      <span>Location: {post.location}</span>
                      <span>Date: {post.item_date}</span>
                      {post.type === 'found' && (
                        <span>
                          Claims: {post.total_claims} ({post.pending_claims} pending)
                        </span>
                      )}
                    </div>
                  </>
                )}
              </article>
            ))
          )}
        </div>
      )}

      {activeTab === 'claims' && (
        <section className="card">
          {claims.length === 0 ? (
            <div className="empty-state">You have not submitted any item claims yet.</div>
          ) : (
            <div className="table-wrapper">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Your Proof</th>
                    <th>Item Status</th>
                    <th>Claim Status</th>
                  </tr>
                </thead>
                <tbody>
                  {claims.map((claim) => (
                    <tr key={claim.id}>
                      <td>
                        <strong>{claim.item_title}</strong>
                        <div style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
                          {claim.item_category} &middot; {claim.item_location} &middot; Posted by{' '}
                          {claim.poster_name}
                        </div>
                      </td>
                      <td style={{ maxWidth: '380px' }}>{claim.proof_text}</td>
                      <td>
                        <span className={postStatusBadge(claim.item_status)}>
                          {claim.item_status}
                        </span>
                      </td>
                      <td>
                        <span className={claimStatusBadge(claim.status)}>{claim.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}
    </div>
  );
}
