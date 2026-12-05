import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';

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

function BookDetail() {
  const { id } = useParams();
  const [book, setBook] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Review form state
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submittingReview, setSubmittingReview] = useState(false);
  const [reviewError, setReviewError] = useState(null);
  const [reviewSuccess, setReviewSuccess] = useState(null);

  const { isInReadingList, addBook, removeBook } = useReadingList();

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
    setReviewSuccess(null);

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
      setReviewSuccess('Thank you! Your review has been published.');
    } catch (err) {
      setReviewError(err.message || 'Failed to submit review.');
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleDeleteReview = async (reviewId) => {
    if (!token) return;
    setReviewError(null);
    setReviewSuccess(null);

    try {
      const response = await fetch(`${baseUrl}/reviews/${reviewId}`, {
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
        reviews: (prev.reviews || []).filter((r) => r.id !== reviewId),
      }));
      setReviewSuccess('Review removed.');
    } catch (err) {
      setReviewError(err.message || 'Failed to delete review.');
    }
  };

  // Loading state with Skeleton UI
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

  // Error state
  if (error || !book) {
    return (
      <div className="book-detail-page">
        <div className="state-container error-state" role="alert">
          <div className="state-icon" aria-hidden="true">⚠️</div>
          <h2 className="state-title">Book Not Found</h2>
          <p className="state-message">{error || 'Unable to retrieve this book record.'}</p>
          <div className="detail-error-actions">
            <button type="button" className="btn-retry" onClick={fetchBook}>
              Retry
            </button>
            <Link to="/" className="btn-back-home">
              ← Back to Catalog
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
    : 'Not specified';

  const handleToggleReadingList = () => {
    if (inList) {
      removeBook(book.id);
    } else {
      addBook(book);
    }
  };

  return (
    <div className="book-detail-page" data-testid="book-detail-page">
      <div className="detail-navigation">
        <Link to="/" className="btn-back-link">
          ← Back to Catalog
        </Link>
      </div>

      <article className="book-detail-card">
        <div className="detail-header-section">
          <div className="detail-cover-container">
            <div className="detail-cover-large">
              <span className="cover-icon-large" aria-hidden="true">📚</span>
            </div>
          </div>

          <div className="detail-main-info">
            <div className="detail-badges">
              <span
                className={`status-badge ${isAvailable ? 'badge-available' : 'badge-unavailable'}`}
              >
                {isAvailable ? `${book.availableCopies} Copies Available` : 'Currently Unavailable'}
              </span>
              {book.genre?.name && (
                <span className="genre-badge">{book.genre.name}</span>
              )}
              {averageRating && (
                <span className="rating-summary-pill" aria-label={`Average rating ${averageRating} out of 5`}>
                  ★ {averageRating} ({reviewCount} {reviewCount === 1 ? 'review' : 'reviews'})
                </span>
              )}
            </div>

            <h1 className="detail-title">{book.title}</h1>
            <p className="detail-author">Written by <strong>{book.author}</strong></p>

            {book.genre?.description && (
              <p className="detail-genre-description">
                <em>{book.genre.description}</em>
              </p>
            )}

            <div className="detail-specifications-grid">
              <div className="spec-card">
                <span className="spec-label">ISBN</span>
                <span className="spec-value mono">{book.isbn}</span>
              </div>

              <div className="spec-card">
                <span className="spec-label">Available Copies</span>
                <span className="spec-value highlight">{book.availableCopies}</span>
              </div>

              <div className="spec-card">
                <span className="spec-label">Total Inventory</span>
                <span className="spec-value">{book.totalCopies} copies</span>
              </div>

              <div className="spec-card">
                <span className="spec-label">Published Date</span>
                <span className="spec-value">{publishedDate}</span>
              </div>

              {book.id && (
                <div className="spec-card">
                  <span className="spec-label">Catalog ID</span>
                  <span className="spec-value mono text-sm">{book.id}</span>
                </div>
              )}
            </div>

            <div className="detail-actions-bar">
              <button
                type="button"
                className={`btn-detail-reading-list ${inList ? 'btn-in-list' : ''}`}
                onClick={handleToggleReadingList}
              >
                {inList ? '✓ Saved in Reading List' : '+ Add to Reading List'}
              </button>
            </div>
          </div>
        </div>

        {/* Reviews & Star Ratings Section */}
        <section className="detail-reviews-section" aria-label="Book Reviews">
          <div className="reviews-section-header">
            <h2 className="reviews-section-title">
              Patron Reviews {reviewCount > 0 ? `(${reviewCount})` : ''}
            </h2>
            {averageRating && (
              <div className="reviews-average-display">
                <span className="review-rating-stars" aria-hidden="true">
                  {'★'.repeat(Math.round(Number(averageRating)))}
                  {'☆'.repeat(Math.max(0, 5 - Math.round(Number(averageRating))))}
                </span>
                <strong>{averageRating} / 5.0</strong>
              </div>
            )}
          </div>

          {reviewSuccess && (
            <div className="borrow-success-banner" role="status">
              {reviewSuccess}
            </div>
          )}

          {reviewError && (
            <div className="auth-error-banner" role="alert">
              {reviewError}
            </div>
          )}

          {/* Review Composer */}
          {token ? (
            !userHasReviewed ? (
              <form className="review-form" onSubmit={handleReviewSubmit}>
                <h3 className="review-form-title">Write a Review</h3>
                <div className="star-picker-group" role="radiogroup" aria-label="Star rating">
                  <span className="form-label">Your Rating:</span>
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
                        ★
                      </button>
                    ))}
                    <span className="star-value-label">{rating} / 5</span>
                  </div>
                </div>

                <div className="form-group">
                  <label htmlFor="review-comment" className="form-label">
                    Your Review (Optional)
                  </label>
                  <textarea
                    id="review-comment"
                    className="form-input review-textarea"
                    rows={3}
                    maxLength={1000}
                    placeholder="Share your thoughts about this book with other patrons..."
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                  />
                </div>

                <button
                  type="submit"
                  className="btn-submit-review"
                  disabled={submittingReview}
                >
                  {submittingReview ? 'Publishing Review...' : 'Submit Review'}
                </button>
              </form>
            ) : (
              <p className="already-reviewed-note">
                You have already reviewed this title. You can remove your review below if you wish to post a new one.
              </p>
            )
          ) : (
            <div className="review-signin-prompt">
              <p>
                Have you read this book?{' '}
                <Link to="/login" className="auth-link">
                  Sign in
                </Link>{' '}
                to leave a rating and review.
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
                        {'★'.repeat(review.rating || 5)}{'☆'.repeat(Math.max(0, 5 - (review.rating || 5)))}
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
                            onClick={() => handleDeleteReview(review.id)}
                            aria-label="Delete review"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    </div>
                    {review.comment && (
                      <p className="review-comment">&ldquo;{review.comment}&rdquo;</p>
                    )}
                    {review.user?.name && (
                      <span className="review-author">— {review.user.name}</span>
                    )}
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="no-reviews-box">
              <p>No patron reviews yet for this title. Be the first to share a rating!</p>
            </div>
          )}
        </section>
      </article>
    </div>
  );
}

export default BookDetail;
