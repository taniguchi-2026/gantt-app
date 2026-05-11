import { useThemeStore } from '@/store/themeStore';

export function ThemeToggle() {
  const theme = useThemeStore((s) => s.theme);
  const toggle = useThemeStore((s) => s.toggle);

  return (
    <button
      onClick={toggle}
      className="btn-ghost px-2"
      aria-label={theme === 'dark' ? 'ライトモードに切替' : 'ダークモードに切替'}
      title={theme === 'dark' ? 'ライトモード' : 'ダークモード'}
    >
      {theme === 'dark' ? '☀' : '☾'}
    </button>
  );
}
