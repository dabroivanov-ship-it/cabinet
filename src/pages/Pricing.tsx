import { useTranslation } from 'react-i18next';

import { PricingTab } from '../components/info/PricingTab';
import { WebBackButton } from '../components/WebBackButton';

export default function Pricing() {
  const { t } = useTranslation();

  return (
    <div className="animate-fade-in space-y-4">
      <div className="flex items-center gap-3">
        <WebBackButton to="/" />
        <div>
          <h1 className="text-xl font-bold text-dark-100 sm:text-2xl">{t('pricing.title')}</h1>
          <p className="text-sm text-dark-400">{t('pricing.subtitle')}</p>
        </div>
      </div>
      <PricingTab />
    </div>
  );
}
