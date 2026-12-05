'use client';

import React, { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, User } from 'lucide-react';

const Testimonials2 = () => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isAutoPlaying, setIsAutoPlaying] = useState(true);

  const testimonials = [
    {
      name: 'Aarav Kulkarni — Aura Luxe Salon',
      text: "GlowVita has completely streamlined how we run our salon. From managing staff schedules and walk-in bookings to tracking daily revenue, everything happens in one place. Our no-shows have dropped significantly since we started using automated reminders.",
    },
    {
      name: 'Sneha Deshmukh — Velvet Touch Studio',
      text: "Joining GlowVita helped us reach new clients in our neighborhood effortlessly. The online booking calendar syncs smoothly with our front desk, and the detailed sales and staff commission reports save us hours of manual work every week.",
    },
    {
      name: 'Rohan Verma — Urban Mane Unisex Salon',
      text: "Before GlowVita, managing multi-service appointments and product inventory was chaotic. Now our stylists know their exact schedule for the day, billing is fast and transparent, and our repeat client rate has grown steadily.",
    },
    {
      name: 'Kavita Nair — Blossom Beauty Lounge',
      text: "The partner dashboard gives us complete clarity over our business performance. Setting up seasonal offers, wedding packages, and service menus takes minutes, and customers love how easy it is to book with us online.",
    },
  ];

  const nextTestimonial = () => setCurrentIndex((prev) => (prev + 1) % testimonials.length);
  const prevTestimonial = () => setCurrentIndex((prev) => (prev - 1 + testimonials.length) % testimonials.length);

  useEffect(() => {
    if (!isAutoPlaying) return;
    const interval = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % testimonials.length);
    }, 5000);
    return () => clearInterval(interval);
  }, [isAutoPlaying]);

  const current = testimonials[currentIndex];

  return (
    /* pb-40: gives vertical space for the white card that hangs below the purple box */
    <section className="pt-5 container mx-auto px-4 sm:px-6 lg:px-8 bg-background pb-[5.5rem]">

      {/* ── Section Header ── */}
      <div className="mb-6">
        <h2
          className="relative inline-block text-2xl md:text-3xl font-serif font-bold pb-3"
          style={{ color: '#252B42' }}
        >
          What Our Vendors Say
          <span
            className="absolute left-0 bottom-0 h-[3px] w-full rounded-full"
            style={{ background: 'linear-gradient(to right, #252B42 0%, #252B42 40%, transparent 100%)' }}
          />
        </h2>
      </div>

      {/*
        mx-12 gives horizontal room for the arrows that sit outside the purple box.
        The arrows are absolute children of the purple box, so top-1/2 is relative
        to the purple box height only — they land at its vertical mid-point.
      */}
      <div className="mx-8 md:mx-12">

        {/*
          Purple box: relative + overflow-visible
          The white card (absolute child) will hang below this box.
          pb-36 creates the interior space the card needs to peek out from.
        */}
        <div
          className="relative  pt-10 pb-36 text-center shadow-xl overflow-visible"
          style={{ backgroundColor: '#3D2645' }}
          onMouseEnter={() => setIsAutoPlaying(false)}
          onMouseLeave={() => setIsAutoPlaying(true)}
        >

          {/* ── Left Arrow — outside left edge, vertically centred on this box ── */}
          <button
            onClick={() => { prevTestimonial(); setIsAutoPlaying(false); }}
            onMouseLeave={() => setIsAutoPlaying(true)}
            className="absolute -left-12 top-1/2 -translate-y-1/2 z-20
                       flex items-center justify-center w-10 h-10
                       bg-white rounded-full border border-gray-200 shadow-md
                       hover:bg-gray-50 transition-colors"
            aria-label="Previous testimonial"
          >
            <ChevronLeft className="w-5 h-5 text-gray-800" />
          </button>

          {/* ── Right Arrow — outside right edge, vertically centred on this box ── */}
          <button
            onClick={() => { nextTestimonial(); setIsAutoPlaying(false); }}
            onMouseLeave={() => setIsAutoPlaying(true)}
            className="absolute -right-12 top-1/2 -translate-y-1/2 z-20
                       flex items-center justify-center w-10 h-10
                       bg-gray-900 rounded-full shadow-md
                       hover:bg-gray-700 transition-colors"
            aria-label="Next testimonial"
          >
            <ChevronRight className="w-5 h-5 text-white" />
          </button>

          {/* Purple box text content */}
          <h3 className="text-white text-2xl md:text-3xl font-bold font-serif mb-4 px-8">
            Testimonials
          </h3>
          <p className="text-white/80 text-xs md:text-sm max-w-2xl mx-auto leading-relaxed px-6">
            See how GlowVita has transformed the way salon partners manage bookings, grow their business,
            and delight clients. From effortless scheduling to smart business insights, these shared stories
            shine a light on the value we bring to our vendors.
          </p>

          {/*
            White card — absolute, centered, smaller than the purple box.
            translate-y-[55%] makes it hang below the bottom edge.
          */}
          <div
            className="absolute bottom-0 left-1/2 -translate-x-1/2 translate-y-[38%]
                       w-[90%] max-w-2xl
                       bg-white  shadow-xl border border-gray-100
                       px-5 md:px-7 pt-9 pb-7 text-left z-10"
          >
            {/* Opening quote */}
            <span
              className="absolute top-3 left-4 text-4xl font-bold leading-none select-none"
              style={{ fontFamily: 'Georgia, serif', color: '#1a1a1a' }}
            >
              &#x201C;
            </span>

            {/* Closing quote */}
            <span
              className="absolute bottom-2 right-4 text-4xl font-bold leading-none select-none"
              style={{ fontFamily: 'Georgia, serif', color: '#1a1a1a' }}
            >
              &#x201D;
            </span>

            {/* Avatar placeholder + connector + text */}
            <div className="flex flex-col md:flex-row items-center md:items-start gap-4">
              {/* Circular empty avatar placeholder + tan connector */}
              <div className="flex items-center flex-shrink-0">
                <div className="w-16 h-16 md:w-20 md:h-20 rounded-full overflow-hidden border border-gray-200 bg-gray-100 shadow-sm flex items-center justify-center flex-shrink-0">
                  <User className="w-8 h-8 md:w-10 md:h-10 text-gray-400" />
                </div>
                <div className="hidden md:flex items-center ml-2 w-10 flex-shrink-0">
                  <div className="w-2 h-2 rounded-full flex-shrink-0" style={{ backgroundColor: '#C9956C' }} />
                  <div className="flex-1 h-px" style={{ backgroundColor: '#C9956C' }} />
                </div>
              </div>

              {/* Name + review */}
              <div className="flex-1 text-center md:text-left">
                <h4 className="text-sm md:text-base font-bold text-gray-900 mb-1">{current.name}</h4>
                <p className="text-gray-600 text-xs md:text-sm leading-relaxed">{current.text}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};

export default Testimonials2;