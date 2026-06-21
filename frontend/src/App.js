import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import ProtectedRoute from './components/ProtectedRoute';
import { useApplySettings } from './hooks/useApplySettings';

import LandingPage        from './pages/LandingPage';
import LoginPage          from './pages/LoginPage';
import StudentDashboard   from './pages/StudentDashboard';
import LibrarianDashboard from './pages/LibrarianDashboard';
import BookManagement     from './pages/BookManagement';
import IssueReturn        from './pages/IssueReturn';
import SettingsPage       from './pages/SettingsPage';
import ProfilePage        from './pages/ProfilePage';
import HelpPage           from './pages/HelpPage';

import './App.css';

/* Applies saved settings (theme, font size, etc.) to the DOM on every page */
function SettingsApplicator() {
  useApplySettings();
  return null;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <SettingsApplicator />
        <Routes>
          {/* Public routes */}
          <Route path="/"      element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />

          {/* Student routes */}
          <Route path="/student" element={
            <ProtectedRoute role="student">
              <StudentDashboard />
            </ProtectedRoute>
          } />
          <Route path="/student/settings" element={
            <ProtectedRoute role="student">
              <SettingsPage role="student" />
            </ProtectedRoute>
          } />
          <Route path="/student/profile" element={
            <ProtectedRoute role="student">
              <ProfilePage role="student" />
            </ProtectedRoute>
          } />
          <Route path="/student/help" element={
            <ProtectedRoute role="student">
              <HelpPage role="student" />
            </ProtectedRoute>
          } />
          <Route path="/student/*" element={
            <ProtectedRoute role="student">
              <StudentDashboard />
            </ProtectedRoute>
          } />

          {/* Librarian routes */}
          <Route path="/librarian" element={
            <ProtectedRoute role="librarian">
              <LibrarianDashboard />
            </ProtectedRoute>
          } />
          <Route path="/librarian/books" element={
            <ProtectedRoute role="librarian">
              <BookManagement />
            </ProtectedRoute>
          } />
          <Route path="/librarian/requests" element={
            <ProtectedRoute role="librarian">
              <IssueReturn />
            </ProtectedRoute>
          } />
          <Route path="/librarian/settings" element={
            <ProtectedRoute role="librarian">
              <SettingsPage role="librarian" />
            </ProtectedRoute>
          } />
          <Route path="/librarian/profile" element={
            <ProtectedRoute role="librarian">
              <ProfilePage role="librarian" />
            </ProtectedRoute>
          } />
          <Route path="/librarian/help" element={
            <ProtectedRoute role="librarian">
              <HelpPage role="librarian" />
            </ProtectedRoute>
          } />
          <Route path="/librarian/borrowers" element={
            <ProtectedRoute role="librarian">
              <LibrarianDashboard />
            </ProtectedRoute>
          } />
          <Route path="/librarian/reports" element={
            <ProtectedRoute role="librarian">
              <LibrarianDashboard />
            </ProtectedRoute>
          } />
          <Route path="/librarian/*" element={
            <ProtectedRoute role="librarian">
              <LibrarianDashboard />
            </ProtectedRoute>
          } />

          {/* Fallback */}
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  );
}
