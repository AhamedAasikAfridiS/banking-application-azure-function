import React, { useEffect } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import useAuthStore from './services/authStore';
import { healthCheck } from './services/api';

import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';

import './index.css';

function App() {
  const { user, setUser } = useAuthStore();
  const [checking, setChecking] = React.useState(true);
  const [appReady, setAppReady] = React.useState(false);

  useEffect(() => {
    // Check if API is ready and user session exists
    const checkAppReady = async () => {
      try {
        // Call health check to ensure backend is ready
        await healthCheck();
        setAppReady(true);

        // Optionally fetch user profile if already logged in
        // This can be done by trying to fetch profile and catching 401
      } catch (err) {
        console.warn('Backend health check failed:', err.message);
        // Still allow app to work if backend is down
        setAppReady(true);
      } finally {
        setChecking(false);
      }
    };

    checkAppReady();
  }, []);

  if (checking) {
    return (
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          minHeight: '100vh',
          fontSize: '18px',
          color: '#667eea',
        }}
      >
        🏦 Apex Banking App Loading...
      </div>
    );
  }

  return (
    <BrowserRouter>
      <Routes>
        <Route
          path="/login"
          element={user ? <Navigate to="/dashboard" replace /> : <Login />}
        />
        <Route
          path="/register"
          element={user ? <Navigate to="/dashboard" replace /> : <Register />}
        />
        <Route
          path="/dashboard"
          element={user ? <Dashboard /> : <Navigate to="/login" replace />}
        />
        <Route path="/" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
