/**
 * The language of the page, with the region of the person who reads it: "en-GB" or "en-US" for an
 * English page. Dates and numbers then match the texts around them.
 */
export function getLocale(): string {
  const pageLanguage = document.documentElement.lang || 'en';

  return (
    // The hyphens keep "fi" (Finnish) apart from "fil" (Filipino).
    navigator.languages.find((language) => `${language}-`.startsWith(`${pageLanguage}-`)) ??
    pageLanguage
  );
}
