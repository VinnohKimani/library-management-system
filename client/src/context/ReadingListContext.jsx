import { createContext, useContext, useReducer, useEffect, useCallback } from 'react';

export const ReadingListContext = createContext();

export const ADD_BOOK = 'ADD_BOOK';
export const REMOVE_BOOK = 'REMOVE_BOOK';
export const CLEAR_LIST = 'CLEAR_LIST';
export const MERGE_LIST = 'MERGE_LIST';
export const SET_LIST = 'SET_LIST';

const GUEST_STORAGE_KEY = 'readingList';

function getCurrentUserId() {
  try {
    const token = localStorage.getItem('token') || localStorage.getItem('access_token');
    if (!token) return null;
    const rawUser = localStorage.getItem('user');
    if (!rawUser) return null;
    const parsed = JSON.parse(rawUser);
    return parsed?.id || null;
  } catch {
    return null;
  }
}

function getStorageKeyForUser(userId) {
  return userId ? `readingList_${userId}` : GUEST_STORAGE_KEY;
}

function readStoredList(key) {
  try {
    const saved = localStorage.getItem(key);
    if (saved) {
      const parsed = JSON.parse(saved);
      if (Array.isArray(parsed)) {
        return parsed;
      }
    }
  } catch (error) {
    console.warn(`Failed to parse reading list from ${key}:`, error);
  }
  return [];
}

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

    case SET_LIST: {
      return Array.isArray(action.payload) ? action.payload : [];
    }

    default:
      return state;
  }
}

function getInitialState() {
  const userId = getCurrentUserId();
  return readStoredList(getStorageKeyForUser(userId));
}

export function ReadingListProvider({ children }) {
  const [readingList, dispatch] = useReducer(readingListReducer, [], getInitialState);

  // Sync active reading list exclusively to the current user's isolated key (or guest key)
  useEffect(() => {
    try {
      const userId = getCurrentUserId();
      const key = getStorageKeyForUser(userId);
      localStorage.setItem(key, JSON.stringify(readingList));
    } catch (error) {
      console.error('Failed to persist reading list to localStorage:', error);
    }
  }, [readingList]);

  const addBook = useCallback((book) => {
    dispatch({ type: ADD_BOOK, payload: book });
  }, []);

  const removeBook = useCallback((bookOrId) => {
    dispatch({ type: REMOVE_BOOK, payload: bookOrId });
  }, []);

  const clearList = useCallback(() => {
    dispatch({ type: CLEAR_LIST });
  }, []);

  const mergeList = useCallback((books) => {
    dispatch({ type: MERGE_LIST, payload: books });
  }, []);

  /**
   * Called after login/register: isolates each user's reading list so one user
   * (e.g., an admin) never inherits a previously signed-in user's reading list,
   * while still merging true pre-login guest selections.
   */
  const syncForUser = useCallback((user) => {
    if (!user?.id) return;
    const userKey = getStorageKeyForUser(user.id);
    const savedUserList = readStoredList(userKey);
    const guestList = readStoredList(GUEST_STORAGE_KEY);

    const existingIds = new Set(savedUserList.map((item) => item.id));
    const merged = [
      ...savedUserList,
      ...guestList.filter((item) => item && item.id && !existingIds.has(item.id)),
    ];

    try {
      localStorage.setItem(userKey, JSON.stringify(merged));
      localStorage.removeItem(GUEST_STORAGE_KEY);
    } catch (error) {
      console.warn('Could not sync user reading list:', error);
    }

    dispatch({ type: SET_LIST, payload: merged });
  }, []);

  /**
   * Called on sign-out: clears the in-memory list and guest key without deleting
   * the signed-out user's saved per-user list (`readingList_<userId>`).
   */
  const resetForLogout = useCallback(() => {
    try {
      localStorage.removeItem(GUEST_STORAGE_KEY);
    } catch {
      // ignore
    }
    dispatch({ type: CLEAR_LIST });
  }, []);

  const isInReadingList = useCallback(
    (bookId) => readingList.some((item) => item.id === bookId),
    [readingList],
  );

  const value = {
    readingList,
    count: readingList.length,
    dispatch,
    addBook,
    removeBook,
    clearList,
    mergeList,
    syncForUser,
    resetForLogout,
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
