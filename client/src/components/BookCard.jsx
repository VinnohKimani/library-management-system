import { Link } from 'react-router-dom';
import { useReadingList } from '../context/ReadingListContext';
import { useToast } from '../context/ToastContext';
import BookCover from './BookCover';
import { ArrowRightIcon, BookmarkIcon, StarIcon } from './Icons';

function BookCard({ book }) {
  if (!book) return null;

  const { isInReadingList, addBook, removeBook } = useReadingList();
  const toast = useToast();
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
      toast.info(`Removed "${book.title}" from your reading list.`);
    } else {
      addBook(book);
      toast.success(`Saved "${book.title}" to your reading list.`);
    }
  };

  return (
    <article className="book-card" data-testid={`book-card-${book.id}`}>
      <Link to={`/books/${book.id}`} className="book-card-cover-link" aria-label={`View ${book.title}`}>
        <BookCover book={book} size="card" />
        <span
          className={`card-availability-tag ${isAvailable ? 'is-available' : 'is-unavailable'}`}
          title={`${book.availableCopies} available out of ${book.totalCopies}`}
        >
          <span className="availability-dot" aria-hidden="true" />
          {isAvailable ? `${book.availableCopies} available` : 'Checked out'}
        </span>
      </Link>

      <div className="book-card-content">
        <div className="book-card-top-meta">
          <span className="genre-tag">{genreName}</span>
          {averageRating && (
            <div
              className="book-card-rating"
              aria-label={`Rated ${averageRating} out of 5 from ${reviewCount} reviews`}
            >
              <StarIcon size={13} filled className="rating-star-icon" />
              <span className="rating-score">{averageRating}</span>
              <span className="rating-count">({reviewCount})</span>
            </div>
          )}
        </div>

        <h3 className="book-title" title={book.title}>
          <Link to={`/books/${book.id}`}>{book.title}</Link>
        </h3>
        <p className="book-author">{book.author}</p>

        <div className="book-meta">
          <span className="book-isbn">ISBN {book.isbn}</span>
          <span className="book-copies">
            {book.availableCopies} of {book.totalCopies} copies
          </span>
        </div>
      </div>

      <div className="book-card-actions">
        <button
          type="button"
          className={`btn-reading-list-toggle ${inList ? 'btn-in-list' : ''}`}
          onClick={handleToggleReadingList}
          aria-pressed={inList}
          aria-label={inList ? `Remove ${book.title} from reading list` : `Add ${book.title} to reading list`}
        >
          <BookmarkIcon size={15} filled={inList} />
          <span>{inList ? 'Saved' : 'Save to list'}</span>
        </button>

        <Link
          to={`/books/${book.id}`}
          className="btn-view-details"
          aria-label={`View details for ${book.title}`}
        >
          <span>Details</span>
          <ArrowRightIcon size={15} />
        </Link>
      </div>
    </article>
  );
}

export default BookCard;
