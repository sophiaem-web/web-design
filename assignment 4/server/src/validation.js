/**
 * Request validation helpers shared by the POST and PATCH routes.
 * Validation is enforced on the server as well as in the browser: the API
 * must stay correct even when it is called directly with curl or Postman.
 */

export const TITLE_MAX_LENGTH = 120;

/**
 * Trim leading/trailing whitespace and collapse any run of whitespace
 * (including newlines) to a single space, because titles are single-line.
 */
export function cleanTitle(value) {
  return value.trim().replace(/\s+/g, ' ');
}

/**
 * Returns { title } when valid, otherwise { error }.
 */
export function validateTitle(value) {
  if (typeof value !== 'string') {
    return { error: 'Title must be a string.' };
  }

  const title = cleanTitle(value);

  if (title.length === 0) {
    return { error: 'Title cannot be blank.' };
  }

  if (title.length > TITLE_MAX_LENGTH) {
    return { error: `Title must be ${TITLE_MAX_LENGTH} characters or fewer.` };
  }

  return { title };
}

/**
 * Positive integer ids only. Returns null for anything else.
 */
export function parseTaskId(raw) {
  if (!/^[1-9]\d*$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) ? id : null;
}
