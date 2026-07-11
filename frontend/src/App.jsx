import { Navigate, Route, Routes } from "react-router-dom";
import { Layout } from "./components/Layout.jsx";
import { useAuth } from "./context/AuthContext.jsx";
import { AdminPage } from "./pages/AdminPage.jsx";
import { AnalyticsPage } from "./pages/AnalyticsPage.jsx";
import { DashboardPage } from "./pages/DashboardPage.jsx";
import { DistributorsPage } from "./pages/DistributorsPage.jsx";
import { HistoryPage } from "./pages/HistoryPage.jsx";
import { LoginPage } from "./pages/LoginPage.jsx";
import { SalesmanWorkflowPage } from "./pages/SalesmanWorkflowPage.jsx";
import { TadaPage } from "./pages/TadaPage.jsx";

const Protected = ({ children, roles }) => {
  const { isAuthenticated, loading, user } = useAuth();

  if (loading) {
    return <div className="grid min-h-screen place-items-center bg-slate-100 text-sm font-semibold text-slate-600">Loading application</div>;
  }

  if (!isAuthenticated) return <Navigate to="/login" replace />;
  if (roles && !roles.includes(user.role)) return <Navigate to="/" replace />;

  return children;
};

const RoleHome = () => {
  const { user } = useAuth();
  return user?.role === "salesman" ? <Navigate to="/workflow" replace /> : <DashboardPage />;
};

export const App = () => {
  const { isAuthenticated } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={isAuthenticated ? <Navigate to="/" replace /> : <LoginPage />} />
      <Route
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route index element={<RoleHome />} />
        <Route path="/workflow" element={<SalesmanWorkflowPage />} />
        <Route path="/distributors" element={<DistributorsPage />} />
        <Route path="/history" element={<HistoryPage />} />
        <Route path="/tada" element={<TadaPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route
          path="/admin"
          element={
            <Protected roles={["admin"]}>
              <AdminPage />
            </Protected>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
};
