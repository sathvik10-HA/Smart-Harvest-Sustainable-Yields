import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { 
  LayoutDashboard, 
  BookOpen, 
  CloudSun, 
  ScanLine, 
  MapPin, 
  Activity, 
  User, 
  LogOut, 
  Menu, 
  X, 
  Search, 
  Bell, 
  Sprout, 
  ChevronDown,
  CheckCircle2,
  ExternalLink
} from 'lucide-react';
import { dashboardData } from '../data/mockData';

export default function SidebarLayout({ children, activeTab, setActiveTab }) {
  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserDropdown, setShowUserDropdown] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const navItems = [
    { id: 'dashboard', name: 'Dashboard', icon: LayoutDashboard, href: '/dashboard' },
    { id: 'crops', name: 'Crop Guide', icon: BookOpen, href: '/crops/rice' },
    { id: 'weather', name: 'Weather', icon: CloudSun, href: '/dashboard#weather' },
    { id: 'disease', name: 'Disease Detection', icon: ScanLine, href: '/dashboard#disease' },
    { id: 'map', name: 'Field Map', icon: MapPin, href: '/dashboard#map' },
    { id: 'ndvi', name: 'NDVI', icon: Activity, href: '/dashboard#ndvi' },
    { id: 'profile', name: 'Profile', icon: User, href: '/dashboard#profile' },
  ];

  const handleLogout = () => {
    navigate('/login');
  };

  const handleNavClick = (item) => {
    if (setActiveTab) {
      setActiveTab(item.id);
    }
    setSidebarOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F5F5F0] flex">
      {/* ── Left Sidebar: Desktop & Mobile Drawer ────────────── */}
      {/* Mobile Backdrop */}
      {sidebarOpen && (
        <div 
          onClick={() => setSidebarOpen(false)}
          className="fixed inset-0 bg-black/60 z-40 lg:hidden backdrop-blur-xs transition-opacity"
        />
      )}

      <aside 
        className={`
          fixed top-0 bottom-0 left-0 z-50 w-72 bg-[#1B5E20] text-white flex flex-col justify-between
          transition-transform duration-300 ease-in-out shadow-2xl lg:shadow-none lg:static lg:translate-x-0
          ${sidebarOpen ? 'translate-x-0' : '-translate-x-full'}
        `}
      >
        {/* Top: Logo & Close Button */}
        <div>
          <div className="h-20 flex items-center justify-between px-6 border-b border-white/15">
            <Link to="/" className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-[#F4B24A] shadow-inner">
                <Sprout className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <span className="font-serif text-2xl font-bold tracking-tight text-white flex items-center gap-1">
                  Smart<span className="text-[#F4B24A]">Harvest</span>
                </span>
                <span className="block text-[10px] tracking-widest text-[#4CAF50] uppercase font-semibold">
                  Farmer Workspace
                </span>
              </div>
            </Link>

            <button 
              onClick={() => setSidebarOpen(false)}
              className="lg:hidden p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-white"
              aria-label="Close sidebar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Navigation Items */}
          <nav className="p-4 space-y-1.5">
            <div className="px-3 py-2 text-[11px] font-bold uppercase tracking-wider text-white/50">
              Farm Management
            </div>
            {navItems.map((item) => {
              const Icon = item.icon;
              const isCurrent = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  onClick={() => handleNavClick(item)}
                  className={`
                    w-full flex items-center gap-3.5 px-4 py-3 rounded-xl text-sm font-medium transition-all duration-200
                    ${isCurrent 
                      ? 'bg-[#F4B24A] text-[#1F2937] font-semibold shadow-md translate-x-1' 
                      : 'text-gray-200 hover:text-white hover:bg-white/10'
                    }
                  `}
                >
                  <Icon className={`w-5 h-5 ${isCurrent ? 'text-[#1F2937]' : 'text-[#4CAF50]'}`} />
                  <span>{item.name}</span>
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom: User Card & Logout */}
        <div className="p-4 border-t border-white/15 space-y-2">
          <div className="p-3 rounded-2xl bg-white/10 border border-white/15 flex items-center gap-3">
            <img
              src={dashboardData.user.avatar}
              alt={dashboardData.user.name}
              className="w-10 h-10 rounded-full object-cover border-2 border-[#4CAF50]"
            />
            <div className="overflow-hidden">
              <p className="text-xs font-semibold text-white truncate">{dashboardData.user.name}</p>
              <p className="text-[11px] text-[#F4B24A] truncate">{dashboardData.user.role}</p>
            </div>
          </div>

          <button
            onClick={handleLogout}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-medium text-red-200 hover:text-white hover:bg-red-900/40 transition-colors"
          >
            <LogOut className="w-5 h-5 text-red-300" />
            <span>Logout</span>
          </button>
        </div>
      </aside>

      {/* ── Main Content Area with Top Bar ───────────────────── */}
      <div className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        
        {/* Top Bar */}
        <header className="sticky top-0 z-30 h-20 bg-white border-b border-gray-200/80 px-4 sm:px-8 flex items-center justify-between shadow-xs">
          
          {/* Left: Mobile Toggle & Search */}
          <div className="flex items-center gap-4 flex-1 max-w-xl">
            <button
              onClick={() => setSidebarOpen(true)}
              className="lg:hidden p-2 rounded-xl bg-gray-100 text-gray-700 hover:bg-gray-200 focus:outline-none focus:ring-2 focus:ring-[#1B5E20]"
              aria-label="Open sidebar"
            >
              <Menu className="w-6 h-6" />
            </button>

            {/* Search Input */}
            <div className="relative w-full max-w-md hidden sm:block">
              <Search className="w-4 h-4 text-gray-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search fields, crops, NDVI passes, or disease records..."
                className="w-full bg-[#F5F5F0] border border-gray-200 rounded-xl pl-10 pr-4 py-2 text-sm text-[#1F2937] placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-[#1B5E20] focus:bg-white transition-all"
              />
            </div>
          </div>

          {/* Right: Notifications & User Menu */}
          <div className="flex items-center space-x-3 sm:space-x-4">
            
            {/* Quick Home Link */}
            <Link 
              to="/"
              className="hidden md:flex items-center gap-1.5 text-xs font-semibold text-[#1B5E20] hover:text-[#4CAF50] px-3 py-1.5 rounded-lg border border-[#1B5E20]/20 hover:border-[#1B5E20]/40 transition-colors"
            >
              <span>Main Site</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            {/* Notifications Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications(!showNotifications)}
                className="relative p-2.5 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-700 focus:outline-none focus:ring-2 focus:ring-[#1B5E20] transition-colors"
                aria-label="Notifications"
              >
                <Bell className="w-5 h-5" />
                <span className="absolute top-1.5 right-1.5 w-2.5 h-2.5 bg-[#F4B24A] rounded-full ring-2 ring-white" />
              </button>

              {/* Notifications Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 bg-white rounded-2xl shadow-xl border border-gray-100 py-3 z-50 animate-in fade-in duration-200">
                  <div className="px-4 py-2 border-b border-gray-100 flex items-center justify-between">
                    <span className="font-semibold text-sm text-[#1F2937]">Agronomic Alerts</span>
                    <span className="text-[11px] font-medium text-[#4CAF50] bg-green-50 px-2 py-0.5 rounded-full">3 New</span>
                  </div>
                  <div className="divide-y divide-gray-50 max-h-72 overflow-y-auto">
                    <div className="p-3.5 hover:bg-[#F5F5F0] transition-colors">
                      <p className="text-xs font-semibold text-[#1B5E20]">Satellite NDVI Update</p>
                      <p className="text-xs text-gray-600 mt-0.5">Sentinel-2 pass confirmed 0.78 healthy canopy across North Field.</p>
                      <span className="text-[10px] text-gray-400 mt-1 block">2 hours ago</span>
                    </div>
                    <div className="p-3.5 hover:bg-[#F5F5F0] transition-colors">
                      <p className="text-xs font-semibold text-amber-700">Precipitation Advisory</p>
                      <p className="text-xs text-gray-600 mt-0.5">Light rain predicted in 48 hours. Postpone foliar insecticide sprays.</p>
                      <span className="text-[10px] text-gray-400 mt-1 block">5 hours ago</span>
                    </div>
                    <div className="p-3.5 hover:bg-[#F5F5F0] transition-colors">
                      <p className="text-xs font-semibold text-[#4CAF50]">Fertigation Complete</p>
                      <p className="text-xs text-gray-600 mt-0.5">Sector 2 potassium dose successfully finished via automated drip.</p>
                      <span className="text-[10px] text-gray-400 mt-1 block">Yesterday</span>
                    </div>
                  </div>
                </div>
              )}
            </div>

            {/* User Menu Dropdown */}
            <div className="relative">
              <button
                onClick={() => setShowUserDropdown(!showUserDropdown)}
                className="flex items-center gap-2.5 p-1.5 sm:px-3 sm:py-1.5 rounded-xl hover:bg-gray-100 border border-gray-200/80 transition-colors focus:outline-none focus:ring-2 focus:ring-[#1B5E20]"
                aria-label="User menu"
              >
                <img
                  src={dashboardData.user.avatar}
                  alt={dashboardData.user.name}
                  className="w-8 h-8 rounded-full object-cover border border-[#4CAF50]"
                />
                <div className="hidden sm:block text-left text-xs">
                  <span className="block font-semibold text-[#1F2937] leading-tight">{dashboardData.user.name}</span>
                  <span className="text-[11px] text-gray-500">Agronomist</span>
                </div>
                <ChevronDown className="w-4 h-4 text-gray-500 hidden sm:block" />
              </button>

              {showUserDropdown && (
                <div className="absolute right-0 mt-2 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 py-2 z-50 animate-in fade-in duration-200">
                  <div className="px-4 py-2 border-b border-gray-100">
                    <p className="text-xs font-bold text-[#1F2937]">{dashboardData.user.name}</p>
                    <p className="text-[11px] text-gray-500 truncate">{dashboardData.user.email}</p>
                  </div>
                  <Link
                    to="/crops/rice"
                    className="flex items-center gap-2 px-4 py-2 text-xs text-gray-700 hover:bg-[#F5F5F0] transition-colors"
                  >
                    <BookOpen className="w-4 h-4 text-[#4CAF50]" />
                    <span>Browse Crop Guide</span>
                  </Link>
                  <button
                    onClick={handleLogout}
                    className="w-full text-left flex items-center gap-2 px-4 py-2 text-xs text-red-600 hover:bg-red-50 transition-colors border-t border-gray-50 mt-1"
                  >
                    <LogOut className="w-4 h-4" />
                    <span>Sign Out</span>
                  </button>
                </div>
              )}
            </div>

          </div>
        </header>

        {/* Dynamic Page Content */}
        <main className="p-4 sm:p-8 flex-1">
          {children}
        </main>
      </div>
    </div>
  );
}
