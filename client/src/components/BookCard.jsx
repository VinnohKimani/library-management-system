import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';

function BookCard({ book }) {
  if (!book) return null;

  const { isInReadingList, addBook, removeBook } = useReadingList();
  const inList = isInReadingList(book.id);

  const isAvailable = (book.availableCopies ?? 0) > 0;
  const genreName = book.genre?.name || 'General';
  const reviews = Array.isArray(book.reviews) ? book.reviews : [];
  const reviewCount = reviews.length;
  const averageRating =
    reviewCount > 0
      ? (reviews.reduce((sum, r) => sum + (r.rating || 0), 0) / reviewCount).toFixed(1)
      : null;

  const handleToggleReadingList = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (inList) {
      removeBook(book.id);
    } else {
      addBook(book);
    }
  };

  return (
    <article className="book-card" data-testid={`book-card-${book.id}`}>
      <div className="book-card-header">
        <div className="book-cover-art">
          <span className="book-cover-icon" aria-hidden="true">📖</span>
        </div>
        <div className="book-badges">
          <span
            className={`status-badge ${isAvailable ? 'badge-available' : 'badge-unavailable'}`}
            title={`${book.availableCopies} available out of ${book.totalCopies}`}
          >
            {isAvailable ? `${book.availableCopies} Available` : 'Unavailable'}
          </span>
          <span className="genre-badge">{genreName}</span>
        </div>
      </div>

      <div className="book-card-content">
        <h3 className="book-title" title={book.title}>
          <Link to={`/books/${book.id}`}>{book.title}</Link>
        </h3>
        <p className="book-author">by {book.author}</p>

        {averageRating && (
          <div className="book-card-rating" aria-label={`Rated ${averageRating} out of 5 from ${reviewCount} reviews`}>
            <span className="rating-star-icon" aria-hidden="true">★</span>
            <span className="rating-score">{averageRating}</span>
            <span className="rating-count">({reviewCount})</span>
          </div>
        )}

        <div className="book-meta">
          <span className="book-isbn">
            <strong>ISBN:</strong> {book.isbn}
          </span>
          <span className="book-copies">
            {book.availableCopies} / {book.totalCopies} copies in library
          </span>
        </div>
      </div>

      <div className="book-card-actions">
        <button
          type="button"
          className={`btn-reading-list-toggle ${inList ? 'btn-in-list' : ''}`}
          onClick={handleToggleReadingList}
          aria-label={inList ? `Remove ${book.title} from reading list` : `Add ${book.title} to reading list`}
        >
          {inList ? '✓ In Reading List' : '+ Add to Reading List'}
        </button>

        <Link
          to={`/books/${book.id}`}
          className="btn-view-details"
          aria-label={`View details for ${book.title}`}
        >
          View Details <span aria-hidden="true">→</span>
        </Link>
      </div>
    </article>
  );
}

export default BookCard;
