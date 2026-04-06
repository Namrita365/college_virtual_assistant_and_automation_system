import React, { useState, useEffect, useContext } from 'react';
import { AuthContext } from '../context/AuthContext';
import api from '../services/api';
import { User, Mail, Shield, GraduationCap, Building2, Calendar, Hash, Save, CheckCircle, KeyRound, X } from 'lucide-react';

const PasswordChangeModal = ({ isOpen, onClose, onSubmit, error, success, isSubmitting }) => {
    const [oldPassword, setOldPassword] = useState('');
    const [newPassword, setNewPassword] = useState('');
    const [confirmPassword, setConfirmPassword] = useState('');
    const [localError, setLocalError] = useState('');

    if (!isOpen) return null;

    const handleSubmit = (e) => {
        e.preventDefault();
        setLocalError('');
        if (newPassword !== confirmPassword) {
            setLocalError("New passwords do not match.");
            return;
        }
        if (newPassword.length < 8) {
            setLocalError("Password must be at least 8 characters long.");
            return;
        }
        onSubmit(oldPassword, newPassword);
    };

    // Clear state when opened/closed
    useEffect(() => {
        if(isOpen) {
            setOldPassword('');
            setNewPassword('');
            setConfirmPassword('');
            setLocalError('');
        }
    }, [isOpen]);

    return (
        <div className="fixed inset-0 bg-black/50 z-[9999] flex items-center justify-center p-4 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl shadow-xl max-w-md w-full animate-in zoom-in-95 duration-200">
                <div className="p-6">
                    <div className="flex justify-between items-center mb-6">
                        <h2 className="text-xl font-bold flex items-center gap-2">
                            <KeyRound className="text-blue-600" size={24} />
                            Change Password
                        </h2>
                        <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
                            <X size={20} />
                        </button>
                    </div>

                    {success ? (
                        <div className="text-center py-6">
                            <CheckCircle className="text-green-500 w-16 h-16 mx-auto mb-4" />
                            <h3 className="text-lg font-bold text-gray-900 mb-2">Password Updated!</h3>
                            <p className="text-gray-600 mb-6">Your password has been successfully changed.</p>
                            <button 
                                onClick={onClose}
                                className="w-full bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2.5 rounded-xl transition-colors"
                            >
                                Close
                            </button>
                        </div>
                    ) : (
                        <form onSubmit={handleSubmit} className="space-y-4">
                            {(error || localError) && (
                                <div className="p-3 bg-red-50 text-red-700 text-sm rounded-lg border border-red-100">
                                    {error || localError}
                                </div>
                            )}
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Current Password</label>
                                <input
                                    type="password"
                                    required
                                    value={oldPassword}
                                    onChange={(e) => setOldPassword(e.target.value)}
                                    className="w-full border-gray-300 rounded-lg shadow-sm focus:border-blue-500 focus:ring-blue-500"
                                    placeholder="Enter current password"
                                />
                            </div>
                            
                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">New Password</label>
                                <input
                                    type="password"
                                    required
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    className="w-full border-gray-300 rounded-lg shadow-sm focus:border-blue-500 focus:ring-blue-500"
                                    placeholder="Enter new password (min. 8 chars)"
                                />
                            </div>

                            <div>
                                <label className="block text-sm font-medium text-gray-700 mb-1">Confirm New Password</label>
                                <input
                                    type="password"
                                    required
                                    value={confirmPassword}
                                    onChange={(e) => setConfirmPassword(e.target.value)}
                                    className="w-full border-gray-300 rounded-lg shadow-sm focus:border-blue-500 focus:ring-blue-500"
                                    placeholder="Confirm new password"
                                />
                            </div>

                            <div className="pt-4 flex gap-3">
                                <button
                                    type="button"
                                    onClick={onClose}
                                    className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-xl hover:bg-gray-50 font-medium transition-colors"
                                >
                                    Cancel
                                </button>
                                <button
                                    type="submit"
                                    disabled={isSubmitting}
                                    className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-medium disabled:opacity-50 transition-colors"
                                >
                                    {isSubmitting ? 'Updating...' : 'Update Password'}
                                </button>
                            </div>
                        </form>
                    )}
                </div>
            </div>
        </div>
    );
};

const Profile = () => {
    const { user, login, changePassword } = useContext(AuthContext); // Can re-run login to refresh context
    const [profileData, setProfileData] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    const [isPasswordModalOpen, setIsPasswordModalOpen] = useState(false);
    const [passwordError, setPasswordError] = useState('');
    const [passwordSuccess, setPasswordSuccess] = useState(false);
    const [isChangingPassword, setIsChangingPassword] = useState(false);

    useEffect(() => {
        fetchProfile();
    }, []);

    const fetchProfile = async () => {
        try {
            const res = await api.get('auth/profile/');
            setProfileData(res.data);
        } catch (err) {
            console.error(err);
        } finally {
            setIsLoading(false);
        }
    };

    const handlePasswordChangeSubmit = async (oldPassword, newPassword) => {
        setPasswordError('');
        setPasswordSuccess(false);
        setIsChangingPassword(true);
        try {
            await changePassword(oldPassword, newPassword);
            setPasswordSuccess(true);
        } catch (err) {
            console.error("Change password error:", err);
            if (err.response?.data?.old_password) {
                setPasswordError(err.response.data.old_password[0]);
            } else if (err.response?.data?.new_password) {
                setPasswordError(err.response.data.new_password[0]);
            } else if (err.response?.data?.detail) {
                setPasswordError(err.response.data.detail);
            } else {
                setPasswordError(err.message || 'Failed to update password. Please try again.');
            }
        } finally {
            setIsChangingPassword(false);
        }
    };

    if (isLoading) {
        return <div className="p-8 text-center text-gray-500">Loading profile data...</div>;
    }

    if (!profileData) {
        return <div className="p-8 text-center text-red-500">Failed to load profile.</div>;
    }

    return (
        <div className="max-w-4xl mx-auto space-y-6">
            <div className="flex items-end justify-between">
                <div>
                    <h1 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
                        <User className="text-blue-500" size={32} />
                        My Profile
                    </h1>
                    <p className="text-gray-500 mt-1">View your personal account details.</p>
                </div>
                <button
                    type="button"
                    onClick={(e) => {
                        e.preventDefault();
                        setIsPasswordModalOpen(true);
                        setPasswordSuccess(false);
                        setPasswordError('');
                    }}
                    className="flex items-center gap-2 bg-white border border-gray-200 text-gray-700 px-4 py-2.5 rounded-xl font-medium shadow-sm hover:bg-gray-50 hover:text-blue-600 transition-colors"
                >
                    <KeyRound size={18} />
                    Change Password
                </button>
            </div>

            <div className="bg-white rounded-3xl p-8 shadow-sm border border-gray-100 mt-8 relative overflow-hidden">
                <div className="absolute top-0 right-0 w-64 h-64 bg-blue-50 rounded-full blur-3xl -mr-16 -mt-16 opacity-50 pointer-events-none"></div>

                <div className="flex items-center gap-6 mb-8 relative z-10">
                    <div className="w-24 h-24 rounded-full bg-gradient-to-br from-blue-500 to-indigo-600 flex items-center justify-center font-bold text-white text-4xl shadow-md border-4 border-white">
                        {profileData.name.charAt(0)}
                    </div>
                    <div>
                        <h2 className="text-2xl font-bold text-gray-900">{profileData.name}</h2>
                        <p className="text-blue-600 font-medium">{profileData.email}</p>
                        <div className="mt-2 text-xs font-bold uppercase tracking-wider px-3 py-1 bg-gray-100 text-gray-600 inline-block rounded-md border border-gray-200">
                            Role: {profileData.role}
                        </div>
                    </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6 relative z-10">
                    {profileData.role === 'Student' && (
                        <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 hover:border-blue-200 transition-colors">
                            <div className="flex items-center gap-3 text-gray-500 mb-2">
                                <Hash size={18} />
                                <span className="text-sm font-semibold uppercase tracking-wider">Roll Number</span>
                            </div>
                            <p className="text-lg font-bold text-gray-900 ml-7">
                                {profileData.roll_number || 'Not Assigned'}
                            </p>
                        </div>
                    )}

                    <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 hover:border-blue-200 transition-colors">
                        <div className="flex items-center gap-3 text-gray-500 mb-2">
                            <Building2 size={18} />
                            <span className="text-sm font-semibold uppercase tracking-wider">Department</span>
                        </div>
                        <p className="text-lg font-bold text-gray-900 ml-7">{profileData.department}</p>
                    </div>

                    {profileData.role === 'Student' && (
                        <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 hover:border-blue-200 transition-colors">
                            <div className="flex items-center gap-3 text-gray-500 mb-2">
                                <GraduationCap size={18} />
                                <span className="text-sm font-semibold uppercase tracking-wider">Year of Study</span>
                            </div>
                            <p className="text-lg font-bold text-gray-900 ml-7">
                                {profileData.year ? `Year ${profileData.year}` : 'Not Specified'}
                            </p>
                        </div>
                    )}

                    <div className="bg-gray-50 rounded-2xl p-6 border border-gray-100 hover:border-blue-200 transition-colors">
                        <div className="flex items-center gap-3 text-gray-500 mb-2">
                            <Calendar size={18} />
                            <span className="text-sm font-semibold uppercase tracking-wider">Account Created</span>
                        </div>
                        <p className="text-lg font-bold text-gray-900 ml-7">
                            {new Date(profileData.created_at).toLocaleDateString()}
                        </p>
                    </div>
                </div>
            </div>

            <PasswordChangeModal 
                isOpen={isPasswordModalOpen}
                onClose={() => setIsPasswordModalOpen(false)}
                onSubmit={handlePasswordChangeSubmit}
                error={passwordError}
                success={passwordSuccess}
                isSubmitting={isChangingPassword}
            />
        </div>
    );
};

export default Profile;
