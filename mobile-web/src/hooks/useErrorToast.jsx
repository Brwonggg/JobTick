import { createContext, useContext, useState, useRef, useEffect, useCallback } from 'react';
import * as Sentry from "@sentry/react";

const ErrorToastContext = createContext(null);

// Convex wraps server errors as "[CONVEX A(fn)] [Request ID: …] Server Error Uncaught Error: <msg> at handler (…) Called by client".
// Return just <msg>. In production Convex leaves the message out, so fall back to a generic one.
export function cleanErrorMessage(raw) {
  const msg = String(raw || '');
  const match = msg.match(/Uncaught \w*Error: ([\s\S]*?)(?:\s+at \S|\s+Called by client|$)/);
  if (match && match[1].trim()) return match[1].trim();
  if (msg.startsWith('[CONVEX')) return 'Something went wrong. Please try again.';
  return msg;
}

function getFriendlyMessage(raw) {
  if (!raw) return 'Something went wrong. Please try again.';
  const msg = cleanErrorMessage(raw);
  const lower = msg.toLowerCase();

  // Auth
  if (lower === 'not authenticated') return 'Please sign in to continue.';

  // Rate limiting
  if (lower.includes('rate') || lower.includes('too many'))
    return "You're doing that too quickly. Please wait a moment and try again.";

  // Authorization
  if (lower === 'unauthorized' || lower.includes('unauthorized:'))
    return "You don't have permission to do this.";
  if (lower.includes('not authorized to modify'))
    return "You don't have permission to modify this.";

  // Not found (generic)
  if (/^(user|resume|job|application)?\s*not found$/i.test(msg))
    return 'The requested item could not be found. Please refresh and try again.';

  // URL fetch
  if (lower.includes('failed to fetch url'))
    return 'Could not reach that URL. Please check the link and try again.';

  // Already user-friendly — pass through as-is
  if (
    lower.includes('account has been suspended') ||
    lower.includes('free plan limit') ||
    lower.includes('requires a pro subscription') ||
    lower.includes('ai service is not available') ||
    lower.includes('ai returned an invalid') ||
    lower.includes('ai features are temporarily') ||
    lower.includes('url fetch timed out') ||
    lower.includes('could not extract content') ||
    lower.includes('invalid url format') ||
    lower.includes('only http') ||
    lower.includes('url points to a restricted') ||
    lower.includes('could not read this pdf') ||
    lower.includes('no text found in this pdf') ||
    lower.includes('exceeds maximum length') ||
    lower.includes('must be one of') ||
    lower.includes('must be between') ||
    lower.includes('data is too large') ||
    lower.includes('cannot modify scraped') ||
    lower.includes('upgrade to pro') ||
    lower.includes('please try again')
  ) {
    return msg;
  }

  return 'Something went wrong. Please try again.';
}

export function ErrorToastProvider({ children }) {
  const [toast, setToast] = useState(null); // { message }
  const [exiting, setExiting] = useState(false);
  const timerRef = useRef(null);
  const exitTimerRef = useRef(null);

  const dismiss = useCallback(() => {
    setExiting(true);
    exitTimerRef.current = setTimeout(() => {
      setToast(null);
      setExiting(false);
    }, 300);
  }, []);

  const showErrorToast = useCallback((rawMessage) => {
    // Clear any pending timers
    clearTimeout(timerRef.current);
    clearTimeout(exitTimerRef.current);
    setExiting(false);

    const message = getFriendlyMessage(rawMessage);
    setToast({ message });

    timerRef.current = setTimeout(dismiss, 4000);
  }, [dismiss]);

  // Safety net for uncaught promise rejections
  useEffect(() => {
    const handler = (event) => {
      const msg = event.reason?.message || String(event.reason || '');
      // Skip Convex internal transient errors (auto-retried)
      if (!msg || msg.includes('Failed to fetch') || msg.includes('Connection')) return;
      Sentry.captureException(event.reason instanceof Error ? event.reason : new Error(msg));
      showErrorToast(msg);
    };
    window.addEventListener('unhandledrejection', handler);
    return () => window.removeEventListener('unhandledrejection', handler);
  }, [showErrorToast]);

  return (
    <ErrorToastContext.Provider value={{ showErrorToast }}>
      {children}
      {toast && (
        <div className={`toast-notification toast-error${exiting ? ' toast-exit' : ''}`}>
          <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor" style={{ flexShrink: 0 }}>
            <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zm-7 4a1 1 0 11-2 0 1 1 0 012 0zm-1-9a1 1 0 00-1 1v4a1 1 0 102 0V6a1 1 0 00-1-1z" clipRule="evenodd"/>
          </svg>
          <span style={{ flex: 1 }}>{toast.message}</span>
          <button className="toast-dismiss" onClick={dismiss}>&times;</button>
        </div>
      )}
    </ErrorToastContext.Provider>
  );
}

export function useErrorToast() {
  return useContext(ErrorToastContext);
}
