const PREFIX = "i18n:";

/** Store API errors as plain text; store known UI strings as `i18n:path.to.key`. */
export function i18nErrorKey(path: string): string {
  return `${PREFIX}${path}`;
}

export function resolveDashboardErrorMessage(
  stored: string | null,
  t: (path: string) => string
): string | null {
  if (stored === null) return null;
  if (stored.startsWith(PREFIX)) {
    return t(stored.slice(PREFIX.length));
  }
  return stored;
}
