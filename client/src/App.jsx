import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import Layout from './components/Layout';
import ProtectedRoute from './components/ProtectedRoute';
import ItemFeedPage from './pages/items/ItemFeedPage';
import PostItemPage from './pages/items/PostItemPage';
import ItemDetailPage from './pages/items/ItemDetailPage';
import ReviewClaimsPage from './pages/claims/ReviewClaimsPage';
import ClaimsPortalPage from './pages/claims/ClaimsPortalPage';
import MyActivityPage from './pages/activity/MyActivityPage';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import AdminDashboardPage from './pages/admin/AdminDashboardPage';

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Layout>
          <Routes>
            <Route path="/" element={<ItemFeedPage />} />
            <Route path="/post" element={<PostItemPage />} />
            <Route path="/items/:id" element={<ItemDetailPage />} />
            <Route
              path="/items/:id/claims"
              element={
                <ProtectedRoute>
                  <ReviewClaimsPage />
                </ProtectedRoute>
              }
            />
            <Route path="/claims" element={<ClaimsPortalPage />} />
            <Route
              path="/activity"
              element={
                <ProtectedRoute>
                  <MyActivityPage />
                </ProtectedRoute>
              }
            />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route
              path="/admin"
              element={
                <ProtectedRoute requiredRole="admin">
                  <AdminDashboardPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Layout>
      </AuthProvider>
    </BrowserRouter>
  );
}
