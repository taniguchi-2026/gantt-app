import { useEffect } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { useAuthStore } from '@/store/authStore';
import { useThemeStore } from '@/store/themeStore';
import { Layout } from '@/components/Layout';
import { ToastViewport } from '@/components/Toast';
import { LoginPage } from '@/pages/Login';
import { DashboardPage } from '@/pages/Dashboard';
import { GanttPage } from '@/pages/Gantt';
import { ProjectDetailPage } from '@/pages/ProjectDetail';

export default function App() {
  const init = useAuthStore((s) => s.init);
  const applyTheme = useThemeStore((s) => s.apply);

  useEffect(() => {
    applyTheme();
    init();
  }, [init, applyTheme]);

  return (
    <BrowserRouter>
      <ToastViewport />
      <Routes>
        {/* ログインは任意（管理者専用） */}
        <Route path="/login" element={<LoginPage />} />

        {/* ログイン不要で全ページにアクセス可能 */}
        <Route element={<Layout />}>
          <Route index element={<DashboardPage />} />
          <Route path="gantt" element={<GanttPage />} />
          <Route path="projects/:id" element={<ProjectDetailPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}
