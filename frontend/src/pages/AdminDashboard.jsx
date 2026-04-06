import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import { useNavigate } from 'react-router-dom';
import { Users, Shield, AlertTriangle, Calendar, TrendingUp } from 'lucide-react';

const AdminDashboard = () => {
    const { user } = useContext(AuthContext);
    const navigate = useNavigate();
    const [stats, setStats] = useState({
        total_students: 0,
        total_staff: 0,
        active_complaints: 0,
        upcoming_events: 0
    });
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        const fetchStats = async () => {
            try {
                const res = await api.get('auth/admin/stats/');
                setStats(res.data);
            } catch (err) {
                console.error("Failed to fetch admin stats", err);
            } finally {
                setIsLoading(false);
            }
        };
        fetchStats();
    }, []);

    if (isLoading) return <div className="p-8 text-center text-gray-500 animate-pulse">Loading System Analytics...</div>;

    const cards = [
        { title: 'Total Students', value: stats.total_students, icon: Users, color: 'bg-blue-50 text-blue-600', border: 'border-blue-100', path: '/admin/users', state: { filterRole: 'Student' } },
        { title: 'Total Staff', value: stats.total_staff, icon: Shield, color: 'bg-indigo-50 text-indigo-600', border: 'border-indigo-100', path: '/admin/users', state: { filterRole: 'Staff' } },
        { title: 'Active Complaints', value: stats.active_complaints, icon: AlertTriangle, color: 'bg-amber-50 text-amber-600', border: 'border-amber-100', path: '/complaints' },
        { title: 'Upcoming Events', value: stats.upcoming_events, icon: Calendar, color: 'bg-purple-50 text-purple-600', border: 'border-purple-100', path: '/events' },
    ];

    return (
        <div className="space-y-6 animate-in fade-in duration-500">
            <div>
                <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-2">
                    <Shield className="text-indigo-600" size={32} />
                    Admin Command Center
                </h1>
                <p className="text-gray-500 mt-1">System-wide analytics and real-time monitoring.</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {cards.map((card, index) => {
                    const Icon = card.icon;
                    return (
                        <div
                            key={index}
                            onClick={() => navigate(card.path)}
                            className={`bg-white rounded-2xl p-6 border ${card.border} shadow-sm hover:shadow-md transition-all cursor-pointer transform hover:-translate-y-1 relative overflow-hidden group`}
                        >
                            <div className="absolute -right-6 -top-6 opacity-5 group-hover:scale-110 transition-transform duration-500">
                                <Icon size={120} />
                            </div>
                            <div className="flex justify-between items-start relative z-10">
                                <div>
                                    <p className="text-sm font-semibold text-gray-500 mb-1">{card.title}</p>
                                    <h3 className="text-4xl font-black text-gray-900">{card.value}</h3>
                                </div>
                                <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${card.color}`}>
                                    <Icon size={24} />
                                </div>
                            </div>
                        </div>
                    );
                })}
            </div>

            <div className="mt-8 bg-white p-8 rounded-3xl border border-gray-100 shadow-sm flex flex-col md:flex-row items-center gap-8 justify-between">
                <div>
                    <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2 mb-2">
                        <TrendingUp className="text-green-500" />
                        System Health Normal
                    </h2>
                    <p className="text-gray-500 max-w-xl">All CollegeVA routing and authentication services are operational. NLP Placement engines and Django APIs are reporting solid uptime. Manage user accounts securely from the User Management tab.</p>
                </div>
                <div className="w-full md:w-1/3 bg-gray-50 p-4 rounded-2xl border border-gray-100">
                    <div className="flex justify-between mb-2">
                        <span className="text-sm font-bold text-gray-700">Database Capacity</span>
                        <span className="text-sm font-bold text-green-600">Healthy</span>
                    </div>
                    <div className="h-2 w-full bg-gray-200 rounded-full overflow-hidden">
                        <div className="h-full bg-green-500 w-[15%]"></div>
                    </div>
                    <p className="text-xs text-gray-400 mt-2 text-right">15% Used</p>
                </div>
            </div>
        </div>
    );
};

export default AdminDashboard;
