/** An etag as `If-Match` wants it: quoted. The settings list gives it bare (`absent`, a hash); a quoted one is left alone. */
export const quoteEtag = (etag: string) => (etag.startsWith('"') ? etag : `"${etag}"`);
