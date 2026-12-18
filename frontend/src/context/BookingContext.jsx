import { createContext, useCallback, useContext, useState } from 'react';
import { generateIdempotencyKey } from '../utils/formatters';

const BookingContext = createContext(null);
const HOLD_STORAGE_KEY = 'venuora_active_hold';

function readStoredHold() {
  try {
    const raw = sessionStorage.getItem(HOLD_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed?.holdId || !parsed?.expiresAt) return null;
    return parsed;
  } catch {
    return null;
  }
}

export function BookingProvider({ children }) {
  const [activeHold, setActiveHoldState] = useState(() => readStoredHold());

  const setActiveHold = useCallback((holdPayload) => {
    const record = {
      ...holdPayload,
      idempotencyKey: holdPayload.idempotencyKey || generateIdempotencyKey('chk'),
    };
    setActiveHoldState(record);
    try {
      sessionStorage.setItem(HOLD_STORAGE_KEY, JSON.stringify(record));
    } catch {
      // Ignore storage quota errors
    }
    return record;
  }, []);

  const clearHold = useCallback(() => {
    setActiveHoldState(null);
    try {
      sessionStorage.removeItem(HOLD_STORAGE_KEY);
    } catch {
      // Ignore storage errors
    }
  }, []);

  return (
    <BookingContext.Provider value={{ activeHold, setActiveHold, clearHold }}>
      {children}
    </BookingContext.Provider>
  );
}

export function useBooking() {
  const ctx = useContext(BookingContext);
  if (!ctx) {
    throw new Error('useBooking must be used inside BookingProvider');
  }
  return ctx;
}
