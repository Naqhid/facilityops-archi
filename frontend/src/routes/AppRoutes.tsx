import { Route, Routes } from 'react-router-dom';
import AppLayout from '../layouts/AppLayout';
import AssetsPage from '../pages/AssetsPage';
import BuildingsPage from '../pages/BuildingsPage';
import DashboardPage from '../pages/DashboardPage';
import DepartmentsPage from '../pages/DepartmentsPage';
import FloorsPage from '../pages/FloorsPage';
import LoginPage from '../pages/LoginPage';
import NotFoundPage from '../pages/NotFoundPage';
import RoomsPage from '../pages/RoomsPage';
import ProtectedRoute from './ProtectedRoute';

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="departments" element={<DepartmentsPage />} />
          <Route path="buildings" element={<BuildingsPage />} />
          <Route path="floors" element={<FloorsPage />} />
          <Route path="rooms" element={<RoomsPage />} />
          <Route path="assets" element={<AssetsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
