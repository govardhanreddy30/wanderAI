import React from 'react';
import {
  Home,
  Map,
  Search,
  Calendar,
  Plane,
  Hotel,
  Bus,
  CloudSun,
  MessageSquare,
  Bookmark,
  User
} from 'lucide-react';

interface SidebarProps {
  setPage: (p: string) => void;
  activePage: string;
}

export default function Sidebar({ setPage, activePage }: SidebarProps) {
  const menuItems = [
    { id: 'home', icon: Home, label: 'Home' },
    { id: 'planner', icon: Calendar, label: 'Planner' },
    { id: 'explore', icon: Search, label: 'Explore' },
    { id: 'map', icon: Map, label: 'Map' },
    { id: 'flights', icon: Plane, label: 'Flights' },
    { id: 'hotels', icon: Hotel, label: 'Hotels' },
    { id: 'transport', icon: Bus, label: 'Transport' },
    { id: 'weather', icon: CloudSun, label: 'Weather' },
    { id: 'chat', icon: MessageSquare, label: 'AI Chat' },
    { id: 'saved', icon: Bookmark, label: 'Saved Trips' },
  ];

  return (
    <aside className="w-64 bg-white border-r border-gray-200 hidden md:flex flex-col">
      <nav className="flex-1 p-4 space-y-1">
        {menuItems.map((item) => (
          <button
            key={item.id}
            onClick={() => setPage(item.id)}
            className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition-all ${
              activePage === item.id
                ? 'bg-indigo-50 text-indigo-700'
                : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
            }`}
          >
            <item.icon className={`w-4 h-4 ${activePage === item.id ? 'text-indigo-600' : 'text-gray-400'}`} />
            {item.label}
          </button>
        ))}
      </nav>
      <div className="p-4 border-t border-gray-100">
        <button
          onClick={() => setPage('profile')}
          className={`w-full flex items-center gap-3 px-3 py-2 rounded-xl text-sm font-semibold transition-all ${
            activePage === 'profile'
              ? 'bg-indigo-50 text-indigo-700'
              : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
          }`}
        >
          <User className="w-4 h-4 text-gray-400" />
          Profile
        </button>
      </div>
    </aside>
  );
}
