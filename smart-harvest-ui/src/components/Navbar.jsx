import React, { useState, useEffect } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { 
  Sprout, 
  Mail, 
  Clock, 
  Menu, 
  X, 
  ChevronRight, 
  User, 
  LogIn,
  Sun,
  ShieldCheck,
  MapPin,
  HelpCircle,
  Activity
} from 'lucide-react';
import { dashboardData } from '../data/mockData';

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  // Close mobile menu on route change
  useEffect(() => {
    setMobileMenuOpen(false);
  }, [location.pathname]);

  const navLinks = [
    { name: 'Home', path: '/' },
    { name: 'Crop Guide', path: '/crops/rice' },
    { name: 'Weather', path: '/dashboard#weather' },
    { name: 'Disease Detection', path: '/dashboard#disease' },
    { name: 'Field Map', path: '/dashboard#map' },
    { name: 'NDVI', path: '/dashboard#ndvi' },
    { name: 'FAQs', path: '/#faqs' },
  ];

  const isActive = (path) => {
    if (path === '/') return location.pathname === '/';
    return location.pathname.startsWith(path);
  };

  return (
    <header className="w-full z-50">
      {/* ── Top Info Bar ────────────────────────────────────────── */}
      <div className="bg-[#144717] text-gray-200 text-xs py-2 px-4 sm:px-8 border-b border-white/10 hidden md:block">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-2">
          {/* Welcome Message & Working Hours */}
          <div className="flex items-center space-x-6">
            <span className="font-medium text-[#F4B24A] flex items-center gap-1.5">
              <Sprout className="w-3.5 h-3.5" />
              Welcome to Smart Harvest
            </span>
            <span className="text-white/40">|</span>
            <div className="flex items-center gap-1.5 text-gray-300">
              <Mail className="w-3.5 h-3.5 text-[#4CAF50]" />
              <a href="mailto:info@smartharvest.farm" className="hover:text-white transition-colors">
                info@smartharvest.farm
              </a>
            </div>
            <span className="text-white/40">|</span>
            <div className="flex items-center gap-1.5 text-gray-300">
              <Clock className="w-3.5 h-3.5 text-[#4CAF50]" />
              <span>Mon – Sat: 8:00 AM – 6:00 PM IST</span>
            </div>
          </div>

          {/* Social Icons */}
          <div className="flex items-center space-x-4">
            <span className="text-gray-400 text-[11px]">Follow Agritech:</span>
            <div className="flex items-center space-x-3 text-white/80">
              <a href="#social-fb" aria-label="Facebook" className="hover:text-[#F4B24A] transition-colors">
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95C18.05 21.45 22 17.19 22 12z"/></svg>
              </a>
              <a href="#social-tw" aria-label="Twitter X" className="hover:text-[#F4B24A] transition-colors">
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              </a>
              <a href="#social-ig" aria-label="Instagram" className="hover:text-[#F4B24A] transition-colors">
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.13-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
              </a>
              <a href="#social-li" aria-label="LinkedIn" className="hover:text-[#F4B24A] transition-colors">
                <svg className="w-3.5 h-3.5 fill-current" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* ── Sticky Main Navigation Bar ─────────────────────────── */}
      <nav 
        className={`sticky top-0 w-full transition-all duration-300 bg-[#1B5E20] text-white ${
          isScrolled ? 'shadow-lg bg-[#1B5E20]/95 backdrop-blur-md py-3' : 'py-4 shadow-md'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-8 flex items-center justify-between">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-3 group focus:outline-none focus:ring-2 focus:ring-[#F4B24A] rounded-lg p-1">
            <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-[#F4B24A] shadow-inner group-hover:scale-105 transition-transform">
              <Sprout className="w-6 h-6 stroke-[2.5]" />
            </div>
            <div>
              <span className="font-serif text-2xl font-bold tracking-tight text-white flex items-center gap-1">
                Smart<span className="text-[#F4B24A]">Harvest</span>
              </span>
              <span className="block text-[10px] tracking-widest text-[#4CAF50] uppercase font-semibold -mt-1">
                Eco Agritech Solutions
              </span>
            </div>
          </Link>

          {/* Desktop Nav Links */}
          <div className="hidden lg:flex items-center space-x-1 xl:space-x-2">
            {navLinks.map((link) => {
              const active = isActive(link.path);
              return (
                <Link
                  key={link.name}
                  to={link.path}
                  className={`px-3.5 py-2 rounded-xl text-sm font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-[#F4B24A] ${
                    active 
                      ? 'bg-white/15 text-[#F4B24A] font-semibold shadow-inner' 
                      : 'text-gray-100 hover:text-white hover:bg-white/10'
                  }`}
                >
                  {link.name}
                </Link>
              );
            })}
          </div>

          {/* Right Action: User Avatar / Login */}
          <div className="hidden sm:flex items-center space-x-4">
            <Link
              to="/dashboard"
              className="flex items-center gap-3 pl-3 pr-4 py-1.5 rounded-full bg-white/10 hover:bg-white/20 border border-white/20 transition-all focus:outline-none focus:ring-2 focus:ring-[#F4B24A]"
            >
              <img
                src={dashboardData.user.avatar}
                alt={dashboardData.user.name}
                className="w-8 h-8 rounded-full object-cover border border-[#4CAF50]"
              />
              <div className="text-left text-xs leading-tight">
                <span className="block font-semibold text-white">{dashboardData.user.name}</span>
                <span className="text-[11px] text-[#F4B24A]">Farm Portal</span>
              </div>
            </Link>

            <Link
              to="/login"
              className="bg-[#F4B24A] hover:bg-[#e09e35] text-[#1F2937] px-4 py-2 rounded-xl text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-md hover:shadow-lg focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-[#F4B24A]"
            >
              Sign In
            </Link>
          </div>

          {/* Mobile Hamburger Button */}
          <div className="lg:hidden flex items-center gap-2">
            <Link
              to="/dashboard"
              className="p-1 rounded-full border border-white/20"
              aria-label="User Profile"
            >
              <img
                src={dashboardData.user.avatar}
                alt={dashboardData.user.name}
                className="w-7 h-7 rounded-full object-cover"
              />
            </Link>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl bg-white/10 text-white hover:bg-white/20 focus:outline-none focus:ring-2 focus:ring-[#F4B24A]"
              aria-label="Toggle navigation menu"
              aria-expanded={mobileMenuOpen}
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* ── Mobile Navigation Drawer ─────────────────────────── */}
        {mobileMenuOpen && (
          <div className="lg:hidden border-t border-white/15 bg-[#144717] px-4 pt-3 pb-6 space-y-2 animate-in slide-in-from-top duration-200">
            <div className="grid grid-cols-1 gap-1">
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  to={link.path}
                  onClick={() => setMobileMenuOpen(false)}
                  className={`flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                    isActive(link.path)
                      ? 'bg-[#1B5E20] text-[#F4B24A] font-semibold'
                      : 'text-gray-100 hover:bg-white/10'
                  }`}
                >
                  <span>{link.name}</span>
                  <ChevronRight className="w-4 h-4 text-white/40" />
                </Link>
              ))}
            </div>

            <div className="pt-4 border-t border-white/10 flex flex-col gap-2">
              <Link
                to="/dashboard"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center justify-center gap-2 bg-white/10 hover:bg-white/20 text-white py-2.5 rounded-xl text-sm font-medium"
              >
                <User className="w-4 h-4" />
                Go to Farm Dashboard
              </Link>
              <Link
                to="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="w-full flex items-center justify-center gap-2 bg-[#F4B24A] hover:bg-[#e09e35] text-[#1F2937] py-2.5 rounded-xl text-sm font-bold uppercase tracking-wider"
              >
                <LogIn className="w-4 h-4" />
                Sign In / Register
              </Link>
            </div>
          </div>
        )}
      </nav>
    </header>
  );
}
