import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Layout from './components/Layout';
import Login from './pages/Login';
import EmployeeDashboard from './pages/employee/Dashboard';
import ApplyLeave from './pages/employee/ApplyLeave';
import LeaveHistory from './pages/employee/LeaveHistory';
import Profile from './pages/employee/Profile';
import HRDashboard from './pages/hr/Dashboard';
import EmployeeManagement from './pages/hr/EmployeeManagement';
import LeaveApproval from './pages/hr/LeaveApproval';
import Reports from './pages/hr/Reports';
import Attendance from './pages/hr/Attendance';
import Settings from './pages/hr/Settings';
import Notifications from './pages/Notifications';
import Calendar from './pages/Calendar';

const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  
  if (loading) return <div className="flex items-center justify-center h-screen"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600"></div></div>;
  if (!user) return <Navigate to="/login" />;
  if (allowedRoles && !allowedRoles.includes(user.role)) return <Navigate to="/" />;
  
  return children;
};

const AppRoutes = () => {
  const { user } = useAuth();

  return (
    <Routes>
      <Route path="/login" element={user ? <Navigate to="/" /> : <Login />} />
      
      {/* Redirect root based on role */}
      <Route path="/" element={
        <ProtectedRoute>
          {user?.role === 'employee' ? <Navigate to="/dashboard" /> : <Navigate to="/hr/dashboard" />}
        </ProtectedRoute>
      } />

      {/* Employee Routes */}
      <Route path="/dashboard" element={<ProtectedRoute><Layout><EmployeeDashboard /></Layout></ProtectedRoute>} />
      <Route path="/apply-leave" element={<ProtectedRoute><Layout><ApplyLeave /></Layout></ProtectedRoute>} />
      <Route path="/leave-history" element={<ProtectedRoute><Layout><LeaveHistory /></Layout></ProtectedRoute>} />
      <Route path="/profile" element={<ProtectedRoute><Layout><Profile /></Layout></ProtectedRoute>} />
      <Route path="/notifications" element={<ProtectedRoute><Layout><Notifications /></Layout></ProtectedRoute>} />
      <Route path="/calendar" element={<ProtectedRoute><Layout><Calendar /></Layout></ProtectedRoute>} />

      {/* HR/Admin Routes */}
      <Route path="/hr/dashboard" element={<ProtectedRoute allowedRoles={['hr', 'admin', 'manager']}><Layout><HRDashboard /></Layout></ProtectedRoute>} />
      <Route path="/hr/employees" element={<ProtectedRoute allowedRoles={['hr', 'admin', 'manager']}><Layout><EmployeeManagement /></Layout></ProtectedRoute>} />
      <Route path="/hr/leave-approval" element={<ProtectedRoute allowedRoles={['hr', 'admin', 'manager']}><Layout><LeaveApproval /></Layout></ProtectedRoute>} />
      <Route path="/hr/reports" element={<ProtectedRoute allowedRoles={['hr', 'admin', 'manager']}><Layout><Reports /></Layout></ProtectedRoute>} />
      <Route path="/hr/attendance" element={<ProtectedRoute allowedRoles={['hr', 'admin', 'manager']}><Layout><Attendance /></Layout></ProtectedRoute>} />
      <Route path="/hr/settings" element={<ProtectedRoute allowedRoles={['hr', 'admin']}><Layout><Settings /></Layout></ProtectedRoute>} />

      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <AppRoutes />
      </Router>
    </AuthProvider>
  );
}

export default App;
