import { useCallback, useEffect, useState } from 'react';
import {
  getTicketSoundEnabled,
  playTicketReplySound,
  setTicketSoundEnabled,
  TICKET_SOUND_PREFERENCE_EVENT,
} from '../utils/ticketNotificationSound';

export function useTicketSoundEnabled() {
  const [enabled, setEnabled] = useState(getTicketSoundEnabled);

  useEffect(() => {
    const onPreferenceChange = (event: Event) => {
      setEnabled((event as CustomEvent<boolean>).detail);
    };

    const onStorageChange = (event: StorageEvent) => {
      if (event.key === 'ticket_sound_notifications_enabled') {
        setEnabled(getTicketSoundEnabled());
      }
    };

    window.addEventListener(TICKET_SOUND_PREFERENCE_EVENT, onPreferenceChange);
    window.addEventListener('storage', onStorageChange);

    return () => {
      window.removeEventListener(TICKET_SOUND_PREFERENCE_EVENT, onPreferenceChange);
      window.removeEventListener('storage', onStorageChange);
    };
  }, []);

  const toggle = useCallback(() => {
    const next = !enabled;
    setTicketSoundEnabled(next);
    if (next) {
      playTicketReplySound();
    }
  }, [enabled]);

  return { enabled, toggle, setEnabled: setTicketSoundEnabled };
}
