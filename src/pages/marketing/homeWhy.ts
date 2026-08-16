export type HomeWhyCard = { title: string; text: string };
export type HomeWhyStat = { value: string; label: string };

export type HomeWhyContent = {
  title: string;
  cards: HomeWhyCard[];
  stats: HomeWhyStat[];
};

export const DEFAULT_HOME_WHY: HomeWhyContent = {
  title: 'Почему VPN BRO?',
  cards: [
    {
      title: 'Smart Tunneling',
      text: 'Автоматический обход DPI и фильтров провайдера.',
    },
    {
      title: 'Глобальная сеть',
      text: 'Переключайтесь между локациями мгновенно.',
    },
    {
      title: 'Максимальная скорость',
      text: '10-гигабитные порты на всех основных узлах.',
    },
  ],
  stats: [
    { value: '< 10 мс', label: 'Пинг до серверов' },
    { value: '10 Гбит/с', label: 'Скорость портов' },
    { value: '24/7', label: 'Техподдержка' },
    { value: '90 дней', label: 'Гарантия возврата' },
  ],
};
