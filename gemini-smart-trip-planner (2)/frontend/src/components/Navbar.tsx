import React from 'react';
import { Compass, User, LogOut } from 'lucide-react';

interface NavbarProps {
  setPage: (p: string) => void;
  user: any;
  handleLogout: () => void;
}

export default function Navbar({ setPage, user, handleLogout }: NavbarProps) {
  return (
    <header className="bg-white border-b border-gray-200 sticky top-0 z-40 shadow-xs px-4 py-3 flex items-center justify-between">
      <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => setPage('home')}>
        <div className="w-8 h-8 rounded-xl bg-indigo-600 text-white flex items-center justify-center font-bold">
          <Compass className="w-5 h-5" />
        </div>
        <div>
          <span className="font-bold text-base text-gray-900 tracking-tight">Voyage Local AI</span>
        </div>
      </div>

      <div className="flex items-center gap-4">
        {user ? (
          <div className="flex items-center gap-3">
            <span className="text-xs text-gray-600 font-medium hidden sm:inline">{user.email}</span>
            <button
              onClick={() => setPage('profile')}
              className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-xs"
            >
              <User className="w-4 h-4" />
            </button>
            <button
              onClick={handleLogout}
              className="p-1.5 rounded-lg bg-gray-50 text-gray-500 hover:text-rose-600 hover:bg-rose-50 transition-colors"
              title="Logout"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <button
            onClick={() => setPage('login')}
            className="px-3.5 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white font-semibold rounded-xl text-xs shadow-sm transition-colors"
          >
            Sign In
          </button>
        )}
      </div>
    </header>
  );
}
