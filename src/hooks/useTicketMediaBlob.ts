import { useEffect, useState } from 'react';
import { ticketsApi } from '../api/tickets';

/** Load ticket media via authenticated API and expose a blob: URL for <img>/<video>. */
export function useTicketMediaBlob(fileId: string | undefined) {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(Boolean(fileId));
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!fileId) {
      setUrl(null);
      setLoading(false);
      setError(false);
      return undefined;
    }

    let objectUrl: string | null = null;
    let active = true;
    setLoading(true);
    setError(false);
    setUrl(null);

    ticketsApi
      .fetchMediaBlob(fileId)
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (active) setError(true);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [fileId]);

  return { url, loading, error };
}
