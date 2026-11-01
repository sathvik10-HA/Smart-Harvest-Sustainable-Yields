import React from 'react';
import { useParams, Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Card from '../components/Card';
import { cropDetailDatabase } from '../data/mockData';
import {
  Sprout,
  ArrowLeft,
  ArrowRight,
  MapPin,
  Thermometer,
  Droplets,
  Layers,
  FlaskConical,
  Table,
  Calendar,
  Leaf,
  CheckCircle2,
  ChevronRight,
  Sparkles,
  Info,
  Sun,
  CloudRain
} from 'lucide-react';

export default function CropDetailPage() {
  const { name } = useParams();
  const crop = cropDetailDatabase[name] || cropDetailDatabase.rice;

  // Navigation between crops
  const cropKeys = Object.keys(cropDetailDatabase);
  const currentIdx = cropKeys.indexOf(name);
  const prevCrop = currentIdx > 0 ? cropKeys[currentIdx - 1] : cropKeys[cropKeys.length - 1];
  const nextCrop = currentIdx < cropKeys.length - 1 ? cropKeys[currentIdx + 1] : cropKeys[0];

  return (
    <div className="min-h-screen bg-[#F5F5F0] flex flex-col font-sans">
      <Navbar />

      {/* ── Hero Header with Crop Image ───────────────────────── */}
      <section className="relative h-[320px] sm:h-[400px] w-full overflow-hidden bg-[#1B5E20]">
        <img
          src={crop.heroImage}
          alt={crop.name}
          className="w-full h-full object-cover object-center"
        />
        <div className="absolute inset-0 bg-gradient-to-r from-black/80 via-black/50 to-black/30" />
        <div className="absolute inset-0 bg-gradient-to-t from-[#144717]/70 via-transparent to-black/30" />

        <div className="absolute inset-0 max-w-7xl mx-auto px-4 sm:px-8 flex flex-col justify-end pb-10 z-10 text-white">
          {/* Breadcrumb */}
          <div className="flex items-center gap-2 text-xs text-gray-300 mb-4">
            <Link to="/" className="hover:text-white transition-colors">Home</Link>
            <ChevronRight className="w-3 h-3" />
            <span className="text-[#F4B24A] font-semibold">Crop Guide</span>
            <ChevronRight className="w-3 h-3" />
            <span className="text-white font-semibold">{crop.name}</span>
          </div>

          <div className="flex flex-wrap items-end justify-between gap-6">
            <div className="space-y-2 max-w-2xl">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 backdrop-blur-md text-[#F4B24A] text-xs font-bold uppercase tracking-wider">
                <Sparkles className="w-3.5 h-3.5" />
                <span>{crop.badge}</span>
              </div>
              <h1 className="font-serif text-3xl sm:text-5xl font-bold tracking-tight drop-shadow-md">
                {crop.name}
              </h1>
              <p className="text-sm sm:text-base text-gray-200 drop-shadow max-w-xl">
                {crop.season} — Comprehensive agronomic intelligence for precision nutrient management and optimal yield performance.
              </p>
            </div>

            {/* Prev / Next Crop Navigation */}
            <div className="flex items-center gap-3">
              <Link
                to={`/crops/${prevCrop}`}
                className="flex items-center gap-2 bg-white/15 hover:bg-white/25 backdrop-blur-md text-white px-4 py-2.5 rounded-xl text-xs font-semibold border border-white/20 transition-all"
              >
                <ArrowLeft className="w-4 h-4" />
                <span className="hidden sm:inline capitalize">{prevCrop}</span>
              </Link>
              <Link
                to={`/crops/${nextCrop}`}
                className="flex items-center gap-2 bg-[#F4B24A] hover:bg-[#e09e35] text-[#1F2937] px-4 py-2.5 rounded-xl text-xs font-bold transition-all shadow-md"
              >
                <span className="hidden sm:inline capitalize">{nextCrop}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* ── Main Content ─────────────────────────────────────── */}
      <main className="max-w-7xl mx-auto w-full px-4 sm:px-8 py-12 space-y-14">

        {/* Intro Paragraph */}
        <div className="max-w-4xl">
          <p className="text-base sm:text-lg text-gray-700 leading-relaxed">
            {crop.intro}
          </p>
        </div>

        {/* ── Section: Variety Selection ──────────────────────── */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-[#1B5E20] text-[#F4B24A] flex items-center justify-center">
              <Leaf className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2937]">
                Variety Selection
              </h2>
              <p className="text-xs text-gray-500">Recommended high-yielding cultivars for your agro-climatic zone</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {crop.varieties.map((v, idx) => (
              <Card key={idx} padding="p-6" className="border-l-4 border-l-[#4CAF50]">
                <div className="flex items-start justify-between gap-4">
                  <div className="space-y-2 flex-1">
                    <h3 className="font-serif text-lg font-bold text-[#1F2937]">{v.name}</h3>
                    <div className="flex flex-wrap gap-2">
                      <span className="text-[11px] font-bold bg-green-100 text-green-800 px-2.5 py-0.5 rounded-full border border-green-200">
                        {v.type}
                      </span>
                      <span className="text-[11px] font-bold bg-amber-100 text-amber-800 px-2.5 py-0.5 rounded-full border border-amber-200">
                        {v.duration}
                      </span>
                    </div>
                    <p className="text-xs sm:text-sm text-gray-600 leading-relaxed">{v.features}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="block text-[10px] uppercase tracking-wider text-gray-400 font-bold">Potential</span>
                    <span className="font-serif text-lg font-bold text-[#1B5E20]">{v.potentialYield}</span>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* ── Section: Regional Suitability ───────────────────── */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-[#1B5E20] text-[#F4B24A] flex items-center justify-center">
              <MapPin className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2937]">
                Regional Suitability
              </h2>
              <p className="text-xs text-gray-500">Optimal growing regions, soil types, and pH tolerance</p>
            </div>
          </div>

          <Card padding="p-6 sm:p-8" className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B5E20]">Growing Zones</h4>
                <p className="text-sm text-gray-700 leading-relaxed">{crop.regionalSuitability.zones}</p>
              </div>
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B5E20]">Ideal Soil Type</h4>
                <p className="text-sm text-gray-700 leading-relaxed">{crop.regionalSuitability.soilType}</p>
              </div>
              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-[#1B5E20]">Optimal pH Range</h4>
                <p className="text-sm text-gray-700 leading-relaxed">{crop.regionalSuitability.optimalPh}</p>
              </div>
            </div>
          </Card>
        </section>

        {/* ── Section: Climate Requirements ──────────────────── */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-[#1B5E20] text-[#F4B24A] flex items-center justify-center">
              <Thermometer className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2937]">
                Climate Requirements
              </h2>
              <p className="text-xs text-gray-500">Temperature thresholds and rainfall management across phenological stages</p>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Temperature Card */}
            <Card padding="p-6 sm:p-7" className="border-t-4 border-t-[#F4B24A]">
              <div className="flex items-center gap-2 mb-4">
                <Sun className="w-5 h-5 text-[#F4B24A]" />
                <h3 className="font-serif text-xl font-bold text-[#1F2937]">Temperature Ranges</h3>
              </div>
              <div className="space-y-3">
                {Object.entries(crop.climate.temperature).map(([stage, range]) => (
                  <div key={stage} className="flex items-center justify-between p-3 rounded-xl bg-[#F5F5F0] border border-gray-200/70">
                    <span className="text-xs font-semibold text-gray-700 capitalize">
                      {stage} Stage
                    </span>
                    <span className="text-sm font-bold text-[#1B5E20]">{range}</span>
                  </div>
                ))}
              </div>
            </Card>

            {/* Rainfall Card */}
            <Card padding="p-6 sm:p-7" className="border-t-4 border-t-blue-500">
              <div className="flex items-center gap-2 mb-4">
                <CloudRain className="w-5 h-5 text-blue-500" />
                <h3 className="font-serif text-xl font-bold text-[#1F2937]">Rainfall & Irrigation</h3>
              </div>
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-[#F5F5F0] border border-gray-200/70 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">Total Water Requirement</span>
                  <p className="text-sm font-semibold text-[#1F2937]">{crop.climate.rainfall.total}</p>
                </div>
                <div className="p-4 rounded-xl bg-blue-50 border border-blue-100 space-y-1">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-blue-600">Water Management Strategy</span>
                  <p className="text-sm text-gray-700 leading-relaxed">{crop.climate.rainfall.management}</p>
                </div>
              </div>
            </Card>
          </div>
        </section>

        {/* ── Section: Nutrient Management (N, P, K, Mg) ──────── */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-[#1B5E20] text-[#F4B24A] flex items-center justify-center">
              <Layers className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2937]">
                Nutrient Management
              </h2>
              <p className="text-xs text-gray-500">Essential macro and micronutrients: Nitrogen, Phosphorus, Potassium, Magnesium</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {crop.nutrients.map((nutrient, idx) => {
              const bgColors = ['bg-emerald-50 border-emerald-200', 'bg-sky-50 border-sky-200', 'bg-amber-50 border-amber-200', 'bg-violet-50 border-violet-200'];
              const symbolColors = ['text-emerald-700', 'text-sky-700', 'text-amber-700', 'text-violet-700'];
              return (
                <Card key={idx} padding="p-6" className={`border-l-4 ${idx === 0 ? 'border-l-emerald-600' : idx === 1 ? 'border-l-sky-600' : idx === 2 ? 'border-l-amber-600' : 'border-l-violet-600'}`}>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h3 className="font-serif text-lg font-bold text-[#1F2937]">{nutrient.name}</h3>
                        <span className={`text-xs font-bold ${symbolColors[idx]}`}>{nutrient.symbol} • {nutrient.dosage}</span>
                      </div>
                      <div className={`w-12 h-12 rounded-2xl ${bgColors[idx]} border flex items-center justify-center font-serif text-xl font-bold ${symbolColors[idx]}`}>
                        {nutrient.symbol.charAt(0)}
                      </div>
                    </div>
                    <div className="space-y-2 text-xs sm:text-sm">
                      <div>
                        <span className="font-bold text-gray-800">Role: </span>
                        <span className="text-gray-600">{nutrient.role}</span>
                      </div>
                      <div className="p-3 rounded-xl bg-[#F5F5F0] border border-gray-200/70">
                        <span className="font-bold text-[#1B5E20] text-[11px] uppercase tracking-wider block mb-0.5">Application Method</span>
                        <span className="text-gray-700 text-xs">{nutrient.application}</span>
                      </div>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
        </section>

        {/* ── Section: Fertilizer Recommendations ────────────── */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-[#1B5E20] text-[#F4B24A] flex items-center justify-center">
              <FlaskConical className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2937]">
                Fertilizer Recommendations
              </h2>
              <p className="text-xs text-gray-500">Stage-wise fertilizer schedule and formulations</p>
            </div>
          </div>

          <div className="space-y-5">
            {crop.fertilizers.map((fert, idx) => (
              <Card key={idx} padding="p-6 sm:p-7">
                <div className="flex items-start gap-4">
                  <div className="w-10 h-10 rounded-xl bg-[#1B5E20] text-white flex items-center justify-center shrink-0 font-bold text-lg">
                    {idx + 1}
                  </div>
                  <div className="space-y-2 flex-1">
                    <h3 className="font-serif text-lg font-bold text-[#1F2937]">{fert.stage}</h3>
                    <div className="p-4 rounded-xl bg-green-50 border border-green-200/60">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#1B5E20] block mb-0.5">Formula</span>
                      <p className="text-sm font-semibold text-[#1F2937]">{fert.formula}</p>
                    </div>
                    <div className="flex items-start gap-2 text-xs text-gray-600">
                      <CheckCircle2 className="w-4 h-4 text-[#4CAF50] shrink-0 mt-0.5" />
                      <span><strong className="text-gray-800">Purpose:</strong> {fert.purpose}</span>
                    </div>
                  </div>
                </div>
              </Card>
            ))}
          </div>
        </section>

        {/* ── Section: Yield Table ────────────────────────────── */}
        <section>
          <div className="flex items-center gap-3 mb-6">
            <div className="w-10 h-10 rounded-xl bg-[#1B5E20] text-[#F4B24A] flex items-center justify-center">
              <Table className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-serif text-2xl sm:text-3xl font-bold text-[#1F2937]">
                Yield Performance Table
              </h2>
              <p className="text-xs text-gray-500">Projected yield ranges and optimal harvest windows per cultivar</p>
            </div>
          </div>

          <Card padding="p-0" className="overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm" role="table">
                <thead>
                  <tr className="bg-[#1B5E20] text-white">
                    <th className="text-left px-6 py-4 font-semibold text-xs uppercase tracking-wider">Variety</th>
                    <th className="text-left px-6 py-4 font-semibold text-xs uppercase tracking-wider">Duration</th>
                    <th className="text-left px-6 py-4 font-semibold text-xs uppercase tracking-wider">Avg. Yield</th>
                    <th className="text-left px-6 py-4 font-semibold text-xs uppercase tracking-wider">Potential Yield</th>
                    <th className="text-left px-6 py-4 font-semibold text-xs uppercase tracking-wider">Harvest Window</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {crop.yieldTable.map((row, idx) => (
                    <tr
                      key={idx}
                      className={`transition-colors hover:bg-green-50 ${idx % 2 === 0 ? 'bg-white' : 'bg-[#F5F5F0]'}`}
                    >
                      <td className="px-6 py-4 font-semibold text-[#1F2937]">{row.variety}</td>
                      <td className="px-6 py-4 text-gray-600">{row.duration}</td>
                      <td className="px-6 py-4">
                        <span className="font-bold text-[#1B5E20]">{row.avgYield}</span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="font-bold text-[#F4B24A] bg-amber-50 px-2.5 py-1 rounded-full text-xs border border-amber-200">
                          {row.potYield}
                        </span>
                      </td>
                      <td className="px-6 py-4 text-gray-600 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5 text-[#4CAF50]" />
                        {row.window}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </section>

        {/* ── Back to Dashboard CTA ──────────────────────────── */}
        <div className="flex flex-wrap items-center justify-center gap-4 pt-8 pb-4">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 bg-[#1B5E20] hover:bg-[#144717] text-white px-7 py-3.5 rounded-2xl text-sm font-bold tracking-wide transition-all shadow-md hover:shadow-xl hover:-translate-y-0.5"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Return to Dashboard</span>
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-2 bg-white hover:bg-[#F5F5F0] text-[#1B5E20] border-2 border-[#1B5E20] px-7 py-3.5 rounded-2xl text-sm font-bold tracking-wide transition-all shadow-sm"
          >
            <span>Browse All Seasons</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>

      </main>

      <Footer />
    </div>
  );
}
