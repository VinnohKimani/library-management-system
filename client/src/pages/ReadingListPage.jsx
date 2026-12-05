import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';

function ReadingListPage() {
  const { readingList, removeBook, clearList, count } = useReadingList();
  const [borrowSubmittedCount, setBorrowSubmittedCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [borrowError, setBorrowError] = useState(null);

  const token = localStorage.getItem('token') || localStorage.getItem('access_token');

  const handleRequestBorrow = async () => {
    if (!token || readingList.length === 0) return;
    setSubmitting(true);
    setBorrowError(null);
    setBorrowSubmittedCount(0);

    try {
      const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
      const baseUrl = rawApiUrl.replace(/\/+$/, '');

      let successCount = 0;
      const errors = [];

      for (const item of readingList) {
        const res = await fetch(`${baseUrl}/borrow-requests`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ bookId: item.id }),
        });

        if (!res.ok) {
          const data = await res.json().catch(() => ({}));
          errors.push(`${item.title}: ${data.message || `HTTP ${res.status}`}`);
        } else {
          successCount += 1;
        }
      }

      if (errors.length > 0 && successCount === 0) {
        throw new Error(errors.join('; '));
      }

      setBorrowSubmittedCount(successCount);
      if (errors.length > 0) {
        setBorrowError(`Some items could not be requested: ${errors.join('; ')}`);
      } else {
        clearList();
      }
    } catch (err) {
      console.error('Error submitting borrow request:', err);
      setBorrowError(err.message || 'Failed to submit borrow request. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="reading-list-page" data-testid="reading-list-page">
      <div className="reading-list-header">
        <div>
          <h1 className="page-title">My Reading List</h1>
          <p className="page-subtitle">
            Keep track of titles you plan to borrow and review branch availability.
          </p>
        </div>

        {count > 0 && (
          <div className="reading-list-actions">
            <button
              type="button"
              className="btn-clear-reading-list"
              onClick={clearList}
            >
              Clear Reading List
            </button>
          </div>
        )}
      </div>

      {borrowSubmittedCount > 0 && (
        <div className="borrow-success-banner" role="status">
          <strong>Borrow Request Submitted!</strong> The library staff has received your request for{' '}
          {borrowSubmittedCount} {borrowSubmittedCount === 1 ? 'book' : 'books'}. Please collect your items within 48 hours.
        </div>
      )}

      {borrowError && (
        <div className="auth-error-banner" role="alert">
          {borrowError}
        </div>
      )}

      {readingList.length === 0 ? (
        <div className="state-container empty-state">
          <div className="state-icon" aria-hidden="true">📖</div>
          <h2 className="state-title">Your Reading List is Empty</h2>
          <p className="state-message">
            Browse our catalog and tap &quot;Add to Reading List&quot; on any book card to save books for later.
          </p>
          <Link to="/" className="btn-back-home">
            Browse Catalog
          </Link>
        </div>
      ) : (
        <div className="reading-list-content">
          <div className="reading-list-items">
            {readingList.map((book) => (
              <div key={book.id} className="reading-list-item-card">
                <div className="item-cover-icon" aria-hidden="true">📚</div>
                <div className="item-info">
                  <h3 className="item-title">
                    <Link to={`/books/${book.id}`}>{book.title}</Link>
                  </h3>
                  <p className="item-author">by {book.author}</p>
                  <div className="item-meta">
                    <span className="item-isbn">ISBN: {book.isbn}</span>
                    {book.genre?.name && (
                      <span className="item-genre">{book.genre.name}</span>
                    )}
                    <span className={`status-badge ${(book.availableCopies ?? 0) > 0 ? 'badge-available' : 'badge-unavailable'}`}>
                      {(book.availableCopies ?? 0) > 0 ? `${book.availableCopies} in stock` : 'Waitlist'}
                    </span>
                  </div>
                </div>

                <div className="item-actions">
                  <Link to={`/books/${book.id}`} className="btn-view-item">
                    Details
                  </Link>
                  <button
                    type="button"
                    className="btn-remove-item"
                    onClick={() => removeBook(book.id)}
                    aria-label={`Remove ${book.title} from reading list`}
                  >
                    Remove
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="reading-list-summary-card">
            <h2 className="summary-title">Summary ({count} {count === 1 ? 'Book' : 'Books'})</h2>
            <p className="summary-description">
              Ready to check out these materials?
            </p>

            {token ? (
              <button
                type="button"
                className="btn-borrow-request"
                onClick={handleRequestBorrow}
                disabled={submitting}
              >
                {submitting ? 'Submitting Request...' : 'Submit Borrow Request'}
              </button>
            ) : (
              <div className="login-to-borrow-prompt">
                <p>Sign in to submit your borrowing request.</p>
                <Link to="/login" className="btn-login-prompt">
                  Sign In to Request
                </Link>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

export default ReadingListPage;
