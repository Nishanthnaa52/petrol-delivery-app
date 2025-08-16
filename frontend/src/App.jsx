import React from 'react';
import { BrowserRouter as Router, Route, Routes, Navigate } from 'react-router-dom';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import CustomerDashboard from './pages/CustomerDashboard';
import ServiceProviderDashboard from './pages/ServiceProviderDashboard';

// A simple function to check for the token
const isAuthenticated = () => {
  return localStorage.getItem('token') ? true : false;
};

// A simple function to decode the token and get the role
const getUserRole = () => {
  const token = localStorage.getItem('token');
  if (!token) return null;
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.role;
  } catch (e) {
    return null;
  }
};

// Protected route component
const ProtectedRoute = ({ children, role }) => {
  if (!isAuthenticated()) {
    return <Navigate to="/login" />;
  }
  const userRole = getUserRole();
  if (role && userRole !== role) {
    // If a specific role is required and the user doesn't have it, redirect
    return <Navigate to="/login" />;
  }
  return children;
};


function App() {
    return (
        <Router>
            <Routes>
                <Route path="/" element={<Navigate to="/login" />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />
                <Route 
                  path="/customer" 
                  element={
                    <ProtectedRoute role="customer">
                      <CustomerDashboard />
                    </ProtectedRoute>
                  } 
                />
                <Route 
                  path="/provider" 
                  element={
                    <ProtectedRoute role="service_provider">
                      <ServiceProviderDashboard />
                    </ProtectedRoute>
                  } 
                />
            </Routes>
        </Router>
    );
}

export default App;