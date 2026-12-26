import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import { AlertCircle, Plus, CheckCircle, Clock, RefreshCw, MessageSquare } from 'lucide-react';

const Complaints = () => {
    const { user } = useContext(AuthContext);
    const canManage = user.role === 'Staff' || user.role === 'Admin';
    const [complaints, setComplaints] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);

    // Form State
    const [formData, setFormData] = useState({ title: '', description: '', category: 'General' });
    const [isSubmitting, setIsSubmitting] = useState(false);

    // Resolution State (Staff/Admin)
    const [resolvingId, setResolvingId] = useState(null);
    const [resolutionText, setResolutionText] = useState('');

    useEffect(() => {
        fetchComplaints();
    }, []);

    const fetchComplaints = async () => {
        setIsLoading(true);
        try {
            const endpoint = canManage ? 'complaints/all/' : 'complaints/my/';
            const res = await api.get(endpoint);
            setComplaints(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const handleApply = async (e) => {
        e.preventDefault();
        setIsSubmitting(true);
        try {
            await api.post('complaints/', formData);
            setShowForm(false);
            setFormData({ title: '', description: '', category: 'General' });
            fetchComplaints();
        } catch (err) {
            console.error(err);
            alert("Failed to submit complaint");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleUpdateStatus = async (id, status, resolution = '') => {
        try {
            await api.patch(`complaints/${id}/update/`, { status, resolution });
            setResolvingId(null);
            setResolutionText('');
            fetchComplaints();
        } catch (err) {
            console.error(err);
            alert("Failed to update complaint");
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'Resolved':
                return <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 flex items-center gap-1 w-max"><CheckCircle size={14} /> Resolved</span>;
            case 'In Progress':
                return <span className="px-3 py-1 rounded-full text-xs font-medium bg-blue-100 text-blue-800 flex items-center gap-1 w-max"><RefreshCw size={14} /> In Progress</span>;
            default:
                return <span className="px-3 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 flex items-center gap-1 w-max"><Clock size={14} /> Pending</span>;
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                        <AlertCircle className="text-red-500" size={32} />
                        Complaints HQ
                    </h1>
                    <p className="text-gray-500 mt-1">Submit and track campus-related issues.</p>
                </div>
                {user.role === 'Student' && (
                    <button
                        onClick={() => setShowForm(!showForm)}
                        className="flex items-center gap-2 bg-red-600 text-white px-5 py-2.5 rounded-xl hover:bg-red-700 transition-colors shadow-sm"
                    >
                        <Plus size={20} />
                        New Complaint
                    </button>
                )}
            </div>

            {showForm && user.role === 'Student' && (
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 animate-in fade-in slide-in-from-top-4">
                    <h2 className="text-xl font-bold mb-4">Register a Complaint</h2>
                    <form onSubmit={handleApply} className="space-y-4">
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Title</label>
                                <input
                                    type="text" required
                                    value={formData.title} onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-red-500 focus:border-red-500 py-2.5 px-3 border"
                                    placeholder="Brief issue summary"
                                />
                            </div>
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Category</label>
                                <select
                                    value={formData.category} onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                                    className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-red-500 focus:border-red-500 py-2.5 px-3 border"
                                >
                                    <option value="General">General</option>
                                    <option value="Hostel">Hostel</option>
                                    <option value="Academic">Academic</option>
                                    <option value="Infrastructure">Infrastructure</option>
                                </select>
                            </div>
                        </div>
                        <div>
                            <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                            <textarea
                                required rows="3"
                                value={formData.description} onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-red-500 focus:border-red-500 py-2.5 px-3 border"
                                placeholder="Detailed description of the problem"
                            />
                        </div>
                        <div className="flex justify-end pt-2">
                            <button
                                type="submit" disabled={isSubmitting}
                                className="bg-red-600 text-white px-6 py-2.5 rounded-xl hover:bg-red-700 transition-colors disabled:opacity-50"
                            >
                                {isSubmitting ? 'Submitting...' : 'Submit Complaint'}
                            </button>
                        </div>
                    </form>
                </div>
            )}

            <div className="grid grid-cols-1 gap-6">
                {isLoading ? (
                    <div className="p-8 text-center text-gray-500 animate-pulse bg-white rounded-2xl border border-gray-100 shadow-sm">Loading complaints...</div>
                ) : complaints.length === 0 ? (
                    <div className="p-12 text-center flex flex-col items-center bg-white rounded-2xl border border-gray-100 shadow-sm">
                        <AlertCircle size={48} className="text-gray-300 mb-4" />
                        <h3 className="text-lg font-medium text-gray-900">No complaints found</h3>
                        <p className="text-gray-500 mt-1">Everything seems to be running smoothly.</p>
                    </div>
                ) : (
                    complaints.map((complaint) => (
                        <div key={complaint.id} className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex flex-col justify-between hover:shadow-md transition-shadow">
                            <div className="flex flex-col md:flex-row md:justify-between md:items-start gap-4 mb-4">
                                <div>
                                    <div className="flex items-center gap-3 mb-1">
                                        <h3 className="text-lg font-bold text-gray-900">{complaint.title}</h3>
                                        <span className="px-2.5 py-0.5 rounded-md text-xs font-medium bg-gray-100 text-gray-600 border border-gray-200">
                                            {complaint.category}
                                        </span>
                                        {getStatusBadge(complaint.status)}
                                    </div>
                                    <p className="text-sm text-gray-500 mb-3">
                                        {canManage ? `Reported by ${complaint.student_name} on ` : 'Reported on '}
                                        {new Date(complaint.created_at).toLocaleDateString()}
                                    </p>
                                    <p className="text-gray-700 whitespace-pre-wrap bg-gray-50 p-4 rounded-xl text-sm border border-gray-100">
                                        {complaint.description}
                                    </p>
                                </div>
                            </div>

                            {complaint.resolution && (
                                <div className="mt-4 bg-green-50/50 border border-green-100 p-4 rounded-xl flex gap-3">
                                    <MessageSquare className="text-green-500 shrink-0 mt-0.5" size={18} />
                                    <div>
                                        <h4 className="text-sm font-bold text-green-900 mb-1">Resolution / Response</h4>
                                        <p className="text-sm text-green-800">{complaint.resolution}</p>
                                    </div>
                                </div>
                            )}

                            {canManage && complaint.status !== 'Resolved' && (
                                <div className="mt-6 pt-4 border-t border-gray-100">
                                    {resolvingId === complaint.id ? (
                                        <div className="space-y-3">
                                            <textarea
                                                value={resolutionText}
                                                onChange={(e) => setResolutionText(e.target.value)}
                                                placeholder="Provide resolution details or current progress..."
                                                className="w-full text-sm border-gray-300 rounded-xl shadow-sm focus:ring-blue-500 focus:border-blue-500 py-2 px-3 border"
                                                rows="2"
                                            />
                                            <div className="flex gap-2 justify-end">
                                                <button
                                                    onClick={() => setResolvingId(null)}
                                                    className="text-gray-500 hover:text-gray-700 px-3 py-1.5 text-sm"
                                                >
                                                    Cancel
                                                </button>
                                                <button
                                                    onClick={() => handleUpdateStatus(complaint.id, 'In Progress', resolutionText)}
                                                    className="bg-blue-100 text-blue-700 px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-blue-200"
                                                >
                                                    Mark In Progress
                                                </button>
                                                <button
                                                    onClick={() => handleUpdateStatus(complaint.id, 'Resolved', resolutionText)}
                                                    className="bg-green-600 text-white px-4 py-1.5 rounded-lg text-sm font-medium hover:bg-green-700"
                                                >
                                                    Mark Resolved
                                                </button>
                                            </div>
                                        </div>
                                    ) : (
                                        <div className="flex justify-end gap-2">
                                            {complaint.status === 'Pending' && (
                                                <button
                                                    onClick={() => handleUpdateStatus(complaint.id, 'In Progress')}
                                                    className="text-blue-600 hover:text-blue-800 bg-blue-50 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                                                >
                                                    Start Progress
                                                </button>
                                            )}
                                            <button
                                                onClick={() => setResolvingId(complaint.id)}
                                                className="text-green-600 hover:text-green-800 bg-green-50 px-4 py-2 rounded-lg text-sm font-medium transition-colors"
                                            >
                                                Provide Resolution
                                            </button>
                                        </div>
                                    )}
                                </div>
                            )}
                        </div>
                    ))
                )}
            </div>
        </div>
    );
};

export default Complaints;
