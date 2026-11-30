import { createContext, useContext, useReducer, useEffect } from 'react';

export const ReadingListContext = createContext();

export const ADD_BOOK = 'ADD_BOOK';
export const REMOVE_BOOK = 'REMOVE_BOOK';
export const CLEAR_LIST = 'CLEAR_LIST';
export const MERGE_LIST = 'MERGE_LIST';

const STORAGE_KEY = 'readingList';

export function readingListReducer(state, action) {
  switch (action.type) {
    case ADD_BOOK: {
      const bookToAdd = action.payload || action.book;
      if (!bookToAdd || !bookToAdd.id) return state;
      const exists = state.some((item) => item.id === bookToAdd.id);
      if (exists) {
        return state;
      }
      return [...state, bookToAdd];
    }

    case REMOVE_BOOK: {
      // payload can be book object, id string/number, or bookId property
      const target = action.payload !== undefined ? action.payload : (action.bookId || action.id || action.book);
      const idToRemove = target && typeof target === 'object' ? target.id : target;
      return state.filter((item) => item.id !== idToRemove);
    }

    case CLEAR_LIST: {
      return [];
    }

    case MERGE_LIST: {
      const incomingList = Array.isArray(action.payload)
        ? action.payload
        : (Array.isArray(action.books) ? action.books : []);
      const existingIds = new Set(state.map((item) => item.id));
      const newItems = incomingList.filter((item) => item && item.id && !existingIds.has(item.id));
      return [...state, ...newItems];
    }

    default:
      return state;
  }
}

function getInitialState() {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (error) {
    console.warn('Failed to parse reading list from localStorage:', error);
  }
  return [];
}

export function ReadingListProvider({ children }) {
  const [readingList, dispatch] = useReducer(readingListReducer, [], getInitialState);

  // Sync to localStorage on every state update
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(readingList));
    } catch (error) {
      console.error('Failed to persist reading list to localStorage:', error);
    }
  }, [readingList]);

  const addBook = (book) => {
    dispatch({ type: ADD_BOOK, payload: book });
  };

  const removeBook = (bookOrId) => {
    dispatch({ type: REMOVE_BOOK, payload: bookOrId });
  };

  const clearList = () => {
    dispatch({ type: CLEAR_LIST });
  };

  const mergeList = (books) => {
    dispatch({ type: MERGE_LIST, payload: books });
  };

  const isInReadingList = (bookId) => {
    return readingList.some((item) => item.id === bookId);
  };

  const value = {
    readingList,
    count: readingList.length,
    dispatch,
    addBook,
    removeBook,
    clearList,
    mergeList,
    isInReadingList,
  };

  return (
    <ReadingListContext.Provider value={value}>
      {children}
    </ReadingListContext.Provider>
  );
}

export function useReadingList() {
  const context = useContext(ReadingListContext);
  if (!context) {
    throw new Error('useReadingList must be used within a ReadingListProvider');
  }
  return context;
}

export default ReadingListContext;
