import AnimatedBrandTitle from './AnimatedBrandTitle';

type LoginSplashProps = {
  title?: string;
};

/** Full-screen splash loader for the login page (orbiting rings + brand title). */
export default function LoginSplash({ title = 'VPN' }: LoginSplashProps) {
  return (
    <div
      className="login-splash-screen flex min-h-[100dvh] items-center justify-center"
      role="status"
      aria-live="polite"
      aria-label="Loading"
    >
      <div className="login-splash-scene login-splash-scene--title">
        <div className="login-splash-floor" aria-hidden />
        <div className="login-splash-ring login-splash-ring-1" aria-hidden />
        <div className="login-splash-ring login-splash-ring-2" aria-hidden />
        <div className="login-splash-ring login-splash-ring-3" aria-hidden />
        <div className="login-splash-orbit" aria-hidden>
          <div className="login-splash-dot" />
        </div>
        <AnimatedBrandTitle title={title} variant="splash" className="login-splash-title" />
      </div>
    </div>
  );
}
