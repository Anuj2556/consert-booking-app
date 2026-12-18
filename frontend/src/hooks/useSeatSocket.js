import { useEffect, useRef, useState } from 'react';
import { io } from 'socket.io-client';
import { getApiBaseUrl, getMemoryAuthToken } from '../api/axiosInstance';

const SOCKET_URL = (import.meta.env.VITE_SOCKET_URL || getApiBaseUrl() || '').trim();

export function useSeatSocket({
  eventId,
  enabled = true,
  isDemoMode = false,
  isAuthenticated = false,
  onSeatsUpdated,
  onSeatHeld,
  onSeatAvailable,
  onSeatSold,
}) {
  const [status, setStatus] = useState(isDemoMode ? 'demo' : 'connecting');
  const callbacksRef = useRef({
    onSeatsUpdated,
    onSeatHeld,
    onSeatAvailable,
    onSeatSold,
  });
  callbacksRef.current = {
    onSeatsUpdated,
    onSeatHeld,
    onSeatAvailable,
    onSeatSold,
  };

  const currentToken = getMemoryAuthToken();

  useEffect(() => {
    if (!enabled || !eventId) return;

    const token = currentToken;
    if (isDemoMode || !SOCKET_URL) {
      setStatus('demo');
      return;
    }

    // Backend Socket.IO handshake accepts JWT in auth.token or HttpOnly cookie
    if (!token && !isAuthenticated) {
      setStatus('unauthenticated');
      return;
    }

    setStatus('connecting');
    const socket = io(SOCKET_URL, {
      withCredentials: true,
      ...(token ? { auth: { token } } : {}),
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 5,
      reconnectionDelay: 1500,
    });

    socket.on('connect', () => {
      setStatus('connected');
      socket.emit('event:join', eventId);
    });

    socket.on('disconnect', () => {
      setStatus('disconnected');
    });

    socket.on('connect_error', () => {
      setStatus('error');
    });

    // Backend emits seats:updated with { eventId, eventType, seats: [...] }
    socket.on('seats:updated', (payload) => {
      callbacksRef.current.onSeatsUpdated?.(payload);
    });

    socket.on('seat:held', (payload) => {
      callbacksRef.current.onSeatHeld?.(payload);
    });

    socket.on('seat:available', (payload) => {
      callbacksRef.current.onSeatAvailable?.(payload);
    });

    socket.on('seat:sold', (payload) => {
      callbacksRef.current.onSeatSold?.(payload);
    });

    return () => {
      socket.emit('event:leave', eventId);
      socket.disconnect();
    };
  }, [eventId, enabled, isDemoMode, isAuthenticated, currentToken]);

  return { socketStatus: status };
}
