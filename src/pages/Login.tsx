import { useState, type FormEvent } from 'react';
import { Navigate, useLocation, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useUIStore } from '@/store/uiStore';
import { ThemeToggle } from '@/components/ThemeToggle';

const DEMO_EMAIL = 'demo@example.com';
const DEMO_PASSWORD = 'demo1234';

export function LoginPage() {
  const user = useAuthStore((s) => s.user);
  const initialized = useAuthStore((s) => s.initialized);
  const signIn = useAuthStore((s) => s.signIn);
  const loading = useAuthStore((s) => s.loading);
  const pushToast = useUIStore((s) => s.pushToast);

  const navigate = useNavigate();
  const location = useLocation();
  const from = (location.state as { from?: string } | null)?.from ?? '/';

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);

  if (initialized && user) {
    return <Navigate to={from} replace />;
  }

  const handleLogin = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    try {
      await signIn(email, password);
      pushToast({ type: 'success', message: 'ログインしました' });
      navigate(from, { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ログインに失敗しました';
      setError(msg);
    }
  };

  const handleDemoLogin = async () => {
    setEmail(DEMO_EMAIL);
    setPassword(DEMO_PASSWORD);
    setError(null);
    try {
      await signIn(DEMO_EMAIL, DEMO_PASSWORD);
      pushToast({ type: 'success', message: 'デモアカウントでログインしました' });
      navigate(from, { replace: true });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'ログインに失敗しました';
      setError(msg);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-slate-100 to-brand-50 p-4 dark:from-slate-950 dark:to-brand-950">
      <div className="absolute right-4 top-4">
        <ThemeToggle />
      </div>
      <div className="w-full max-w-sm">
        <div className="card-pad space-y-5">
          <div className="text-center">
            <div className="mx-auto mb-2 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-600 text-2xl text-white">
              編
            </div>
            <h1 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
              編集部 進捗管理
            </h1>
            <p className="mt-1 text-xs text-slate-500">
              管理者ログイン（一般訪問者はログイン不要です）
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="mt-2 text-xs text-brand-600 hover:underline dark:text-brand-300"
            >
              ← ログインせずにデモを見る
            </button>
          </div>

          <form onSubmit={handleLogin} className="space-y-3">
            <div>
              <label className="label">メールアドレス</label>
              <input
                type="email"
                className="input"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                autoComplete="email"
              />
            </div>
            <div>
              <label className="label">パスワード</label>
              <input
                type="password"
                className="input"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                autoComplete="current-password"
              />
            </div>
            {error && (
              <p className="rounded-md bg-rose-50 px-3 py-2 text-xs text-rose-700 dark:bg-rose-900/30 dark:text-rose-200">
                {error}
              </p>
            )}
            <button type="submit" className="btn-primary w-full" disabled={loading}>
              {loading ? 'ログイン中...' : 'ログイン'}
            </button>
          </form>

          <div className="border-t border-slate-200 pt-3 dark:border-slate-800">
            <button
              onClick={handleDemoLogin}
              disabled={loading}
              className="btn-secondary w-full"
            >
              デモアカウントでログイン（書き込みも保存されません）
            </button>
            <p className="mt-2 text-center text-[11px] text-slate-500">
              {DEMO_EMAIL} / {DEMO_PASSWORD}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
