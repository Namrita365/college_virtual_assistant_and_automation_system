import React, { useContext, useEffect, useState } from 'react';
import { AuthContext } from '../context/AuthContext';
import { BookOpen, CheckCircle, Clock } from 'lucide-react';
import { useNavigate, Navigate } from 'react-router-dom';
import api from '../services/api';

const Dashboard = () => {
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const [statCounts, setStatCounts] = useState({
        pending_certificates: 0,
        resolved_complaints: 0,
        events_registered: 0
    });
    const [isLoading, setIsLoading] = useState(true);

    if (user?.role === 'Admin') {
        return <Navigate to="/admin/dashboard" replace />;
    }

    useEffect(() => {
        const fetchDashboardStats = async () => {
            try {
                const res = await api.get('auth/dashboard/stats/');
                setStatCounts(res.data);
            } catch (err) {
                console.error("Failed to fetch dashboard stats", err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchDashboardStats();
    }, []);

    const stats = [
        ...(user?.role === 'Student' ? [{ label: 'Pending Certificates', value: statCounts.pending_certificates, icon: Clock, color: 'text-amber-500', bg: 'bg-amber-100', path: '/certificates' }] : []),
        { label: 'Resolved Complaints', value: statCounts.resolved_complaints, icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-100', path: '/complaints' },
        { label: 'Events Registered', value: statCounts.events_registered, icon: BookOpen, color: 'text-blue-500', bg: 'bg-blue-100', path: '/events' },
    ];

    return (
        <div className="space-y-6">
            <div className="bg-white rounded-2xl p-8 shadow-sm border border-gray-100 primary-gradient">
                <h1 className="text-3xl font-bold text-white mb-2">Welcome, {user?.name}!</h1>
                <p className="text-blue-100">Here's what's happening in your CollegeVA portal today.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {isLoading ? (
                    <div className="col-span-3 text-center py-10 text-gray-500 animate-pulse">Loading dashboard statistics...</div>
                ) : (
                    stats.map((stat, idx) => (
                        <div
                            key={idx}
                            onClick={() => navigate(stat.path)}
                            className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex items-center space-x-4 hover:shadow-md hover:border-blue-200 transition-all cursor-pointer transform hover:-translate-y-1"
                        >
                            <div className={`p-4 rounded-xl ${stat.bg}`}>
                                <stat.icon className={`h-8 w-8 ${stat.color}`} />
                            </div>
                            <div>
                                <p className="text-sm font-medium text-gray-500">{stat.label}</p>
                                <p className="text-2xl font-bold text-gray-900">{stat.value}</p>
                            </div>
                        </div>
                    ))
                )}
            </div>

            {/* Quick Actions / Recent Activity - Placeholders */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mt-8">
                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h2 className="text-lg font-bold text-gray-900 mb-4">Quick Actions</h2>
                    <div className="space-y-3">
                        {user?.role === 'Student' && (
                            <button
                                onClick={() => navigate('/certificates')}
                                className="w-full text-left px-4 py-3 rounded-xl border border-gray-200 hover:border-blue-500 hover:bg-blue-50 transition-all font-medium text-gray-700"
                            >
                                Apply for a new Certificate
                            </button>
                        )}
                        <button
                            onClick={() => navigate('/complaints')}
                            className="w-full text-left px-4 py-3 rounded-xl border border-gray-200 hover:border-blue-500 hover:bg-blue-50 transition-all font-medium text-gray-700"
                        >
                            {user?.role === 'Staff' ? 'View Complaints' : 'Register a Complaint'}
                        </button>
                        <button
                            onClick={() => navigate('/placement')}
                            className="w-full text-left px-4 py-3 rounded-xl border border-gray-200 hover:border-blue-500 hover:bg-blue-50 transition-all font-medium text-gray-700"
                        >
                            {user?.role === 'Staff' ? 'Placement Prep' : 'Prepare for AI Interview'}
                        </button>
                    </div>
                </div>

                <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100">
                    <h2 className="text-lg font-bold text-gray-900 mb-4">Recent Activity</h2>
                    <div className="text-center py-10 text-gray-500">
                        No recent activity recorded.
                    </div>
                </div>
            </div>
        </div>
    );
};

export default Dashboard;
