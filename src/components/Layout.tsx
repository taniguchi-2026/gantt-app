import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useIsDemoUser } from '@/store/authStore';
import { ThemeToggle } from './ThemeToggle';
import { cn } from '@/utils/cn';

const NAV = [
  { to: '/', label: 'ダッシュボード', icon: '◧' },
  { to: '/gantt', label: 'ガントチャート', icon: '▦' },
];

export function Layout() {
  const user = useAuthStore((s) => s.user);
  const signOut = useAuthStore((s) => s.signOut);
  const isDemo = useIsDemoUser();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  // デモモードの判定（未ログイン or demoアカウント）
  const isDemoMode = !user || isDemo;

  const handleSignOut = async () => {
    await signOut();
    navigate('/', { replace: true });
  };

  return (
    <div className="flex h-screen flex-col bg-slate-50 dark:bg-slate-950">
      <header className="z-20 flex h-14 shrink-0 items-center justify-between border-b border-slate-200 bg-white px-4 dark:border-slate-800 dark:bg-slate-900">
        <div className="flex items-center gap-3">
          <button
            className="btn-ghost px-2 md:hidden"
            onClick={() => setMobileOpen((v) => !v)}
            aria-label="メニュー"
          >
            ☰
          </button>
          <div className="flex items-center gap-2">
            <div className="h-7 w-7 rounded-md bg-brand-600 text-center text-lg leading-7 text-white">
              編
            </div>
            <span className="text-base font-semibold text-slate-900 dark:text-slate-100">
              編集部 進捗管理
            </span>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <ThemeToggle />
          {user ? (
            <>
              <span className="hidden text-xs text-slate-500 sm:inline dark:text-slate-400">
                {user.email}
              </span>
              <button onClick={handleSignOut} className="btn-secondary">
                ログアウト
              </button>
            </>
          ) : (
            <button onClick={() => navigate('/login')} className="btn-ghost text-xs">
              管理者ログイン
            </button>
          )}
        </div>
      </header>

      {/* デモモードバナー */}
      {isDemoMode && (
        <div className="flex shrink-0 items-center justify-center gap-2 bg-amber-100 px-4 py-1.5 text-center text-xs text-amber-900 dark:bg-amber-900/30 dark:text-amber-100">
          <span>👀</span>
          <span>
            <strong>デモモード</strong>: ドラッグや編集はその場で反映されますが、
            <strong>保存されません</strong>（リロードで元に戻ります）
          </span>
        </div>
      )}

      <div className="flex min-h-0 flex-1">
        <aside
          className={cn(
            'z-10 w-56 shrink-0 border-r border-slate-200 bg-white p-3 dark:border-slate-800 dark:bg-slate-900',
            'md:block',
            mobileOpen ? 'absolute inset-y-0 left-0 block h-full pt-16' : 'hidden'
          )}
        >
          <nav className="flex flex-col gap-1">
            {NAV.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  cn(
                    'flex items-center gap-2 rounded-md px-3 py-2 text-sm transition',
                    isActive
                      ? 'bg-brand-50 text-brand-700 dark:bg-brand-900/40 dark:text-brand-200'
                      : 'text-slate-600 hover:bg-slate-100 dark:text-slate-300 dark:hover:bg-slate-800'
                  )
                }
              >
                <span className="text-base">{item.icon}</span>
                <span>{item.label}</span>
              </NavLink>
            ))}
          </nav>
        </aside>

        <main className="min-w-0 flex-1 overflow-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
