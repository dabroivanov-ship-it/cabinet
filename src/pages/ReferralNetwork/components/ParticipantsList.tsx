import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { NetworkUserNode } from '@/types/referralNetwork';
import { formatKopeksToRubles } from '../utils';

interface ParticipantsListProps {
  users: NetworkUserNode[];
  selectedUserId: number | null;
  onSelectUser: (userId: number) => void;
  className?: string;
}

type SortKey = 'display_name' | 'direct_referrals' | 'branch_revenue_kopeks';

export function ParticipantsList({
  users,
  selectedUserId,
  onSelectUser,
  className,
}: ParticipantsListProps) {
  const { t } = useTranslation();
  const [query, setQuery] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('direct_referrals');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    let list = users;
    if (q) {
      list = users.filter(
        (u) =>
          u.display_name.toLowerCase().includes(q) ||
          (u.username && u.username.toLowerCase().includes(q)) ||
          (u.email && u.email.toLowerCase().includes(q)) ||
          (u.tg_id != null && String(u.tg_id).includes(q)),
      );
    }
    return [...list].sort((a, b) => {
      if (sortKey === 'display_name') {
        return a.display_name.localeCompare(b.display_name, 'ru');
      }
      return (b[sortKey] as number) - (a[sortKey] as number);
    });
  }, [users, query, sortKey]);

  return (
    <div className={`flex h-full flex-col ${className ?? ''}`}>
      <div className="flex flex-wrap items-center gap-2 border-b border-dark-700/50 px-3 py-2 sm:px-4">
        <p className="text-xs font-medium text-dark-300 sm:text-sm">
          {t('admin.referralNetwork.participants.title', { count: filtered.length })}
        </p>
        <div className="ml-auto flex min-w-0 flex-1 items-center gap-2 sm:max-w-md sm:flex-none">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t('admin.referralNetwork.participants.search')}
            className="min-w-0 flex-1 rounded-lg border border-dark-700/50 bg-dark-900/50 px-3 py-1.5 text-sm text-dark-100 placeholder-dark-500 outline-none focus:border-accent-500/50"
          />
          <select
            value={sortKey}
            onChange={(e) => setSortKey(e.target.value as SortKey)}
            className="rounded-lg border border-dark-700/50 bg-dark-900/50 px-2 py-1.5 text-xs text-dark-200 outline-none"
            aria-label={t('admin.referralNetwork.participants.sort')}
          >
            <option value="direct_referrals">
              {t('admin.referralNetwork.participants.sortReferrals')}
            </option>
            <option value="branch_revenue_kopeks">
              {t('admin.referralNetwork.participants.sortRevenue')}
            </option>
            <option value="display_name">{t('admin.referralNetwork.participants.sortName')}</option>
          </select>
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {filtered.length === 0 ? (
          <p className="px-4 py-8 text-center text-sm text-dark-500">
            {t('admin.referralNetwork.participants.noResults')}
          </p>
        ) : (
          <ul className="divide-y divide-dark-700/40">
            {filtered.map((user) => {
              const selected = selectedUserId === user.id;
              return (
                <li key={user.id}>
                  <button
                    type="button"
                    onClick={() => onSelectUser(user.id)}
                    className={`flex w-full items-center gap-3 px-3 py-3 text-left transition-colors hover:bg-dark-800/60 sm:px-4 ${
                      selected ? 'bg-accent-500/10' : ''
                    }`}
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
                        {user.username && user.tg_id != null ? ' · ' : ''}
                        {user.tg_id != null ? `#${user.tg_id}` : ''}
                      </p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="text-sm font-medium text-dark-200">
                        {user.direct_referrals}
                        <span className="ml-1 text-xs font-normal text-dark-500">
                          {t('admin.referralNetwork.participants.referrals')}
                        </span>
                      </p>
                      <p className="text-xs text-dark-500">
                        {formatKopeksToRubles(user.branch_revenue_kopeks)} ₽
                      </p>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </div>
  );
}
