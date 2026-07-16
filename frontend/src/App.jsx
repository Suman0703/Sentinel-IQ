import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import Login from './pages/Login';
import SocDashboard from './pages/SocDashboard';
import EmployeePortal from './pages/EmployeePortal';
import CustomerPortal from './pages/CustomerPortal';

const ProtectedRoute = ({ children, allowedRoles }) => {
    const { user } = useAuth();
    if (!user) return <Navigate to="/login" replace />;
    if (allowedRoles && !allowedRoles.includes(user.role)) {
        return <Navigate to={user.role === 'SOC_ADMIN' ? '/soc' : '/employee'} replace />;
    }
    return children;
};

export default function App() {
    return (
        <AuthProvider>
            <Router>
                <Routes>
                    <Route path="/login" element={<Login />} />
                    <Route path="/customer" element={<CustomerPortal />} />
                    <Route path="/soc" element={
                        <ProtectedRoute allowedRoles={['SOC_ADMIN', 'SUPER_ADMIN']}>
                            <SocDashboard />
                        </ProtectedRoute>
                    } />
                    <Route path="/employee" element={
                        <ProtectedRoute allowedRoles={['EMPLOYEE', 'BRANCH_MANAGER']}>
                            <EmployeePortal />
                        </ProtectedRoute>
                    } />
                    <Route path="*" element={<Navigate to="/login" replace />} />
                </Routes>
            </Router>
        </AuthProvider>
    );
}