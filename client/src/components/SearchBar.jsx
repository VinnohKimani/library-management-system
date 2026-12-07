import { useState, useEffect } from 'react';
import { SearchIcon, CloseIcon } from './Icons';

function SearchBar({ onSearch, placeholder = 'Search by title or author...' }) {
  const [searchTerm, setSearchTerm] = useState('');

  useEffect(() => {
    const timer = setTimeout(() => {
      if (onSearch) {
        onSearch(searchTerm);
      }
    }, 300);

    return () => {
      clearTimeout(timer);
    };
  }, [searchTerm, onSearch]);

  const handleClear = () => {
    setSearchTerm('');
  };

  return (
    <div className="search-bar-container">
      <div className="search-input-wrapper">
        <span className="search-icon" aria-hidden="true">
          <SearchIcon size={17} />
        </span>
        <input
          type="text"
          className="search-input"
          placeholder={placeholder}
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
          aria-label="Search books by title or author"
        />
        {searchTerm && (
          <button
            type="button"
            className="search-clear-btn"
            onClick={handleClear}
            aria-label="Clear search text"
            title="Clear search"
          >
            <CloseIcon size={15} />
          </button>
        )}
      </div>
    </div>
  );
}

export default SearchBar;
