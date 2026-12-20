import { useQuery } from '@tanstack/react-query';
import { androidAppApi } from '../../api/adminAndroidApp';
import MarketingLayout from './MarketingLayout';

function formatBytes(bytes: number): string {
  if (!bytes || bytes <= 0) return '';
  const units = ['Б', 'КБ', 'МБ'];
  let value = bytes;
  let unit = 0;
  while (value >= 1024 && unit < units.length - 1) {
    value /= 1024;
    unit++;
  }
  return `${unit === 0 ? value : value.toFixed(1)} ${units[unit]}`;
}

export default function AndroidAppPage() {
  const { data: info, isLoading } = useQuery({
    queryKey: ['android-app-public'],
    queryFn: androidAppApi.getPublicInfo,
    staleTime: 60000,
  });

  const downloadUrl =
    info?.available && info.download_path
      ? `${import.meta.env.VITE_API_URL || '/api'}${info.download_path.replace(/^\/api/, '')}`
      : '';

  return (
    <MarketingLayout
      title="Приложение VPN BRO для Android"
      description="Скачайте мобильное приложение VPN BRO для Android: вход в аккаунт, выбор сервера и подключение в один клик."
      path="/android"
    >
      <section className="mx-auto max-w-3xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="text-center">
          <div className="mx-auto mb-6 flex h-16 w-16 items-center justify-center rounded-2xl border border-accent-500/30 bg-accent-500/10 text-accent-400">
            <svg
              className="h-8 w-8"
              fill="none"
              viewBox="0 0 24 24"
              stroke="currentColor"
              strokeWidth={1.8}
              aria-hidden="true"
            >
              <rect x="6" y="2" width="12" height="20" rx="2" />
              <path d="M12 18h.01" />
            </svg>
          </div>
          <h1 className="font-display text-3xl font-extrabold tracking-tight text-dark-50 sm:text-4xl">
            Приложение <span className="text-accent-400">VPN BRO</span> для Android
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-relaxed text-dark-400 sm:text-base">
            Вход по своему аккаунту как на сайте, автоматическая загрузка подписки, выбор сервера с
            пингом и подключение в один клик.
          </p>
        </div>

        <div className="mt-10 rounded-3xl border border-dark-700/60 bg-dark-900/60 p-6 sm:p-8">
          {isLoading ? (
            <div className="flex justify-center py-8">
              <div className="h-7 w-7 animate-spin rounded-full border-2 border-accent-500 border-t-transparent" />
            </div>
          ) : info?.available ? (
            <>
              <div className="mb-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-2 text-sm text-dark-300">
                {info.version && (
                  <span className="rounded-full border border-accent-500/30 bg-accent-500/10 px-3 py-1 font-semibold text-accent-400">
                    Версия {info.version}
                  </span>
                )}
                {info.file_name && <span>{info.file_name}</span>}
                {info.size_bytes > 0 && <span>{formatBytes(info.size_bytes)}</span>}
              </div>
              <a
                href={downloadUrl}
                className="btn-primary mx-auto flex w-full max-w-sm items-center justify-center gap-2 py-3 text-sm uppercase tracking-[0.12em]"
              >
                <svg
                  className="h-5 w-5"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={2}
                  aria-hidden="true"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"
                  />
                </svg>
                Скачать APK
              </a>
              <p className="mt-4 text-center text-xs text-dark-500">
                После скачивания откройте файл и разрешите установку из неизвестных источников.
              </p>
            </>
          ) : (
            <div className="py-6 text-center">
              <p className="text-base font-semibold text-dark-100">Сборка пока готовится</p>
              <p className="mt-2 text-sm text-dark-400">
                Приложение для Android скоро появится здесь. Загляните чуть позже.
              </p>
            </div>
          )}
        </div>

        <div className="mt-8 grid gap-4 sm:grid-cols-3">
          {[
            {
              title: 'Вход по аккаунту',
              text: 'Через Telegram или email — тот же аккаунт, что на сайте и в боте.',
            },
            {
              title: 'Серверы и пинг',
              text: 'Список серверов из подписки с задержкой и переключением на лету.',
            },
            {
              title: 'Обновления',
              text: 'Приложение само сообщит о новой версии и предложит обновиться.',
            },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-dark-700/50 bg-dark-900/40 p-5"
            >
              <div className="text-sm font-semibold text-dark-100">{item.title}</div>
              <div className="mt-1.5 text-xs leading-relaxed text-dark-400">{item.text}</div>
            </div>
          ))}
        </div>
      </section>
    </MarketingLayout>
  );
}
