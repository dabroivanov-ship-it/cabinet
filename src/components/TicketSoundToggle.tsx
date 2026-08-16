import { useTranslation } from 'react-i18next';
import { useTicketSoundEnabled } from '../hooks/useTicketSoundEnabled';

const SpeakerOnIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M19.114 5.636a9 9 0 010 12.728M16.463 8.288a5.25 5.25 0 010 7.424M6.75 8.25l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z"
    />
  </svg>
);

const SpeakerOffIcon = () => (
  <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M17.25 9.75L19.5 12m0 0l2.25 2.25M19.5 12l2.25-2.25M19.5 12l-2.25 2.25m-10.5-6.66l4.72-4.72a.75.75 0 011.28.53v15.88a.75.75 0 01-1.28.53l-4.72-4.72H4.51c-.88 0-1.704-.507-1.938-1.354A9.01 9.01 0 012.25 12c0-.83.112-1.633.322-2.396C2.806 8.756 3.63 8.25 4.51 8.25H6.75z"
    />
  </svg>
);

export default function TicketSoundToggle() {
  const { t } = useTranslation();
  const { enabled, toggle } = useTicketSoundEnabled();

  return (
    <button
      type="button"
      onClick={toggle}
      className={`flex h-10 w-10 items-center justify-center rounded-xl border transition-colors ${
        enabled
          ? 'border-accent-500/40 bg-accent-500/10 text-accent-400 hover:border-accent-500/60'
          : 'border-dark-700 bg-dark-800 text-dark-400 hover:border-dark-600 hover:text-dark-200'
      }`}
      title={
        enabled
          ? t('notifications.soundOff', 'Отключить звук уведомлений')
          : t('notifications.soundOn', 'Включить звук уведомлений')
      }
      aria-label={
        enabled
          ? t('notifications.soundOff', 'Отключить звук уведомлений')
          : t('notifications.soundOn', 'Включить звук уведомлений')
      }
      aria-pressed={enabled}
    >
      {enabled ? <SpeakerOnIcon /> : <SpeakerOffIcon />}
    </button>
  );
}
