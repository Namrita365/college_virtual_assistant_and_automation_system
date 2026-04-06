import React, { useContext, useState, useEffect } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import { Menu, X, Home, FileText, AlertCircle, Calendar, Briefcase, LogOut, Users, UserCircle } from 'lucide-react';

const Layout = () => {
    const { user, logout } = useContext(AuthContext);
    const [sidebarOpen, setSidebarOpen] = useState(false);
    const [stats, setStats] = useState({ pending_certificates: 0, resolved_complaints: 0 }); // Note: API returns resolved, we'll need to update API to return active complaints if we want an active badge
    const [pendingCertificates, setPendingCertificates] = useState(0);
    const [activeComplaints, setActiveComplaints] = useState(0);

    const location = useLocation();

    useEffect(() => {
        if (user && (user.role === 'Staff' || user.role === 'Admin')) {
            fetchNotificationStats();
            // Fetch every minute to keep badges updated
            const interval = setInterval(fetchNotificationStats, 60000);
            return () => clearInterval(interval);
        }
    }, [user]);

    const fetchNotificationStats = async () => {
        try {
            // Reusing the UserDashboardStats API or we can just fetch the AdminStats if admin
            if (user.role === 'Admin') {
                const res = await api.get('admin/stats/');
                // admin stats returns active_complaints natively
                setActiveComplaints(res.data.active_complaints);
                // Admin stats doesn't return pending certs natively, we might need to fetch dashboard stats too
                const dashRes = await api.get('dashboard/stats/');
                setPendingCertificates(dashRes.data.pending_certificates);
            } else {
                const res = await api.get('dashboard/stats/');
                setPendingCertificates(res.data.pending_certificates);
                // For Staff, dashboard stats only returns resolved. We'll show certificates for now.
                // To get active complaints perfectly, we'd need a backend tweak. 
            }
        } catch (error) {
            console.error("Failed to fetch notification stats", error);
        }
    };

    const navLinks = [
        { name: 'Dashboard', path: user?.role === 'Admin' ? '/admin/dashboard' : '/', icon: Home, roles: ['Student', 'Staff', 'Admin'] },
        { name: 'User Management', path: '/admin/users', icon: Users, roles: ['Admin'] },
        { name: 'Certificates', path: '/certificates', icon: FileText, roles: ['Student', 'Admin'], badge: pendingCertificates > 0 ? pendingCertificates : null },
        { name: 'Complaints', path: '/complaints', icon: AlertCircle, roles: ['Student', 'Staff', 'Admin'], badge: activeComplaints > 0 ? activeComplaints : null },
        { name: 'Events', path: '/events', icon: Calendar, roles: ['Student', 'Staff', 'Admin'] },
        { name: 'Placement Assistant', path: '/placement', icon: Briefcase, roles: ['Student', 'Staff'] },
    ];

    if (!user) return <Outlet />; // For login/register pages which don't have the sidebar

    return (
        <div className="min-h-screen bg-gray-50 flex">
            {/* Mobile Sidebar Overlay */}
            {sidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-40 lg:hidden"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar */}
            <aside className={`fixed lg:static w-64 h-full bg-white shadow-xl z-50 transform ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'} lg:translate-x-0 transition-transform duration-300 ease-in-out`}>
                <div className="h-full flex flex-col">
                    <div className="p-6 pb-2 border-b border-gray-100 flex justify-between items-center">
                        <div>
                            <h1 className="text-2xl font-bold text-blue-600">CollegeVA</h1>
                            <p className="text-xs text-gray-500 uppercase tracking-wider mt-1">{user.role} Portal</p>
                        </div>
                        <button className="lg:hidden text-gray-500 hover:text-gray-900" onClick={() => setSidebarOpen(false)}>
                            <X size={24} />
                        </button>
                    </div>

                    <div className="flex-1 overflow-y-auto px-4 py-6 space-y-2">
                        {navLinks.filter(link => {
                            if (!link.roles.includes(user.role)) return false;
                            if (link.name === 'Complaints' && user.role === 'Staff' && !user.is_grievance_officer) return false;
                            return true;
                        }).map((link) => {
                            const Icon = link.icon;
                            // Exact match for root or dashboard, startsWith for others
                            const isActive = (link.path === '/' || link.path === '/admin/dashboard')
                                ? location.pathname === link.path
                                : location.pathname.startsWith(link.path);

                            return (
                                <Link
                                    key={link.name}
                                    to={link.path}
                                    onClick={() => setSidebarOpen(false)}
                                    className={`flex items-center space-x-3 px-4 py-3 rounded-xl transition-all duration-200 ${isActive
                                        ? 'bg-blue-50 text-blue-600 font-semibold shadow-sm'
                                        : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                                        }`}
                                >
                                    <div className="flex items-center gap-3">
                                        <Icon size={20} className={isActive ? "text-blue-500" : "text-gray-400"} />
                                        <span>{link.name}</span>
                                    </div>
                                    {(link.badge && (user.role === 'Staff' || user.role === 'Admin')) && (
                                        <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${isActive ? 'bg-blue-600 text-white' : 'bg-red-500 text-white'}`}>
                                            {link.badge}
                                        </span>
                                    )}
                                </Link>
                            )
                        })}
                    </div>

                    <div className="p-4 border-t border-gray-100">
                        <div className="flex items-center space-x-3 px-4 py-3 mb-2 rounded-xl bg-gray-50">
                            <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-600 flex items-center justify-center font-bold">
                                {user.name.charAt(0)}
                            </div>
                            <div className="flex-1 overflow-hidden">
                                <p className="text-sm font-semibold text-gray-900 truncate">{user.name}</p>
                                <p className="text-xs text-gray-500 truncate">{user.email}</p>
                                <Link
                                    to="/profile"
                                    onClick={() => setSidebarOpen(false)}
                                    className="text-xs text-blue-600 font-medium hover:text-blue-700 hover:underline mt-1 inline-flex items-center gap-1"
                                >
                                    View Profile <UserCircle size={12} />
                                </Link>
                            </div>
                        </div>
                        <button
                            onClick={logout}
                            className="w-full flex items-center justify-center space-x-2 px-4 py-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors border border-transparent hover:border-red-100"
                        >
                            <LogOut size={18} />
                            <span>Logout</span>
                        </button>
                    </div>
                </div>
            </aside>

            {/* Main Content */}
            <main className="flex-1 min-w-0 flex flex-col h-screen overflow-hidden">
                {/* Mobile Header */}
                <header className="lg:hidden bg-white shadow-sm border-b border-gray-100 h-16 flex items-center px-4 shrink-0">
                    <button onClick={() => setSidebarOpen(true)} className="text-gray-500 hover:text-gray-900 focus:outline-none">
                        <Menu size={24} />
                    </button>
                    <h1 className="ml-4 text-xl font-bold text-gray-900 truncate">CollegeVA</h1>
                </header>

                {/* Page Content */}
                <div className="flex-1 overflow-auto p-4 md:p-8">
                    <div className="max-w-7xl mx-auto">
                        <Outlet />
                    </div>
                </div>
            </main>
        </div>
    );
};

export default Layout;
