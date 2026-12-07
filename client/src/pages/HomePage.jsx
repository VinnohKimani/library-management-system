import { useState, useEffect } from 'react';
import SearchBar from '../components/SearchBar';
import BookGrid from '../components/BookGrid';

function HomePage() {
  const [search, setSearch] = useState('');
  const [genreId, setGenreId] = useState('');
  const [sortBy, setSortBy] = useState('default');
  const [genres, setGenres] = useState([]);

  useEffect(() => {
    const fetchGenres = async () => {
      try {
        const rawApiUrl = import.meta.env.VITE_API_URL || 'http://localhost:3000';
        const baseUrl = rawApiUrl.replace(/\/+$/, '');
        const response = await fetch(`${baseUrl}/genres`);
        if (response.ok) {
          const data = await response.json();
          setGenres(Array.isArray(data) ? data : []);
        }
      } catch (err) {
        console.warn('Could not load genres for filter:', err);
      }
    };

    fetchGenres();
  }, []);

  const handleResetFilters = () => {
    setSearch('');
    setGenreId('');
    setSortBy('default');
  };

  const hasActiveFilters = Boolean(search || genreId || sortBy !== 'default');

  return (
    <div className="home-page">
      <section className="hero-banner">
        <div className="hero-eyebrow">Community Lending Archive</div>
        <h1 className="hero-title">Browse the Collection</h1>
        <p className="hero-description">
          Search volumes by title or author, check real-time shelf availability, and save titles to your borrowing list.
        </p>
      </section>

      <section className="filter-controls-section" aria-label="Catalog Filters">
        <div className="search-and-sort-row">
          <div className="search-bar-wrapper">
            <SearchBar onSearch={setSearch} placeholder="Search by title or author..." />
          </div>

          <div className="sort-control-wrapper">
            <label htmlFor="sort-select" className="control-label">
              Sort
            </label>
            <select
              id="sort-select"
              className="select-control sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              aria-label="Sort books"
            >
              <option value="default">Recently Added</option>
              <option value="title-asc">Title (A – Z)</option>
              <option value="title-desc">Title (Z – A)</option>
              <option value="author-asc">Author (A – Z)</option>
              <option value="author-desc">Author (Z – A)</option>
              <option value="available-desc">Most Available</option>
            </select>
          </div>
        </div>

        <div className="genre-filter-row">
          <div className="genre-filter-label-group">
            <label htmlFor="genre-select" className="control-label">
              Collection
            </label>
            {hasActiveFilters && (
              <button
                type="button"
                className="btn-clear-filters"
                onClick={handleResetFilters}
              >
                Reset filters
              </button>
            )}
          </div>

          <div className="genre-select-container">
            <select
              id="genre-select"
              className="select-control genre-select"
              value={genreId}
              onChange={(e) => setGenreId(e.target.value)}
              aria-label="Filter by genre"
            >
              <option value="">All Collections</option>
              {genres.map((g) => (
                <option key={g.id} value={g.id}>
                  {g.name}
                </option>
              ))}
            </select>
          </div>

          <div className="genre-chips-group" role="group" aria-label="Filter by genre">
            <button
              type="button"
              className={`genre-chip ${genreId === '' ? 'active' : ''}`}
              onClick={() => setGenreId('')}
            >
              All
            </button>
            {genres.map((g) => (
              <button
                key={g.id}
                type="button"
                className={`genre-chip ${genreId === g.id ? 'active' : ''}`}
                onClick={() => setGenreId(g.id)}
              >
                {g.name}
              </button>
            ))}
          </div>
        </div>
      </section>

      <section className="catalog-content-section" aria-label="Book Catalog">
        <BookGrid genreId={genreId} search={search} sortBy={sortBy} />
      </section>
    </div>
  );
}

export default HomePage;
