import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import Sidebar from './components/Sidebar';
import Home from './pages/Home';
import Login from './pages/Login';
import Signup from './pages/Signup';
import TripPlanner from './pages/TripPlanner';
import Itinerary from './pages/Itinerary';
import Explore from './pages/Explore';
import MapPage from './pages/MapPage';
import Flights from './pages/Flights';
import Hotels from './pages/Hotels';
import Transport from './pages/Transport';
import Weather from './pages/Weather';
import SavedTrips from './pages/SavedTrips';
import Chat from './pages/Chat';
import Profile from './pages/Profile';

export default function App() {
  const [page, setPage] = useState('home');
  const [itinerary, setItinerary] = useState(null);
  const [user, setUser] = useState(null);

  useEffect(() => {
    const savedUser = localStorage.getItem('user');
    if (savedUser) {
      setUser(JSON.parse(savedUser));
    }
  }, []);

  const handleLogout = () => {
    localStorage.removeItem('user');
    setUser(null);
    setPage('login');
  };

  const renderPage = () => {
    switch (page) {
      case 'login': return <Login setPage={setPage} />;
      case 'signup': return <Signup setPage={setPage} />;
      case 'home': return <Home setPage={setPage} />;
      case 'planner': return <TripPlanner setPage={setPage} setItinerary={setItinerary} />;
      case 'itinerary': return <Itinerary itinerary={itinerary} setPage={setPage} />;
      case 'explore': return <Explore />;
      case 'map': return <MapPage itinerary={itinerary} />;
      case 'flights': return <Flights itinerary={itinerary} />;
      case 'hotels': return <Hotels itinerary={itinerary} />;
      case 'transport': return <Transport itinerary={itinerary} />;
      case 'weather': return <Weather itinerary={itinerary} />;
      case 'saved': return <SavedTrips setPage={setPage} setItinerary={setItinerary} />;
      case 'chat': return <Chat itinerary={itinerary} />;
      case 'profile': return <Profile user={user} handleLogout={handleLogout} />;
      default: return <Home setPage={setPage} />;
    }
  };

  const isAuthPage = page === 'login' || page === 'signup';

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col">
      {!isAuthPage && <Navbar setPage={setPage} user={user} handleLogout={handleLogout} />}
      <div className="flex flex-1">
        {!isAuthPage && <Sidebar setPage={setPage} activePage={page} />}
        <main className="flex-1 overflow-y-auto">
          {renderPage()}
        </main>
      </div>
    </div>
  );
}
