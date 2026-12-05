import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { Layout } from './components/Layout';
import { ToastContainer } from './components/ui';
import { AppProvider, useApp } from './context/AppContext';
import { AccountsPage } from './pages/AccountsPage';
import { DashboardPage } from './pages/DashboardPage';
import { HRPage } from './pages/HRPage';
import { LoginPage } from './pages/LoginPage';
import { ProjectDetailPage } from './pages/ProjectDetailPage';
import { ProjectsPage } from './pages/ProjectsPage';

const RequireAuth: React.FC = () => {
  const { currentUser } = useApp();
  const location = useLocation();

  if (!currentUser) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }
  return <Layout />;
};

const LoginRoute: React.FC = () => {
  const { currentUser } = useApp();
  const location = useLocation();
  const from = (location.state as { from?: { pathname?: string; search?: string } } | null)?.from;

  if (currentUser) {
    const target = from?.pathname && from.pathname !== '/login'
      ? `${from.pathname}${from.search ?? ''}`
      : '/';
    return <Navigate to={target} replace />;
  }
  return <LoginPage />;
};

const AppRoutes: React.FC = () => {
  const { toasts, dismissToast } = useApp();

  return (
    <>
      <Routes>
        <Route path="/login" element={<LoginRoute />} />

        <Route element={<RequireAuth />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/cong-trinh" element={<ProjectsPage />} />
          <Route path="/cong-trinh/:id" element={<ProjectDetailPage />} />

          <Route path="/nhan-su" element={<Navigate to="/nhan-su/cham-cong" replace />} />
          <Route path="/nhan-su/cham-cong" element={<HRPage activeTab="ATTENDANCE" />} />
          <Route path="/nhan-su/bang-luong" element={<HRPage activeTab="PAYROLL" />} />
          <Route path="/nhan-su/nhan-vien" element={<HRPage activeTab="EMPLOYEES" />} />
          <Route path="/nhan-su/ctv" element={<HRPage activeTab="COLLABORATORS" />} />

          <Route path="/tai-khoan" element={<AccountsPage />} />
        </Route>

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>

      <ToastContainer toasts={toasts} onDismiss={dismissToast} />
    </>
  );
};

export default function App() {
  return (
    <BrowserRouter>
      <AppProvider>
        <AppRoutes />
      </AppProvider>
    </BrowserRouter>
  );
}
