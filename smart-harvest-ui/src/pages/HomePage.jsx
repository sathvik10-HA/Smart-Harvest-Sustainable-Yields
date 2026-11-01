import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import Hero from '../components/Hero';
import Card from '../components/Card';
import { 
  cropSeasons, 
  companionStory, 
  aboutMission, 
  carouselFarmerSlides 
} from '../data/mockData';
import { 
  Sprout, 
  ArrowRight, 
  Calendar, 
  Droplets, 
  Layers, 
  Cpu, 
  Sun, 
  ChevronLeft, 
  ChevronRight,
  ShieldCheck,
  CheckCircle2,
  Sparkles,
  HelpCircle,
  ChevronDown
} from 'lucide-react';

export default function HomePage() {
  const [activeFarmerSlide, setActiveFarmerSlide] = useState(0);
  const [openFaq, setOpenFaq] = useState(0);

  const prevFarmerSlide = () => {
    setActiveFarmerSlide((prev) => (prev === 0 ? carouselFarmerSlides.length - 1 : prev - 1));
  };

  const nextFarmerSlide = () => {
    setActiveFarmerSlide((prev) => (prev === carouselFarmerSlides.length - 1 ? 0 : prev + 1));
  };

  const faqs = [
    {
      q: "What makes Smart Harvest different from standard advisory apps?",
      a: "Smart Harvest integrates high-resolution satellite imagery (Sentinel-2 NDVI) directly with ground-level IoT moisture telemetry and hyper-local microclimate sensors. Rather than generic broad-brush advice, farmers receive parcel-specific agronomic regimens tailored to their unique soil fertility and crop phenology."
    },
    {
      q: "How does the platform assist with Kharif and Rabi season planning?",
      a: "The Crop Calendar and Guide module analyzes monsoon onset probabilities for Kharif sowing, delivers precise seed treatment recommendations, and forecasts terminal heat spikes for Rabi wheat, allowing farmers to select optimal hybrid maturities and irrigation dates."
    },
    {
      q: "Can I use the crop guide without paid satellite subscriptions?",
      a: "Yes! The entire foundational Crop Intelligence Guide—including regional suitability tables, fertilizer schedules, and macro/micronutrient guidelines for Nitrogen, Phosphorus, Potassium, and Magnesium—is completely open and free for all cultivators."
    },
    {
      q: "How does the AI Disease Detection model diagnose leaf pathogens?",
      a: "By uploading a clear smartphone snapshot of a stressed or discolored leaf, our computer vision models compare leaf lesion patterns against a verified dataset of over 50,000 foliar diseases to recommend immediate curative treatments."
    }
  ];

  return (
    <div className="min-h-screen bg-[#F5F5F0] flex flex-col font-sans">
      {/* ── Sticky Navbar with Top Info Bar ───────────────────── */}
      <Navbar />

      {/* ── Hero Slider Section ──────────────────────────────── */}
      <Hero />

      {/* ── Section: "Your Farming Companion!" ────────────────── */}
      <section className="py-20 px-4 sm:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-3xl mx-auto mb-14 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1B5E20]/10 text-[#1B5E20] text-xs font-bold uppercase tracking-wider">
            <Sprout className="w-3.5 h-3.5 text-[#4CAF50]" />
            <span>Rooted in Living Soil</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#1F2937] leading-tight">
            Your Farming Companion!
          </h2>
          <div className="w-20 h-1 bg-[#F4B24A] mx-auto rounded-full mt-4" />
        </div>

        {/* 2-3 Rich Paragraphs & Feature Highlights */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-stretch">
          {companionStory.map((story, idx) => (
            <Card 
              key={idx} 
              padding="p-8"
              className="flex flex-col justify-between border-t-4 border-t-[#1B5E20]"
            >
              <div className="space-y-4">
                <div className="w-12 h-12 rounded-2xl bg-[#1B5E20]/10 text-[#1B5E20] flex items-center justify-center font-serif text-xl font-bold">
                  0{idx + 1}
                </div>
                <h3 className="font-serif text-2xl font-bold text-[#1F2937]">
                  {story.title}
                </h3>
                <p className="text-sm sm:text-base text-gray-600 leading-relaxed">
                  {story.content}
                </p>
              </div>

              <div className="pt-6 mt-6 border-t border-gray-100 flex items-center gap-2 text-xs font-semibold text-[#1B5E20]">
                <CheckCircle2 className="w-4 h-4 text-[#4CAF50]" />
                <span>Verified Field Practice</span>
              </div>
            </Card>
          ))}
        </div>
      </section>

      {/* ── Section: "About Us" ───────────────────────────────── */}
      <section className="py-20 px-4 sm:px-8 bg-white border-y border-gray-200/60">
        <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          
          {/* Left Column: Mission Narrative */}
          <div className="lg:col-span-6 space-y-6">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#4CAF50]/15 text-[#1B5E20] text-xs font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-[#4CAF50]" />
              <span>Our Core Mission</span>
            </div>
            
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#1F2937] leading-tight">
              {aboutMission.heading}
            </h2>
            
            <p className="text-lg font-medium text-[#1B5E20]">
              {aboutMission.tagline}
            </p>
            
            <p className="text-gray-600 leading-relaxed text-sm sm:text-base">
              {aboutMission.description} We believe the future of sustainable Indian farming lies not in replacing age-old grower intuition, but in equipping every farmer with satellite telemetry, predictive micro-weather algorithms, and precision fertilizer balances that boost profits and preserve soil organic carbon.
            </p>

            {/* 3 Pillars */}
            <div className="space-y-4 pt-2">
              {aboutMission.pillars.map((pillar, idx) => (
                <div key={idx} className="flex items-start gap-4 p-4 rounded-2xl bg-[#F5F5F0] border border-gray-200/70">
                  <div className="w-9 h-9 rounded-xl bg-[#1B5E20] text-white flex items-center justify-center shrink-0 mt-0.5">
                    {idx === 0 ? <Layers className="w-4 h-4 text-[#F4B24A]" /> : idx === 1 ? <Cpu className="w-4 h-4 text-[#F4B24A]" /> : <Sun className="w-4 h-4 text-[#F4B24A]" />}
                  </div>
                  <div>
                    <h4 className="font-semibold text-sm text-[#1F2937]">{pillar.title}</h4>
                    <p className="text-xs text-gray-600 mt-0.5 leading-relaxed">{pillar.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="pt-2">
              <Link
                to="/dashboard"
                className="inline-flex items-center gap-3 bg-[#1B5E20] hover:bg-[#144717] text-white px-7 py-3.5 rounded-2xl text-sm font-bold tracking-wide transition-all duration-300 shadow-md hover:shadow-xl hover:-translate-y-0.5"
              >
                <span>Launch Telemetry Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>

          {/* Right Column: Visual Showcase & Stats */}
          <div className="lg:col-span-6 relative">
            <div className="relative rounded-3xl overflow-hidden shadow-2xl border-4 border-white">
              <img
                src={carouselFarmerSlides[0].image}
                alt="Farmers in lush green fields"
                className="w-full h-[460px] object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-black/20" />
              
              <div className="absolute bottom-6 left-6 right-6 text-white space-y-2">
                <div className="inline-flex items-center gap-2 bg-[#F4B24A] text-[#1F2937] text-xs font-bold px-3 py-1 rounded-full uppercase tracking-wider">
                  Verified Farm Cooperatives
                </div>
                <h4 className="font-serif text-2xl font-bold">
                  Over 85,000 Acres Under Telemetry
                </h4>
                <p className="text-xs sm:text-sm text-gray-200">
                  Real-time soil moisture and chlorophyll density monitored across Gujarat, Punjab, Maharashtra, and Andhra Pradesh.
                </p>
              </div>
            </div>

            {/* Floating floating card */}
            <div className="absolute -top-6 -right-6 sm:right-6 bg-white rounded-2xl p-4 shadow-xl border border-gray-100 hidden sm:flex items-center gap-3">
              <div className="w-12 h-12 rounded-xl bg-green-100 text-[#1B5E20] flex items-center justify-center">
                <Sprout className="w-6 h-6" />
              </div>
              <div>
                <span className="block text-xs text-gray-500 font-medium">Average Yield Gain</span>
                <span className="font-serif text-xl font-bold text-[#1B5E20]">+18.4% t/ha</span>
              </div>
            </div>

          </div>

        </div>
      </section>

      {/* ── Section: Image Carousel with Dot Indicators (Farmers in Fields) ── */}
      <section className="py-20 px-4 sm:px-8 max-w-7xl mx-auto w-full">
        <div className="text-center max-w-2xl mx-auto mb-12 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1B5E20]/10 text-[#1B5E20] text-xs font-bold uppercase tracking-wider">
            <Sun className="w-3.5 h-3.5 text-[#F4B24A]" />
            <span>Field Gallery</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#1F2937]">
            Farmers in the Fields
          </h2>
          <p className="text-sm sm:text-base text-gray-600">
            Witness the transformational impact of smart precision agriculture in hands across agrarian India.
          </p>
        </div>

        {/* Carousel Container */}
        <div className="relative rounded-3xl overflow-hidden shadow-2xl bg-black">
          <div className="relative h-[360px] sm:h-[480px] w-full">
            {carouselFarmerSlides.map((slide, index) => (
              <div
                key={slide.id}
                className={`absolute inset-0 transition-opacity duration-700 ease-in-out ${
                  index === activeFarmerSlide ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
                }`}
              >
                <img
                  src={slide.image}
                  alt={slide.title}
                  className="w-full h-full object-cover object-center"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/40 to-transparent" />
                
                <div className="absolute bottom-8 left-6 sm:left-12 right-6 sm:right-12 z-20 text-white space-y-2">
                  <span className="text-xs uppercase font-bold tracking-widest text-[#F4B24A]">
                    Smart Harvest In Action • Slide 0{slide.id} of 0{carouselFarmerSlides.length}
                  </span>
                  <h3 className="font-serif text-2xl sm:text-3xl font-bold drop-shadow">
                    {slide.title}
                  </h3>
                  <p className="text-sm sm:text-base text-gray-200 max-w-2xl drop-shadow">
                    {slide.subtitle}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Carousel Arrows */}
          <button
            onClick={prevFarmerSlide}
            aria-label="Previous farmer image"
            className="absolute left-4 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-black/40 hover:bg-[#1B5E20] text-white border border-white/20 backdrop-blur-xs flex items-center justify-center transition-all hover:scale-105"
          >
            <ChevronLeft className="w-5 h-5" />
          </button>
          <button
            onClick={nextFarmerSlide}
            aria-label="Next farmer image"
            className="absolute right-4 top-1/2 -translate-y-1/2 z-30 w-11 h-11 rounded-full bg-black/40 hover:bg-[#1B5E20] text-white border border-white/20 backdrop-blur-xs flex items-center justify-center transition-all hover:scale-105"
          >
            <ChevronRight className="w-5 h-5" />
          </button>

          {/* Dot Indicators */}
          <div className="absolute bottom-4 right-6 sm:right-12 z-30 flex items-center space-x-2">
            {carouselFarmerSlides.map((_, idx) => (
              <button
                key={idx}
                onClick={() => setActiveFarmerSlide(idx)}
                aria-label={`Go to carousel slide ${idx + 1}`}
                className={`transition-all duration-300 rounded-full ${
                  idx === activeFarmerSlide
                    ? 'w-8 h-2.5 bg-[#F4B24A]'
                    : 'w-2.5 h-2.5 bg-white/50 hover:bg-white'
                }`}
              />
            ))}
          </div>
        </div>
      </section>

      {/* ── Section: Crop Seasons (3 Image Cards: Kharif, Rabi, Zaid) ── */}
      <section className="py-20 px-4 sm:px-8 bg-white border-t border-gray-200/60">
        <div className="max-w-7xl mx-auto w-full">
          
          <div className="text-center max-w-3xl mx-auto mb-14 space-y-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1B5E20]/10 text-[#1B5E20] text-xs font-bold uppercase tracking-wider">
              <Calendar className="w-3.5 h-3.5 text-[#4CAF50]" />
              <span>Agronomic Cycles</span>
            </div>
            <h2 className="font-serif text-3xl sm:text-4xl lg:text-5xl font-bold text-[#1F2937]">
              India's Crop Seasons
            </h2>
            <p className="text-sm sm:text-base text-gray-600">
              Master the sowing, vegetative, and harvest timelines of India's three foundational seasonal epochs.
            </p>
            <div className="w-20 h-1 bg-[#F4B24A] mx-auto rounded-full mt-4" />
          </div>

          {/* 3 Image Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {cropSeasons.map((season) => (
              <div 
                key={season.id}
                className="group bg-[#F5F5F0] rounded-3xl overflow-hidden border border-gray-200/80 shadow-md hover:shadow-2xl transition-all duration-300 hover:-translate-y-1.5 flex flex-col"
              >
                {/* Image Container with Tag */}
                <div className="relative h-60 w-full overflow-hidden bg-gray-200">
                  <img
                    src={season.image}
                    alt={`${season.name} crops in India`}
                    className="w-full h-full object-cover object-center group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/20" />
                  
                  {/* Top Season Period Tag */}
                  <div className="absolute top-4 left-4 bg-white/90 backdrop-blur-sm px-3.5 py-1 rounded-full text-xs font-bold text-[#1B5E20] shadow-sm">
                    {season.period}
                  </div>

                  {/* Bottom Subtitle Tag */}
                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    <span className="text-[11px] font-semibold text-[#F4B24A] uppercase tracking-wider block">
                      {season.tag}
                    </span>
                    <h3 className="font-serif text-2xl font-bold text-white drop-shadow">
                      {season.name}
                    </h3>
                  </div>
                </div>

                {/* Card Content */}
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <p className="text-sm text-gray-600 leading-relaxed">
                    {season.description}
                  </p>

                  <div className="space-y-2 pt-2 border-t border-gray-200">
                    <div className="text-xs font-semibold text-gray-700 flex items-center justify-between">
                      <span>Primary Staples:</span>
                      <span className="text-[#1B5E20]">{season.primaryCrops.slice(0, 3).join(', ')}</span>
                    </div>
                    <div className="text-xs text-gray-500 flex items-center justify-between">
                      <span>Moisture Source:</span>
                      <span className="text-gray-700">{season.rainfall}</span>
                    </div>
                  </div>

                  {/* "Learn more" link to /crops/:name */}
                  <div className="pt-2">
                    <Link
                      to={`/crops/${season.cropKey}`}
                      className="w-full inline-flex items-center justify-center gap-2 bg-white hover:bg-[#1B5E20] hover:text-white text-[#1B5E20] border-2 border-[#1B5E20] py-3 rounded-2xl text-xs font-bold uppercase tracking-wider transition-all duration-200 shadow-sm hover:shadow-md group/btn"
                    >
                      <span>Learn more about {season.cropKey}</span>
                      <ArrowRight className="w-4 h-4 group-hover/btn:translate-x-1 transition-transform" />
                    </Link>
                  </div>

                </div>
              </div>
            ))}
          </div>

        </div>
      </section>

      {/* ── Section: FAQs (Linked from Navbar) ───────────────── */}
      <section id="faqs" className="py-20 px-4 sm:px-8 max-w-4xl mx-auto w-full">
        <div className="text-center mb-12 space-y-3">
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#1B5E20]/10 text-[#1B5E20] text-xs font-bold uppercase tracking-wider">
            <HelpCircle className="w-3.5 h-3.5 text-[#4CAF50]" />
            <span>Cultivator Knowledge Base</span>
          </div>
          <h2 className="font-serif text-3xl sm:text-4xl font-bold text-[#1F2937]">
            Frequently Asked Questions
          </h2>
          <p className="text-sm sm:text-base text-gray-600">
            Everything you need to know regarding smart crop scouting and precision inputs.
          </p>
        </div>

        <div className="space-y-4">
          {faqs.map((faq, index) => {
            const isOpen = openFaq === index;
            return (
              <div 
                key={index}
                className="bg-white rounded-2xl border border-gray-200 overflow-hidden shadow-xs transition-all"
              >
                <button
                  onClick={() => setOpenFaq(isOpen ? -1 : index)}
                  className="w-full px-6 py-4 text-left flex items-center justify-between gap-4 font-serif text-base sm:text-lg font-bold text-[#1F2937] hover:text-[#1B5E20] transition-colors"
                >
                  <span>{faq.q}</span>
                  <ChevronDown className={`w-5 h-5 text-gray-400 shrink-0 transition-transform duration-200 ${isOpen ? 'rotate-180 text-[#1B5E20]' : ''}`} />
                </button>
                {isOpen && (
                  <div className="px-6 pb-5 text-sm text-gray-600 leading-relaxed border-t border-gray-100 pt-3 animate-in fade-in duration-200">
                    {faq.a}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* ── Footer ───────────────────────────────────────────── */}
      <Footer />
    </div>
  );
}
