/**
 * Client-side title rules. They mirror server/src/validation.js so the user
 * gets immediate feedback, but the Express API re-validates every request.
 */
export const MAX_TITLE_LENGTH = 120;
export const TITLE_REQUIRED_MESSAGE = 'A task needs a title. Nothing was changed.';

export function cleanTitle(value) {
  return String(value ?? '')
    .trim()
    .replace(/\s+/g, ' ');
}

/**
 * Returns { title } when valid, otherwise { error }.
 */
export function validateTitle(value) {
  if (typeof value !== 'string') {
    return { error: TITLE_REQUIRED_MESSAGE };
  }

  const title = cleanTitle(value);

  if (!title) {
    return { error: TITLE_REQUIRED_MESSAGE };
  }

  if (title.length > MAX_TITLE_LENGTH) {
    return { error: `Titles can be up to ${MAX_TITLE_LENGTH} characters.` };
  }

  return { title };
}
