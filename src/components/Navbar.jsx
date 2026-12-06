import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Bell, Home, KeyRound, LogOut, Menu, User } from 'lucide-react';
import api from '../api/client';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, logout, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  const [menuOpen, setMenuOpen] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const menuRef = useRef(null);

  const fetchUnreadCount = useCallback(async () => {
    if (!isAuthenticated) return;
    try {
      const res = await api.get('/notifications/unread-count');
      setUnreadCount(res.data?.data?.unreadCount ?? 0);
    } catch {
      // ignore badge fetch errors
    }
  }, [isAuthenticated]);

  useEffect(() => {
    fetchUnreadCount();
    const interval = setInterval(fetchUnreadCount, 60000);
    window.addEventListener('notifications-updated', fetchUnreadCount);
    return () => {
      clearInterval(interval);
      window.removeEventListener('notifications-updated', fetchUnreadCount);
    };
  }, [fetchUnreadCount]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = () => {
    setMenuOpen(false);
    logout();
    navigate('/login');
  };

  const centerPillClass = ({ isActive }) =>
    `relative flex items-center gap-2 rounded-xl px-5 py-2 text-[15px] font-semibold transition ${
      isActive
        ? 'bg-white text-blue-600 shadow-xs'
        : 'text-slate-600 hover:text-slate-900'
    }`;

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200/80 bg-white/95 backdrop-blur">
      <div className="mx-auto flex w-full max-w-[1480px] items-center justify-between gap-4 px-4 py-3 sm:px-6 lg:px-8">
        <Link to="/" className="flex items-center gap-3">
          <img
            src={`${import.meta.env.BASE_URL}route-logo.webp`}
            alt="Route logo"
            className="h-10 w-10 rounded-xl object-cover shadow-xs"
          />
          <span className="text-xl font-extrabold tracking-tight text-slate-900">
            Route Posts
          </span>
        </Link>

        <nav className="flex items-center gap-1 rounded-2xl border border-slate-200/90 bg-slate-100/70 p-1">
          <NavLink to="/" end className={centerPillClass}>
            <Home className="h-4 w-4" />
            <span className="hidden sm:inline">Feed</span>
          </NavLink>

          <NavLink to="/profile" className={centerPillClass}>
            <User className="h-4 w-4" />
            <span className="hidden sm:inline">Profile</span>
          </NavLink>

          <NavLink to="/notifications" className={centerPillClass}>
            <div className="relative">
              <Bell className="h-4 w-4" />
              {unreadCount > 0 && (
                <span className="absolute -right-2 -top-2 flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold text-white">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </div>
            <span className="hidden sm:inline">Notifications</span>
          </NavLink>
        </nav>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            className="flex items-center gap-2 rounded-full border border-slate-200 bg-slate-50/90 py-1 pl-1.5 pr-3 text-sm font-medium text-slate-800 transition hover:bg-slate-100"
          >
            {user?.photo ? (
              <img
                src={user.photo}
                alt={user.name || 'User'}
                className="h-7 w-7 rounded-full border border-slate-200 object-cover"
              />
            ) : (
              <div className="flex h-7 w-7 items-center justify-center rounded-full bg-blue-100 text-xs font-bold text-blue-700">
                {(user?.name || 'U').charAt(0).toUpperCase()}
              </div>
            )}
            <span className="hidden max-w-28 truncate text-sm font-semibold text-slate-700 sm:inline">
              {user?.name || 'Account'}
            </span>
            <Menu className="h-4 w-4 text-slate-500" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-52 overflow-hidden rounded-2xl border border-slate-200 bg-white py-1.5 shadow-lg">
              <div className="border-b border-slate-100 px-4 py-2">
                <p className="truncate text-sm font-semibold text-slate-900">
                  {user?.name || 'User'}
                </p>
                {user?.username && (
                  <p className="truncate text-xs text-slate-500">@{user.username}</p>
                )}
              </div>

              <Link
                to="/profile"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <User className="h-4 w-4 text-slate-500" />
                <span>Profile</span>
              </Link>

              <Link
                to="/change-password"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-slate-50"
              >
                <KeyRound className="h-4 w-4 text-slate-500" />
                <span>Change Password</span>
              </Link>

              <div className="my-1 border-t border-slate-100" />

              <button
                type="button"
                onClick={handleLogout}
                className="flex w-full items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-rose-600 transition hover:bg-rose-50"
              >
                <LogOut className="h-4 w-4" />
                <span>Logout</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
