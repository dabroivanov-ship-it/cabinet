import { useState, useEffect, useMemo, useCallback, useRef } from 'react';
import { useNavigate, useLocation, Link } from 'react-router';
import { useTranslation } from 'react-i18next';
import { useQuery } from '@tanstack/react-query';
import { useAuthStore } from '../store/auth';
import { useShallow } from 'zustand/shallow';
import { authApi } from '../api/auth';
import { isValidEmail } from '../utils/validation';
import {
  brandingApi,
  getCachedBranding,
  preloadLogo,
  setCachedBranding,
  type BrandingInfo,
  type EmailAuthEnabled,
} from '../api/branding';
import { getAndClearReturnUrl, isValidRedirectUrl, tokenStorage } from '../utils/token';
import { isInTelegramWebApp, getTelegramInitData, useTelegramSDK } from '../hooks/useTelegramSDK';
import { closeMiniApp } from '@telegram-apps/sdk-react';
import LanguageSwitcher from '../components/LanguageSwitcher';
import TelegramLoginButton from '../components/TelegramLoginButton';
import OAuthProviderIcon from '../components/OAuthProviderIcon';
import { saveOAuthState } from '../utils/oauth';
import { getPendingReferralCode } from '../utils/referral';
import { captureCampaignFromUrl } from '../utils/campaign';
import PasswordVisibilityToggle from '../components/PasswordVisibilityToggle';
import { AnimatePresence, motion } from 'framer-motion';
import LoginSplash from '../components/LoginSplash';
import BrandLogo from '../components/BrandLogo';
import LoginPlanet from '../components/LoginPlanet';
import { usePageSeo } from '../hooks/usePageSeo';

const LOGIN_SPLASH_MIN_MS = 1500;
const LOGIN_SPLASH_MAX_MS = 4000;

type PasswordFieldProps = {
  id: string;
  name: string;
  value: string;
  onChange: (value: string) => void;
  visible: boolean;
  onToggle: () => void;
  autoComplete: string;
  labelShow: string;
  labelHide: string;
};

function PasswordField({
  id,
  name,
  value,
  onChange,
  visible,
  onToggle,
  autoComplete,
  labelShow,
  labelHide,
}: PasswordFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const valueRef = useRef(value);
  valueRef.current = value;
  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;
  const [maskLength, setMaskLength] = useState(value.length);

  useEffect(() => {
    const input = inputRef.current;
    if (!input) return;

    const syncFromDom = () => {
      const domValue = input.value ?? '';
      setMaskLength(domValue.length);
      if (domValue !== valueRef.current) {
        onChangeRef.current(domValue);
      }
    };

    syncFromDom();
    const events = ['input', 'change', 'focus', 'blur', 'animationstart'];
    events.forEach((event) => input.addEventListener(event, syncFromDom));
    const timers = [100, 400, 1000].map((ms) => window.setTimeout(syncFromDom, ms));

    return () => {
      events.forEach((event) => input.removeEventListener(event, syncFromDom));
      timers.forEach((timer) => window.clearTimeout(timer));
    };
  }, []);

  useEffect(() => {
    const input = inputRef.current;
    if (input && input.value === value && maskLength !== value.length) {
      setMaskLength(value.length);
    }
  }, [value, maskLength]);

  return (
    <div className="relative">
      <input
        ref={inputRef}
        id={id}
        name={name}
        type={visible ? 'text' : 'password'}
        autoComplete={autoComplete}
        required
        className={`input pr-11 ${visible ? '' : 'caret-transparent selection:bg-transparent'}`}
        style={
          visible
            ? undefined
            : {
                color: 'transparent',
                WebkitTextFillColor: 'transparent',
                caretColor: 'transparent',
              }
        }
        placeholder="********"
        value={value}
        onChange={(e) => {
          setMaskLength(e.target.value.length);
          onChange(e.target.value);
        }}
      />
      {!visible && (
        <span
          aria-hidden
          className="pointer-events-none absolute inset-y-0 left-4 right-11 z-10 flex items-center overflow-hidden whitespace-nowrap text-sm text-dark-100"
        >
          {'*'.repeat(maskLength)}
        </span>
      )}
      <PasswordVisibilityToggle
        visible={visible}
        onToggle={onToggle}
        labelShow={labelShow}
        labelHide={labelHide}
      />
    </div>
  );
}

export default function Login() {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const {
    isAuthenticated,
    isLoading: isAuthInitializing,
    loginWithTelegram,
    loginWithEmail,
    registerWithEmail,
  } = useAuthStore(
    useShallow((state) => ({
      isAuthenticated: state.isAuthenticated,
      isLoading: state.isLoading,
      loginWithTelegram: state.loginWithTelegram,
      loginWithEmail: state.loginWithEmail,
      registerWithEmail: state.registerWithEmail,
    })),
  );

  // Re-capture if user landed directly on /login?campaign= (also runs at auth store import)
  useEffect(() => {
    captureCampaignFromUrl();
  }, []);

  // Get referral code from localStorage (captured from ?ref= param at module level in auth store)
  const referralCode = getPendingReferralCode() || '';

  const [authMode, setAuthMode] = useState<'login' | 'register'>(() =>
    referralCode ? 'register' : 'login',
  );
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [firstName, setFirstName] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [loginSuccess, setLoginSuccess] = useState(false);
  const holdAuthRedirectRef = useRef(false);
  const [isTelegramWebApp, setIsTelegramWebApp] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState<string | null>(null);
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const [forgotPasswordEmail, setForgotPasswordEmail] = useState('');
  const [forgotPasswordSent, setForgotPasswordSent] = useState(false);
  const [forgotPasswordLoading, setForgotPasswordLoading] = useState(false);
  const [forgotPasswordError, setForgotPasswordError] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [splashDone, setSplashDone] = useState(false);
  const splashStartedAt = useRef(Date.now());
  // Telegram safe area insets
  const { safeAreaInset, contentSafeAreaInset } = useTelegramSDK();
  const safeTop = Math.max(safeAreaInset.top, contentSafeAreaInset.top);
  const safeBottom = Math.max(safeAreaInset.bottom, contentSafeAreaInset.bottom);

  // Получаем URL для возврата после авторизации
  const getReturnUrl = useCallback(() => {
    const stateFrom = (location.state as { from?: string })?.from;
    if (stateFrom && stateFrom !== '/login' && isValidRedirectUrl(stateFrom)) {
      return stateFrom;
    }
    const savedUrl = getAndClearReturnUrl();
    if (savedUrl && savedUrl !== '/login' && isValidRedirectUrl(savedUrl)) {
      return savedUrl;
    }
    return '/';
  }, [location.state]);

  // Fetch branding with unified cache
  const cachedBranding = useMemo(() => getCachedBranding(), []);

  const { data: branding } = useQuery<BrandingInfo>({
    queryKey: ['branding'],
    queryFn: async () => {
      const data = await brandingApi.getBranding();
      setCachedBranding(data);
      await preloadLogo(data);
      return data;
    },
    staleTime: 60000,
    initialData: cachedBranding ?? undefined,
    initialDataUpdatedAt: 0,
  });

  // Check if email auth is enabled
  const { data: emailAuthConfig } = useQuery<EmailAuthEnabled>({
    queryKey: ['email-auth-enabled'],
    queryFn: brandingApi.getEmailAuthEnabled,
    staleTime: 60000,
  });
  const isEmailAuthEnabled = emailAuthConfig?.enabled ?? true;

  // Fetch enabled OAuth providers
  const { data: oauthData } = useQuery({
    queryKey: ['oauth-providers'],
    queryFn: authApi.getOAuthProviders,
    staleTime: 60000,
  });
  const oauthProviders = Array.isArray(oauthData?.providers) ? oauthData.providers : [];

  const [oauthLoading, setOauthLoading] = useState<string | null>(null);

  const handleOAuthLogin = async (provider: string) => {
    setError('');
    setOauthLoading(provider);
    try {
      const { authorize_url, state } = await authApi.getOAuthAuthorizeUrl(provider);

      // Validate redirect URL — only allow HTTPS to prevent open redirect
      let parsed: URL;
      try {
        parsed = new URL(authorize_url);
      } catch {
        throw new Error('Invalid OAuth redirect URL');
      }
      if (parsed.protocol !== 'https:') {
        throw new Error('Invalid OAuth redirect URL');
      }

      saveOAuthState(state, provider);
      window.location.href = authorize_url;
    } catch {
      setError(t('auth.oauthError', 'Authorization was denied or failed'));
      setOauthLoading(null);
    }
  };

  const appName = branding ? branding.name : import.meta.env.VITE_APP_NAME || 'VPN';
  const logoLetter = branding?.logo_letter || import.meta.env.VITE_APP_LOGO || 'V';
  const hasCustomLogo = branding?.has_custom_logo || false;
  const logoUrl = branding ? brandingApi.getLogoUrl(branding) : null;

  usePageSeo({
    title: `${appName} — вход в кабинет`,
    description: `Вход в личный кабинет ${appName}: управление подпиской VPN, приложениями и роутерами.`,
    path: '/login',
    noIndex: true,
  });

  // Splash: min duration for animation, then reveal login when auth store is ready
  useEffect(() => {
    const finishSplash = () => {
      const elapsed = Date.now() - splashStartedAt.current;
      const delay = Math.max(350, LOGIN_SPLASH_MIN_MS - elapsed);
      const timer = window.setTimeout(() => setSplashDone(true), delay);
      return () => window.clearTimeout(timer);
    };

    if (!isAuthInitializing) {
      return finishSplash();
    }

    const maxTimer = window.setTimeout(() => setSplashDone(true), LOGIN_SPLASH_MAX_MS);
    return () => window.clearTimeout(maxTimer);
  }, [isAuthInitializing]);

  useEffect(() => {
    if (isAuthenticated && !loginSuccess && !holdAuthRedirectRef.current) {
      navigate(getReturnUrl(), { replace: true });
    }
  }, [isAuthenticated, loginSuccess, navigate, getReturnUrl]);

  // Try Telegram WebApp authentication on mount (with auto-retry on 401)
  // Wait for auth store initialization to complete to avoid race conditions
  // with stale tokens triggering interceptor refresh/redirect loops
  useEffect(() => {
    // Don't attempt Telegram auth until store initialization is done
    if (isAuthInitializing) return;

    const tryTelegramAuth = async () => {
      const initData = getTelegramInitData();
      if (!isInTelegramWebApp() || !initData) return;

      setIsTelegramWebApp(true);
      setIsLoading(true);

      const MAX_RETRIES = 1;
      for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
        try {
          await loginWithTelegram(initData);
          navigate(getReturnUrl(), { replace: true });
          return;
        } catch (err) {
          const error = err as { response?: { status?: number; data?: { detail?: string } } };
          const status = error.response?.status;
          const detail = error.response?.data?.detail;
          if (import.meta.env.DEV)
            console.warn(`Telegram auth attempt ${attempt + 1} failed:`, status, detail);

          if (status === 401 && attempt < MAX_RETRIES) {
            await new Promise((r) => setTimeout(r, 1500));
            continue;
          }

          // Show backend error detail if available, otherwise generic message
          setError(detail || t('auth.telegramRequired'));
        }
      }

      setIsLoading(false);
    };

    tryTelegramAuth();
  }, [isAuthInitializing, loginWithTelegram, navigate, t, getReturnUrl]);

  const handleRetryTelegramAuth = () => {
    // Clear ALL cached auth state to prevent stale token/initData loops
    tokenStorage.clearTokens();
    sessionStorage.removeItem('tapps/launchParams');
    sessionStorage.removeItem('telegram_init_data');
    localStorage.removeItem('cabinet-auth');
    localStorage.removeItem('tg_user_id');

    try {
      // Close miniapp — Telegram will provide fresh initData on reopen
      closeMiniApp();
    } catch {
      // If closeMiniApp fails, force a clean page reload
      window.location.reload();
    }
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading || loginSuccess) return;
    setError('');
    setLoginSuccess(false);

    // Валидация email
    if (!email.trim() || !isValidEmail(email.trim())) {
      setError(t('auth.invalidEmail', 'Please enter a valid email address'));
      return;
    }

    if (authMode === 'register') {
      // Валидация для регистрации
      if (password !== confirmPassword) {
        setError(t('auth.passwordMismatch', 'Passwords do not match'));
        return;
      }
      if (password.length < 8) {
        setError(t('auth.passwordTooShort', 'Password must be at least 8 characters'));
        return;
      }
    }

    setIsLoading(true);

    try {
      if (authMode === 'login') {
        holdAuthRedirectRef.current = true;
        await loginWithEmail(email, password);
        setIsLoading(false);
        setLoginSuccess(true);
        await new Promise((resolve) => window.setTimeout(resolve, 750));
        navigate(getReturnUrl(), { replace: true });
      } else {
        const result = await registerWithEmail(
          email,
          password,
          firstName || undefined,
          referralCode || undefined,
        );
        // Show "check your email" screen
        setRegisteredEmail(result.email);
      }
    } catch (err: unknown) {
      holdAuthRedirectRef.current = false;
      const error = err as { response?: { status?: number; data?: { detail?: string } } };
      const status = error.response?.status;
      const detail = error.response?.data?.detail;

      if (status === 400 && detail?.includes('already registered')) {
        setError(t('auth.emailAlreadyRegistered', 'This email is already registered'));
      } else if (status === 401 || status === 403) {
        if (detail?.includes('verify your email')) {
          setError(t('auth.emailNotVerified', 'Please verify your email first'));
        } else {
          setError(t('auth.invalidCredentials', 'Invalid email or password'));
        }
      } else if (status === 429) {
        setError(t('auth.tooManyAttempts', 'Too many attempts. Please try again later'));
      } else {
        setError(detail || t('common.error'));
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setForgotPasswordError('');

    if (!forgotPasswordEmail.trim() || !isValidEmail(forgotPasswordEmail.trim())) {
      setForgotPasswordError(t('auth.invalidEmail', 'Please enter a valid email address'));
      return;
    }

    setForgotPasswordLoading(true);
    try {
      await authApi.forgotPassword(forgotPasswordEmail.trim());
      setForgotPasswordSent(true);
    } catch (err: unknown) {
      const error = err as { response?: { status?: number; data?: { detail?: string } } };
      const detail = error.response?.data?.detail;
      setForgotPasswordError(detail || t('common.error'));
    } finally {
      setForgotPasswordLoading(false);
    }
  };

  const closeForgotPasswordModal = () => {
    setShowForgotPassword(false);
    setForgotPasswordEmail('');
    setForgotPasswordSent(false);
    setForgotPasswordError('');
  };

  const switchAuthMode = (mode: 'login' | 'register') => {
    if (mode === authMode) return;
    setLoginSuccess(false);
    setAuthMode(mode);
    setError('');
    if (mode === 'login') {
      setConfirmPassword('');
    }
  };

  return (
    <>
      <AnimatePresence>
        {!splashDone && (
          <motion.div
            key="login-splash"
            className="fixed inset-0 z-[200]"
            initial={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.65, ease: [0.22, 1, 0.36, 1] }}
          >
            <LoginSplash title={appName} />
          </motion.div>
        )}
      </AnimatePresence>

      <motion.div
        className="relative min-h-[100dvh] overflow-x-hidden overflow-y-auto"
        initial={{ opacity: 0 }}
        animate={
          splashDone
            ? { opacity: 1, pointerEvents: 'auto' as const }
            : { opacity: 0, pointerEvents: 'none' as const }
        }
        transition={{ duration: 0.75, ease: [0.22, 1, 0.36, 1], delay: splashDone ? 0.08 : 0 }}
      >
        <div className="pointer-events-none fixed inset-0 bg-gradient-to-br from-dark-950 via-dark-900 to-dark-950" />
        <div className="pointer-events-none fixed inset-0 bg-[radial-gradient(ellipse_at_top,_var(--tw-gradient-stops))] from-accent-500/10 via-transparent to-transparent" />
        <div
          aria-hidden
          className="pointer-events-none fixed -left-24 -top-24 h-64 w-64 rounded-full bg-accent-500/20 blur-3xl sm:h-96 sm:w-96"
        />
        <div
          aria-hidden
          className="pointer-events-none fixed -bottom-24 -right-24 h-64 w-64 rounded-full bg-accent-400/15 blur-3xl sm:h-96 sm:w-96"
        />
        <div className="fixed inset-0 z-0">
          <LoginPlanet ready={splashDone} />
          <div
            aria-hidden
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(5,7,13,0.08)_0%,rgba(5,7,13,0.5)_58%,rgba(5,7,13,0.9)_100%)]"
          />
        </div>

        {/* Top bar: logo (как на главной) + nav + language */}
        <div
          className="fixed inset-x-0 z-50 border-b border-dark-700/40 bg-dark-950/70 backdrop-blur-xl"
          style={{
            paddingTop: safeTop > 0 ? `${safeTop}px` : 'env(safe-area-inset-top, 0px)',
          }}
        >
          <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-3 px-4 sm:h-20 sm:px-6 lg:px-10">
            <Link to="/" className="flex min-w-0 items-center gap-2" aria-label={appName}>
              <BrandLogo
                appName={appName}
                logoLetter={logoLetter}
                hasCustomLogo={hasCustomLogo}
                logoUrl={logoUrl}
                className="h-9 w-9 flex-shrink-0 rounded-xl text-sm shadow-md"
              />
              <span className="truncate font-display text-sm font-bold tracking-wide text-dark-50">
                {appName}
              </span>
            </Link>

            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <nav
                className="hidden min-w-0 items-center gap-x-3 overflow-x-auto whitespace-nowrap scrollbar-hide sm:flex sm:gap-x-4"
                aria-label="Навигация по сайту"
              >
                <Link
                  to="/server-status"
                  className="shrink-0 text-xs font-semibold uppercase tracking-[0.14em] text-dark-400 transition-colors hover:text-dark-100"
                >
                  Статус
                </Link>
                <Link
                  to="/routers"
                  className="shrink-0 text-xs font-semibold uppercase tracking-[0.14em] text-dark-400 transition-colors hover:text-dark-100"
                >
                  Роутеры
                </Link>
                <Link
                  to="/guides"
                  className="shrink-0 text-xs font-semibold uppercase tracking-[0.14em] text-dark-400 transition-colors hover:text-dark-100"
                >
                  Инструкции
                </Link>
              </nav>
              <div className="shrink-0">
                <LanguageSwitcher />
              </div>
            </div>
          </div>
        </div>

        {/* Full-screen planet background + centered auth form */}
        <div
          className="relative z-10 flex min-h-[100dvh] w-full items-center justify-center px-4 sm:px-6"
          style={{
            paddingTop:
              safeTop > 0
                ? `${safeTop + 80}px`
                : 'calc(5rem + env(safe-area-inset-top, 0px))',
            paddingBottom:
              safeBottom > 0
                ? `${safeBottom + 24}px`
                : 'calc(1.5rem + env(safe-area-inset-bottom, 0px))',
          }}
        >
          <motion.div
            className="relative w-full max-w-md"
            initial={{ opacity: 0, y: 24, scale: 0.98 }}
            animate={
              splashDone ? { opacity: 1, y: 0, scale: 1 } : { opacity: 0, y: 24, scale: 0.98 }
            }
            transition={{ duration: 0.6, ease: [0.22, 1, 0.36, 1], delay: splashDone ? 0.16 : 0 }}
          >
            <div className="space-y-4 sm:space-y-5">
          {/* Referral Banner */}
          {referralCode && isEmailAuthEnabled && (
            <motion.div
              className="rounded-xl border border-accent-500/30 bg-accent-500/10 p-2.5 text-center"
              initial={{ opacity: 0, y: 10 }}
              animate={splashDone ? { opacity: 1, y: 0 } : { opacity: 0, y: 10 }}
              transition={{
                duration: 0.5,
                ease: [0.22, 1, 0.36, 1],
                delay: splashDone ? 0.32 : 0,
              }}
            >
              <div className="flex items-center justify-center gap-2 text-accent-400">
                <svg
                  className="h-4 w-4 flex-shrink-0"
                  fill="none"
                  viewBox="0 0 24 24"
                  stroke="currentColor"
                  strokeWidth={1.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"
                  />
                </svg>
                <span className="text-xs font-medium">{t('auth.referralInvite')}</span>
              </div>
            </motion.div>
          )}

          {/* Auth mode tabs */}
          {isEmailAuthEnabled && !registeredEmail && !showForgotPassword && (
            <div
              className="mx-auto flex w-full max-w-xs rounded-2xl border border-dark-700/60 bg-dark-900/70 p-1 shadow-lg shadow-black/20 backdrop-blur-xl"
              role="tablist"
              aria-label={t('auth.authorization', 'Авторизация')}
            >
              {(['login', 'register'] as const).map((mode) => {
                const active = authMode === mode;
                return (
                  <button
                    key={mode}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => switchAuthMode(mode)}
                    className={`relative flex-1 rounded-xl px-4 py-2 text-sm font-semibold transition-colors ${
                      active ? 'text-dark-50' : 'text-dark-400 hover:text-dark-200'
                    }`}
                  >
                    {active && (
                      <motion.span
                        layoutId="auth-mode-tab"
                        className="absolute inset-0 rounded-xl border border-accent-500/30 bg-accent-500/20 shadow-[inset_0_1px_0_rgba(255,255,255,0.08)]"
                        transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                      />
                    )}
                    <span className="relative z-10">
                      {mode === 'login' ? t('auth.login') : t('auth.register', 'Register')}
                    </span>
                  </button>
                );
              })}
            </div>
          )}

          {/* Check Email Screen */}
          <AnimatePresence mode="wait" initial={false}>
            {registeredEmail ? (
              <motion.div
                key="check-email"
                className="card border-dark-700/40 bg-dark-900/75 backdrop-blur-xl text-center"
                initial={{ opacity: 0, y: 16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -16, scale: 0.97 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              >
                <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-success-500/20">
                  <svg
                    className="h-7 w-7 text-success-400"
                    fill="none"
                    viewBox="0 0 24 24"
                    stroke="currentColor"
                    strokeWidth={1.5}
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
                    />
                  </svg>
                </div>
                <h2 className="mb-2 text-lg font-bold text-dark-50">
                  {t('auth.checkEmail', 'Check your email')}
                </h2>
                <p className="mb-3 text-sm text-dark-400">
                  {t('auth.verificationSent', 'We sent a verification link to:')}
                </p>
                <p className="mb-4 text-sm font-medium text-accent-400">{registeredEmail}</p>
                <p className="mb-5 text-xs text-dark-500">
                  {t(
                    'auth.clickLinkToVerify',
                    'Click the link in the email to verify your account and log in.',
                  )}
                </p>
                <button
                  onClick={() => {
                    setRegisteredEmail(null);
                    setAuthMode('login');
                  }}
                  className="btn-secondary w-full"
                >
                  {t('auth.backToLogin', 'Back to login')}
                </button>
              </motion.div>
            ) : (
              /* Main auth card */
              <motion.div
                key="auth-card"
                className="card border-dark-700/40 bg-dark-900/75 backdrop-blur-xl"
                initial={{ opacity: 0, y: 16, scale: 0.97 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: -16, scale: 0.97 }}
                transition={{ duration: 0.4, ease: [0.22, 1, 0.36, 1] }}
              >
                {error && (
                  <div className="mb-4 rounded-xl border border-error-500/30 bg-error-500/10 px-4 py-2.5 text-sm text-error-400">
                    {error}
                  </div>
                )}

                {/* Email auth section */}
                {isEmailAuthEnabled && (
                  <div className="space-y-4 pb-1 pt-1">
                    {showForgotPassword ? (
                      /* Forgot password screen - replaces login/register */
                      forgotPasswordSent ? (
                        <div className="space-y-4 text-center">
                          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-success-500/20">
                            <svg
                              className="h-6 w-6 text-success-400"
                              fill="none"
                              viewBox="0 0 24 24"
                              stroke="currentColor"
                              strokeWidth={1.5}
                            >
                              <path
                                strokeLinecap="round"
                                strokeLinejoin="round"
                                d="M21.75 6.75v10.5a2.25 2.25 0 01-2.25 2.25h-15a2.25 2.25 0 01-2.25-2.25V6.75m19.5 0A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25m19.5 0v.243a2.25 2.25 0 01-1.07 1.916l-7.5 4.615a2.25 2.25 0 01-2.36 0L3.32 8.91a2.25 2.25 0 01-1.07-1.916V6.75"
                              />
                            </svg>
                          </div>
                          <p className="text-sm font-medium text-dark-100">
                            {t('auth.checkEmail', 'Check your email')}
                          </p>
                          <p className="text-xs text-dark-400">
                            {t(
                              'auth.passwordResetSent',
                              'If an account exists with this email, we sent password reset instructions.',
                            )}
                          </p>
                          <button
                            type="button"
                            onClick={closeForgotPasswordModal}
                            className="text-sm text-accent-400 transition-colors hover:text-accent-300"
                          >
                            {t('common.back', 'Back')}
                          </button>
                        </div>
                      ) : (
                        <div className="space-y-4">
                          <p className="text-center text-sm text-dark-400">
                            {t(
                              'auth.forgotPasswordHint',
                              'Enter your email and we will send you instructions to reset your password.',
                            )}
                          </p>
                          <form onSubmit={handleForgotPassword} className="space-y-3">
                            <div>
                              <label htmlFor="forgotEmail" className="label">
                                Email
                              </label>
                              <input
                                id="forgotEmail"
                                type="email"
                                value={forgotPasswordEmail}
                                onChange={(e) => setForgotPasswordEmail(e.target.value)}
                                placeholder="you@example.com"
                                className="input"
                                autoFocus
                              />
                            </div>
                            {forgotPasswordError && (
                              <p className="text-sm text-error-400">{forgotPasswordError}</p>
                            )}
                            <button
                              type="submit"
                              disabled={forgotPasswordLoading}
                              className="btn-primary w-full py-2.5"
                            >
                              {forgotPasswordLoading ? (
                                <span className="flex items-center justify-center gap-2">
                                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                  {t('common.loading')}
                                </span>
                              ) : (
                                t('auth.sendResetLink', 'Send reset link')
                              )}
                            </button>
                          </form>
                          <div className="text-center">
                            <button
                              type="button"
                              onClick={closeForgotPasswordModal}
                              className="text-sm text-dark-400 transition-colors hover:text-dark-200"
                            >
                              {t('common.back', 'Back')}
                            </button>
                          </div>
                        </div>
                      )
                    ) : (
                      /* Normal login / register */
                      <>
                        <form className="space-y-3" onSubmit={handleEmailSubmit}>
                          <AnimatePresence mode="wait" initial={false}>
                            <motion.div
                              key={authMode}
                              initial={{ opacity: 0, x: authMode === 'login' ? -14 : 14 }}
                              animate={{ opacity: 1, x: 0 }}
                              exit={{ opacity: 0, x: authMode === 'login' ? 14 : -14 }}
                              transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                              className="space-y-3"
                            >
                              {authMode === 'register' && (
                                <div>
                                  <label htmlFor="firstName" className="label">
                                    {t('auth.firstName', 'First Name')}
                                  </label>
                                  <input
                                    id="firstName"
                                    name="firstName"
                                    type="text"
                                    autoComplete="given-name"
                                    className="input"
                                    placeholder={t(
                                      'auth.firstNamePlaceholder',
                                      'Your name (optional)',
                                    )}
                                    value={firstName}
                                    onChange={(e) => setFirstName(e.target.value)}
                                  />
                                </div>
                              )}

                              <div>
                                <label htmlFor="email" className="label">
                                  {t('auth.email')}
                                </label>
                                <input
                                  id="email"
                                  name="email"
                                  type="email"
                                  autoComplete="email"
                                  required
                                  className="input"
                                  placeholder="you@example.com"
                                  value={email}
                                  onChange={(e) => setEmail(e.target.value)}
                                />
                              </div>

                              <div>
                                <label htmlFor="password" className="label">
                                  {t('auth.password')}
                                </label>
                                <PasswordField
                                  id="password"
                                  name="password"
                                  value={password}
                                  onChange={setPassword}
                                  visible={showPassword}
                                  onToggle={() => setShowPassword((v) => !v)}
                                  autoComplete={
                                    authMode === 'login' ? 'current-password' : 'new-password'
                                  }
                                  labelShow={t('auth.showPassword', 'Show password')}
                                  labelHide={t('auth.hidePassword', 'Hide password')}
                                />
                              </div>

                              {authMode === 'register' && (
                                <div>
                                  <label htmlFor="confirmPassword" className="label">
                                    {t('auth.confirmPassword', 'Confirm Password')}
                                  </label>
                                  <PasswordField
                                    id="confirmPassword"
                                    name="confirmPassword"
                                    value={confirmPassword}
                                    onChange={setConfirmPassword}
                                    visible={showConfirmPassword}
                                    onToggle={() => setShowConfirmPassword((v) => !v)}
                                    autoComplete="new-password"
                                    labelShow={t('auth.showPassword', 'Show password')}
                                    labelHide={t('auth.hidePassword', 'Hide password')}
                                  />
                                </div>
                              )}
                            </motion.div>
                          </AnimatePresence>

                          <button
                            type="submit"
                            disabled={isLoading || loginSuccess}
                            aria-label={
                              loginSuccess
                                ? t('auth.loginSuccess', 'Вход выполнен')
                                : undefined
                            }
                            className={`btn mx-auto flex items-center justify-center overflow-hidden py-2.5 transition-[width,padding,border-radius,background-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] ${
                              loginSuccess
                                ? 'rounded-full bg-success-500 px-0 text-white shadow-lg shadow-success-500/25 disabled:cursor-default disabled:opacity-100'
                                : 'btn-primary w-full px-4'
                            }`}
                            style={{ width: loginSuccess ? '3rem' : '100%' }}
                          >
                            <AnimatePresence mode="wait" initial={false}>
                              {loginSuccess ? (
                                <motion.span
                                  key="ok"
                                  initial={{ scale: 0.4, opacity: 0 }}
                                  animate={{ scale: 1, opacity: 1 }}
                                  exit={{ scale: 0.4, opacity: 0 }}
                                  transition={{ type: 'spring', stiffness: 520, damping: 24 }}
                                  className="flex items-center justify-center"
                                >
                                  <svg
                                    viewBox="0 0 24 24"
                                    className="h-5 w-5"
                                    fill="none"
                                    stroke="currentColor"
                                    strokeWidth={2.6}
                                    strokeLinecap="round"
                                    strokeLinejoin="round"
                                    aria-hidden
                                  >
                                    <motion.path
                                      d="M5 12.5l4.5 4.5L19 7.5"
                                      initial={{ pathLength: 0 }}
                                      animate={{ pathLength: 1 }}
                                      transition={{
                                        duration: 0.32,
                                        ease: 'easeOut',
                                        delay: 0.08,
                                      }}
                                    />
                                  </svg>
                                </motion.span>
                              ) : isLoading ? (
                                <motion.span
                                  key="loading"
                                  initial={{ opacity: 0 }}
                                  animate={{ opacity: 1 }}
                                  exit={{ opacity: 0 }}
                                  className="flex items-center justify-center gap-2"
                                >
                                  <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/30 border-t-white" />
                                  {t('common.loading')}
                                </motion.span>
                              ) : (
                                <motion.span
                                  key={authMode}
                                  initial={{ opacity: 0, y: 4 }}
                                  animate={{ opacity: 1, y: 0 }}
                                  exit={{ opacity: 0, y: -4 }}
                                  transition={{ duration: 0.18 }}
                                >
                                  {authMode === 'login'
                                    ? t('auth.login')
                                    : t('auth.register', 'Register')}
                                </motion.span>
                              )}
                            </AnimatePresence>
                          </button>
                        </form>

                        <AnimatePresence mode="wait" initial={false}>
                          {authMode === 'register' ? (
                            <motion.p
                              key="register-footer"
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                              className="text-center text-xs text-dark-500"
                            >
                              {t(
                                'auth.verificationEmailNotice',
                                'After registration, a verification email will be sent to your address',
                              )}
                            </motion.p>
                          ) : (
                            <motion.div
                              key="login-footer"
                              initial={{ opacity: 0, y: 6 }}
                              animate={{ opacity: 1, y: 0 }}
                              exit={{ opacity: 0, y: -6 }}
                              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                              className="text-center"
                            >
                              <button
                                type="button"
                                onClick={() => setShowForgotPassword(true)}
                                className="text-sm text-accent-400 transition-colors hover:text-accent-300"
                              >
                                {t('auth.forgotPassword', 'Forgot password?')}
                              </button>
                            </motion.div>
                          )}
                        </AnimatePresence>
                      </>
                    )}
                  </div>
                )}

                {/* OAuth providers - compact icon row */}
                {oauthProviders.length > 0 && (
                  <div
                    className={`flex flex-wrap items-stretch gap-1.5${isEmailAuthEnabled ? ' mt-3' : ''}`}
                  >
                    {oauthProviders.map((provider) => (
                      <button
                        key={provider.name}
                        type="button"
                        onClick={() => handleOAuthLogin(provider.name)}
                        disabled={oauthLoading !== null}
                        className="flex min-w-[3.5rem] flex-1 flex-col items-center justify-center gap-1 rounded-lg border border-dark-700 bg-dark-800/80 px-2 py-2 transition-all hover:border-dark-600 hover:bg-dark-700 disabled:opacity-50"
                        title={provider.display_name}
                      >
                        {oauthLoading === provider.name ? (
                          <span className="h-4 w-4 animate-spin rounded-full border-2 border-dark-400 border-t-white" />
                        ) : (
                          <OAuthProviderIcon provider={provider.name} className="h-4 w-4" />
                        )}
                        <span className="max-w-full truncate px-0.5 text-[10px] leading-none text-dark-500">
                          {provider.display_name}
                        </span>
                      </button>
                    ))}
                  </div>
                )}

                {oauthProviders.length > 0 && (
                  <div className="my-3 flex items-center gap-3">
                    <div className="h-px flex-1 bg-dark-700" />
                    <span className="text-xs text-dark-500">{t('auth.or', 'or')}</span>
                    <div className="h-px flex-1 bg-dark-700" />
                  </div>
                )}

                {/* Telegram auth section — OIDC / widget for browser, auto-auth in Mini App */}
                <div
                  className={`space-y-3${
                    isEmailAuthEnabled && oauthProviders.length === 0 ? 'mt-4' : ''
                  }`}
                >
                  {isLoading && isTelegramWebApp ? (
                    <div className="py-6 text-center">
                      <div className="mx-auto mb-3 h-8 w-8 animate-spin rounded-full border-2 border-accent-500 border-t-transparent" />
                      <p className="text-sm text-dark-400">{t('auth.authenticating')}</p>
                    </div>
                  ) : isTelegramWebApp && error ? (
                    <div className="space-y-3 text-center">
                      <button
                        onClick={handleRetryTelegramAuth}
                        className="btn-primary mx-auto flex items-center gap-2 px-5 py-2.5"
                      >
                        <svg
                          className="h-4 w-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                          strokeWidth={2}
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            d="M16.023 9.348h4.992v-.001M2.985 19.644v-4.992m0 0h4.992m-4.993 0l3.181 3.183a8.25 8.25 0 0013.803-3.7M4.031 9.865a8.25 8.25 0 0113.803-3.7l3.181 3.182m0-4.991v4.99"
                          />
                        </svg>
                        {t('auth.tryAgain')}
                      </button>
                      <p className="text-xs text-dark-500">
                        {t(
                          'auth.telegramReopenHint',
                          'If the problem persists, close and reopen the app',
                        )}
                      </p>
                    </div>
                  ) : isTelegramWebApp ? null : (
                    <TelegramLoginButton />
                  )}
                </div>
              </motion.div>
            )}
          </AnimatePresence>
            </div>

            <div className="mt-5 flex items-center justify-center gap-5 text-[10px] font-bold uppercase tracking-[0.16em] text-dark-500">
              <Link to="/privacy" className="transition-colors hover:text-dark-200">
                {t('info.privacy', 'Конфиденциальность')}
              </Link>
              <span aria-hidden className="text-dark-700">
                ·
              </span>
              <Link to="/offer" className="transition-colors hover:text-dark-200">
                {t('info.offer', 'Оферта')}
              </Link>
            </div>
          </motion.div>
        </div>
      </motion.div>
    </>
  );
}
