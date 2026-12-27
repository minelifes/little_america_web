const TAG = /<\/?[a-z][^>]*>/i;
const ENTITY = /&(?:[a-z][a-z0-9]*|#\d+|#x[0-9a-f]+);/gi;

const decodeEntities = (text: string) =>
  text.replace(ENTITY, (entity) => new DOMParser().parseFromString(entity, "text/html").body.textContent || " ");

/**
 * Product descriptions from the old admin editor are HTML, often pasted from
 * Word; the current one saves plain text. Both come out as plain text with
 * line breaks, so no markup from the server ever reaches the page.
 */
export function htmlToText(source: string): string {
  if (!TAG.test(source)) return decodeEntities(source);
  const text = source
    .replace(/<!--[\s\S]*?-->|<(style|script)\b[\s\S]*?<\/\1>/gi, "")
    // Line breaks between tags mean nothing in HTML.
    .replace(/[ \t\r\n]+/g, " ")
    .replace(/<li\b[^>]*>/gi, "\n• ")
    .replace(/<br\b[^>]*>|<\/?(?:p|div|ul|ol|li|h[1-6]|table|tr)\b[^>]*>/gi, "\n")
    .replace(/<\/?[a-z][^>]*>/gi, "");
  return decodeEntities(text)
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line && line !== "•")
    .join("\n");
}
