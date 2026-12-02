import { useEffect, useState } from "react";

/** A blob: URL for some data, revoked when the data changes or the component unmounts. */
export function useObjectUrl(data: BlobPart, type: string): string | null {
  const [url, setUrl] = useState<string | null>(null);
  useEffect(() => {
    const next = URL.createObjectURL(new Blob([data], { type }));
    setUrl(next);
    return () => URL.revokeObjectURL(next);
  }, [data, type]);
  return url;
}
