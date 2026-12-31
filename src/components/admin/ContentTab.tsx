import { useEffect, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';

import { usePermissionStore } from '../../store/permissions';
import AdminInfoPages from '../../pages/AdminInfoPages';
import { HomepageTab } from './HomepageTab';
import { SiteContentTab } from './SiteContentTab';
import { InfoFaqRulesTab } from './InfoFaqRulesTab';

export type ContentTabId = 'homepage' | 'site-content' | 'faq-rules' | 'info-pages';

export const CONTENT_TAB_IDS: ContentTabId[] = [
  'homepage',
  'site-content',
  'faq-rules',
  'info-pages',
];

const HomeIcon = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="m2.25 12 8.954-8.955c.44-.439 1.152-.439 1.591 0L21.75 12M4.5 9.75v10.125c0 .621.504 1.125 1.125 1.125H9.75v-4.875c0-.621.504-1.125 1.125-1.125h2.25c.621 0 1.125.504 1.125 1.125V21h4.125c.621 0 1.125-.504 1.125-1.125V9.75"
    />
  </svg>
);

const ContentIcon = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M4.5 6.75h15M4.5 12h15M4.5 17.25h9M19.5 15l-2.25 2.25L19.5 19.5"
    />
  </svg>
);

const DocumentIcon = () => (
  <svg className="h-4 w-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.7}>
    <path
      strokeLinecap="round"
      strokeLinejoin="round"
      d="M19.5 14.25v-2.625a3.375 3.375 0 0 0-3.375-3.375h-1.5a1.125 1.125 0 0 1-1.125-1.125v-1.5A3.375 3.375 0 0 0 10.125 2.25H6.75A2.25 2.25 0 0 0 4.5 4.5v15a2.25 2.25 0 0 0 2.25 2.25h10.5a2.25 2.25 0 0 0 2.25-2.25V14.25Zm-9-2.25h3m-3 3.75h4.5"
    />
  </svg>
);

interface ContentTabProps {
  activeTab: ContentTabId;
  onTabChange: (tab: ContentTabId) => void;
}

export function ContentTab({ activeTab, onTabChange }: ContentTabProps) {
  const { t } = useTranslation();
  const hasPermission = usePermissionStore((state) => state.hasPermission);

  const tabs: Array<{
    id: ContentTabId;
    label: string;
    description: string;
    permission?: string;
    icon: ReactNode;
  }> = [
    {
      id: 'homepage',
      label: t('admin.content.tabs.homepage', 'Главная страница'),
      description: t(
        'admin.content.tabs.homepageDesc',
        'Тексты, FAQ и блоки публичной главной страницы',
      ),
      icon: <HomeIcon />,
    },
    {
      id: 'site-content',
      label: t('admin.content.tabs.siteContent', 'Наполнение сайта'),
      description: t(
        'admin.content.tabs.siteContentDesc',
        'Гайды, база знаний и правовые страницы',
      ),
      permission: 'guides:read',
      icon: <ContentIcon />,
    },
    {
      id: 'faq-rules',
      label: t('admin.content.tabs.faqRules', 'FAQ и правила'),
      description: t(
        'admin.content.tabs.faqRulesDesc',
        'Вопросы FAQ и правила сервиса в разделе «Инфо»',
      ),
      permission: 'info_pages:read',
      icon: <DocumentIcon />,
    },
    {
      id: 'info-pages',
      label: t('admin.content.tabs.infoPages', 'Инфо-страницы'),
      description: t(
        'admin.content.tabs.infoPagesDesc',
        'Страницы раздела «Инфо» в личном кабинете',
      ),
      permission: 'info_pages:read',
      icon: <DocumentIcon />,
    },
  ];

  const visibleTabs = tabs.filter((tab) => !tab.permission || hasPermission(tab.permission));
  const activeId = visibleTabs.some((tab) => tab.id === activeTab)
    ? activeTab
    : visibleTabs[0]?.id;

  useEffect(() => {
    if (activeId && activeId !== activeTab) {
      onTabChange(activeId);
    }
  }, [activeId, activeTab, onTabChange]);

  return (
    <div className="space-y-5">
      <div
        className="grid gap-2 sm:grid-cols-2 lg:grid-cols-4"
        role="tablist"
        aria-label={t('admin.settings.content', 'Контент')}
      >
        {visibleTabs.map((tab) => {
          const active = tab.id === activeId;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onTabChange(tab.id)}
              className={`group flex items-start gap-3 rounded-2xl border p-3.5 text-left transition-all ${
                active
                  ? 'border-accent-500/40 bg-accent-500/10 shadow-[0_8px_24px_rgba(0,0,0,0.12)]'
                  : 'border-dark-700/60 bg-dark-800/30 hover:border-dark-600 hover:bg-dark-800/60'
              }`}
            >
              <span
                className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                  active
                    ? 'border-accent-500/30 bg-accent-500/15 text-accent-300'
                    : 'border-dark-700 bg-dark-900/60 text-dark-400 group-hover:text-dark-200'
                }`}
              >
                {tab.icon}
              </span>
              <span className="min-w-0">
                <span
                  className={`block text-sm font-semibold ${
                    active ? 'text-accent-200' : 'text-dark-100'
                  }`}
                >
                  {tab.label}
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-dark-500">
                  {tab.description}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      <div role="tabpanel" className="min-w-0">
        {activeId === 'homepage' && <HomepageTab />}
        {activeId === 'site-content' && <SiteContentTab />}
        {activeId === 'faq-rules' && <InfoFaqRulesTab />}
        {activeId === 'info-pages' && <AdminInfoPages embedded />}
      </div>
    </div>
  );
}
