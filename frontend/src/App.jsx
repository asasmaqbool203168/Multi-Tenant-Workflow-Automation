import React, { useState, useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Signup from './pages/Signup';
import Dashboard from './pages/Dashboard';
import Users from './pages/Users';
import Workflows from './pages/Workflows';
import Sidebar from './components/Sidebar';
import './index.css';

function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(!!localStorage.getItem('token'));
  const [userRole, setUserRole] = useState(localStorage.getItem('role') || 'User');

  const login = (token, role) => {
    localStorage.setItem('token', token);
    if (role) {
      localStorage.setItem('role', role);
      setUserRole(role);
    }
    setIsAuthenticated(true);
  };

  const logout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('role');
    setIsAuthenticated(false);
    setUserRole('User');
  };

  const getRedirectPath = () => {
    if (userRole === 'ADMIN') return '/users';
    if (userRole === 'MANAGER') return '/workflows';
    return '/dashboard';
  };

  return (
    <Router>
      <div className="flex min-h-screen bg-[#0f172a] text-slate-100 overflow-hidden">
        {isAuthenticated && <Sidebar logout={logout} userRole={userRole} />}
        <main className="flex-1 h-screen overflow-y-auto no-scrollbar">
          <Routes>
            <Route 
              path="/login" 
              element={!isAuthenticated ? <Login login={login} /> : <Navigate to={getRedirectPath()} />} 
            />
            <Route 
              path="/signup" 
              element={!isAuthenticated ? <Signup login={login} /> : <Navigate to={getRedirectPath()} />} 
            />
            <Route 
              path="/dashboard" 
              element={isAuthenticated ? <Dashboard /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/users" 
              element={isAuthenticated ? <Users /> : <Navigate to="/login" />} 
            />
            <Route 
              path="/workflows" 
              element={isAuthenticated ? <Workflows /> : <Navigate to="/login" />} 
            />
            <Route path="/" element={<Navigate to={isAuthenticated ? getRedirectPath() : "/login"} />} />
          </Routes>
        </main>
      </div>
    </Router>
  );
}

export default App;
