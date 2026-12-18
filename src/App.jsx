import { useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ToastProvider } from './context/ToastContext';
import Navbar from './components/Navbar';
import SetupConfigModal from './components/SetupConfigModal';
import ProtectedRoute from './components/ProtectedRoute';
import HomeDiscoverPage from './pages/HomeDiscoverPage';
import QuizPage from './pages/QuizPage';
import LeaderboardPage from './pages/LeaderboardPage';
import WatchlistPage from './pages/WatchlistPage';
import ProfilePage from './pages/ProfilePage';
import AuthPage from './pages/AuthPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

export default function App() {
  const [setupOpen, setSetupOpen] = useState(false);

  return (
    <BrowserRouter>
      <ToastProvider>
        <AuthProvider>
          <div className="min-h-screen flex flex-col">
            <Navbar onOpenSetup={() => setSetupOpen(true)} />

            <main className="flex-1">
              <Routes>
                <Route path="/" element={<HomeDiscoverPage onOpenSetup={() => setSetupOpen(true)} />} />
                <Route path="/quiz" element={<QuizPage />} />
                <Route path="/leaderboard" element={<LeaderboardPage />} />
                <Route path="/auth" element={<AuthPage onOpenSetup={() => setSetupOpen(true)} />} />
                <Route
                  path="/watchlist"
                  element={
                    <ProtectedRoute>
                      <WatchlistPage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute>
                      <ProfilePage />
                    </ProtectedRoute>
                  }
                />
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute requireAdmin>
                      <AdminDashboardPage />
                    </ProtectedRoute>
                  }
                />
                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </main>

            <footer className="border-t border-white/10 py-6 px-4 text-center text-xs text-slate-500">
              CineVerse — Movie &amp; OTT Finder with Character Quiz Game • Powered by React, Firebase &amp; TMDB API
            </footer>

            <SetupConfigModal isOpen={setupOpen} onClose={() => setSetupOpen(false)} />
          </div>
        </AuthProvider>
      </ToastProvider>
    </BrowserRouter>
  );
}
