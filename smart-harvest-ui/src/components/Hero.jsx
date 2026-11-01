import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { ChevronLeft, ChevronRight, ArrowRight, ShieldCheck, Sparkles } from 'lucide-react';
import { heroSlides } from '../data/mockData';

export default function Hero() {
  const [currentSlide, setCurrentSlide] = useState(0);
  const [isPaused, setIsPaused] = useState(false);

  const prevSlide = () => {
    setCurrentSlide((prev) => (prev === 0 ? heroSlides.length - 1 : prev - 1));
  };

  const nextSlide = () => {
    setCurrentSlide((prev) => (prev === heroSlides.length - 1 ? 0 : prev + 1));
  };

  // Auto advance every 6 seconds unless paused
  useEffect(() => {
    if (isPaused) return;
    const interval = setInterval(() => {
      nextSlide();
    }, 6000);
    return () => clearInterval(interval);
  }, [currentSlide, isPaused]);

  return (
    <section 
      className="relative w-full h-[620px] md:h-[700px] overflow-hidden bg-[#1B5E20]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      aria-label="Farm photo slider hero"
    >
      {/* ── Slide Backgrounds with smooth crossfade ─────────── */}
      {heroSlides.map((slide, index) => (
        <div
          key={slide.id}
          className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
            index === currentSlide ? 'opacity-100 z-10' : 'opacity-0 z-0 pointer-events-none'
          }`}
        >
          {/* Background Image */}
          <img
            src={slide.image}
            alt={slide.title}
            className="w-full h-full object-cover object-center transform scale-105 transition-transform duration-7000 ease-out"
          />
          {/* Multi-stage dark gradient overlay for crystal clear contrast & rich green undertone */}
          <div className="absolute inset-0 bg-gradient-to-r from-black/85 via-black/55 to-black/35" />
          <div className="absolute inset-0 bg-gradient-to-t from-[#144717]/80 via-transparent to-black/40" />
        </div>
      ))}

      {/* ── Slide Content Layer ───────────────────────────────── */}
      <div className="relative z-20 max-w-7xl mx-auto h-full px-4 sm:px-8 flex flex-col justify-center">
        <div className="max-w-2xl text-white space-y-6">
          
          {/* Season Badge */}
          <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/25 text-[#F4B24A] text-xs font-semibold uppercase tracking-wider animate-in fade-in slide-in-from-bottom-2 duration-500">
            <Sparkles className="w-3.5 h-3.5" />
            <span>{heroSlides[currentSlide].accent}</span>
          </div>

          {/* Headline - "Smart Farming & Eco Harvest" */}
          <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight tracking-tight drop-shadow-md text-white">
            {heroSlides[currentSlide].title}
          </h1>

          {/* Subtitle & Description */}
          <div className="space-y-2">
            <p className="text-lg font-medium text-[#4CAF50] drop-shadow">
              {heroSlides[currentSlide].subtitle}
            </p>
            <p className="text-base sm:text-lg text-gray-200 leading-relaxed max-w-xl drop-shadow">
              {heroSlides[currentSlide].description}
            </p>
          </div>

          {/* Action Button: Orange CTA "Discover More" */}
          <div className="pt-2 flex flex-wrap items-center gap-4">
            <Link
              to="/crops/rice"
              className="inline-flex items-center gap-3 bg-[#F4B24A] hover:bg-[#e09e35] text-[#1F2937] px-7 py-3.5 rounded-2xl text-base font-bold tracking-wide transition-all duration-300 shadow-lg hover:shadow-2xl hover:-translate-y-0.5 focus:outline-none focus:ring-4 focus:ring-[#F4B24A]/40"
            >
              <span>Discover More</span>
              <ArrowRight className="w-5 h-5 stroke-[2.5]" />
            </Link>

            <Link
              to="/dashboard"
              className="inline-flex items-center gap-2 bg-white/15 hover:bg-white/25 backdrop-blur-md text-white border border-white/30 px-6 py-3.5 rounded-2xl text-base font-semibold transition-all duration-300 hover:-translate-y-0.5 focus:outline-none focus:ring-2 focus:ring-white"
            >
              <span>Explore Dashboard</span>
            </Link>
          </div>

        </div>
      </div>

      {/* ── Prev / Next Navigation Arrows ─────────────────────── */}
      <button
        onClick={prevSlide}
        aria-label="Previous slide"
        className="absolute left-4 sm:left-8 top-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full bg-black/30 hover:bg-[#1B5E20] text-white border border-white/20 backdrop-blur-sm flex items-center justify-center transition-all duration-300 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-[#F4B24A]"
      >
        <ChevronLeft className="w-6 h-6 stroke-[2.5]" />
      </button>

      <button
        onClick={nextSlide}
        aria-label="Next slide"
        className="absolute right-4 sm:right-8 top-1/2 -translate-y-1/2 z-30 w-12 h-12 rounded-full bg-black/30 hover:bg-[#1B5E20] text-white border border-white/20 backdrop-blur-sm flex items-center justify-center transition-all duration-300 hover:scale-110 focus:outline-none focus:ring-2 focus:ring-[#F4B24A]"
      >
        <ChevronRight className="w-6 h-6 stroke-[2.5]" />
      </button>

      {/* ── Slide Indicator Dots ─────────────────────────────── */}
      <div className="absolute bottom-6 left-1/2 -translate-x-1/2 z-30 flex items-center space-x-3">
        {heroSlides.map((_, idx) => (
          <button
            key={idx}
            onClick={() => setCurrentSlide(idx)}
            aria-label={`Go to slide ${idx + 1}`}
            className={`transition-all duration-300 rounded-full focus:outline-none focus:ring-2 focus:ring-[#F4B24A] ${
              idx === currentSlide
                ? 'w-10 h-3 bg-[#F4B24A]'
                : 'w-3 h-3 bg-white/40 hover:bg-white/70'
            }`}
          />
        ))}
      </div>
    </section>
  );
}
