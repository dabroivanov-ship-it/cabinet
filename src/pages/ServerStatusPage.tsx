import MarketingLayout from './marketing/MarketingLayout';
import { MarketingServerStatus } from '../components/marketing/MarketingServerStatus';

export default function ServerStatusPage() {
  return (
    <MarketingLayout
      title="Статус серверов — VPN BRO"
      description="Актуальный статус серверов VPN BRO: доступность узлов и состояние сети в реальном времени."
      path="/server-status"
    >
      <main>
        <MarketingServerStatus />
      </main>
    </MarketingLayout>
  );
}
