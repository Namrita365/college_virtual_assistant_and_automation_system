import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import { FileText, Plus, CheckCircle, XCircle, Clock, Download } from 'lucide-react';

const Certificates = () => {
    const { user } = useContext(AuthContext);
    const [certificates, setCertificates] = useState([]);
    const [isLoading, setIsLoading] = useState(true);
    const [showForm, setShowForm] = useState(false);

    // Application Form State
    const [certType, setCertType] = useState('Bonafide');
    const [reason, setReason] = useState('Scholarship');
    const [isSubmitting, setIsSubmitting] = useState(false);

    useEffect(() => {
        fetchCertificates();
    }, []);

    const fetchCertificates = async () => {
        setIsLoading(true);
        try {
            const endpoint = user.role === 'Admin' ? 'certificates/all/' : 'certificates/my/';
            const res = await api.get(endpoint);
            setCertificates(res.data);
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
            await api.post('certificates/apply/', { type: certType, reason: certType === 'Bonafide' ? reason : 'General Purpose' });
            setShowForm(false);
            setReason('Scholarship');
            fetchCertificates();
        } catch (err) {
            console.error(err);
            alert("Failed to apply for certificate");
        } finally {
            setIsSubmitting(false);
        }
    };

    const handleAction = async (id, action) => {
        let remark = '';
        if (action === 'reject') {
            remark = window.prompt("Please provide a reason for rejecting this certificate:");
            if (remark === null) return; // User cancelled
            if (remark.trim() === '') {
                alert("A rejection reason is required.");
                return;
            }
        }
        
        try {
            await api.patch(`certificates/${id}/${action}/`, { remark });
            fetchCertificates();
        } catch (err) {
            console.error(err);
            alert(err.response?.data?.error || `Failed to ${action} certificate`);
        }
    };

    const getStatusBadge = (status) => {
        switch (status) {
            case 'Approved':
                return <span className="px-3 py-1 rounded-full text-xs font-medium bg-green-100 text-green-800 flex items-center gap-1"><CheckCircle size={14} /> Approved</span>;
            case 'Rejected':
                return <span className="px-3 py-1 rounded-full text-xs font-medium bg-red-100 text-red-800 flex items-center gap-1"><XCircle size={14} /> Rejected</span>;
            default:
                return <span className="px-3 py-1 rounded-full text-xs font-medium bg-amber-100 text-amber-800 flex items-center gap-1"><Clock size={14} /> Pending</span>;
        }
    };

    const handleDownload = async (pdfUrl, certType) => {
        try {
            // pdfUrl is usually a relative path like /media/certificates/...
            // Construct the full backend URL
            const backendBase = import.meta.env.VITE_API_URL 
                ? import.meta.env.VITE_API_URL.replace(/\/api\/?$/, '') 
                : 'http://localhost:8000';
            const fullUrl = pdfUrl.startsWith('http') ? pdfUrl : `${backendBase}${pdfUrl}`;

            // Fetch the PDF blob
            const response = await fetch(fullUrl);
            if (!response.ok) throw new Error('Fetch failed');

            const blob = await response.blob();

            // Create a blob URL and trigger the download
            const downloadUrl = window.URL.createObjectURL(blob);
            const link = document.createElement('a');
            link.href = downloadUrl;
            link.setAttribute('download', `${certType}_Certificate.pdf`);
            document.body.appendChild(link);
            link.click();
            link.parentNode.removeChild(link);
            window.URL.revokeObjectURL(downloadUrl);
        } catch (error) {
            console.error('Download failed:', error);
            alert('Failed to download the certificate.');
        }
    };

    return (
        <div className="space-y-6">
            <div className="flex justify-between items-center">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                        <FileText className="text-blue-600" size={32} />
                        Certificate Requests
                    </h1>
                    <p className="text-gray-500 mt-1">Manage your certificate applications and downloads.</p>
                </div>
                {user.role === 'Student' && (
                    <button
                        onClick={() => setShowForm(!showForm)}
                        className="flex items-center gap-2 bg-blue-600 text-white px-5 py-2.5 rounded-xl hover:bg-blue-700 transition-colors shadow-sm"
                    >
                        <Plus size={20} />
                        Apply New
                    </button>
                )}
            </div>

            {showForm && user.role === 'Student' && (
                <div className="bg-white p-6 rounded-2xl shadow-sm border border-gray-100 animate-in fade-in slide-in-from-top-4">
                    <h2 className="text-xl font-bold mb-4">New Application</h2>
                    <form onSubmit={handleApply} className="flex gap-4 items-end">
                        <div className="flex-1">
                            <label className="block text-sm font-medium text-gray-700 mb-1">Certificate Type</label>
                            <select
                                value={certType}
                                onChange={(e) => setCertType(e.target.value)}
                                className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-blue-500 focus:border-blue-500 py-2.5 px-3 border"
                            >
                                <option value="Bonafide">Bonafide Certificate</option>
                                <option value="Study">Study Certificate</option>
                            </select>
                        </div>
                        
                        {certType === 'Bonafide' && (
                            <div className="flex-1">
                                <label className="block text-sm font-medium text-gray-700 mb-1">Reason (Printed on PDF)</label>
                                <select
                                    value={reason}
                                    onChange={(e) => setReason(e.target.value)}
                                    className="w-full border-gray-300 rounded-xl shadow-sm focus:ring-blue-500 focus:border-blue-500 py-2.5 px-3 border"
                                >
                                    <option value="Scholarship">Scholarship</option>
                                    <option value="Bus Pass">Bus Pass</option>
                                    <option value="Bank Loan">Bank Loan</option>
                                    <option value="Passport">Passport</option>
                                    <option value="Job">Job</option>
                                    <option value="Higher Studies">Higher Studies</option>
                                    <option value="Internship">Internship</option>
                                </select>
                            </div>
                        )}

                        <button
                            type="submit"
                            disabled={isSubmitting}
                            className="bg-green-600 text-white px-6 py-2.5 rounded-xl hover:bg-green-700 transition-colors disabled:opacity-50 h-[46px]"
                        >
                            {isSubmitting ? 'Submitting...' : 'Submit Request'}
                        </button>
                    </form>
                </div>
            )}

            <div className="bg-white rounded-2xl shadow-sm border border-gray-100 overflow-hidden">
                {isLoading ? (
                    <div className="p-8 text-center text-gray-500 animate-pulse">Loading certificates...</div>
                ) : certificates.length === 0 ? (
                    <div className="p-12 text-center flex flex-col items-center">
                        <FileText size={48} className="text-gray-300 mb-4" />
                        <h3 className="text-lg font-medium text-gray-900">No certificates found</h3>
                        <p className="text-gray-500 mt-1">You haven't requested any certificates yet.</p>
                    </div>
                ) : (
                    <div className="overflow-x-auto">
                        <table className="min-w-full divide-y divide-gray-200">
                            <thead className="bg-gray-50 bg-opacity-50">
                                <tr>
                                    {user.role === 'Admin' && <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Student</th>}
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Type / Reason</th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Date</th>
                                    <th className="px-6 py-4 text-left text-xs font-semibold text-gray-500 uppercase tracking-wider">Status</th>
                                    <th className="px-6 py-4 text-right text-xs font-semibold text-gray-500 uppercase tracking-wider">Actions</th>
                                </tr>
                            </thead>
                            <tbody className="bg-white divide-y divide-gray-100">
                                {certificates.map((cert) => (
                                    <tr key={cert.id} className="hover:bg-gray-50/50 transition-colors">
                                        {user.role === 'Admin' && (
                                            <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                                                {cert.student_name}
                                            </td>
                                        )}
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            <div className="text-sm text-gray-900 font-medium">{cert.type}</div>
                                            {cert.type === 'Bonafide' && (
                                                <div className="text-xs text-gray-500 mt-0.5">For: {cert.reason}</div>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                                            {new Date(cert.created_at).toLocaleDateString()}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap">
                                            {getStatusBadge(cert.status)}
                                            {cert.status === 'Rejected' && cert.staff_remark && (
                                                <div className="text-xs text-red-600 mt-1 max-w-[200px] truncate" title={cert.staff_remark}>
                                                    Reason: {cert.staff_remark}
                                                </div>
                                            )}
                                        </td>
                                        <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                            {user.role === 'Admin' && cert.status === 'Pending' && (
                                                <div className="flex justify-end gap-2">
                                                    <button onClick={() => handleAction(cert.id, 'approve')} className="text-green-600 hover:text-green-900 bg-green-50 px-3 py-1.5 rounded-lg transition-colors">Approve</button>
                                                    <button onClick={() => handleAction(cert.id, 'reject')} className="text-red-600 hover:text-red-900 bg-red-50 px-3 py-1.5 rounded-lg transition-colors">Reject</button>
                                                </div>
                                            )}
                                            {cert.status === 'Approved' && cert.generated_pdf && (
                                                <button
                                                    onClick={() => handleDownload(cert.generated_pdf, cert.type)}
                                                    className="inline-flex items-center gap-1 text-blue-600 hover:text-blue-900 bg-blue-50 px-3 py-1.5 rounded-lg transition-colors cursor-pointer"
                                                >
                                                    <Download size={16} /> Download PDF
                                                </button>
                                            )}
                                        </td>
                                    </tr>
                                ))}
                            </tbody>
                        </table>
                    </div>
                )}
            </div>
        </div>
    );
};

export default Certificates;
