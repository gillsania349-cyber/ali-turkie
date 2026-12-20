/**
 * Normalizes any error surfaced from an API call into a human-readable string.
 *
 * Errors reach the UI in several different shapes and this helper handles all of them:
 *  - a plain `string` — this is what a Redux Toolkit thunk throws from `.unwrap()`
 *    when it was rejected via `rejectWithValue('...message...')`
 *  - an array of validation messages (NestJS `ValidationPipe` output)
 *  - an axios error (`err.response.data.message | .error`)
 *  - an `ApiError` / native `Error` instance (`err.message`)
 *
 * Previously callers only checked `err.response?.data?.message` / `err.message`,
 * which are both `undefined` on the string thrown by `.unwrap()`, so every failure
 * collapsed into the same generic fallback message.
 */
export function getApiErrorMessage(
  err: unknown,
  fallback = 'Something went wrong. Please try again.',
): string {
  if (err === null || err === undefined) return fallback;

  // Thunks rejected with `rejectWithValue('...')` throw the raw string on `.unwrap()`.
  // Some clients throw `new Error(rawResponseBody)`, so the string may itself be
  // a JSON error body — parse it and recurse if so.
  if (typeof err === 'string') {
    const trimmed = err.trim();
    if (!trimmed) return fallback;
    if (
      (trimmed.startsWith('{') && trimmed.endsWith('}')) ||
      (trimmed.startsWith('[') && trimmed.endsWith(']'))
    ) {
      try {
        const parsed = JSON.parse(trimmed);
        if (parsed && typeof parsed === 'object') {
          return getApiErrorMessage(parsed, fallback);
        }
      } catch {
        // Not JSON — fall through and return the string as-is.
      }
    }
    return trimmed;
  }

  // NestJS validation errors can arrive as an array of messages.
  if (Array.isArray(err)) {
    const joined = err.filter(Boolean).join(', ');
    return joined || fallback;
  }

  if (typeof err === 'object') {
    const anyErr = err as {
      response?: { data?: unknown };
      message?: unknown;
      error?: unknown;
    };

    // Axios-style error with a server response body.
    const data = anyErr.response?.data as
      | { message?: unknown; error?: unknown }
      | string
      | undefined;

    if (data) {
      if (typeof data === 'string' && data.trim()) return data;
      if (typeof data === 'object') {
        if (Array.isArray(data.message)) {
          const joined = data.message.filter(Boolean).join(', ');
          if (joined) return joined;
        }
        if (typeof data.message === 'string' && data.message.trim()) {
          return data.message;
        }
        if (typeof data.error === 'string' && data.error.trim()) {
          return data.error;
        }
      }
    }

    // ApiError / native Error instance.
    if (Array.isArray(anyErr.message)) {
      const joined = (anyErr.message as unknown[]).filter(Boolean).join(', ');
      if (joined) return joined;
    }
    if (typeof anyErr.message === 'string' && anyErr.message.trim()) {
      return anyErr.message;
    }
    if (typeof anyErr.error === 'string' && anyErr.error.trim()) {
      return anyErr.error;
    }
  }

  return fallback;
}
