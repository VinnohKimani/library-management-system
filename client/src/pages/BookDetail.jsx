import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';
import { useToast } from '../context/ToastContext';
import BookCover from '../components/BookCover';
import ConfirmModal from '../components/ConfirmModal';
import { AlertCircleIcon, ArrowLeftIcon, BookmarkIcon, StarIcon, TrashIcon } from '../components/Icons';

function BookDetailSkeleton() {
  return (
    <div className="book-detail-skeleton">
      <div className="skeleton-back-btn skeleton-pulse" />
      <div className="detail-card skeleton-card">
        <div className="detail-cover-skeleton skeleton-pulse" />
        <div className="detail-info-skeleton">
          <div className="skeleton-line skeleton-title skeleton-pulse" />
          <div className="skeleton-line skeleton-author skeleton-pulse" />
          <div className="skeleton-line skeleton-meta skeleton-pulse" style={{ width: '60%' }} />
          <div className="skeleton-line skeleton-meta skeleton-pulse" style={{ width: '80%' }} />
          <div className="skeleton-line skeleton-meta skeleton-pulse" style={{ width: '40%' }} />
        </div>
      </div>
    </div>
  );
}

function StarRatingRow({ value, size = 14 }) {
  const rounded = Math.round(Number(value) || 0);
  return (
    <span className="star-row-inline" aria-hidden="true">
      {[1, 2, 3, 4, 5].map((n) => (
        <StarIcon
          key={n}
          size={size}
          filled={n <= rounded}
          className={n <= rounded ? 'star-filled' : 'star-empty'}
        />
      ))}
    </span>
  );
}

function BookDetail() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState(null);
  const [reviewToDelete, setReviewToDelete] = useState(null);

  const { isInReadingList, addBook, removeBook } = useReadingList();
  const toast = useToast();

  const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
  const baseUrl = rawApiUrl.replace(/\/+$/, '');
  const token = localStorage.getItem('token') || localStorage.getItem('access_token');

  let currentUser = null;
  try {
    const rawUser = localStorage.getItem('user');
    if (rawUser) currentUser = JSON.parse(rawUser);
  } catch (e) {
    // ignore invalid JSON
  }

  const fetchBook = async () => {
    if (!id) return;
    setLoading(true);
    setError(null);

    try {
      const response = await fetch(`${baseUrl}/books/${id}`);

      if (response.status === 404) {
        throw new Error('This book could not be found in the catalog.');
      }

      if (!response.ok) {
        throw new Error(`Failed to load book details (${response.status} ${response.statusText})`);
      }

      const data = await response.json();
      setBook(data);
    } catch (err) {
      console.error('Error fetching book detail:', err);
      setError(err.message || 'An error occurred while loading the book details.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBook();
  }, [id]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    if (!token || !book) return;

    setSubmittingReview(true);
    setReviewError(null);

    try {
      const response = await fetch(`${baseUrl}/books/${book.id}/reviews`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          rating: Number(rating),
          comment: comment.trim() || undefined,
        }),
      });

      const data = await response.json().catch(() => ({}));

      if (!response.ok) {
        throw new Error(data.message || `Could not submit review (${response.status})`);
      }

      setBook((prev) => ({
        ...prev,
        reviews: [data, ...(prev.reviews || [])],
      }));
      setComment('');
      setRating(5);
      toast.success('Your review has been published.');
    } catch (err) {
      const msg = err.message || 'Failed to submit review.';
      setReviewError(msg);
      toast.error(msg);
    } finally {
      setSubmittingReview(false);
    }
  };

  const confirmDeleteReview = async () => {
    if (!token || !reviewToDelete) return;
    const targetId = reviewToDelete;
    setReviewToDelete(null);
    setReviewError(null);

    try {
      const response = await fetch(`${baseUrl}/reviews/${targetId}`, {
        method: 'DELETE',
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.message || 'Could not delete review.');
      }

      setBook((prev) => ({
        ...prev,
        reviews: (prev.reviews || []).filter((r) => r.id !== targetId),
      }));
      toast.info('Review deleted.');
    } catch (err) {
      const msg = err.message || 'Failed to delete review.';
      setReviewError(msg);
      toast.error(msg);
    }
  };

  if (loading) {
    return (
      <div className="book-detail-page">
        <div className="loading-announcement sr-only" role="status">
          Loading book details...
        </div>
        <BookDetailSkeleton />
      </div>
    );
  }

  if (error || !book) {
    return (
      <div className="book-detail-page">
        <div className="state-container error-state" role="alert">
          <div className="state-icon-box is-danger" aria-hidden="true">
            <AlertCircleIcon size={24} />
          </div>
          <h2 className="state-title">Volume not found</h2>
          <p className="state-message">{error || 'Unable to retrieve this book record.'}</p>
          <div className="detail-error-actions">
            <button type="button" className="btn-retry" onClick={fetchBook}>
              Retry
            </button>
            <Link to="/" className="btn-back-home">
              <ArrowLeftIcon size={15} />
              <span>Back to catalog</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const inList = isInReadingList(book.id);
  const isAvailable = (book.availableCopies ?? 0) > 0;
  const reviews = Array.isArray(book.reviews) ? book.reviews : [];
  const reviewCount = reviews.length;
  const averageRating =
    reviewCount > 0
      ? (reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviewCount).toFixed(1)
      : null;

  const userHasReviewed = Boolean(
    currentUser && reviews.some((r) => r.userId === currentUser.id || r.user?.id === currentUser.id),
  );

  const publishedDate = book.publishedAt
    ? new Date(book.publishedAt).toLocaleDateString(undefined, {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      })
    : 'Not recorded';

  const handleToggleReadingList = () => {
    if (inList) {
      removeBook(book.id);
      toast.info(`Removed "${book.title}" from your reading list.`);
    } else {
      addBook(book);
      toast.success(`Saved "${book.title}" to your reading list.`);
    }
  };

  return (
    <div className="book-detail-page" data-testid="book-detail-page">
      <ConfirmModal
        isOpen={Boolean(reviewToDelete)}
        title="Delete review?"
        message="This will permanently remove this review from the volume page."
        confirmLabel="Delete review"
        variant="danger"
        onConfirm={confirmDeleteReview}
        onCancel={() => setReviewToDelete(null)}
      />

      <div className="detail-navigation">
        <Link to="/" className="btn-back-link">
          <ArrowLeftIcon size={15} />
          <span>Back to catalog</span>
        </Link>
      </div>

      <article className="book-detail-card">
        <div className="detail-header-section">
          <div className="detail-cover-container">
            <BookCover book={book} size="detail" />
          </div>

          <div className="detail-main-info">
            <div className="detail-badges">
              <span
                className={`status-badge ${isAvailable ? 'badge-available' : 'badge-unavailable'}`}
              >
                {isAvailable ? `${book.availableCopies} copies available` : 'Currently checked out'}
              </span>
              {book.genre?.name && (
                <span className="genre-tag">{book.genre.name}</span>
              )}
              {averageRating && (
                <span className="rating-summary-pill" aria-label={`Average rating ${averageRating} out of 5`}>
                  <StarIcon size={13} filled />
                  <span>{averageRating} ({reviewCount} {reviewCount === 1 ? 'review' : 'reviews'})</span>
                </span>
              )}
            </div>

            <h1 className="detail-title">{book.title}</h1>
            <p className="detail-author">by <strong>{book.author}</strong></p>

            {book.genre?.description && (
              <p className="detail-genre-description">
                {book.genre.description}
              </p>
            )}

            <div className="detail-specifications-grid">
              <div className="spec-card">
                <span className="spec-label">ISBN</span>
                <span className="spec-value mono">{book.isbn}</span>
              </div>

              <div className="spec-card">
                <span className="spec-label">Available</span>
                <span className="spec-value highlight">{book.availableCopies} copies</span>
              </div>

              <div className="spec-card">
                <span className="spec-label">Total Holdings</span>
                <span className="spec-value">{book.totalCopies} copies</span>
              </div>

              <div className="spec-card">
                <span className="spec-label">Published</span>
                <span className="spec-value">{publishedDate}</span>
              </div>
            </div>

            <div className="detail-actions-bar">
              <button
                type="button"
                className={`btn-detail-reading-list ${inList ? 'btn-in-list' : ''}`}
                onClick={handleToggleReadingList}
                aria-pressed={inList}
              >
                <BookmarkIcon size={16} filled={inList} />
                <span>{inList ? 'Saved in reading list' : 'Save to reading list'}</span>
              </button>
            </div>
          </div>
        </div>

        <section className="detail-reviews-section" aria-label="Book Reviews">
          <div className="reviews-section-header">
            <h2 className="reviews-section-title">
              Reader Reviews {reviewCount > 0 ? `(${reviewCount})` : ''}
            </h2>
            {averageRating && (
              <div className="reviews-average-display">
                <StarRatingRow value={averageRating} size={16} />
                <strong>{averageRating} / 5.0</strong>
              </div>
            )}
          </div>

          {reviewError && (
            <div className="auth-error-banner" role="alert">
              {reviewError}
            </div>
          )}

          {token ? (
            !userHasReviewed ? (
              <form className="review-form" onSubmit={handleReviewSubmit}>
                <h3 className="review-form-title">Leave a review</h3>
                <div className="star-picker-group" role="radiogroup" aria-label="Star rating">
                  <span className="form-label">Rating</span>
                  <div className="star-buttons">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        className={`star-btn ${star <= (hoverRating || rating) ? 'active' : ''}`}
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoverRating(star)}
                        onMouseLeave={() => setHoverRating(0)}
                        aria-label={`Rate ${star} out of 5 stars`}
                        aria-checked={rating === star}
                        role="radio"
                      >
                        <StarIcon size={20} filled={star <= (hoverRating || rating)} />
                      </button>
                    ))}
                    <span className="star-value-label">{rating} / 5</span>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="review-comment" className="form-label">
                    Review (optional)
                  </label>
                  <textarea
                    id="review-comment"
                    className="form-input review-textarea"
                    rows={3}
                    maxLength={1000}
                    placeholder="Share notes on readability, pacing, or usefulness for fellow readers..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  className="btn-submit-review"
                  disabled={submittingReview}
                >
                  {submittingReview ? 'Publishing...' : 'Publish review'}
                </button>
              </form>
            ) : (
              <p className="already-reviewed-note">
                You have already reviewed this volume. Remove your existing review below if you wish to post an updated one.
              </p>
            )
          ) : (
            <div className="review-signin-prompt">
              <p>
                Read this volume?{' '}
                <Link to="/login" className="auth-link">
                  Sign in
                </Link>{' '}
                to rate and review it.
              </p>
            </div>
          )}

          {reviews.length > 0 ? (
            <div className="reviews-list">
              {reviews.map((review) => {
                const canDelete = Boolean(
                  currentUser &&
                    (currentUser.id === review.userId ||
                      currentUser.id === review.user?.id ||
                      currentUser.role === 'LIBRARIAN'),
                );

                return (
                  <div key={review.id} className="review-item">
                    <div className="review-header">
                      <div className="review-rating" aria-label={`Rating: ${review.rating} out of 5 stars`}>
                        <StarRatingRow value={review.rating || 5} size={15} />
                      </div>
                      <div className="review-header-right">
                        {review.createdAt && (
                          <span className="review-date">
                            {new Date(review.createdAt).toLocaleDateString()}
                          </span>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            className="btn-delete-review"
                            onClick={() => setReviewToDelete(review.id)}
                            aria-label="Delete review"
                          >
                            <TrashIcon size={13} />
                            <span>Remove</span>
                          </button>
                        )}
                      </div>
                    </div>
                    {review.comment && (
                      <p className="review-comment">&ldquo;{review.comment}&rdquo;</p>
                    )}
                    {review.user?.name && (
                      <span className="review-author">{review.user.name}</span>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="no-reviews-box">
              <p>No reviews yet for this volume. Be the first to contribute.</p>
            </div>
          )}
        </section>
      </article>
    </div>
  );
}

export default BookDetail;
