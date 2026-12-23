import { Route, Routes } from 'react-router-dom';
import AppLayout from '../layouts/AppLayout';
import AssetsPage from '../pages/AssetsPage';
import AssetAssignmentsPage from '../pages/AssetAssignmentsPage';
import AssignmentHistoryPage from '../pages/AssignmentHistoryPage';
import EmployeesPage from '../pages/EmployeesPage';
import MaintenanceRequestsPage from '../pages/MaintenanceRequestsPage';
import AssetAssignmentReportPage from '../pages/reports/AssetAssignmentReportPage';
import AssetRegisterReportPage from '../pages/reports/AssetRegisterReportPage';
import BuildingSummaryReportPage from '../pages/reports/BuildingSummaryReportPage';
import MaintenanceRequestReportPage from '../pages/reports/MaintenanceRequestReportPage';
import WorkOrderReportPage from '../pages/reports/WorkOrderReportPage';
import WorkOrderDetailPage from '../pages/WorkOrderDetailPage';
import WorkOrdersPage from '../pages/WorkOrdersPage';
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
          <Route path="employees" element={<EmployeesPage />} />
          <Route path="assets" element={<AssetsPage />} />
          <Route path="assignments" element={<AssetAssignmentsPage />} />
          <Route path="assignment-history" element={<AssignmentHistoryPage />} />
          <Route path="maintenance-requests" element={<MaintenanceRequestsPage />} />
          <Route path="work-orders" element={<WorkOrdersPage />} />
          <Route path="work-orders/:id" element={<WorkOrderDetailPage />} />
          <Route path="reports/asset-register" element={<AssetRegisterReportPage />} />
          <Route path="reports/asset-assignments" element={<AssetAssignmentReportPage />} />
          <Route path="reports/maintenance-requests" element={<MaintenanceRequestReportPage />} />
          <Route path="reports/work-orders" element={<WorkOrderReportPage />} />
          <Route path="reports/building-summary" element={<BuildingSummaryReportPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
