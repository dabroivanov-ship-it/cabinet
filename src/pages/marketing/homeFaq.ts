export type HomeFaqItem = {
  question: string;
  answer: string;
};

export type HomeFaqContent = {
  title: string;
  subtitle: string;
  items: HomeFaqItem[];
};

export const HOME_FAQ: HomeFaqItem[] = [
  {
    question: 'Как получить бесплатный тест?',
    answer:
      'Откройте Telegram-бота VPN BRO или зарегистрируйтесь в кабинете — пробный период 3 дня без привязки карты. После теста можно оформить подписку за минуту.',
  },
  {
    question: 'Чем можно оплатить?',
    answer:
      'Доступна оплата картой и другими способами в кабинете. После оплаты ключ подписки появляется сразу — на телефон, ПК, ТВ и роутер.',
  },
  {
    question: 'На скольких устройствах работает?',
    answer:
      'Один ключ подписки импортируется в клиент Incy и на роутер OpenWrt. Можно пользоваться на телефоне, компьютере и Smart TV.',
  },
  {
    question: 'Работает ли YouTube и обход блокировок?',
    answer:
      'Да. Серверы оптимизированы под стабильный доступ к сервисам и обход DPI. Для всего дома удобнее готовый роутер или установка Forkop/Podkop.',
  },
  {
    question: 'Есть ли возврат денег?',
    answer:
      'Да, возврат в течение 90 дней при соблюдении условий оферты. Поддержка отвечает в Telegram и в тикетах кабинета.',
  },
];

export const DEFAULT_HOME_FAQ: HomeFaqContent = {
  title: 'Частые вопросы',
  subtitle: 'Коротко про тест, оплату, устройства и возврат.',
  items: HOME_FAQ,
};

export function buildHomeJsonLd(_botUrl?: string | null, faqItems: HomeFaqItem[] = HOME_FAQ) {
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Organization',
      name: 'VPN BRO',
      url: 'https://vpnbro.pro/',
      logo: 'https://vpnbro.pro/pic/favicon.png',
      sameAs: ['https://t.me/brovless'],
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        availableLanguage: ['Russian'],
        url: 'https://vpnbro.pro/guides',
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: faqItems.map((item) => ({
        '@type': 'Question',
        name: item.question,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.answer,
        },
      })),
    },
  ];
}
