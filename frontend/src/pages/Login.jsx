import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Mail, Lock, LogIn, ArrowRight, UserCircle, Briefcase } from 'lucide-react';

const Login = () => {
    const [activeTab, setActiveTab] = useState('student');
    const [identifier, setIdentifier] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const { login } = useContext(AuthContext);
    const navigate = useNavigate();

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        // Frontend validation for strict role login
        if (activeTab === 'student' && identifier.includes('@')) {
            setError('Students must login using their Roll Number, not Email.');
            return;
        }
        if (activeTab === 'staff' && !identifier.includes('@')) {
            setError('Staff/Admin must login using their Email address.');
            return;
        }

        setIsLoading(true);
        try {
            // identifier will be sent as 'email' field, backend serializer will intercept and check if it's a roll number
            const userData = await login(identifier, password);
            if (userData?.role === 'Admin') {
                navigate('/admin/dashboard');
            } else {
                navigate('/');
            }
        } catch (err) {
            setError(err.response?.data?.detail || 'Login failed. Please check your credentials.');
        } finally {
            setIsLoading(false);
        }
    };

    return (
        <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50 bg-[url('https://www.transparenttextures.com/patterns/cubes.png')] py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-xl w-full space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
                
                {/* College Header Banner */}
                <div className="w-full flex justify-center bg-white shadow-sm p-4 rounded-2xl border border-gray-100 overflow-hidden">
                    <img 
                        src="/college_header.png" 
                        alt="PSCMR College of Engineering and Technology" 
                        className="w-full h-auto object-contain max-h-[120px]"
                    />
                </div>

                <div className="glass-panel p-8 rounded-3xl shadow-xl border border-white/40 backdrop-blur-lg bg-white/70">
                    <div className="text-center mb-8">
                        <h2 className="text-3xl font-extrabold text-gray-900 tracking-tight">
                            Welcome Back
                        </h2>
                        <p className="mt-2 text-sm text-gray-600">
                            Sign in to the College Virtual Assistant
                        </p>
                    </div>

                    {/* Role Tabs */}
                    <div className="flex p-1 bg-gray-100/80 rounded-2xl mb-8 border border-gray-200/50">
                        <button
                            type="button"
                            onClick={() => { setActiveTab('student'); setIdentifier(''); setError(''); }}
                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-xl transition-all duration-300 ${
                                activeTab === 'student' 
                                ? 'bg-white text-blue-700 shadow-sm ring-1 ring-gray-900/5' 
                                : 'text-gray-500 hover:text-gray-700 hover:bg-white/50'
                            }`}
                        >
                            <UserCircle size={18} /> Student Login
                        </button>
                        <button
                            type="button"
                            onClick={() => { setActiveTab('staff'); setIdentifier(''); setError(''); }}
                            className={`flex-1 flex items-center justify-center gap-2 py-2.5 text-sm font-semibold rounded-xl transition-all duration-300 ${
                                activeTab === 'staff' 
                                ? 'bg-white text-blue-700 shadow-sm ring-1 ring-gray-900/5' 
                                : 'text-gray-500 hover:text-gray-700 hover:bg-white/50'
                            }`}
                        >
                            <Briefcase size={18} /> Staff / Admin
                        </button>
                    </div>

                    <form className="space-y-6" onSubmit={handleSubmit}>
                        {error && (
                            <div className="bg-red-50 border-l-4 border-red-500 p-4 rounded-xl animate-in pulse">
                                <p className="text-sm text-red-700 font-medium">{error}</p>
                            </div>
                        )}

                        <div className="space-y-5">
                            <div className="space-y-1">
                                <label className="block text-sm font-medium text-gray-700 ml-1">
                                    {activeTab === 'student' ? 'Roll Number' : 'Email Address'}
                                </label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-blue-500 transition-colors">
                                        {activeTab === 'student' ? <UserCircle className="h-5 w-5" /> : <Mail className="h-5 w-5" />}
                                    </div>
                                    <input
                                        id="identifier"
                                        name="identifier"
                                        type={activeTab === 'student' ? "text" : "email"}
                                        required
                                        className="appearance-none block w-full px-4 py-3.5 pl-11 bg-white/50 border border-gray-300 rounded-2xl placeholder-gray-400 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all sm:text-sm"
                                        placeholder={activeTab === 'student' ? "Enter your Roll Number (e.g., 22KT1A0576)" : "Enter your Email"}
                                        value={identifier}
                                        onChange={(e) => setIdentifier(e.target.value)}
                                    />
                                </div>
                            </div>

                            <div className="space-y-1">
                                <label className="block text-sm font-medium text-gray-700 ml-1">Password</label>
                                <div className="relative group">
                                    <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-gray-400 group-focus-within:text-blue-500 transition-colors">
                                        <Lock className="h-5 w-5" />
                                    </div>
                                    <input
                                        id="password"
                                        name="password"
                                        type="password"
                                        required
                                        className="appearance-none block w-full px-4 py-3.5 pl-11 bg-white/50 border border-gray-300 rounded-2xl placeholder-gray-400 text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-500 focus:bg-white transition-all sm:text-sm"
                                        placeholder="Password"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                    />
                                </div>
                            </div>
                        </div>

                        <div className="flex items-center justify-end">
                            <button
                                type="button"
                                onClick={() => alert("Please contact the Administrator at admin@pscmr.ac.in to reset your password.")}
                                className="text-sm font-medium text-blue-600 hover:text-blue-500 transition-colors"
                            >
                                Forgot Password?
                            </button>
                        </div>

                        <div className="pt-2">
                            <button
                                type="submit"
                                disabled={isLoading}
                                className="group relative w-full flex justify-center items-center gap-2 py-3.5 px-4 border border-transparent text-sm font-bold rounded-2xl text-white primary-gradient shadow-lg shadow-blue-500/30 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transform transition-all hover:-translate-y-0.5 hover:shadow-xl hover:shadow-blue-500/40 active:translate-y-0"
                            >
                                {isLoading ? (
                                    <span className="flex items-center gap-2">Logging in...</span>
                                ) : (
                                    <>
                                        <LogIn className="h-5 w-5 transition-transform group-hover:-translate-x-1" />
                                        <span>Sign in</span>
                                        <ArrowRight className="h-4 w-4 opacity-0 -ml-4 group-hover:opacity-100 group-hover:ml-0 transition-all absolute right-5" />
                                    </>
                                )}
                            </button>
                        </div>
                    </form>
                </div>
            </div>
        </div>
    );
};

export default Login;
