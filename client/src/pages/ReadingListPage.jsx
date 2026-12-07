import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';
import { useToast } from '../context/ToastContext';
import BookCover from '../components/BookCover';
import ConfirmModal from '../components/ConfirmModal';
import { BookOpenIcon, TrashIcon } from '../components/Icons';

function ReadingListPage() {
  const { readingList, removeBook, clearList, count } = useReadingList();
  const toast = useToast();

  const [borrowSubmittedCount, setBorrowSubmittedCount] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [borrowError, setBorrowError] = useState(null);
  const [confirmClearModal, setConfirmClearModal] = useState(false);
  const [bookToRemove, setBookToRemove] = useState(null);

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
        const partialMsg = `Some items could not be requested: ${errors.join('; ')}`;
        setBorrowError(partialMsg);
        toast.error(partialMsg);
      } else {
        clearList();
        toast.success(`Submitted borrow request for ${successCount} ${successCount === 1 ? 'volume' : 'volumes'}.`);
      }
    } catch (err) {
      console.error('Error submitting borrow request:', err);
      const msg = err.message || 'Failed to submit borrow request. Please try again.';
      setBorrowError(msg);
      toast.error(msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleConfirmClear = () => {
    clearList();
    setConfirmClearModal(false);
    toast.info('Reading list cleared.');
  };

  const handleConfirmRemoveBook = () => {
    if (!bookToRemove) return;
    removeBook(bookToRemove.id);
    toast.info(`Removed "${bookToRemove.title}" from your reading list.`);
    setBookToRemove(null);
  };

  return (
    <div className="reading-list-page" data-testid="reading-list-page">
      <ConfirmModal
        isOpen={confirmClearModal}
        title="Clear reading list?"
        message={`This will remove all ${count} saved ${count === 1 ? 'volume' : 'volumes'} from your reading list.`}
        confirmLabel="Clear all"
        variant="danger"
        onConfirm={handleConfirmClear}
        onCancel={() => setConfirmClearModal(false)}
      />

      <ConfirmModal
        isOpen={Boolean(bookToRemove)}
        title="Remove volume from list?"
        message={bookToRemove ? `Remove "${bookToRemove.title}" from your reading list?` : ''}
        confirmLabel="Remove"
        variant="danger"
        onConfirm={handleConfirmRemoveBook}
        onCancel={() => setBookToRemove(null)}
      />

      <div className="reading-list-header">
        <div>
          <h1 className="page-title">Reading List</h1>
          <p className="page-subtitle">
            Review saved volumes and submit a single checkout request when ready.
          </p>
        </div>

        {count > 0 && (
          <div className="reading-list-actions">
            <button
              type="button"
              className="btn-clear-reading-list"
              onClick={() => setConfirmClearModal(true)}
            >
              Clear list
            </button>
          </div>
        )}
      </div>

      {borrowSubmittedCount > 0 && (
        <div className="borrow-success-banner" role="status" aria-live="polite">
          <strong>Borrow request submitted.</strong> Library staff received your request for{' '}
          {borrowSubmittedCount} {borrowSubmittedCount === 1 ? 'volume' : 'volumes'}. Please collect your items within 48 hours.
        </div>
      )}

      {borrowError && (
        <div className="auth-error-banner" role="alert">
          {borrowError}
        </div>
      )}

      {readingList.length === 0 ? (
        <div className="state-container empty-state">
          <div className="state-icon-box" aria-hidden="true">
            <BookOpenIcon size={24} />
          </div>
          <h2 className="state-title">Your reading list is empty</h2>
          <p className="state-message">
            Browse the catalog and select Save to list on any volume you plan to borrow.
          </p>
          <Link to="/" className="btn-back-home">
            Browse catalog
          </Link>
        </div>
      ) : (
        <div className="reading-list-content">
          <div className="reading-list-items">
            {readingList.map((book) => (
              <div key={book.id} className="reading-list-item-card">
                <BookCover book={book} size="thumb" />
                <div className="item-info">
                  <h3 className="item-title">
                    <Link to={`/books/${book.id}`}>{book.title}</Link>
                  </h3>
                  <p className="item-author">{book.author}</p>
                  <div className="item-meta">
                    <span className="item-isbn">ISBN {book.isbn}</span>
                    {book.genre?.name && (
                      <span className="item-genre">{book.genre.name}</span>
                    )}
                    <span className={`status-badge ${(book.availableCopies ?? 0) > 0 ? 'badge-available' : 'badge-unavailable'}`}>
                      {(book.availableCopies ?? 0) > 0 ? `${book.availableCopies} available` : 'Waitlist'}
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
                    onClick={() => setBookToRemove(book)}
                    aria-label={`Remove ${book.title} from reading list`}
                  >
                    <TrashIcon size={14} />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="reading-list-summary-card">
            <h2 className="summary-title">Checkout Summary ({count})</h2>
            <p className="summary-description">
              Standard lending period is 14 days from checkout.
            </p>

            {token ? (
              <button
                type="button"
                className="btn-borrow-request"
                onClick={handleRequestBorrow}
                disabled={submitting}
              >
                {submitting ? 'Submitting request...' : 'Submit borrow request'}
              </button>
            ) : (
              <div className="login-to-borrow-prompt">
                <p>Sign in with your patron account to submit your borrow request.</p>
                <Link to="/login" className="btn-login-prompt">
                  Sign in to request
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
