import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import LandingPage from './pages/LandingPage';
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
                    {/* Public Landing Page */}
                    <Route path="/" element={<LandingPage />} />
                    
                    {/* Authentication Gateway */}
                    <Route path="/login" element={<Login />} />
                    
                    {/* Public Customer Transparency Portal */}
                    <Route path="/customer" element={<CustomerPortal />} />
                    
                    {/* Secure Enterprise Portals */}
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
                    
                    {/* Fallback Route */}
                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </Router>
        </AuthProvider>
    );
}