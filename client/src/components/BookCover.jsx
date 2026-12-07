import { useState } from 'react';

const ISBN_COVER_OVERRIDES = {
  '9780307949486': '9780307454546',
};

const COVER_PALETTES = [
  { bg: '#1b4332', fg: '#f6f3ec', accent: '#d97706' },
  { bg: '#2b2d42', fg: '#f8f7f4', accent: '#e07a5f' },
  { bg: '#582f0e', fg: '#faf6ee', accent: '#dda15e' },
  { bg: '#283618', fg: '#fefae0', accent: '#bc6c25' },
  { bg: '#3d2645', fg: '#f9f5ff', accent: '#d97706' },
];

function getCoverSrc(book) {
  if (book?.coverUrl) return book.coverUrl;
  const cleanIsbn = (book?.isbn || '').replace(/[^0-9X]/gi, '');
  if (!cleanIsbn) return null;
  const resolvedIsbn = ISBN_COVER_OVERRIDES[cleanIsbn] || cleanIsbn;
  return `https://covers.openlibrary.org/b/isbn/${resolvedIsbn}-L.jpg?default=false`;
}

function getPalette(title = '') {
  const hash = title.split('').reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return COVER_PALETTES[hash % COVER_PALETTES.length];
}

function BookCover({ book, size = 'card' }) {
  const src = getCoverSrc(book);
  const [imgStatus, setImgStatus] = useState(src ? 'loading' : 'error');

  const palette = getPalette(book?.title);

  return (
    <div
      className={`book-cover-frame book-cover-${size}`}
      style={{ '--fallback-bg': palette.bg, '--fallback-fg': palette.fg, '--fallback-accent': palette.accent }}
    >
      {src && imgStatus !== 'error' && (
        <img
          src={src}
          alt={`Cover of ${book?.title || 'book'}`}
          className={`book-cover-img ${imgStatus === 'loaded' ? 'is-loaded' : ''}`}
          loading="lazy"
          onLoad={() => setImgStatus('loaded')}
          onError={() => setImgStatus('error')}
        />
      )}

      {imgStatus === 'loading' && <div className="book-cover-shimmer" aria-hidden="true" />}

      {imgStatus === 'error' && (
        <div className="book-cover-fallback" aria-hidden="true">
          <span className="fallback-genre">{book?.genre?.name || 'Catalog Edition'}</span>
          <span className="fallback-title">{book?.title}</span>
          <span className="fallback-rule" />
          <span className="fallback-author">{book?.author}</span>
        </div>
      )}

      <span className="book-spine-crease" aria-hidden="true" />
    </div>
  );
}

export default BookCover;
