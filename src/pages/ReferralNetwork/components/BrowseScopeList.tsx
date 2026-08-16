import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { referralNetworkApi } from '@/api/referralNetwork';
import type { ScopeSelection, ScopeType } from '@/types/referralNetwork';

interface BrowseScopeListProps {
  onSelect: (selection: ScopeSelection) => void;
  className?: string;
}

const TABS: ScopeType[] = ['partner', 'user'];

export function BrowseScopeList({ onSelect, className }: BrowseScopeListProps) {
  const { t } = useTranslation();
  const [activeTab, setActiveTab] = useState<ScopeType>('partner');
  const [query, setQuery] = useState('');

  const { data, isLoading, isError } = useQuery({
    queryKey: ['referral-network', 'scope-options'],
    queryFn: referralNetworkApi.getScopeOptions,
    staleTime: 120_000,
  });

  const partners = useMemo(() => {
    const list = data?.partners ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (p) =>
        p.display_name.toLowerCase().includes(q) ||
        (p.company_name && p.company_name.toLowerCase().includes(q)) ||
        (p.username && p.username.toLowerCase().includes(q)),
    );
  }, [data?.partners, query]);

  const users = useMemo(() => {
    const list = data?.users ?? [];
    const q = query.trim().toLowerCase();
    if (!q) return list;
    return list.filter(
      (u) =>
        u.display_name.toLowerCase().includes(q) ||
        (u.username && u.username.toLowerCase().includes(q)) ||
        (u.telegram_id != null && String(u.telegram_id).includes(q)),
    );
  }, [data?.users, query]);

  return (
    <div className={`flex h-full flex-col ${className ?? ''}`}>
      <div className="flex flex-wrap items-center gap-2 border-b border-dark-700/50 px-3 py-2 sm:px-4">
        <div
          className="flex shrink-0 rounded-lg border border-dark-700/50 bg-dark-900 p-0.5"
          role="tablist"
        >
          {TABS.map((tab) => (
            <button
              key={tab}
              type="button"
              role="tab"
              aria-selected={activeTab === tab}
              onClick={() => {
                setActiveTab(tab);
                setQuery('');
              }}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                activeTab === tab
                  ? 'bg-accent-500/20 text-accent-400'
                  : 'text-dark-400 hover:text-dark-200'
              }`}
            >
              {tab === 'partner'
                ? t('admin.referralNetwork.scope.partner')
                : t('admin.referralNetwork.scope.user')}
            </button>
          ))}
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('admin.referralNetwork.scope.filterPlaceholder')}
          className="min-w-0 flex-1 rounded-lg border border-dark-700/50 bg-dark-900/50 px-3 py-1.5 text-sm text-dark-100 placeholder-dark-500 outline-none focus:border-accent-500/50 sm:max-w-xs"
        />
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {isLoading && (
          <div className="flex items-center justify-center py-12">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-dark-600 border-t-accent-400" />
          </div>
        )}

        {isError && (
          <p className="px-4 py-8 text-center text-sm text-error-400">
            {t('admin.referralNetwork.error')}
          </p>
        )}

        {!isLoading && !isError && activeTab === 'partner' && (
          <>
            {partners.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-dark-500">
                {t('admin.referralNetwork.scope.noResults')}
              </p>
            ) : (
              <ul className="divide-y divide-dark-700/40">
                {partners.map((partner) => {
                  const label = partner.company_name?.trim() || partner.display_name;
                  const contact = partner.username
                    ? `@${partner.username}`
                    : partner.display_name !== label
                      ? partner.display_name
                      : '';
                  return (
                    <li key={partner.id}>
                      <button
                        type="button"
                        onClick={() => onSelect({ type: 'partner', id: partner.id, label })}
                        className="flex w-full items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-dark-800/60 sm:px-4"
                      >
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-warning-500/20 text-xs font-semibold text-warning-400">
                          {(label || '?').slice(0, 1).toUpperCase()}
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-dark-100">{label}</p>
                          <p className="truncate text-xs text-dark-500">
                            {contact}
                            {contact ? ' · ' : ''}
                            {partner.campaign_count} {t('admin.referralNetwork.scope.campaigns')}
                          </p>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </>
        )}

        {!isLoading && !isError && activeTab === 'user' && (
          <>
            {users.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-dark-500">
                {t('admin.referralNetwork.scope.noResults')}
              </p>
            ) : (
              <ul className="divide-y divide-dark-700/40">
                {users.map((user) => (
                  <li key={user.id}>
                    <button
                      type="button"
                      onClick={() =>
                        onSelect({
                          type: 'user',
                          id: user.id,
                          label: user.display_name,
                        })
                      }
                      className="flex w-full items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-dark-800/60 sm:px-4"
                    >
                      <div
                        className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                          user.is_partner
                            ? 'bg-warning-500/20 text-warning-400'
                            : 'bg-accent-500/20 text-accent-400'
                        }`}
                      >
                        {(user.display_name || '?').slice(0, 1).toUpperCase()}
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center gap-2">
                          <p className="truncate text-sm font-medium text-dark-100">
                            {user.display_name}
                          </p>
                          {user.is_partner && (
                            <span className="shrink-0 rounded bg-warning-500/20 px-1.5 py-0.5 text-[10px] font-medium text-warning-400">
                              {t('admin.referralNetwork.user.partner')}
                            </span>
                          )}
                        </div>
                        <p className="truncate text-xs text-dark-500">
                          {user.username ? `@${user.username}` : ''}
                          {user.username && user.telegram_id != null ? ' · ' : ''}
                          {user.telegram_id != null ? `#${user.telegram_id}` : ''}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-medium text-dark-200">
                          {user.direct_referrals}
                          <span className="ml-1 text-xs font-normal text-dark-500">
                            {t('admin.referralNetwork.participants.referrals')}
                          </span>
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </div>
    </div>
  );
}
