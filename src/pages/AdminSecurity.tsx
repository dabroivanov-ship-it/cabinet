import { useNavigate } from 'react-router';
import { useTranslation } from 'react-i18next';
import { PermissionGate } from '@/components/auth/PermissionGate';
import { usePlatform } from '@/platform/hooks/usePlatform';

const BackIcon = () => (
  <svg
    className="h-5 w-5 text-dark-400"
    fill="none"
    viewBox="0 0 24 24"
    stroke="currentColor"
    strokeWidth={2}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 19.5L8.25 12l7.5-7.5" />
  </svg>
);

interface LogCardProps {
  title: string;
  description: string;
  to: string;
  onClick: () => void;
}

function LogCard({ title, description, onClick }: LogCardProps) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex w-full flex-col rounded-xl border border-dark-700 bg-dark-800/80 p-4 text-left transition-colors hover:border-accent-500/40 hover:bg-dark-800"
    >
      <span className="text-sm font-semibold text-dark-100">{title}</span>
      <span className="mt-1 text-xs text-dark-400">{description}</span>
    </button>
  );
}

export default function AdminSecurity() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const { capabilities } = usePlatform();

  return (
    <div className="animate-fade-in">
      <div className="mb-6 flex items-center gap-3">
        {!capabilities.hasBackButton && (
          <button
            type="button"
            onClick={() => navigate('/admin')}
            className="flex h-10 w-10 items-center justify-center rounded-xl border border-dark-700 bg-dark-800 transition-colors hover:border-dark-600"
            aria-label={t('admin.security.back')}
          >
            <BackIcon />
          </button>
        )}
        <div>
          <h1 className="text-xl font-semibold text-dark-100">{t('admin.security.title')}</h1>
          <p className="text-sm text-dark-400">{t('admin.security.subtitle')}</p>
        </div>
      </div>

      <div className="space-y-8">
        <PermissionGate permissions={['roles:read', 'roles:assign', 'users:read']}>
          <div className="space-y-3">
            <h2 className="text-sm font-medium uppercase tracking-wide text-dark-500">
              {t('admin.security.accessSection')}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <PermissionGate permission="roles:read">
                <LogCard
                  title={t('admin.nav.roles')}
                  description={t('admin.panel.rolesDesc')}
                  to="/admin/roles"
                  onClick={() => navigate('/admin/roles')}
                />
              </PermissionGate>
              <PermissionGate permission="roles:assign">
                <LogCard
                  title={t('admin.nav.roleAssign')}
                  description={t('admin.panel.roleAssignDesc')}
                  to="/admin/roles/assign"
                  onClick={() => navigate('/admin/roles/assign')}
                />
              </PermissionGate>
              <PermissionGate permission="roles:read">
                <LogCard
                  title={t('admin.nav.policies')}
                  description={t('admin.panel.policiesDesc')}
                  to="/admin/policies"
                  onClick={() => navigate('/admin/policies')}
                />
              </PermissionGate>
              <PermissionGate permission="users:read">
                <LogCard
                  title={t('admin.nav.ipControl')}
                  description={t('admin.panel.ipControlDesc')}
                  to="/admin/security/ip-control"
                  onClick={() => navigate('/admin/security/ip-control')}
                />
              </PermissionGate>
            </div>
          </div>
        </PermissionGate>

        <PermissionGate permission="audit_log:read">
          <div className="space-y-3">
            <h2 className="text-sm font-medium uppercase tracking-wide text-dark-500">
              {t('admin.security.logsSection')}
            </h2>
            <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              <LogCard
                title={t('admin.nav.loginAttempts')}
                description={t('admin.security.loginAttemptsDesc')}
                to="/admin/security/login-attempts"
                onClick={() => navigate('/admin/security/login-attempts')}
              />
              <LogCard
                title={t('admin.nav.auditErrors')}
                description={t('admin.security.auditErrorsDesc')}
                to="/admin/security/errors"
                onClick={() => navigate('/admin/security/errors')}
              />
              <LogCard
                title={t('admin.nav.auditLog')}
                description={t('admin.security.auditLogDesc')}
                to="/admin/security/audit-log"
                onClick={() => navigate('/admin/security/audit-log')}
              />
              <LogCard
                title={t('admin.nav.siteErrors')}
                description={t('admin.security.siteErrorsDesc')}
                to="/admin/security/site-errors"
                onClick={() => navigate('/admin/security/site-errors')}
              />
            </div>
          </div>
        </PermissionGate>
      </div>
    </div>
  );
}
