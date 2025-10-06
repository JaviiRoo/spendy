import React, { useState } from 'react';
import { Routes, Route, Link, useLocation } from 'react-router-dom';
import Dashboard from './pages/Dashboard';
import ExpensesList from './pages/ExpensesList';
import ExpenseForm from './pages/ExpenseForm';
import Profile from './pages/Profile';
import UserSelector from './components/UserSelector';
import NotificationsBell from './components/NotificationsBell';

export default function App() {
  const [users, setUsers] = useState([]);
  const [currentUserId, setCurrentUserId] = useState(() => {
    const s = localStorage.getItem('currentUserId');
    return s ? Number(s) : null;
  });
  const location = useLocation();

  const currentUser = users.find(u => u.id === currentUserId);

  // Función para verificar si la ruta está activa
  const isActiveRoute = (path) => {
    if (path === '/' && location.pathname === '/') return true;
    if (path !== '/' && location.pathname.startsWith(path)) return true;
    return false;
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 to-blue-50">
      {/* Header Moderno */}
      <header className="bg-white shadow-sm border-b border-slate-200 sticky top-0 z-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex justify-between items-center h-16">
            {/* Logo y Navegación Principal */}
            <div className="flex items-center space-x-8">
              <Link to="/" className="flex items-center space-x-2">
                <div className="w-8 h-8 bg-gradient-to-r from-blue-600 to-cyan-500 rounded-lg flex items-center justify-center">
                  <span className="text-white font-bold text-sm">€</span>
                </div>
                <span className="text-xl font-bold bg-gradient-to-r from-blue-600 to-cyan-600 bg-clip-text text-transparent">
                  Spendy
                </span>
              </Link>
              
              <nav className="hidden md:flex items-center space-x-1">
                <Link 
                  to="/" 
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    isActiveRoute('/') 
                      ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  Dashboard
                </Link>
                <Link 
                  to="/new" 
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    isActiveRoute('/new') 
                      ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  Nuevo Gasto
                </Link>
                <Link 
                  to="/expenses" 
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all duration-200 ${
                    isActiveRoute('/expenses') 
                      ? 'bg-blue-50 text-blue-700 border border-blue-200' 
                      : 'text-slate-600 hover:text-slate-900 hover:bg-slate-100'
                  }`}
                >
                  Mis Gastos
                </Link>
              </nav>
            </div>

            {/* User Actions */}
            <div className="flex items-center space-x-4">
              <NotificationsBell currentUserId={currentUserId} />
              
              <div className="flex items-center space-x-3 pl-3 border-l border-slate-200">
                {currentUser && (
                  <div className="hidden sm:block">
                    <div className="text-sm font-medium text-slate-900">{currentUser.name}</div>
                    <div className="text-xs text-slate-500">Bienvenido</div>
                  </div>
                )}
                <UserSelector onChange={setCurrentUserId} />
                
                <Link 
                  to="/profile" 
                  className={`p-2 rounded-lg transition-all duration-200 ${
                    isActiveRoute('/profile') 
                      ? 'bg-blue-50 text-blue-600' 
                      : 'text-slate-400 hover:text-slate-600 hover:bg-slate-100'
                  }`}
                  title="Perfil"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                  </svg>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <Routes>
          <Route path="/" element={<Dashboard />} />
          <Route path="/expenses" element={<ExpensesList />} />
          <Route path="/new" element={<ExpenseForm />} />
          <Route path="/edit/:id" element={<ExpenseForm />} />
          <Route path="/profile" element={<Profile />} />
        </Routes>
      </main>
    </div>
  );
}