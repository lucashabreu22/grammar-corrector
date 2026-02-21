import React, { useState, useEffect } from 'react';
import LoginView from './LoginView.jsx';
import MainView from './MainView.jsx';

export default function App() {
  const [isAuthenticated, setIsAuthenticated] = useState(null);

  useEffect(() => {
    window.api.checkAuth().then(setIsAuthenticated);
  }, []);

  if (isAuthenticated === null) return <div />;

  if (!isAuthenticated) {
    return <LoginView onSaved={() => setIsAuthenticated(true)} />;
  }

  return <MainView onLogout={() => setIsAuthenticated(false)} />;
}
