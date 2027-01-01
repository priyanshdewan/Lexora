/** Everything the website knows about the law comes through these calls to the Lexora server. */

export class ApiError extends Error {
  constructor(message, status = 0) {
    super(message);
    this.status = status;
  }
}

const readDetail = (detail) => {
  if (typeof detail === 'string') return detail;
  if (!Array.isArray(detail)) return '';
  return detail.map((d) => `${(d.loc || []).filter((p) => p !== 'body').join(' ')}: ${d.msg}`).join('. ');
};

async function call(path, options = {}) {
  let res;
  try {
    res = await fetch(`/api${path}`, {
      ...options,
      headers: options.body ? { 'Content-Type': 'application/json' } : undefined,
      signal: AbortSignal.any([AbortSignal.timeout(60_000), ...(options.signal ? [options.signal] : [])])
    });
  } catch (err) {
    if (options.signal?.aborted) throw err;
    if (err.name === 'TimeoutError') throw new ApiError('The Lexora server took too long to answer. Try again in a moment.');
    throw new ApiError('The Lexora server cannot be reached. Check your connection, then try again.');
  }
  const body = await res.json().catch(() => null);
  if (res.ok && body !== null) return body;
  if (res.status === 401) throw new ApiError('This website is not signed in to the Lexora server. Ask the person who runs it to check its access key.', 401);
  if (res.status === 403) throw new ApiError('This website can read the library, but it is not allowed to add to it.', 403);
  const detail = readDetail(body?.detail);
  if (res.status === 422 && detail) throw new ApiError(detail, 422);
  throw new ApiError(detail || 'The Lexora server is not running or did not answer properly. Try again in a moment.', res.status);
}

/** Returns { subQueries, trace, dossier }. */
export const askQuestion = ({ query, eventDate, state }, signal) =>
  call('/workflow/query', {
    method: 'POST',
    signal,
    body: JSON.stringify({ query, event_date: eventDate || null, state: state || null })
  });

export const listDocuments = (signal) => call('/documents', { signal });

/** Resolves only when the server has read the saved sections back from its library. */
export async function addDocument(doc) {
  const saved = await call('/documents', { method: 'POST', body: JSON.stringify(doc) });
  if (saved.confirmed_sections !== doc.sections.length) throw new ApiError('The source could not be confirmed in the library.');
  return saved.document;
}
