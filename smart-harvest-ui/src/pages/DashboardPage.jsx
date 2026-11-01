import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import SidebarLayout from '../components/SidebarLayout';
import Card from '../components/Card';
import { dashboardData } from '../data/mockData';
import { 
  Sprout, 
  MapPin, 
  Thermometer, 
  Activity, 
  Sun, 
  CloudSun, 
  CloudRain, 
  Calendar, 
  TrendingUp, 
  ArrowUpRight, 
  ShieldCheck, 
  AlertTriangle, 
  Droplets, 
  Wind, 
  Compass,
  Layers,
  ChevronRight,
  Sparkles,
  Info
} from 'lucide-react';

export default function DashboardPage() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [hoveredYield, setHoveredYield] = useState(null);

  const { user, stats, weather, cropCalendar, yieldChart } = dashboardData;

  const getWeatherIcon = (iconName) => {
    switch (iconName) {
      case 'Sun': return <Sun className="w-5 h-5 text-[#F4B24A]" />;
      case 'CloudSun': return <CloudSun className="w-5 h-5 text-amber-500" />;
      case 'CloudRain': return <CloudRain className="w-5 h-5 text-blue-500" />;
      default: return <Sun className="w-5 h-5 text-[#F4B24A]" />;
    }
  };

  const getStatIcon = (id) => {
    switch (id) {
      case 'active-crops': return <Sprout className="w-6 h-6 text-[#1B5E20]" />;
      case 'fields-mapped': return <MapPin className="w-6 h-6 text-[#4CAF50]" />;
      case 'temperature': return <Thermometer className="w-6 h-6 text-[#F4B24A]" />;
      case 'ndvi-score': return <Activity className="w-6 h-6 text-[#1B5E20]" />;
      default: return <Sprout className="w-6 h-6 text-[#1B5E20]" />;
    }
  };

  return (
    <SidebarLayout activeTab={activeTab} setActiveTab={setActiveTab}>
      <div className="space-y-8 max-w-7xl mx-auto">
        
        {/* ── Welcome Banner ────────────────────────────────────── */}
        <div className="relative rounded-3xl overflow-hidden bg-gradient-to-r from-[#1B5E20] via-[#144717] to-[#0d3310] text-white p-6 sm:p-10 shadow-xl border border-white/10">
          <div className="absolute top-0 right-0 -mt-10 -mr-10 w-64 h-64 rounded-full bg-[#4CAF50]/20 blur-3xl pointer-events-none" />
          <div className="absolute bottom-0 right-20 -mb-10 w-48 h-48 rounded-full bg-[#F4B24A]/15 blur-2xl pointer-events-none" />
          
          <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[#F4B24A] text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Precision Agronomy Live Feed</span>
              </div>
              <h1 className="font-serif text-2xl sm:text-4xl font-bold tracking-tight">
                Welcome back, {user.name}
              </h1>
              <p className="text-sm sm:text-base text-gray-200 leading-relaxed">
                Your Anand Farm Sector reports healthy vegetative vigor across all 14.5 mapped acres. Rabi wheat soil preparation window is optimal over the next 72 hours.
              </p>
            </div>

            {/* Quick Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 shrink-0">
              <Link
                to="/crops/rice"
                className="bg-[#F4B24A] hover:bg-[#e09e35] text-[#1F2937] px-5 py-2.5 rounded-xl text-xs font-bold uppercase tracking-wider transition-all shadow-md hover:shadow-lg flex items-center gap-1.5"
              >
                <span>Crop Guide</span>
                <ChevronRight className="w-4 h-4" />
              </Link>
              <button
                onClick={() => alert("Simulated IoT sensor sync completed: 3 telemetry stations online.")}
                className="bg-white/15 hover:bg-white/25 text-white px-4 py-2.5 rounded-xl text-xs font-semibold backdrop-blur-md border border-white/20 transition-all"
              >
                Sync Sensors
              </button>
            </div>
          </div>
        </div>

        {/* ── Stat Cards (4 Cards) ─────────────────────────────── */}
        <section aria-label="Agricultural statistics" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {stats.map((stat) => (
            <Card
              key={stat.id}
              padding="p-6"
              className={`border-l-4 ${stat.color} flex flex-col justify-between`}
            >
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-xs font-semibold uppercase tracking-wider text-gray-500">
                    {stat.label}
                  </p>
                  <h3 className="font-serif text-3xl font-bold text-[#1F2937] mt-1">
                    {stat.value}
                  </h3>
                </div>
                <div className="w-12 h-12 rounded-2xl bg-[#F5F5F0] border border-gray-100 flex items-center justify-center shrink-0">
                  {getStatIcon(stat.id)}
                </div>
              </div>

              <div className="mt-4 pt-3 border-t border-gray-100 flex items-center justify-between text-xs">
                <span className="font-semibold text-[#1B5E20] flex items-center gap-1">
                  <TrendingUp className="w-3.5 h-3.5 text-[#4CAF50]" />
                  {stat.change}
                </span>
                <span className="text-gray-400 text-[11px] truncate max-w-[130px]" title={stat.detail}>
                  {stat.detail}
                </span>
              </div>
            </Card>
          ))}
        </section>

        {/* ── Weather Widget & Crop Calendar Grid ──────────────── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          
          {/* Weather Widget (5 cols on lg) */}
          <div className="lg:col-span-5 space-y-6">
            <Card padding="p-6 sm:p-7" className="relative overflow-hidden border-t-4 border-t-[#F4B24A]">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#1B5E20]">
                    Local Weather Station
                  </span>
                  <h3 className="font-serif text-xl font-bold text-[#1F2937]">
                    Farm Atmospheric Metrics
                  </h3>
                </div>
                <div className="p-2.5 rounded-xl bg-amber-50 text-[#F4B24A]">
                  <Sun className="w-6 h-6 stroke-[2.5]" />
                </div>
              </div>

              {/* Current Temperature & Condition */}
              <div className="bg-[#F5F5F0] rounded-2xl p-5 mb-5 flex items-center justify-between border border-gray-200/80">
                <div>
                  <div className="flex items-baseline gap-1">
                    <span className="font-serif text-5xl font-extrabold text-[#1F2937]">{weather.temp}</span>
                    <span className="text-2xl font-bold text-[#1B5E20]">°C</span>
                  </div>
                  <p className="text-sm font-semibold text-[#1B5E20] mt-1">{weather.condition}</p>
                  <p className="text-xs text-gray-500">{weather.location}</p>
                </div>
                
                <div className="space-y-1.5 text-right text-xs text-gray-600">
                  <div className="flex items-center justify-end gap-1.5">
                    <Droplets className="w-3.5 h-3.5 text-blue-500" />
                    <span>Humidity: <strong>{weather.humidity}%</strong></span>
                  </div>
                  <div className="flex items-center justify-end gap-1.5">
                    <Wind className="w-3.5 h-3.5 text-teal-600" />
                    <span>Wind: <strong>{weather.wind}</strong></span>
                  </div>
                  <div className="flex items-center justify-end gap-1.5">
                    <CloudRain className="w-3.5 h-3.5 text-indigo-500" />
                    <span>Rain Prob: <strong>{weather.rainfallProb}%</strong></span>
                  </div>
                </div>
              </div>

              {/* 3-Day Forecast */}
              <div>
                <h4 className="text-xs font-bold uppercase tracking-wider text-gray-500 mb-3">
                  3-Day Microclimate Forecast
                </h4>
                <div className="divide-y divide-gray-100">
                  {weather.forecast.map((fc, idx) => (
                    <div key={idx} className="py-3 flex items-center justify-between text-xs">
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-xl bg-gray-50 flex items-center justify-center">
                          {getWeatherIcon(fc.icon)}
                        </div>
                        <div>
                          <p className="font-semibold text-gray-800">{fc.day}</p>
                          <p className="text-gray-500 text-[11px]">{fc.condition}</p>
                        </div>
                      </div>
                      
                      <div className="text-right">
                        <span className="font-bold text-[#1F2937]">{fc.temp}</span>
                        <span className="block text-[10px] text-blue-600 font-medium">Rain: {fc.rain}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Weather Advisory Footnote */}
              <div className="mt-4 p-3 rounded-xl bg-green-50 border border-green-200/60 flex items-center gap-2.5 text-xs text-[#1B5E20]">
                <ShieldCheck className="w-4 h-4 shrink-0 text-[#4CAF50]" />
                <span>Next 48 hrs optimal for foliar micronutrient and drip fertigation.</span>
              </div>
            </Card>
          </div>

          {/* Crop Calendar (7 cols on lg) */}
          <div className="lg:col-span-7 space-y-6">
            <Card padding="p-6 sm:p-7" className="border-t-4 border-t-[#1B5E20]">
              <div className="flex items-center justify-between mb-4">
                <div>
                  <span className="text-xs font-bold uppercase tracking-wider text-[#1B5E20]">
                    Agronomic Timelines
                  </span>
                  <h3 className="font-serif text-xl font-bold text-[#1F2937]">
                    Annual Crop Calendar
                  </h3>
                </div>
                <div className="p-2.5 rounded-xl bg-green-50 text-[#1B5E20]">
                  <Calendar className="w-6 h-6 stroke-[2.5]" />
                </div>
              </div>

              <p className="text-xs text-gray-500 mb-6">
                Active seasonal sowing windows, vegetative tillering spans, and harvest windows for your agro-climatic zone.
              </p>

              {/* Seasons Timeline Blocks */}
              <div className="space-y-4">
                {cropCalendar.map((item, idx) => (
                  <div 
                    key={idx}
                    className="p-5 rounded-2xl bg-[#F5F5F0] border border-gray-200/80 space-y-3 transition-all hover:border-[#1B5E20]/40 hover:bg-white"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="font-serif text-lg font-bold text-[#1F2937]">{item.season} Season</span>
                        <span className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full border ${item.badgeColor}`}>
                          {item.type}
                        </span>
                      </div>
                      <span className="text-xs font-semibold text-[#1B5E20] bg-white px-3 py-1 rounded-full border border-gray-200">
                        {item.status}
                      </span>
                    </div>

                    {/* Sowing & Harvest Grid */}
                    <div className="grid grid-cols-2 gap-4 text-xs pt-1">
                      <div className="bg-white p-3 rounded-xl border border-gray-100">
                        <span className="text-gray-400 block text-[10px] uppercase font-bold">Sowing Months</span>
                        <span className="font-semibold text-emerald-800 text-sm">{item.sowingMonths}</span>
                      </div>
                      <div className="bg-white p-3 rounded-xl border border-gray-100">
                        <span className="text-gray-400 block text-[10px] uppercase font-bold">Harvest Months</span>
                        <span className="font-semibold text-amber-800 text-sm">{item.harvestMonths}</span>
                      </div>
                    </div>

                    <div className="text-xs text-gray-600 flex items-center justify-between pt-1">
                      <span>Crops: <strong className="text-gray-800">{item.crops}</strong></span>
                      <Link 
                        to={item.season === 'Kharif' ? '/crops/rice' : item.season === 'Rabi' ? '/crops/wheat' : '/crops/watermelon'} 
                        className="text-[#1B5E20] hover:text-[#4CAF50] font-bold text-[11px] flex items-center gap-1"
                      >
                        Guide <ChevronRight className="w-3.5 h-3.5" />
                      </Link>
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </div>

        </div>

        {/* ── Chart: Crop Yield (t/ha) Bar Chart: This Year vs Last Year ── */}
        <Card padding="p-6 sm:p-8" className="border-t-4 border-t-[#4CAF50]">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#1B5E20]/10 text-[#1B5E20] text-xs font-bold uppercase tracking-wider mb-1">
                <TrendingUp className="w-3.5 h-3.5 text-[#4CAF50]" />
                <span>Harvest Performance Analytics</span>
              </div>
              <h3 className="font-serif text-2xl font-bold text-[#1F2937]">
                Crop Yield Comparison (t/ha)
              </h3>
              <p className="text-xs sm:text-sm text-gray-500">
                Annual productivity per hectare: This Year (Current Telemetry) vs Last Year (Traditional Methods).
              </p>
            </div>

            {/* Legend */}
            <div className="flex items-center gap-5 bg-[#F5F5F0] px-4 py-2 rounded-2xl border border-gray-200 self-start sm:self-auto">
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                <span className="w-3.5 h-3.5 rounded-sm bg-[#1B5E20]"></span>
                <span>This Year (2026)</span>
              </div>
              <div className="flex items-center gap-2 text-xs font-semibold text-gray-700">
                <span className="w-3.5 h-3.5 rounded-sm bg-[#F4B24A]"></span>
                <span>Last Year (2025)</span>
              </div>
            </div>
          </div>

          {/* Bar Chart Container */}
          <div className="pt-4 pb-2">
            <div className="space-y-6">
              {yieldChart.map((item, idx) => {
                const maxYield = 7.0; // scale benchmark
                const thisYearPct = (item.thisYear / maxYield) * 100;
                const lastYearPct = (item.lastYear / maxYield) * 100;
                const gain = (((item.thisYear - item.lastYear) / item.lastYear) * 100).toFixed(1);

                return (
                  <div 
                    key={idx}
                    className="p-3 sm:p-4 rounded-2xl hover:bg-[#F5F5F0] transition-colors"
                    onMouseEnter={() => setHoveredYield(item.crop)}
                    onMouseLeave={() => setHoveredYield(null)}
                  >
                    <div className="flex items-center justify-between text-xs sm:text-sm font-semibold text-gray-800 mb-2">
                      <span className="font-serif text-base">{item.crop}</span>
                      <div className="flex items-center gap-3">
                        <span className="text-[#1B5E20] font-bold">
                          {item.thisYear} {item.unit}
                        </span>
                        <span className="text-gray-400">vs</span>
                        <span className="text-amber-700">
                          {item.lastYear} {item.unit}
                        </span>
                        <span className="ml-2 text-xs font-bold text-emerald-800 bg-emerald-100 px-2.5 py-0.5 rounded-full">
                          +{gain}%
                        </span>
                      </div>
                    </div>

                    {/* Dual Comparative Bars */}
                    <div className="space-y-2">
                      {/* This Year Bar */}
                      <div className="w-full bg-gray-100 rounded-full h-3.5 overflow-hidden flex items-center">
                        <div
                          className="bg-[#1B5E20] h-full rounded-full transition-all duration-1000 ease-out relative group"
                          style={{ width: `${thisYearPct}%` }}
                        >
                          <span className="sr-only">This year: {item.thisYear} t/ha</span>
                        </div>
                      </div>

                      {/* Last Year Bar */}
                      <div className="w-full bg-gray-100 rounded-full h-2.5 overflow-hidden flex items-center">
                        <div
                          className="bg-[#F4B24A] h-full rounded-full transition-all duration-1000 ease-out"
                          style={{ width: `${lastYearPct}%` }}
                        >
                          <span className="sr-only">Last year: {item.lastYear} t/ha</span>
                        </div>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Bottom Scale Markers */}
            <div className="mt-6 pt-4 border-t border-gray-100 flex items-center justify-between text-[11px] text-gray-400 font-mono">
              <span>0.0 t/ha</span>
              <span>1.5 t/ha</span>
              <span>3.0 t/ha</span>
              <span>4.5 t/ha</span>
              <span>6.0 t/ha</span>
              <span>7.5 t/ha</span>
            </div>
          </div>
        </Card>

      </div>
    </SidebarLayout>
  );
}
