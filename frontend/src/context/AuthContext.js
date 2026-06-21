import React, { createContext, useContext, useState, useEffect } from 'react';
import { loginUser, registerUser } from '../services/api';

const DEMO_USERS = [
  { email: 'admin@bibliotech.com', password: 'Admin@123', role: 'librarian', name: 'Admin Librarian', staffId: 'LIB-001' },
  { email: 'sarah@bibliotech.com', password: 'Student@123', role: 'student', name: 'Sarah Johnson', studentId: 'STU-001' },
];

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser]     = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem('lms_user');
    if (saved) setUser(JSON.parse(saved));
    setLoading(false);
  }, []);

  const persistUser = (userData) => {
    const token = userData.token || 'dev-token';
    localStorage.setItem('lms_token', token);
    localStorage.setItem('lms_user', JSON.stringify(userData));
    setUser(userData);
    return userData;
  };

  const login = async (email, password, role = 'student') => {
    if (process.env.REACT_APP_DEVELOPMENT === 'true') {
      // First check hardcoded demo users for an exact match
      const matched = DEMO_USERS.find((u) => u.email.toLowerCase() === email.toLowerCase() && u.password === password);
      if (matched) {
        return persistUser({ ...matched, email: matched.email.toLowerCase(), token: 'dev-token' });
      }
      // Fall back: accept any credentials — create a dynamic session using the entered email & selected role
      const isLibrarian = role === 'librarian';
      const nameFromEmail = email.split('@')[0].replace(/[._-]/g, ' ').replace(/\b\w/g, c => c.toUpperCase());
      const dynamicUser = {
        _id: `dev-${Date.now()}`,
        name: nameFromEmail,
        email: email.toLowerCase(),
        role,
        token: 'dev-token',
        ...(isLibrarian ? { staffId: 'LIB-DEV' } : { studentId: 'STU-DEV' }),
      };
      return persistUser(dynamicUser);
    }

    const { data } = await loginUser({ email, password });
    return persistUser(data.user || data);
  };

  const register = async (payload) => {
    if (process.env.REACT_APP_DEVELOPMENT === 'true') {
      const createdUser = {
        _id: `dev-${Date.now()}`,
        name: payload.name,
        email: payload.email.toLowerCase(),
        role: payload.role || 'student',
        token: 'dev-token',
        ...(payload.role === 'student' ? { studentId: payload.studentId || '' } : { staffId: payload.staffId || '' }),
      };
      return persistUser(createdUser);
    }

    const { data } = await registerUser(payload);
    return persistUser(data.user || data);
  };

  const loginAsGuest = async (role = 'student') => {
    // Always use a local guest user — no backend call needed.
    // If the backend IS running and you want real auth, the user can log in with credentials.
    const isLibrarian = role === 'librarian';
    const guestUser = {
      _id: `guest-${role}`,
      name: isLibrarian ? 'Guest Librarian' : 'Guest Student',
      email: isLibrarian ? 'admin@bibliotech.com' : 'sarah@bibliotech.com',
      role,
      ...(isLibrarian ? { staffId: 'LIB-001' } : { studentId: 'STU-001' }),
      token: 'guest-token',
    };
    return persistUser(guestUser);
  };

  const logout = () => {
    localStorage.removeItem('lms_token');
    localStorage.removeItem('lms_user');
    setUser(null);
  };

  // Merge partial updates into the current user object and persist
  const updateUser = (patch) => {
    const updated = { ...user, ...patch };
    localStorage.setItem('lms_user', JSON.stringify(updated));
    setUser(updated);
  };

  return (
    <AuthContext.Provider value={{ user, login, register, loginAsGuest, logout, updateUser, loading }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => useContext(AuthContext);
