import { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { login, register, getCurrentUser } from '../services/authService';

const AuthContext = createContext();

export function AuthProvider({ children }) {
    const [user, setUser] = useState(null);
    const [isLoading, setIsLoading] = useState(true);

    useEffect(() => {
        async function restoreSession() {
            const token = localStorage.getItem('token');

            if (!token) {
                setIsLoading(false);
                return;
            }

            try {
                const currentUser = await getCurrentUser();
                setUser(currentUser);
            } catch {
                localStorage.removeItem('token');
                setUser(null);
            } finally {
                setIsLoading(false);
            }
        }
        restoreSession();
    }, []);

    async function loginUser(email, password) {
        const tokenData = await login(email, password);
        localStorage.setItem('token', tokenData.access_token);
        const currentUser = await getCurrentUser();
        setUser(currentUser);
        return currentUser;
    }

    async function registerUser({ name, email, password }) {
        const tokenData = await register({ name, email, password });
        localStorage.setItem('token', tokenData.access_token);
        const currentUser = await getCurrentUser();
        setUser(currentUser);
        return currentUser;
    }

    function logoutUser() {
        localStorage.removeItem('token');
        setUser(null);
    }

    const value = useMemo(
        () => ({
            user,
            isLoading,
            loginUser,
            registerUser,
            logoutUser,
            isAuthenticated: Boolean(user),
        }),
        [user, isLoading]
    );

    return (
        <AuthContext.Provider value={value}>{children}</AuthContext.Provider>
    );
}

export function useAuth() {
    const context = useContext(AuthContext);
    if (!context) {
        throw new Error('useAuth must be used within an AuthProvider');
    }
    return context;
}
