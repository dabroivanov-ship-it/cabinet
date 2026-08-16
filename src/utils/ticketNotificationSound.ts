import { getSafeLocalStorage } from './safeStorage';

const STORAGE_KEY = 'ticket_sound_notifications_enabled';
export const TICKET_SOUND_PREFERENCE_EVENT = 'ticket-sound-preference-change';

let audioContext: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;

  const AudioCtx =
    window.AudioContext ||
    (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!audioContext) {
    audioContext = new AudioCtx();
  }

  if (audioContext.state === 'suspended') {
    void audioContext.resume();
  }

  return audioContext;
}

export function getTicketSoundEnabled(): boolean {
  if (typeof window === 'undefined') return true;
  const stored = getSafeLocalStorage().getItem(STORAGE_KEY);
  return stored === null ? true : stored === 'true';
}

export function setTicketSoundEnabled(enabled: boolean): void {
  if (typeof window === 'undefined') return;
  getSafeLocalStorage().setItem(STORAGE_KEY, String(enabled));
  window.dispatchEvent(new CustomEvent(TICKET_SOUND_PREFERENCE_EVENT, { detail: enabled }));
}

export function playTicketReplySound(): void {
  if (!getTicketSoundEnabled()) return;

  const ctx = getAudioContext();
  if (!ctx) return;

  try {
    const now = ctx.currentTime;
    const notes = [880, 1174.66];

    notes.forEach((frequency, index) => {
      const oscillator = ctx.createOscillator();
      const gain = ctx.createGain();

      oscillator.connect(gain);
      gain.connect(ctx.destination);
      oscillator.frequency.value = frequency;
      oscillator.type = 'sine';

      const start = now + index * 0.12;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.12, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);

      oscillator.start(start);
      oscillator.stop(start + 0.3);
    });
  } catch {
    // Ignore autoplay or audio API errors
  }
}
