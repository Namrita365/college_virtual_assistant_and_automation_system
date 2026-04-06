import React, { createContext, useState, useEffect } from 'react';
import api from '../services/api';

export const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
    const [user, setUser] = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const storedUser = localStorage.getItem('user');
        if (storedUser) {
            setUser(JSON.parse(storedUser));
        }
        setLoading(false);
    }, []);

    const login = async (email, password) => {
        try {
            const response = await api.post('auth/login/', { email, password });
            const { access, refresh, user: userData } = response.data;

            localStorage.setItem('access_token', access);
            localStorage.setItem('refresh_token', refresh);
            localStorage.setItem('user', JSON.stringify(userData));

            setUser(userData);
            return userData;
        } catch (error) {
            console.error("Login failed:", error);
            throw error;
        }
    };

    const registerStudent = async (data) => {
        try {
            await api.post('auth/register/student/', data);
            return await login(data.email, data.password);
        } catch (error) {
            console.error("Registration failed:", error);
            throw error;
        }
    };

    const registerStaff = async (data) => {
        try {
            await api.post('auth/register/staff/', data);
            return await login(data.email, data.password);
        } catch (error) {
            console.error("Registration failed:", error);
            throw error;
        }
    };

    const changePassword = async (oldPassword, newPassword) => {
        try {
            await api.put('auth/change-password/', {
                old_password: oldPassword,
                new_password: newPassword
            });
            return true;
        } catch (error) {
            console.error("Change password failed:", error);
            throw error;
        }
    };

    const logout = () => {
        localStorage.removeItem('access_token');
        localStorage.removeItem('refresh_token');
        localStorage.removeItem('user');
        setUser(null);
        window.location.href = '/login';
    };

    return (
        <AuthContext.Provider value={{ user, login, registerStudent, registerStaff, changePassword, logout, loading }}>
            {children}
        </AuthContext.Provider>
    );
};
