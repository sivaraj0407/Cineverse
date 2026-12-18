import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Film,
  Gamepad2,
  Trophy,
  Bookmark,
  ShieldCheck,
  User,
  LogOut,
  Menu,
  X,
  Settings,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { isTmdbConfigured } from '../services/tmdb';

export default function Navbar({ onOpenSetup }) {
  const { user, profile, watchlist, isAdmin, isFirebaseConfigured, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const needsSetup = !isTmdbConfigured() || !isFirebaseConfigured;

  const navLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 ${
      isActive
        ? 'bg-gradient-to-r from-[#7C3AED]/30 to-[#00D4FF]/20 text-white border border-[#00D4FF]/40 shadow-[0_0_16px_rgba(0,212,255,0.18)]'
        : 'text-slate-300 hover:text-white hover:bg-white/5 border border-transparent'
    }`;

  const handleLogout = async () => {
    await logout();
    setMobileOpen(false);
    navigate('/');
  };

  return (
    <header className="sticky top-0 z-40 cine-glass border-b border-white/10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
        {/* Brand */}
        <Link to="/" className="flex items-center gap-2.5 group shrink-0">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-[#7C3AED] to-[#00D4FF] flex items-center justify-center shadow-[0_0_20px_rgba(124,58,237,0.45)] group-hover:scale-105 transition-transform">
            <Film className="w-5 h-5 text-white" />
          </div>
          <div>
            <span className="font-display font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-[#E2D9FF] to-[#00D4FF] bg-clip-text text-transparent">
              CineVerse
            </span>
            <span className="hidden sm:block text-[10px] uppercase tracking-[0.2em] text-slate-400 -mt-1">
              OTT Finder &amp; Quiz
            </span>
          </div>
        </Link>

        {/* Desktop Nav */}
        <nav className="hidden md:flex items-center gap-1.5">
          <NavLink to="/" end className={navLinkClass}>
            <Sparkles className="w-4 h-4 text-[#00D4FF]" />
            Discover
          </NavLink>
          <NavLink to="/quiz" className={navLinkClass}>
            <Gamepad2 className="w-4 h-4 text-[#A855F7]" />
            Character Quiz
          </NavLink>
          <NavLink to="/leaderboard" className={navLinkClass}>
            <Trophy className="w-4 h-4 text-amber-400" />
            Leaderboard
          </NavLink>
          <NavLink to="/watchlist" className={navLinkClass}>
            <Bookmark className="w-4 h-4 text-[#00D4FF]" />
            Watchlist
            {watchlist.length > 0 && (
              <span className="px-1.5 py-0.5 text-[10px] rounded-full bg-[#7C3AED]/40 text-white border border-[#7C3AED]/50">
                {watchlist.length}
              </span>
            )}
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass}>
              <ShieldCheck className="w-4 h-4 text-emerald-400" />
              Admin
            </NavLink>
          )}
        </nav>

        {/* Right Controls */}
        <div className="hidden md:flex items-center gap-2.5">
          <button
            onClick={onOpenSetup}
            title="Configure TMDB & Firebase"
            className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-all ${
              needsSetup
                ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 animate-pulse'
                : 'bg-white/5 border-white/10 text-slate-300 hover:border-[#00D4FF]/40 hover:text-white'
            }`}
          >
            <Settings className="w-3.5 h-3.5" />
            {needsSetup ? 'Setup APIs' : 'APIs'}
          </button>

          {user ? (
            <div className="flex items-center gap-2">
              <Link
                to="/profile"
                className="flex items-center gap-2 pl-2 pr-3 py-1.5 rounded-xl bg-white/5 hover:bg-white/10 border border-white/10 transition-all"
              >
                {profile?.photoURL || user.photoURL ? (
                  <img
                    src={profile?.photoURL || user.photoURL}
                    alt={profile?.displayName || 'User'}
                    className="w-7 h-7 rounded-lg object-cover border border-[#00D4FF]/40"
                  />
                ) : (
                  <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-[#7C3AED] to-[#00D4FF] flex items-center justify-center text-xs font-bold text-white">
                    {(profile?.displayName || user.email || 'U')[0].toUpperCase()}
                  </div>
                )}
                <span className="text-sm font-medium text-slate-200 max-w-[110px] truncate">
                  {profile?.displayName || 'Profile'}
                </span>
              </Link>
              <button
                onClick={handleLogout}
                title="Sign Out"
                className="p-2 rounded-xl bg-white/5 hover:bg-rose-500/20 text-slate-300 hover:text-rose-300 border border-white/10 transition-all"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link to="/auth" className="cine-btn-primary text-sm py-2">
              <User className="w-4 h-4" />
              Sign In
            </Link>
          )}
        </div>

        {/* Mobile menu button */}
        <button
          onClick={() => setMobileOpen(!mobileOpen)}
          className="md:hidden p-2 rounded-xl bg-white/5 border border-white/10 text-slate-200"
          aria-label="Toggle Menu"
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-white/10 bg-[#080812]/95 px-4 py-4 space-y-2">
          <NavLink to="/" end className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <Sparkles className="w-4 h-4 text-[#00D4FF]" /> Discover Movies
          </NavLink>
          <NavLink to="/quiz" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <Gamepad2 className="w-4 h-4 text-[#A855F7]" /> Character Quiz
          </NavLink>
          <NavLink to="/leaderboard" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <Trophy className="w-4 h-4 text-amber-400" /> Leaderboard
          </NavLink>
          <NavLink to="/watchlist" className={navLinkClass} onClick={() => setMobileOpen(false)}>
            <Bookmark className="w-4 h-4 text-[#00D4FF]" /> Watchlist ({watchlist.length})
          </NavLink>
          {isAdmin && (
            <NavLink to="/admin" className={navLinkClass} onClick={() => setMobileOpen(false)}>
              <ShieldCheck className="w-4 h-4 text-emerald-400" /> Admin Dashboard
            </NavLink>
          )}
          <div className="pt-2 border-t border-white/10 flex flex-wrap gap-2">
            <button
              onClick={() => {
                setMobileOpen(false);
                onOpenSetup();
              }}
              className="cine-btn-secondary text-xs flex-1"
            >
              <Settings className="w-3.5 h-3.5" /> API Setup
            </button>
            {user ? (
              <>
                <Link
                  to="/profile"
                  onClick={() => setMobileOpen(false)}
                  className="cine-btn-secondary text-xs flex-1"
                >
                  <User className="w-3.5 h-3.5" /> Profile
                </Link>
                <button onClick={handleLogout} className="cine-btn-secondary text-xs text-rose-300">
                  <LogOut className="w-3.5 h-3.5" /> Logout
                </button>
              </>
            ) : (
              <Link to="/auth" onClick={() => setMobileOpen(false)} className="cine-btn-primary text-xs flex-1">
                Sign In
              </Link>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
