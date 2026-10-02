const INCOME_TYPES = new Set(['deposit', 'referral_reward', 'refund', 'poll_reward']);
const EXPENSE_TYPES = new Set([
  'subscription_payment',
  'withdrawal',
  'gift_payment',
  'router_order',
]);

export type TransactionDirectionFilter = 'all' | 'income' | 'expense';

export function inferTransactionCategory(type: string, description?: string | null): string {
  const kind = type?.toLowerCase?.() ?? '';
  const desc = description?.toLowerCase?.() ?? '';

  if (kind === 'deposit') return 'deposit';
  if (kind === 'referral_reward') return 'referral_reward';
  if (kind === 'refund') return 'refund';
  if (kind === 'failed_refund') return 'failed_refund';
  if (kind === 'poll_reward') return 'poll_reward';
  if (kind === 'gift_payment') return 'gift';
  if (kind === 'router_order') return 'router';
  if (kind === 'withdrawal') return 'withdrawal';
  if (kind === 'subscription_payment') {
    if (desc.includes('устройств') || desc.includes('device')) return 'devices';
    if (desc.includes('трафик') || desc.includes('traffic') || desc.includes(' гб') || desc.includes(' gb')) {
      return 'traffic';
    }
    if (
      desc.includes('стран') ||
      desc.includes('country') ||
      desc.includes('countries') ||
      desc.includes('сервер') ||
      desc.includes('server')
    ) {
      return 'servers';
    }
    if (desc.includes('переход на тариф') || desc.includes('смен') || desc.includes('switch tariff')) {
      return 'tariff_switch';
    }
    return 'subscription';
  }
  return kind || 'other';
}

export function transactionCategoryLabelKey(category: string): string {
  const map: Record<string, string> = {
    deposit: 'deposit',
    referral_reward: 'referralReward',
    refund: 'refund',
    failed_refund: 'failedRefund',
    poll_reward: 'pollReward',
    gift: 'giftPayment',
    router: 'routerOrder',
    withdrawal: 'withdrawal',
    devices: 'devicesPurchase',
    traffic: 'trafficPurchase',
    servers: 'serversPurchase',
    tariff_switch: 'tariffSwitch',
    subscription: 'subscriptionPayment',
  };
  return map[category] || 'otherOperation';
}

export function transactionBadgeClass(category: string): string {
  if (['deposit', 'referral_reward', 'refund', 'poll_reward'].includes(category)) {
    return 'badge-success';
  }
  if (['devices', 'traffic', 'servers', 'tariff_switch'].includes(category)) {
    return 'badge-warning';
  }
  if (['subscription', 'withdrawal', 'gift', 'router'].includes(category)) {
    return 'badge-error';
  }
  return 'badge-neutral';
}

export function isIncomeTransactionType(type: string): boolean {
  return INCOME_TYPES.has(type?.toLowerCase?.() ?? '');
}

export function isExpenseTransactionType(type: string): boolean {
  return EXPENSE_TYPES.has(type?.toLowerCase?.() ?? '');
}
