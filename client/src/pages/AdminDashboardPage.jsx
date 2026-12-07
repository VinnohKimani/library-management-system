import { useState, useEffect } from 'react';
import { ShieldIcon } from '../components/Icons';

function AdminDashboardPage() {
  const [activeTab, setActiveTab] = useState('requests');
  const [requests, setRequests] = useState([]);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [actionMessage, setActionMessage] = useState(null);

  const token = localStorage.getItem('token') || localStorage.getItem('access_token');
  const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  const baseUrl = rawApiUrl.replace(/\/+$/, '');

  const fetchData = async () => {
    setLoading(true);
    setError(null);

    try {
      if (activeTab === 'requests') {
        const res = await fetch(`${baseUrl}/borrow-requests`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setRequests(Array.isArray(data) ? data : []);
        } else {
          throw new Error('Failed to load borrow requests');
        }
      } else {
        const res = await fetch(`${baseUrl}/bookings`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) {
          const data = await res.json();
          setBookings(Array.isArray(data) ? data : []);
        } else {
          throw new Error('Failed to load space bookings');
        }
      }
    } catch (err) {
      console.warn('Admin fetch error:', err);
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [activeTab]);

  const handleUpdateBorrowStatus = async (id, status) => {
    setActionMessage(null);
    try {
      const res = await fetch(`${baseUrl}/borrow-requests/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      if (!res.ok) {
        throw new Error('Failed to update borrow status');
      }

      const updated = await res.json();
      setActionMessage(`Updated request to ${status}. Assessed fine: $${(updated.fineAmount ?? 0).toFixed(2)}`);
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateBookingStatus = async (id, status) => {
    setActionMessage(null);
    try {
      const res = await fetch(`${baseUrl}/bookings/${id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status }),
      });

      if (!res.ok) {
        throw new Error('Failed to update booking status');
      }

      setActionMessage(`Updated booking to ${status}`);
      fetchData();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="admin-dashboard-page" data-testid="admin-dashboard-page">
      <div className="admin-header">
        <div className="admin-title-row">
          <span className="admin-shield-icon" aria-hidden="true">
            <ShieldIcon size={20} />
          </span>
          <div>
            <h1 className="page-title">Circulation &amp; Facility Desk</h1>
            <p className="page-subtitle">
              Approve borrow requests, record returns with automatic overdue fines, and manage room bookings.
            </p>
          </div>
        </div>

        <div className="admin-tabs" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'requests'}
            className={`admin-tab-btn ${activeTab === 'requests' ? 'active' : ''}`}
            onClick={() => setActiveTab('requests')}
          >
            Borrow Requests ({requests.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'bookings'}
            className={`admin-tab-btn ${activeTab === 'bookings' ? 'active' : ''}`}
            onClick={() => setActiveTab('bookings')}
          >
            Space Bookings ({bookings.length})
          </button>
        </div>
      </div>

      {actionMessage && (
        <div className="borrow-success-banner" role="status" aria-live="polite">
          {actionMessage}
        </div>
      )}

      {error && (
        <div className="auth-error-banner" role="alert">
          {error}
        </div>
      )}

      {loading ? (
        <div className="admin-table-card">
          <div className="skeleton-line skeleton-title skeleton-pulse" style={{ width: '35%', marginBottom: '1rem' }} />
          <div className="skeleton-line skeleton-meta skeleton-pulse" style={{ width: '100%', height: '42px', marginBottom: '0.5rem' }} />
          <div className="skeleton-line skeleton-meta skeleton-pulse" style={{ width: '100%', height: '42px', marginBottom: '0.5rem' }} />
          <div className="skeleton-line skeleton-meta skeleton-pulse" style={{ width: '100%', height: '42px' }} />
        </div>
      ) : activeTab === 'requests' ? (
        <div className="admin-table-card">
          <h2 className="admin-card-title">Borrow Requests &amp; Overdue Tracking</h2>
          {requests.length === 0 ? (
            <div className="no-reviews-box">No borrow requests found.</div>
          ) : (
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Patron</th>
                    <th>Volume</th>
                    <th>Status</th>
                    <th>Due Date</th>
                    <th>Return Date</th>
                    <th>Fine</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((req) => (
                    <tr key={req.id}>
                      <td>
                        <strong>{req.user?.name || 'Patron'}</strong>
                        <div className="text-subtle text-sm">{req.user?.email}</div>
                      </td>
                      <td>
                        {req.book?.title || req.bookId}
                        <div className="text-subtle text-sm mono">ISBN {req.book?.isbn}</div>
                      </td>
                      <td>
                        <span className={`status-badge badge-${req.status?.toLowerCase()}`}>
                          {req.status}
                        </span>
                      </td>
                      <td>
                        {req.dueDate ? new Date(req.dueDate).toLocaleDateString() : 'N/A'}
                      </td>
                      <td>
                        {req.returnDate ? new Date(req.returnDate).toLocaleDateString() : '—'}
                      </td>
                      <td>
                        <strong className={req.fineAmount > 0 ? 'text-danger' : ''}>
                          ${(req.fineAmount ?? 0).toFixed(2)}
                        </strong>
                      </td>
                      <td>
                        <div className="table-action-btns">
                          {req.status === 'PENDING' && (
                            <>
                              <button
                                type="button"
                                className="btn-table-action btn-approve"
                                onClick={() => handleUpdateBorrowStatus(req.id, 'APPROVED')}
                              >
                                Approve
                              </button>
                              <button
                                type="button"
                                className="btn-table-action btn-reject"
                                onClick={() => handleUpdateBorrowStatus(req.id, 'REJECTED')}
                              >
                                Reject
                              </button>
                            </>
                          )}
                          {req.status === 'APPROVED' && (
                            <button
                              type="button"
                              className="btn-table-action btn-borrow"
                              onClick={() => handleUpdateBorrowStatus(req.id, 'BORROWED')}
                            >
                              Check Out
                            </button>
                          )}
                          {req.status === 'BORROWED' && (
                            <button
                              type="button"
                              className="btn-table-action btn-return"
                              onClick={() => handleUpdateBorrowStatus(req.id, 'RETURNED')}
                            >
                              Mark Returned
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      ) : (
        <div className="admin-table-card">
          <h2 className="admin-card-title">Study Space Bookings</h2>
          {bookings.length === 0 ? (
            <div className="no-reviews-box">No space bookings recorded.</div>
          ) : (
            <div className="table-responsive">
              <table className="admin-table">
                <thead>
                  <tr>
                    <th>Space</th>
                    <th>Patron</th>
                    <th>Window</th>
                    <th>Purpose</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {bookings.map((b) => (
                    <tr key={b.id}>
                      <td>
                        <strong>{b.space?.name || b.spaceId}</strong>
                      </td>
                      <td>
                        <strong>{b.user?.name || 'Patron'}</strong>
                        <div className="text-subtle text-sm">{b.user?.email}</div>
                      </td>
                      <td>
                        <div>{new Date(b.startTime).toLocaleDateString()}</div>
                        <div className="text-sm text-subtle">
                          {new Date(b.startTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} –{' '}
                          {new Date(b.endTime).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>
                      <td>{b.purpose || '—'}</td>
                      <td>
                        <span className={`status-badge badge-${b.status?.toLowerCase()}`}>
                          {b.status}
                        </span>
                      </td>
                      <td>
                        <div className="table-action-btns">
                          {b.status === 'CONFIRMED' && (
                            <>
                              <button
                                type="button"
                                className="btn-table-action btn-return"
                                onClick={() => handleUpdateBookingStatus(b.id, 'COMPLETED')}
                              >
                                Complete
                              </button>
                              <button
                                type="button"
                                className="btn-table-action btn-reject"
                                onClick={() => handleUpdateBookingStatus(b.id, 'CANCELLED')}
                              >
                                Cancel
                              </button>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default AdminDashboardPage;
