import React, { useState, useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import api from '../services/api';
import { Users, UserPlus, Trash2, Mail, Briefcase, GraduationCap, X, Search, Shield, Filter, Eye, EyeOff, Edit2 } from 'lucide-react';

const UserManagement = () => {
    const location = useLocation();
    const [users, setUsers] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [isCreateModalOpen, setIsCreateModalOpen] = useState(false);
    const [searchTerm, setSearchTerm] = useState('');
    const [roleFilter, setRoleFilter] = useState(location.state?.filterRole || 'All');
    const [visiblePasswords, setVisiblePasswords] = useState({});
    
    // Edit Modal State
    const [isEditModalOpen, setIsEditModalOpen] = useState(false);
    const [editingUserId, setEditingUserId] = useState(null);

    // Modal Form State
    const [role, setRole] = useState('Student');
    const [formData, setFormData] = useState({
        name: '', email: '', password: '', department: '', year: '', roll_number: '', is_grievance_officer: false
    });
    const [formError, setFormError] = useState('');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        fetchUsers();
    }, []);

    const fetchUsers = async () => {
        try {
            const res = await api.get('auth/admin/users/');
            setUsers(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleDelete = async (userId) => {
        if (!window.confirm("Are you VERY sure you want to delete this user? This action cannot be undone.")) return;

        try {
            await api.delete(`auth/admin/users/${userId}/`);
            fetchUsers(); // Refresh
        } catch (err) {
            console.error("Failed to delete user", err);
            alert("Failed to delete user.");
        }
    };

    const handleCreateUser = async (e) => {
        e.preventDefault();
        setFormError('');
        setIsSubmitting(true);

        try {
            const payload = { ...formData, role };
            if (role !== 'Student') {
                delete payload.year; // Staff/Admins don't have years
                delete payload.roll_number;
            }

            await api.post('auth/admin/users/', payload);
            setIsCreateModalOpen(false);
            setFormData({ name: '', email: '', password: '', department: '', year: '', roll_number: '', is_grievance_officer: false });
            fetchUsers();
        } catch (err) {
            setFormError(err.response?.data?.detail || err.response?.data?.email?.[0] || 'Failed to create user.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const openEditModal = (user) => {
        setRole(user.role);
        setEditingUserId(user.id);
        setFormData({
            name: user.name,
            email: user.email,
            department: user.department || '',
            year: user.year || '',
            roll_number: user.roll_number || '',
            password: '', // Keep blank conceptually, unsupported in generic patch
            is_grievance_officer: user.is_grievance_officer || false
        });
        setFormError('');
        setIsEditModalOpen(true);
    };

    const handleEditUser = async (e) => {
        e.preventDefault();
        setFormError('');
        setIsSubmitting(true);

        try {
            const payload = { ...formData, role };
            delete payload.password; // Django serializer doesn't update password securely here
            if (role !== 'Student') {
                delete payload.year;
                delete payload.roll_number;
            }

            await api.patch(`auth/admin/users/${editingUserId}/`, payload);
            setIsEditModalOpen(false);
            setEditingUserId(null);
            fetchUsers();
        } catch (err) {
            setFormError(err.response?.data?.detail || 'Failed to update user.');
        } finally {
            setIsSubmitting(false);
        }
    };

    const filteredUsers = users.filter(u => {
        const matchesSearch = u.name.toLowerCase().includes(searchTerm.toLowerCase()) || u.email.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesRole = roleFilter === 'All' || u.role === roleFilter;
        return matchesSearch && matchesRole;
    });

    const togglePasswordVisibility = (userId) => {
        setVisiblePasswords(prev => ({
            ...prev,
            [userId]: !prev[userId]
        }));
    };

    return (
        <div className="space-y-6">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end gap-4">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                        <Users className="text-indigo-600" size={32} />
                        User Directory
                    </h1>
                    <p className="text-gray-500 mt-1">Manage Student, Staff, and Administrator accounts.</p>
                </div>
                <button
                    onClick={() => setIsCreateModalOpen(true)}
                    className="bg-indigo-600 text-white px-6 py-2.5 rounded-xl font-medium hover:bg-indigo-700 transition-colors shadow-sm flex items-center gap-2"
                >
                    <UserPlus size={18} /> Add New User
                </button>
            </div>

            {/* Table Area */}
            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                <div className="p-4 border-b border-gray-100 bg-gray-50/50 flex flex-col md:flex-row gap-4 justify-between items-center">
                    <div className="relative w-full md:max-w-md">
                        <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                        <input
                            type="text" placeholder="Search users by name or email..."
                            value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full pl-10 pr-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm"
                        />
                    </div>

                    <div className="flex bg-gray-200/50 p-1 rounded-xl w-full md:w-auto">
                        {['All', 'Student', 'Staff', 'Admin'].map(filterOption => (
                            <button
                                key={filterOption}
                                onClick={() => setRoleFilter(filterOption)}
                                className={`flex-1 md:px-4 py-1.5 text-sm font-semibold rounded-lg transition-all ${roleFilter === filterOption ? 'bg-white shadow-sm text-indigo-700' : 'text-gray-500 hover:text-gray-700'}`}
                            >
                                {filterOption}
                            </button>
                        ))}
                    </div>
                </div>

                <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm text-gray-600">
                        <thead className="bg-gray-50 text-gray-900 font-semibold border-b border-gray-100 uppercase tracking-wider text-xs">
                            <tr>
                                <th className="px-6 py-4">User</th>
                                <th className="px-6 py-4">Role / Roll No</th>
                                <th className="px-6 py-4">Department</th>
                                <th className="px-6 py-4">Password</th>
                                <th className="px-6 py-4">Joined</th>
                                <th className="px-6 py-4 text-right">Actions</th>
                            </tr>
                        </thead>
                        <tbody className="divide-y divide-gray-100">
                            {isLoading ? (
                                <tr><td colSpan="6" className="px-6 py-8 text-center text-gray-400">Loading directory...</td></tr>
                            ) : filteredUsers.length === 0 ? (
                                <tr><td colSpan="6" className="px-6 py-8 text-center text-gray-400">No users found.</td></tr>
                            ) : (
                                filteredUsers.map(u => (
                                    <tr key={u.id} className="hover:bg-gray-50/50 transition-colors">
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-3">
                                                <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-white shadow-sm ${u.role === 'Admin' ? 'bg-red-500' : u.role === 'Staff' ? 'bg-indigo-500' : 'bg-blue-500'}`}>
                                                    {u.name.charAt(0)}
                                                </div>
                                                <div>
                                                    <p className="font-bold text-gray-900">{u.name}</p>
                                                    <p className="text-xs text-gray-500 flex items-center gap-1 mt-0.5"><Mail size={10} /> {u.email}</p>
                                                </div>
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">
                                            <div className="flex flex-col gap-1 items-start">
                                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold border ${u.role === 'Admin' ? 'bg-red-50 text-red-700 border-red-200' : u.role === 'Staff' ? 'bg-indigo-50 text-indigo-700 border-indigo-200' : 'bg-blue-50 text-blue-700 border-blue-200'}`}>
                                                    {u.role === 'Admin' && <Shield size={10} className="mr-1" />}
                                                    {u.role}
                                                </span>
                                                {u.role === 'Student' && u.roll_number && (
                                                    <span className="text-xs font-mono text-gray-500 bg-gray-100 px-2 py-0.5 rounded-md border border-gray-200">
                                                        {u.roll_number}
                                                    </span>
                                                )}
                                                {u.role === 'Staff' && u.is_grievance_officer && (
                                                    <span className="text-[10px] font-bold text-red-700 bg-red-100 px-2 py-0.5 rounded-md border border-red-200 uppercase tracking-wider mt-1">
                                                        Grievance Officer
                                                    </span>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">{u.department}</td>
                                        <td className="px-6 py-4">
                                            <div className="flex items-center gap-2">
                                                <span className="font-mono text-xs bg-gray-100 px-2 py-1 rounded border border-gray-200 text-gray-700 min-w-[70px] inline-block text-center">
                                                    {u.raw_password ? (visiblePasswords[u.id] ? u.raw_password : '••••••••') : 'N/A'}
                                                </span>
                                                {u.raw_password && (
                                                    <button 
                                                        onClick={() => togglePasswordVisibility(u.id)} 
                                                        className="text-gray-400 hover:text-indigo-600 transition-colors"
                                                        title={visiblePasswords[u.id] ? "Hide Password" : "Show Password"}
                                                    >
                                                        {visiblePasswords[u.id] ? <EyeOff size={16} /> : <Eye size={16} />}
                                                    </button>
                                                )}
                                            </div>
                                        </td>
                                        <td className="px-6 py-4">{new Date(u.created_at).toLocaleDateString()}</td>
                                        <td className="px-6 py-4 text-right">
                                            <div className="flex justify-end gap-2">
                                                <button
                                                    onClick={() => openEditModal(u)}
                                                    className="text-gray-400 hover:text-indigo-600 hover:bg-indigo-50 p-2 rounded-lg transition-colors"
                                                    title="Edit User"
                                                >
                                                    <Edit2 size={18} />
                                                </button>
                                                <button
                                                    onClick={() => handleDelete(u.id)}
                                                    className="text-red-400 hover:text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors"
                                                    title="Delete User"
                                                >
                                                    <Trash2 size={18} />
                                                </button>
                                            </div>
                                        </td>
                                    </tr>
                                ))
                            )}
                        </tbody>
                    </table>
                </div>
            </div>

            {/* CREATE USER MODAL */}
            {isCreateModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-gray-50">
                            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2"><UserPlus size={20} /> Create New Account</h2>
                            <button onClick={() => setIsCreateModalOpen(false)} className="text-gray-400 hover:text-gray-900 transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        <form onSubmit={handleCreateUser} className="p-6 space-y-4">
                            {formError && <div className="bg-red-50 text-red-700 p-3 rounded-xl text-sm border border-red-100">{formError}</div>}

                            <div>
                                <label className="block text-xs font-bold text-gray-700 uppercase tracking-wider mb-1">Account Role</label>
                                <div className="flex bg-gray-100 p-1 rounded-xl">
                                    {['Student', 'Staff', 'Admin'].map(r => (
                                        <button
                                            key={r} type="button" onClick={() => setRole(r)}
                                            className={`flex-1 py-2 text-sm font-bold rounded-lg transition-all ${role === r ? 'bg-white shadow text-indigo-700' : 'text-gray-500 hover:text-gray-700 hover:bg-gray-200/50'}`}
                                        >
                                            {r}
                                        </button>
                                    ))}
                                </div>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <label className="block text-xs font-bold text-gray-700 mb-1">Full Name</label>
                                    <input
                                        required autoFocus type="text"
                                        value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-gray-50 focus:bg-white transition-colors"
                                    />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-xs font-bold text-gray-700 mb-1">Email Address</label>
                                    <input
                                        required type="email"
                                        value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-gray-50 focus:bg-white transition-colors"
                                    />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-xs font-bold text-gray-700 mb-1">Temporary Password</label>
                                    <input
                                        required type="text"
                                        value={formData.password} onChange={e => setFormData({ ...formData, password: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-gray-50 focus:bg-white transition-colors"
                                    />
                                </div>
                                <div className={role === 'Student' ? "col-span-1" : "col-span-2"}>
                                    <label className="block text-xs font-bold text-gray-700 mb-1">Department</label>
                                    <input
                                        required type="text"
                                        value={formData.department} onChange={e => setFormData({ ...formData, department: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-gray-50 focus:bg-white transition-colors"
                                    />
                                </div>
                                {role === 'Student' && (
                                    <>
                                        <div className="col-span-1">
                                            <label className="block text-xs font-bold text-gray-700 mb-1">Roll Number</label>
                                            <input
                                                required type="text"
                                                value={formData.roll_number} onChange={e => setFormData({ ...formData, roll_number: e.target.value })}
                                                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-gray-50 focus:bg-white transition-colors uppercase"
                                                placeholder="e.g. 21BXXXX"
                                            />
                                        </div>
                                        <div className="col-span-1">
                                            <label className="block text-xs font-bold text-gray-700 mb-1">Year (Max 4)</label>
                                            <input
                                                required type="number" min="1" max="4"
                                                value={formData.year} onChange={e => setFormData({ ...formData, year: e.target.value })}
                                                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-gray-50 focus:bg-white transition-colors"
                                            />
                                        </div>
                                    </>
                                )}
                                {role === 'Staff' && (
                                    <div className="col-span-2 mt-2">
                                        <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors">
                                            <input
                                                type="checkbox"
                                                checked={formData.is_grievance_officer}
                                                onChange={e => setFormData({ ...formData, is_grievance_officer: e.target.checked })}
                                                className="w-5 h-5 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500"
                                            />
                                            <div>
                                                <span className="block text-sm font-bold text-gray-900">Make Grievance Officer</span>
                                                <span className="block text-xs text-gray-500">Allow this staff member to handle student complaints.</span>
                                            </div>
                                        </label>
                                    </div>
                                )}
                            </div>
                            <button
                                type="submit" disabled={isSubmitting}
                                className="w-full mt-4 bg-gray-900 text-white font-bold text-sm py-3 rounded-xl hover:bg-gray-800 transition-colors disabled:opacity-50"
                            >
                                {isSubmitting ? 'Provisioning...' : 'Provision Account'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
            {/* EDIT USER MODAL */}
            {isEditModalOpen && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-in fade-in duration-200">
                    <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
                        <div className="flex justify-between items-center p-6 border-b border-gray-100 bg-gray-50">
                            <h2 className="text-xl font-bold text-gray-900 flex items-center gap-2"><Edit2 size={20} /> Edit User Profile</h2>
                            <button onClick={() => setIsEditModalOpen(false)} className="text-gray-400 hover:text-gray-900 transition-colors">
                                <X size={24} />
                            </button>
                        </div>

                        <form onSubmit={handleEditUser} className="p-6 space-y-4">
                            {formError && <div className="bg-red-50 text-red-700 p-3 rounded-xl text-sm border border-red-100">{formError}</div>}

                            <div className="grid grid-cols-2 gap-4">
                                <div className="col-span-2">
                                    <label className="block text-xs font-bold text-gray-700 mb-1">Full Name</label>
                                    <input
                                        required autoFocus type="text"
                                        value={formData.name} onChange={e => setFormData({ ...formData, name: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-gray-50 focus:bg-white transition-colors"
                                    />
                                </div>
                                <div className="col-span-2">
                                    <label className="block text-xs font-bold text-gray-700 mb-1">Email Address</label>
                                    <input
                                        required type="email"
                                        value={formData.email} onChange={e => setFormData({ ...formData, email: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-gray-50 focus:bg-white transition-colors"
                                    />
                                </div>
                                <div className={role === 'Student' ? "col-span-1" : "col-span-2"}>
                                    <label className="block text-xs font-bold text-gray-700 mb-1">Department</label>
                                    <input
                                        required type="text"
                                        value={formData.department} onChange={e => setFormData({ ...formData, department: e.target.value })}
                                        className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-gray-50 focus:bg-white transition-colors"
                                    />
                                </div>
                                {role === 'Student' && (
                                    <>
                                        <div className="col-span-1">
                                            <label className="block text-xs font-bold text-gray-700 mb-1">Roll Number</label>
                                            <input
                                                required type="text"
                                                value={formData.roll_number} onChange={e => setFormData({ ...formData, roll_number: e.target.value })}
                                                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-gray-50 focus:bg-white transition-colors uppercase"
                                                placeholder="e.g. 21BXXXX"
                                            />
                                        </div>
                                        <div className="col-span-1">
                                            <label className="block text-xs font-bold text-gray-700 mb-1">Year (Max 4)</label>
                                            <input
                                                required type="number" min="1" max="4"
                                                value={formData.year} onChange={e => setFormData({ ...formData, year: e.target.value })}
                                                className="w-full px-4 py-2 border border-gray-200 rounded-xl focus:ring-2 focus:ring-indigo-500 outline-none text-sm bg-gray-50 focus:bg-white transition-colors"
                                            />
                                        </div>
                                    </>
                                )}
                                {role === 'Staff' && (
                                    <div className="col-span-2 mt-2">
                                        <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-xl bg-gray-50 cursor-pointer hover:bg-gray-100 transition-colors">
                                            <input
                                                type="checkbox"
                                                checked={formData.is_grievance_officer}
                                                onChange={e => setFormData({ ...formData, is_grievance_officer: e.target.checked })}
                                                className="w-5 h-5 text-indigo-600 rounded border-gray-300 focus:ring-indigo-500"
                                            />
                                            <div>
                                                <span className="block text-sm font-bold text-gray-900">Grievance Officer</span>
                                                <span className="block text-xs text-gray-500">Allow this staff member to handle student complaints.</span>
                                            </div>
                                        </label>
                                    </div>
                                )}
                            </div>
                            <button
                                type="submit" disabled={isSubmitting}
                                className="w-full mt-4 bg-indigo-600 text-white font-bold text-sm py-3 rounded-xl hover:bg-indigo-700 transition-colors disabled:opacity-50 shadow-sm"
                            >
                                {isSubmitting ? 'Saving Changes...' : 'Save Profile Changes'}
                            </button>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default UserManagement;
