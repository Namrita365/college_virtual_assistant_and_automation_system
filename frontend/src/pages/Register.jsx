import React, { useState, useContext } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { AuthContext } from '../context/AuthContext';
import { Mail, Lock, User, Briefcase, GraduationCap, ArrowRight } from 'lucide-react';

const Register = () => {
    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12 px-4 sm:px-6 lg:px-8">
            <div className="max-w-md w-full glass-panel p-8 space-y-6 text-center">
                <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <Lock size={32} className="text-red-500" />
                </div>
                <h2 className="text-2xl font-extrabold text-gray-900 tracking-tight">Registration Disabled</h2>
                <p className="mt-2 text-sm text-gray-600 leading-relaxed">
                    For security purposes, public registration is currently disabled. Please contact your College Administrator to provision a Student or Staff account for you.
                </p>

                <div className="mt-8">
                    <Link to="/login" className="w-full flex justify-center py-3 px-4 border border-transparent text-sm font-medium rounded-xl primary-gradient shadow-sm hover:shadow-md transition-all">
                        Return to Login
                    </Link>
                </div>
            </div>
        </div>
    );
};

export default Register;
