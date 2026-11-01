import React from 'react';
import { Link } from 'react-router-dom';
import { Sprout, Mail, Phone, MapPin, Clock, ArrowRight, ShieldCheck, Heart } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="bg-[#144717] text-gray-200 border-t border-[#1B5E20]">
      {/* ── Main Footer Grid ─────────────────────────────────── */}
      <div className="max-w-7xl mx-auto px-4 sm:px-8 pt-16 pb-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-10">
          
          {/* Col 1: Brand & Mission */}
          <div className="space-y-4">
            <Link to="/" className="flex items-center gap-3 group">
              <div className="w-10 h-10 rounded-xl bg-white/10 border border-white/20 flex items-center justify-center text-[#F4B24A] shadow-inner">
                <Sprout className="w-6 h-6 stroke-[2.5]" />
              </div>
              <div>
                <span className="font-serif text-2xl font-bold tracking-tight text-white flex items-center gap-1">
                  Smart<span className="text-[#F4B24A]">Harvest</span>
                </span>
                <span className="block text-[10px] tracking-widest text-[#4CAF50] uppercase font-semibold">
                  Eco Agritech Solutions
                </span>
              </div>
            </Link>
            
            <p className="text-sm text-gray-300 leading-relaxed">
              Empowering India's farming communities with modern precision agronomy, satellite vegetative telemetry, AI-driven pest diagnostics, and micro-climate resilience.
            </p>

            <div className="flex items-center space-x-3 pt-2 text-white/80">
              <a href="#footer-fb" aria-label="Facebook" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-[#F4B24A] hover:text-[#1F2937] flex items-center justify-center transition-all">
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M22 12c0-5.52-4.48-10-10-10S2 6.48 2 12c0 4.84 3.44 8.87 8 9.8V15H8v-3h2V9.5C10 7.57 11.57 6 13.5 6H16v3h-2c-.55 0-1 .45-1 1v2h3v3h-3v6.95C18.05 21.45 22 17.19 22 12z"/></svg>
              </a>
              <a href="#footer-tw" aria-label="Twitter X" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-[#F4B24A] hover:text-[#1F2937] flex items-center justify-center transition-all">
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              </a>
              <a href="#footer-ig" aria-label="Instagram" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-[#F4B24A] hover:text-[#1F2937] flex items-center justify-center transition-all">
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.13-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z"/></svg>
              </a>
              <a href="#footer-li" aria-label="LinkedIn" className="w-9 h-9 rounded-xl bg-white/10 hover:bg-[#F4B24A] hover:text-[#1F2937] flex items-center justify-center transition-all">
                <svg className="w-4 h-4 fill-current" viewBox="0 0 24 24"><path d="M19 0h-14c-2.761 0-5 2.239-5 5v14c0 2.761 2.239 5 5 5h14c2.762 0 5-2.239 5-5v-14c0-2.761-2.238-5-5-5zm-11 19h-3v-11h3v11zm-1.5-12.268c-.966 0-1.75-.79-1.75-1.764s.784-1.764 1.75-1.764 1.75.79 1.75 1.764-.783 1.764-1.75 1.764zm13.5 12.268h-3v-5.604c0-3.368-4-3.113-4 0v5.604h-3v-11h3v1.765c1.396-2.586 7-2.777 7 2.476v6.759z"/></svg>
              </a>
            </div>
          </div>

          {/* Col 2: Quick Links */}
          <div className="space-y-4">
            <h4 className="font-serif text-lg font-bold text-white border-b border-white/15 pb-2">
              Platform Navigation
            </h4>
            <ul className="space-y-2 text-sm">
              <li>
                <Link to="/" className="text-gray-300 hover:text-[#F4B24A] flex items-center gap-1.5 transition-colors">
                  <ArrowRight className="w-3.5 h-3.5 text-[#4CAF50]" /> Home Overview
                </Link>
              </li>
              <li>
                <Link to="/crops/rice" className="text-gray-300 hover:text-[#F4B24A] flex items-center gap-1.5 transition-colors">
                  <ArrowRight className="w-3.5 h-3.5 text-[#4CAF50]" /> Comprehensive Crop Guide
                </Link>
              </li>
              <li>
                <Link to="/dashboard" className="text-gray-300 hover:text-[#F4B24A] flex items-center gap-1.5 transition-colors">
                  <ArrowRight className="w-3.5 h-3.5 text-[#4CAF50]" /> Farmer Dashboard
                </Link>
              </li>
              <li>
                <Link to="/crops/wheat" className="text-gray-300 hover:text-[#F4B24A] flex items-center gap-1.5 transition-colors">
                  <ArrowRight className="w-3.5 h-3.5 text-[#4CAF50]" /> Rabi Wheat Best Practices
                </Link>
              </li>
              <li>
                <Link to="/crops/watermelon" className="text-gray-300 hover:text-[#F4B24A] flex items-center gap-1.5 transition-colors">
                  <ArrowRight className="w-3.5 h-3.5 text-[#4CAF50]" /> Zaid Summer Hydro-Crops
                </Link>
              </li>
              <li>
                <a href="#faqs" className="text-gray-300 hover:text-[#F4B24A] flex items-center gap-1.5 transition-colors">
                  <ArrowRight className="w-3.5 h-3.5 text-[#4CAF50]" /> Farmer Support & FAQs
                </a>
              </li>
            </ul>
          </div>

          {/* Col 3: Agritech Modules */}
          <div className="space-y-4">
            <h4 className="font-serif text-lg font-bold text-white border-b border-white/15 pb-2">
              Field Telemetry Tools
            </h4>
            <ul className="space-y-2 text-sm text-gray-300">
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#4CAF50]"></span>
                <span>Hyperlocal Weather & 72h Rain Radar</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#4CAF50]"></span>
                <span>AI Leaf Pathology & Pest Diagnostics</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#4CAF50]"></span>
                <span>Cadastral Field GIS Boundaries</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#4CAF50]"></span>
                <span>Sentinel-2 NDVI Canopy Density Index</span>
              </li>
              <li className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#4CAF50]"></span>
                <span>Soil N-P-K & Magnesium Balancing</span>
              </li>
            </ul>
          </div>

          {/* Col 4: Contact & Office */}
          <div className="space-y-4">
            <h4 className="font-serif text-lg font-bold text-white border-b border-white/15 pb-2">
              Contact & Advisory
            </h4>
            <div className="space-y-3 text-sm text-gray-300">
              <div className="flex items-start gap-3">
                <MapPin className="w-4 h-4 text-[#F4B24A] shrink-0 mt-1" />
                <span>Green Valley Agritech Center, Anand Agricultural Corridor, Gujarat 388001, India</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#4CAF50] shrink-0" />
                <span>+91 98250 12345 / Toll Free: 1800-SMART-FARM</span>
              </div>
              <div className="flex items-center gap-3">
                <Mail className="w-4 h-4 text-[#4CAF50] shrink-0" />
                <a href="mailto:contact@smartharvest.farm" className="hover:text-[#F4B24A] transition-colors">
                  contact@smartharvest.farm
                </a>
              </div>
              <div className="flex items-center gap-3">
                <Clock className="w-4 h-4 text-[#4CAF50] shrink-0" />
                <span>Mon – Sat: 8:00 AM – 6:00 PM IST</span>
              </div>
            </div>
          </div>

        </div>

        {/* ── Bottom Sub-footer ─────────────────────────────────── */}
        <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row justify-between items-center text-xs text-gray-400 gap-4">
          <p>© {new Date().getFullYear()} Smart Harvest Technologies Ltd. All rights reserved.</p>
          <div className="flex items-center space-x-6">
            <a href="#privacy" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#terms" className="hover:text-white transition-colors">Terms of Service</a>
            <a href="#security" className="hover:text-white transition-colors">Data Security</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
