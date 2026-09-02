import React, { createContext, useContext, useState, useEffect } from 'react';

const AuthContext = createContext();

/**
 * AuthProvider — manages user session via JWT stored in localStorage.
 *
 * Storage keys:
 *   "lifegraph_token"  — signed HS256 JWT (read by Axios interceptor in lifegraph.js)
 *   "lifeGraphUser"    — serialised user object { id, email, name, role, hospitalId }
 *
 * On mount, both keys are read to restore the session.
 * On logout, both keys are cleared.
 */
export function AuthProvider({ children }) {
    const [user,    setUser]    = useState(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        // Restore session from localStorage on page refresh
        const storedUser = localStorage.getItem('lifeGraphUser');
        if (storedUser) {
            setUser(JSON.parse(storedUser));
        }
        setLoading(false);
    }, []);

    const login = async (email, password) => {
        try {
            const res = await fetch('http://localhost:8080/api/auth/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ email, password }),
            });
            const data = await res.json();

            if (res.ok) {
                const { token, ...userFields } = data;

                // ── Persist JWT for Axios interceptor ──────────────────────────
                if (token) {
                    localStorage.setItem('lifegraph_token', token);
                }

                // ── Persist user profile for UI display ────────────────────────
                setUser(userFields);
                localStorage.setItem('lifeGraphUser', JSON.stringify(userFields));

                return { success: true, role: userFields.role };
            } else {
                return { success: false, error: data.error };
            }
        } catch (err) {
            return { success: false, error: 'Connection to server failed.' };
        }
    };

    const logout = () => {
        setUser(null);
        localStorage.removeItem('lifeGraphUser');
        localStorage.removeItem('lifegraph_token');   // Clear JWT so interceptor stops sending it
    };

    return (
        <AuthContext.Provider value={{ user, login, logout, loading }}>
            {!loading && children}
        </AuthContext.Provider>
    );
}

export const useAuth = () => useContext(AuthContext);
