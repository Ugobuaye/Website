/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { 
  Sparkles, Calendar, Clock, Phone, MapPin, Instagram, Camera, 
  CheckCircle2, AlertCircle, Trash, Lock, Shield, Globe, Menu, X, 
  ChevronRight, CreditCard, Send, ExternalLink, CalendarDays, ArrowRight,
  Info
} from 'lucide-react';

import { SERVICES, ADDONS, GALLERY } from './data';
import { Booking, BraidService } from './types';
import PaymentSandbox from './components/PaymentSandbox';
import AdminPortal from './components/AdminPortal';

export default function App() {
  // Navigation & Views State
  const [activeTab, setActiveTab] = useState<'main' | 'admin'>('main');
  const [viewState, setViewState] = useState<'intro' | 'payment-sandbox' | 'booking-confirmed'>('intro');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  // Core Service Booking State
  const [selectedService, setSelectedService] = useState<BraidService>(SERVICES[0]);
  const [selectedAddons, setSelectedAddons] = useState<string[]>([]);
  
  // Date Picking State
  const [currentYear, setCurrentYear] = useState(2026);
  const [currentMonth, setCurrentMonth] = useState(5); // June (0-indexed or 1-indexed, let's use 5 as June, 2026 matches client year)
  const [currentMonthDays, setCurrentMonthDays] = useState<number[]>([]);
  const [selectedDateStr, setSelectedDateStr] = useState<string>(''); // YYYY-MM-DD
  const [selectedSlot, setSelectedSlot] = useState<'morning' | 'afternoon'>('morning');

  // Contact & Booking Input States
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientEmail, setClientEmail] = useState('');
  const [clientNotes, setClientNotes] = useState('');

  // Live booked slots from server
  const [occupiedSlots, setOccupiedSlots] = useState<{ date: string; slot: string }[]>([]);
  
  // Temporary booking hold object
  const [tempBooking, setTempBooking] = useState<Booking | null>(null);

  // Contact Form State
  const [contactName, setContactName] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactSubject, setContactSubject] = useState('General Hair Inquiry');
  const [contactMessage, setContactMessage] = useState('');
  const [contactSuccess, setContactSuccess] = useState('');
  const [contactSending, setContactSending] = useState(false);

  // Status/Error Messages
  const [bookingError, setBookingError] = useState('');
  const [bookingLoading, setBookingLoading] = useState(false);

  // Fetch Live Calendar Bookings
  const refreshOccupiedSlots = async () => {
    try {
      const res = await fetch('/api/bookings');
      if (res.ok) {
        const data = await res.json();
        setOccupiedSlots(data);
      }
    } catch (e) {
      console.warn("Could not retrieve booked occupied slots from Express api.");
    }
  };

  // Run on start
  useEffect(() => {
    refreshOccupiedSlots();
    // Default selected date to next week
    const defaultDate = new Date();
    defaultDate.setDate(defaultDate.getDate() + 2);
    const y = defaultDate.getFullYear();
    const m = String(defaultDate.getMonth() + 1).padStart(2, '0');
    const d = String(defaultDate.getDate()).padStart(2, '0');
    setSelectedDateStr(`${y}-${m}-${d}`);

    // Generate Month Days (June 2026)
    generateDays(2026, 5); // June is month index 5 in JS Date
  }, []);

  const generateDays = (year: number, month: number) => {
    const totalDays = new Date(year, month + 1, 0).getDate();
    const dayArray = [];
    for (let i = 1; i <= totalDays; i++) {
      dayArray.push(i);
    }
    setCurrentMonthDays(dayArray);
  };

  // Check if a slot is blocked/occupied
  const isSlotOccupied = (date: string, slot: 'morning' | 'afternoon') => {
    return occupiedSlots.some(s => s.date === date && s.slot === slot);
  };

  // Addon checklist toggle helper
  const handleAddonToggle = (id: string) => {
    if (selectedAddons.includes(id)) {
      setSelectedAddons(prev => prev.filter(item => item !== id));
    } else {
      setSelectedAddons(prev => [...prev, id]);
    }
  };

  // Calculate pricing summary
  const calculateTotal = () => {
    const basePrice = selectedService.price;
    const addonsPrice = selectedAddons.reduce((sum, currentId) => {
      const add = ADDONS.find(a => a.id === currentId);
      return sum + (add ? add.price : 0);
    }, 0);
    return basePrice + addonsPrice;
  };

  // Booking submit - creates pending slot, triggers checkout gateway
  const handleBookingSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBookingError('');

    if (!selectedDateStr) {
      setBookingError('Please choose a service date from the calendar.');
      return;
    }

    if (isSlotOccupied(selectedDateStr, selectedSlot)) {
      setBookingError('This calendar appointment slot is already locked. Please select a different day or slot.');
      return;
    }

    setBookingLoading(true);

    try {
      const response = await fetch('/api/bookings-create', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: clientName,
          phone: clientPhone,
          email: clientEmail,
          serviceId: selectedService.id,
          date: selectedDateStr,
          slot: selectedSlot,
          addons: selectedAddons,
          totalAmount: calculateTotal(),
          notes: clientNotes
        })
      });

      if (response.ok) {
        const data = await response.json();
        const createdBooking = data.booking;
        setTempBooking(createdBooking);

        // Request Stripe / Sandbox Session
        const stripeRes = await fetch('/api/create-checkout-session', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bookingId: createdBooking.id })
        });

        if (stripeRes.ok) {
          const stripeData = await stripeRes.json();
          if (stripeData.isMock) {
            // Take client to sandbox payment component
            setViewState('payment-sandbox');
          } else if (stripeData.url) {
            // Live redirect directly to authentic Stripe gateway
            window.location.href = stripeData.url;
          }
        } else {
          setBookingError('Unable to generate payment checkout token. Please retry.');
        }
      } else {
        const errData = await response.json();
        setBookingError(errData.error || 'Failed scheduling appointment. Please verify details.');
      }
    } catch (err) {
      setBookingError('Host connection failure. Please confirm server state.');
    } finally {
      setBookingLoading(false);
    }
  };

  // Payment completed successfully in our element Sandbox
  const handlePaymentSuccess = () => {
    setViewState('booking-confirmed');
    refreshOccupiedSlots();
  };

  // Direct Inquiries submit
  const handleContactSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setContactSuccess('');
    setContactSending(true);

    try {
      const res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: contactName,
          email: contactEmail,
          phone: contactPhone,
          subject: contactSubject,
          message: contactMessage
        })
      });

      if (res.ok) {
        const data = await res.json();
        setContactSuccess(data.message || 'Thank you! Message delivered successfully.');
        setContactName('');
        setContactEmail('');
        setContactPhone('');
        setContactMessage('');
      } else {
        setContactSuccess('Error sending inquiry on server. Please try direct messaging.');
      }
    } catch (e) {
      setContactSuccess('Inquiry transmission failed. Please coordinate on WhatsApp.');
    } finally {
      setContactSending(false);
    }
  };

  // Generate compiled direct WhatsApp message
  const getWhatsAppLink = () => {
    if (!tempBooking) return '#';
    const chosenService = SERVICES.find(s => s.id === tempBooking.serviceId)?.name || 'HAIR BRAIDING';
    const chosenDate = tempBooking.date;
    const chosenSlot = tempBooking.slot === 'morning' ? 'MORNING Slot (8am)' : 'AFTERNOON Slot (2pm)';
    const addOnNames = tempBooking.addons.map(a => a.toUpperCase().replace('-', ' ')).join(', ');
    
    const message = `Hello Ugobuaye! 🌟 I have booked my appointment on your website:
    
- **Client**: ${tempBooking.name}
- **Service**: ${chosenService}
- **Date**: ${chosenDate}
- **Time Slot**: ${chosenSlot}
${tempBooking.addons.length > 0 ? `- **Add-ons**: ${addOnNames}` : ''}
- **Total Price**: £${tempBooking.totalAmount}
- **Deposit**: £15.00 PAID (Secure verification: ${tempBooking.stripeSessionId || 'VERIFIED'})

Please lock my slot on your business ledger. Looking forward to our session!`;

    const encodedText = encodeURIComponent(message);
    // WhatsApp format +447344390095
    return `https://wa.me/447344390095?text=${encodedText}`;
  };

  return (
    <div className="min-h-screen bg-[#FDFBF7] text-stone-800 font-sans antialiased selection:bg-stone-200">
      
      {/* HEADER SECTION */}
      <header className="sticky top-0 z-40 bg-[#FDFBF7]/95 backdrop-blur-md border-b border-stone-200/60 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
          
          {/* Logo / Brand */}
          <div className="flex items-center gap-1">
            <span className="font-serif text-2xl font-semibold tracking-tight text-stone-900 cursor-pointer" onClick={() => { setActiveTab('main'); setViewState('intro'); }}>
              Braids <span className="text-[#C5A880] italic">by</span> Ugobuaye
            </span>
          </div>

          {/* Desktop Navigation Links */}
          {activeTab === 'main' && (
            <nav className="hidden md:flex items-center gap-8 text-xs font-mono uppercase tracking-wider text-stone-600">
              <a href="#about" className="hover:text-[#C5A880] transition-colors">Cheshire HQ</a>
              <a href="#services" className="hover:text-[#C5A880] transition-colors">Price List</a>
              <a href="#calendar" className="hover:text-[#C5A880] transition-colors">Book Slot</a>
              <a href="#gallery" className="hover:text-[#C5A880] transition-colors">Photo Portfolio</a>
              <a href="#contact" className="hover:text-[#C5A880] transition-colors">Inquiries</a>
            </nav>
          )}

          {/* Action Button & Menu Icon */}
          <div className="flex items-center gap-4">
            <a 
              href="#calendar"
              onClick={() => { setActiveTab('main'); setViewState('intro'); }}
              className="bg-stone-900 text-white hover:bg-stone-800 transition-colors duration-200 rounded-full text-xs font-mono uppercase tracking-wider py-2 px-5 font-semibold text-center hidden sm:block"
            >
              Book Reservation
            </a>

            <button 
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-1 text-stone-700 hover:text-stone-900 md:hidden cursor-pointer"
            >
              {mobileMenuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
            </button>
          </div>
        </div>

        {/* Mobile Navigation Dropdown */}
        {mobileMenuOpen && (
          <div className="md:hidden bg-[#FDFBF7] border-b border-stone-200 px-4 py-4 space-y-3 font-mono text-xs uppercase tracking-wider">
            <a 
              href="#about" 
              onClick={() => setMobileMenuOpen(false)}
              className="block p-2 hover:bg-stone-50 rounded"
            >
              Cheshire HQ
            </a>
            <a 
              href="#services" 
              onClick={() => setMobileMenuOpen(false)}
              className="block p-2 hover:bg-stone-50 rounded"
            >
              Price List
            </a>
            <a 
              href="#calendar" 
              onClick={() => setMobileMenuOpen(false)}
              className="block p-2 hover:bg-stone-50 rounded"
            >
              Book Slot
            </a>
            <a 
              href="#gallery" 
              onClick={() => setMobileMenuOpen(false)}
              className="block p-2 hover:bg-stone-50 rounded"
            >
              Recent Hair Styles
            </a>
            <a 
              href="#contact" 
              onClick={() => setMobileMenuOpen(false)}
              className="block p-2 hover:bg-stone-50 rounded"
            >
              General Inquiries
            </a>
          </div>
        )}
      </header>

      {/* ADMIN OR MAIN DYNAMIC TAB PORTAL */}
      {activeTab === 'admin' ? (
        <AdminPortal onBackToBooking={() => setActiveTab('main')} />
      ) : (
        <>
          {/* THE CORE MAIN LAYOUT CONTAINER */}
          {viewState === 'intro' && (
            <main className="animate-fade-in">
              
              {/* HERO SECTION */}
              <section className="relative overflow-hidden pt-12 pb-20 md:py-24 border-b border-stone-200/60 bg-gradient-to-b from-[#F5F1EA]/60 to-[#FDFBF7]">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 grid grid-cols-1 md:grid-cols-12 gap-12 items-center">
                  
                  {/* Left Column Text */}
                  <div className="md:col-span-7 space-y-6">
                    <div className="inline-flex items-center gap-2 bg-[#F3ECDF] text-[#A68962] text-[10px] font-mono uppercase tracking-widest px-3 py-1 rounded-full font-bold">
                      <Sparkles className="w-3 h-3" /> Premier Hair Braider in Cheshire
                    </div>
                    
                    <h1 className="font-serif text-4xl sm:text-5xl lg:text-6xl text-stone-900 tracking-tight leading-[1.1]">
                      Elegant Braids. <br />
                      <span className="text-[#C5A880] italic font-serif">Tailored with Detail.</span>
                    </h1>
                    
                    <p className="text-stone-600 text-sm sm:text-base leading-relaxed max-w-xl font-sans">
                      Welcome to your dedicated luxury hair braiding sanctuary based in <strong className="text-stone-800">Cheshire, United Kingdom</strong>. Covering Crewe, Nantwich, Warrington, Chester, Liverpool, and Manchester. From sleek, tensionless Knotless Braids to glossy Boho styles, expect precision styling centered around hair health and stunning scale. 
                    </p>

                    <div className="bg-stone-50/80 border border-stone-200 p-4 rounded-2xl flex items-center gap-3.5 max-w-lg">
                      <MapPin className="w-5 h-5 text-[#C5A880] shrink-0" />
                      <div className="text-xs">
                        <span className="font-mono uppercase font-bold tracking-wider text-stone-800 block">Cheshire Studio Location</span>
                        Studio based in Cheshire. Home Services provided across Manchester, Chester, Liverpool, Crewe, Nantwich & Warrington.
                      </div>
                    </div>

                    <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4 pt-2">
                      <a 
                        href="#calendar" 
                        className="bg-stone-900 text-white hover:bg-stone-800 text-center text-xs font-mono uppercase font-semibold py-3.5 px-8 rounded-xl transition-all shadow-md shadow-stone-950/10 cursor-pointer"
                      >
                        Reserve A Slot
                      </a>
                      <a 
                        href="#services" 
                        className="border border-stone-300 hover:border-stone-500 text-stone-700 hover:text-stone-950 text-center text-xs font-mono uppercase font-semibold py-3.5 px-8 rounded-xl transition-all cursor-pointer"
                      >
                        View Prices
                      </a>
                    </div>
                    
                    {/* Social links block directly under action */}
                    <div className="flex items-center gap-6 pt-4 text-stone-500 hover:text-stone-700">
                      <span className="text-xs font-semibold uppercase tracking-wider font-mono">Follow Socials:</span>
                      <a 
                        href="https://instagram.com/braids.by.Ugobuaye" 
                        target="_blank" 
                        referrerPolicy="no-referrer"
                        className="hover:text-[#C5A880] flex items-center gap-1 transition-colors text-xs font-mono font-medium"
                      >
                        <Instagram className="w-4 h-4 text-stone-400" /> @braids.by.Ugobuaye
                      </a>
                    </div>
                  </div>

                  {/* Right Column Visual Presentation */}
                  <div className="md:col-span-5 relative mt-6 md:mt-0">
                    <div className="aspect-[3/4] bg-stone-100 rounded-3xl overflow-hidden shadow-2xl relative border-4 border-white">
                      <img 
                        src="/src/assets/images/braid_knotless_1779742119969.png" 
                        alt="Knotless Braids Showcase" 
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                      <div className="absolute bottom-0 inset-x-0 bg-gradient-to-t from-stone-950/80 via-stone-950/30 to-transparent p-6 text-white">
                        <span className="text-[10px] font-mono tracking-widest text-[#F3ECDF] uppercase font-bold">Client Favorite</span>
                        <h3 className="font-serif text-xl font-medium">Authentic Knotless Braids</h3>
                        <p className="text-[11px] text-stone-300/90 mt-0.5">Tensionless layout styled starting at £75</p>
                      </div>
                    </div>
                  </div>

                </div>
              </section>

              {/* LOCATION & HQ INFO BOX */}
              <section id="about" className="py-12 bg-stone-100/50 border-b border-stone-200/60">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-6">
                  
                  <div className="bg-white border border-stone-200 p-6 rounded-2xl shadow-sm flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-[#F3ECDF] flex items-center justify-center shrink-0">
                      <MapPin className="w-5 h-5 text-[#C5A880]" />
                    </div>
                    <div>
                      <h4 className="font-serif text-base text-stone-900 font-medium">Cheshire Studio Base</h4>
                      <p className="text-xs text-stone-500 mt-1">
                        Convenient central base in Cheshire, United Kingdom. Precise directions provided inside receipt for security.
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-stone-200 p-6 rounded-2xl shadow-sm flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-[#F3ECDF] flex items-center justify-center shrink-0">
                      <Clock className="w-5 h-5 text-[#C5A880]" />
                    </div>
                    <div>
                      <h4 className="font-serif text-base text-stone-900 font-medium">Daily Appointments</h4>
                      <p className="text-xs text-stone-500 mt-1">
                        Two sessions daily: Morning (8am) and Afternoon (2pm) slots to ensure focused, flawless protective service.
                      </p>
                    </div>
                  </div>

                  <div className="bg-white border border-stone-200 p-6 rounded-2xl shadow-sm flex items-start gap-4">
                    <div className="w-10 h-10 rounded-full bg-[#F3ECDF] flex items-center justify-center shrink-0">
                      <Phone className="w-5 h-5 text-[#C5A880]" />
                    </div>
                    <div>
                      <h4 className="font-serif text-base text-stone-900 font-medium">WhatsApp Dispatch</h4>
                      <p className="text-xs text-stone-500 mt-1">
                        Direct scheduling link directly to device: <span className="font-semibold text-stone-700">+44 7344390095</span>. Live reminders sent immediately.
                      </p>
                    </div>
                  </div>

                </div>
              </section>

              {/* LOYALTY DISCOUNTS & REFERRALS SECTION */}
              <section className="py-12 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="bg-[#1C1917] text-stone-100 rounded-3xl p-6 sm:p-10 shadow-xl border border-stone-800 relative overflow-hidden">
                  <div className="absolute right-0 top-0 -mr-16 -mt-16 w-64 h-64 rounded-full bg-[#C5A880]/15 blur-3xl pointer-events-none"></div>
                  
                  <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
                    <div className="lg:col-span-7 space-y-4">
                      <div className="inline-flex items-center gap-1.5 bg-[#C5A880]/20 text-[#C5A880] text-[10px] font-mono uppercase tracking-widest px-3 py-1 rounded-full font-bold">
                        <span>✨ Client Loyalty & Referrals ✨</span>
                      </div>
                      <h3 className="font-serif text-2xl sm:text-3xl text-white tracking-tight">
                        Exclusive Client Discounts
                      </h3>
                      <p className="text-stone-400 text-xs sm:text-sm leading-relaxed max-w-xl font-sans">
                        At Braids by Ugobuaye, we cherish our relationships with clients. Take advantage of our tiered loyalty structures and referral benefits across Chester, Liverpool, Manchester, Warrington, Crewe, and Nantwich.
                      </p>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2">
                        <div className="bg-stone-950/60 border border-stone-800 rounded-2xl p-4 text-center">
                          <span className="text-2xl block mb-1">💖</span>
                          <span className="font-mono text-[10px] text-[#C5A880] font-bold block whitespace-nowrap">1st APPOINTMENT</span>
                          <span className="font-serif text-lg font-bold text-white mt-1 block">15% OFF</span>
                        </div>
                        <div className="bg-stone-950/60 border border-stone-800 rounded-2xl p-4 text-center">
                          <span className="text-2xl block mb-1">💖</span>
                          <span className="font-mono text-[10px] text-[#C5A880] font-bold block whitespace-nowrap">2nd APPOINTMENT</span>
                          <span className="font-serif text-lg font-bold text-white mt-1 block">10% OFF</span>
                        </div>
                        <div className="bg-stone-950/60 border border-stone-800 rounded-2xl p-4 text-center">
                          <span className="text-2xl block mb-1">💖</span>
                          <span className="font-mono text-[10px] text-[#C5A880] font-bold block whitespace-nowrap">3rd APPOINTMENT</span>
                          <span className="font-serif text-lg font-bold text-white mt-1 block">5% OFF</span>
                        </div>
                      </div>
                    </div>

                    <div className="lg:col-span-5 bg-[#FDFBF7] text-stone-900 rounded-2xl p-6 border border-stone-200/60 space-y-4 shadow-sm">
                      <div className="flex items-center gap-2">
                        <span className="text-xl">👯‍♀️</span>
                        <h4 className="font-serif text-base font-bold tracking-tight text-stone-950">Refer a Friend</h4>
                      </div>
                      <p className="text-xs text-stone-600 leading-normal font-sans">
                        Get <strong className="text-stone-950 font-bold">20% OFF</strong> your next layout or styling session when your referral books their appointment with me.
                      </p>
                      
                      <div className="border-t border-stone-200/60 pt-3 space-y-2">
                        <div className="flex items-center gap-1.5 text-xs text-stone-800 font-mono font-medium">
                          <MapPin className="w-3.5 h-3.5 text-[#A68962]" />
                          <span>Manchester, Chester, Liverpool, Crewe, Nantwich, UK</span>
                        </div>
                        <div className="flex items-center gap-1.5 text-xs text-[#A68962] font-mono font-bold">
                          <span>💌 DM to book</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </section>

              {/* SERVICES & PRICE LIST SECTION */}
              <section id="services" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                
                <div className="text-center max-w-2xl mx-auto mb-16 space-y-2">
                  <span className="text-[#C5A880] uppercase font-mono text-[10px] tracking-widest font-bold">Crafted Menu</span>
                  <h2 className="font-serif text-3xl sm:text-4xl text-stone-900 tracking-tight">Luxury Braid Services & Prices</h2>
                  <div className="w-16 h-[1px] bg-stone-300 mx-auto mt-4"></div>
                  <p className="text-stone-500 text-xs sm:text-sm mt-3">
                    Every service is executed with premium hair fibers and scalp protection. Review our updated price list below and select style to begin mapping dates.
                  </p>
                </div>

                {/* The Two Column Menu Layout */}
                <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
                  
                  {/* Left Column: Braid Services */}
                  <div className="lg:col-span-8 space-y-4">
                    <div className="border-b border-stone-200 pb-2 mb-4 flex justify-between items-end">
                      <h3 className="font-serif text-xl italic text-stone-900">Braid styles</h3>
                      <span className="text-[10px] font-mono text-stone-400">11 styles available</span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      {SERVICES.map((srv) => (
                        <div 
                          key={srv.id}
                          className={`border rounded-2xl p-4 bg-white transition-all cursor-pointer flex flex-col justify-between ${selectedService.id === srv.id ? 'border-stone-800 ring-1 ring-stone-950 shadow-md' : 'border-stone-200/60 hover:border-stone-400'}`}
                          onClick={() => setSelectedService(srv)}
                        >
                          <div>
                            <div className="flex justify-between items-start">
                              <h4 className="font-mono text-sm tracking-wide text-stone-900 font-bold uppercase">{srv.name}</h4>
                              <span className="font-mono text-base font-semibold text-stone-900 bg-stone-100 px-2 py-0.5 rounded ml-2 shrink-0">
                                £{srv.price}
                              </span>
                            </div>
                            <p className="text-xs text-stone-500 mt-2 leading-relaxed italic">{srv.description}</p>
                          </div>

                          <div className="mt-4 pt-3 border-t border-stone-100 flex items-center justify-between">
                            <span className="text-[10px] uppercase font-mono tracking-wider font-semibold text-[#A68962]">
                              £15 Secure Deposit
                            </span>
                            <span className={`text-[10px] uppercase font-mono px-2 py-1 rounded-full font-bold ${selectedService.id === srv.id ? 'bg-stone-900 text-white' : 'bg-stone-100 text-stone-600'}`}>
                              {selectedService.id === srv.id ? 'Selected' : 'Select Service'}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Right Column: Custom Stylist Extras & Total Builder */}
                  <div className="lg:col-span-4 spacing space-y-6">
                    
                    {/* Add-on selection card */}
                    <div className="bg-white border border-stone-200 rounded-3xl p-6 shadow-sm space-y-4">
                      <div className="border-b border-stone-200 pb-2">
                        <h3 className="font-serif text-lg italic text-stone-900">Optional add-on services</h3>
                        <p className="text-[10px] text-stone-400 mt-0.5">Customize braid extension length & layout sizes</p>
                      </div>

                      <div className="space-y-3">
                        {ADDONS.map((addon) => (
                          <label 
                            key={addon.id}
                            className={`flex items-start justify-between gap-3 p-3 border rounded-xl cursor-pointer transition-colors ${selectedAddons.includes(addon.id) ? 'bg-stone-50/80 border-stone-700 text-stone-950' : 'bg-transparent border-stone-200 text-stone-600 hover:bg-stone-50/40'}`}
                          >
                            <div className="flex gap-2 text-left justify-start">
                              <input 
                                type="checkbox"
                                checked={selectedAddons.includes(addon.id)}
                                onChange={() => handleAddonToggle(addon.id)}
                                className="mt-1 rounded border-stone-300 text-stone-900 focus:ring-stone-500 cursor-pointer"
                              />
                              <div>
                                <span className="font-mono text-xs uppercase tracking-wide font-bold block text-stone-900">{addon.name}</span>
                                <span className="text-[10px] text-stone-400 font-sans block mt-0.5">{addon.description}</span>
                              </div>
                            </div>
                            <span className="font-mono text-xs font-semibold text-stone-900 whitespace-nowrap">
                              +£{addon.price}
                            </span>
                          </label>
                        ))}
                      </div>
                    </div>

                    {/* Booking pricing builder block */}
                    <div className="bg-stone-900 text-stone-100 rounded-3xl p-6 shadow-lg space-y-6">
                      <div>
                        <span className="text-[10px] font-mono tracking-widest text-[#C5A880] uppercase font-bold">Booking Formula Ledger</span>
                        <h3 className="font-serif text-xl tracking-tight text-white mt-1">Client Invoice Formula</h3>
                      </div>

                      <div className="space-y-2 text-xs font-mono border-t border-stone-800 pt-4 text-stone-300">
                        <div className="flex justify-between">
                          <span>Base: {selectedService.name}</span>
                          <span>£{selectedService.price}</span>
                        </div>

                        {selectedAddons.map(id => {
                          const add = ADDONS.find(a => a.id === id);
                          if (!add) return null;
                          return (
                            <div key={id} className="flex justify-between text-stone-400 text-[11px]">
                              <span>+ {add.name}</span>
                              <span>£{add.price}</span>
                            </div>
                          );
                        })}

                        <div className="border-t border-stone-800 pt-3 flex justify-between text-sm text-white font-semibold">
                          <span>Total Service Estimate</span>
                          <span>£{calculateTotal()}</span>
                        </div>
                      </div>

                      <div className="bg-stone-950 rounded-xl p-4 space-y-2 border border-stone-800">
                        <div className="flex justify-between items-baseline text-xs font-mono text-stone-300">
                          <span>Securing Deposit Paid Now</span>
                          <span className="text-white font-bold text-sm">£15.00</span>
                        </div>
                        <div className="flex justify-between items-baseline text-xs font-mono text-stone-300">
                          <span>Remaining Payable at Salon</span>
                          <span className="text-[#C5A880] font-bold text-sm">£{calculateTotal() - 15}</span>
                        </div>
                      </div>

                      <p className="text-[10px] text-stone-400 text-center leading-relaxed">
                        * A minimum £15 deposit is processed securely (£5 will be fully refunded if canceled). The remaining balance of <strong className="text-[#C5A880]">£{calculateTotal() - 15}</strong> is payable during your Cheshire salon appointment.
                      </p>

                      <a 
                        href="#calendar" 
                        className="w-full bg-[#C5A880] hover:bg-[#b0946f] text-stone-950 font-bold block text-center py-3 rounded-xl text-xs font-mono uppercase tracking-wider transition-colors"
                      >
                        Select Date below to Lock Slot
                      </a>
                    </div>

                  </div>
                </div>
              </section>

              {/* PHOTO GALLERY SECTION */}
              <section id="gallery" className="py-20 bg-stone-100/50 border-t border-b border-stone-200">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                  
                  <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
                    <span className="text-[#C5A880] uppercase font-mono text-[10px] tracking-widest font-bold">Visual Craft Diary</span>
                    <h2 className="font-serif text-3xl sm:text-4xl text-stone-900 tracking-tight">Recent Braid Installations</h2>
                    <p className="text-stone-500 text-xs sm:text-sm mt-2 italic">
                      Actual hairstyles crafted by Ugobuaye. Hover styled for deep definition.
                    </p>
                  </div>

                  {/* Magazine Editor Styled Grid */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
                    {GALLERY.map((item, idx) => (
                      <div 
                        key={idx}
                        className="group bg-white border border-stone-200/50 rounded-2xl overflow-hidden shadow-sm hover:shadow-xl transition-all duration-300"
                      >
                        <div className="aspect-[3/4] overflow-hidden relative bg-stone-100">
                          <img 
                            src={item.src} 
                            alt={item.title}
                            referrerPolicy="no-referrer"
                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                          />
                          <div className="absolute inset-0 bg-gradient-to-t from-stone-950/70 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity flex items-end p-4">
                            <span className="text-white text-xs font-mono font-medium rounded bg-stone-900/60 backdrop-blur-sm py-1 px-2">
                              Hair Braided in Cheshire UK
                            </span>
                          </div>
                        </div>
                        <div className="p-4 bg-white">
                          <h4 className="font-serif text-base text-stone-900 font-medium">{item.title}</h4>
                          <p className="text-xs text-stone-500 mt-1 font-sans">{item.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>

                </div>
              </section>

              {/* BOOKING CALENDAR SECTION */}
              <section id="calendar" className="py-20 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 scroll-mt-20">
                
                <div className="text-center max-w-2xl mx-auto mb-12 space-y-2">
                  <span className="text-[#C5A880] uppercase font-mono text-[10px] tracking-widest font-bold">Secure Reservation Engine</span>
                  <h2 className="font-serif text-3xl text-stone-900 tracking-tight">Sleek Calendar Selection</h2>
                  <div className="w-16 h-[1px] bg-stone-300 mx-auto mt-4"></div>
                  <p className="text-stone-500 text-xs sm:text-sm mt-3">
                    Our live calendar system coordinates slots automatically to prevent overbooking. Backups run directly on Ugobuaye's business device. Choose date and secure deposit.
                  </p>
                </div>

                <div className="bg-white border border-stone-200 rounded-3xl shadow-xl overflow-hidden grid grid-cols-1 lg:grid-cols-12 max-w-5xl mx-auto">
                  
                  {/* Left Calendar Grid (8 Columns) */}
                  <div className="lg:col-span-8 p-6 sm:p-8 space-y-6">
                    
                    {/* Month selector header */}
                    <div className="flex items-center justify-between border-b border-stone-100 pb-4">
                      <div>
                        <h3 className="font-serif text-xl font-semibold text-stone-900">June 2026</h3>
                        <p className="text-[11px] text-stone-500">Select Date to map free slots</p>
                      </div>
                      
                      <div className="flex items-center gap-1.5 bg-stone-100 px-3 py-1 rounded-full text-xs font-mono font-semibold text-stone-600">
                        <Globe className="w-3.5 h-3.5 text-[#C5A880]" />
                        <span>Europe/London Zone</span>
                      </div>
                    </div>

                    {/* Weekday titles */}
                    <div className="grid grid-cols-7 text-center text-[10px] font-mono text-stone-400 uppercase tracking-wider font-semibold">
                      <span>Mon</span>
                      <span>Tue</span>
                      <span>Wed</span>
                      <span>Thu</span>
                      <span>Fri</span>
                      <span>Sat</span>
                      <span>Sun</span>
                    </div>

                    {/* Days Grid June 2026 Starts on Monday (June 1st 2026 is Monday) */}
                    <div className="grid grid-cols-7 gap-1.5 text-center font-mono">
                      {currentMonthDays.map((day) => {
                        const dayStr = String(day).padStart(2, '0');
                        const fullDate = `2026-06-${dayStr}`;
                        const isSelected = selectedDateStr === fullDate;
                        
                        // Let's check status of the date
                        const isMorningOccupied = isSlotOccupied(fullDate, 'morning');
                        const isAfternoonOccupied = isSlotOccupied(fullDate, 'afternoon');
                        const bothOccupied = isMorningOccupied && isAfternoonOccupied;

                        return (
                          <button
                            key={day}
                            type="button"
                            disabled={bothOccupied}
                            className={`aspect-square rounded-xl p-1 text-xs font-bold transition-all relative flex flex-col items-center justify-center cursor-pointer 
                              ${bothOccupied ? 'bg-stone-100 text-stone-300 cursor-not-allowed' : ''} 
                              ${!bothOccupied && isSelected ? 'bg-stone-900 text-white shadow-md scale-105' : 'bg-stone-50 hover:bg-stone-200/50 text-stone-800'}
                            `}
                            onClick={() => {
                              setSelectedDateStr(fullDate);
                              setBookingError('');
                            }}
                          >
                            <span>{day}</span>
                            
                            {/* Busy slots badge trackers (dots) */}
                            <div className="flex gap-1 justify-center mt-1">
                              <span className={`w-1 h-1 rounded-full ${isMorningOccupied ? 'bg-red-400' : 'bg-emerald-400'}`}></span>
                              <span className={`w-1 h-1 rounded-full ${isAfternoonOccupied ? 'bg-red-400' : 'bg-emerald-400'}`}></span>
                            </div>
                          </button>
                        );
                      })}
                    </div>

                    {/* Micro Calendar Legend */}
                    <div className="bg-stone-50 rounded-xl p-3 border border-stone-100 flex flex-wrap gap-4 text-[10px] text-stone-500 font-mono tracking-wide justify-center">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded bg-stone-50 border border-stone-200 inline-block"></span>
                        <span>Date Open</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded bg-stone-900 inline-block"></span>
                        <span>Selected</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded bg-stone-100 border inline-block"></span>
                        <span>Locked / Overbooked</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 inline-block"></span>
                        <span>Open Slots</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-1.5 h-1.5 rounded-full bg-red-400 inline-block"></span>
                        <span>Paid Deposit Lock</span>
                      </div>
                    </div>

                    {/* Section: Two Explicit Appointment Slots */}
                    {selectedDateStr && (
                      <div className="space-y-3 animate-fade-in pt-4 border-t border-stone-100">
                        <h4 className="font-serif text-sm font-medium text-stone-900">Select Timeslot (June {selectedDateStr.slice(-2)}, 2026):</h4>
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          
                          {/* Morning Slot option */}
                          <button
                            type="button"
                            disabled={isSlotOccupied(selectedDateStr, 'morning')}
                            onClick={() => setSelectedSlot('morning')}
                            className={`p-4 rounded-xl border text-left cursor-pointer transition-all flex justify-between items-center ${isSlotOccupied(selectedDateStr, 'morning') ? 'bg-stone-50 border-stone-100 cursor-not-allowed opacity-60' : selectedSlot === 'morning' ? 'border-stone-900 bg-stone-50 ring-1 ring-stone-950' : 'bg-white border-stone-200 hover:border-stone-400'}`}
                          >
                            <div className="flex items-start gap-3">
                              <div className="w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center shrink-0">
                                <Clock className="w-4 h-4 text-stone-600" />
                              </div>
                              <div>
                                <span className="font-semibold text-xs block text-stone-900">MORNING SLOT</span>
                                <span className="font-mono text-sm font-bold block text-stone-900 mt-0.5">8:00 AM</span>
                              </div>
                            </div>
                            <div className="text-right">
                              {isSlotOccupied(selectedDateStr, 'morning') ? (
                                <span className="text-[10px] uppercase font-mono tracking-wider font-bold bg-red-50 text-red-700 px-2.5 py-1 rounded inline-block">
                                  Paid Deposit
                                </span>
                              ) : (
                                <span className={`text-[10px] uppercase font-mono tracking-wider font-bold px-2.5 py-1 rounded inline-block ${selectedSlot === 'morning' ? 'bg-stone-900 text-white' : 'bg-emerald-50 text-emerald-800'}`}>
                                  {selectedSlot === 'morning' ? 'Selected' : 'Open'}
                                </span>
                              )}
                            </div>
                          </button>

                          {/* Afternoon Slot option */}
                          <button
                            type="button"
                            disabled={isSlotOccupied(selectedDateStr, 'afternoon')}
                            onClick={() => setSelectedSlot('afternoon')}
                            className={`p-4 rounded-xl border text-left cursor-pointer transition-all flex justify-between items-center ${isSlotOccupied(selectedDateStr, 'afternoon') ? 'bg-stone-50 border-stone-100 cursor-not-allowed opacity-60' : selectedSlot === 'afternoon' ? 'border-stone-900 bg-stone-50 ring-1 ring-stone-950' : 'bg-white border-stone-200 hover:border-stone-400'}`}
                          >
                            <div className="flex items-start gap-3">
                              <div className="w-8 h-8 rounded-full bg-stone-100 flex items-center justify-center shrink-0">
                                <Clock className="w-4 h-4 text-stone-600" />
                              </div>
                              <div>
                                <span className="font-semibold text-xs block text-stone-900">AFTERNOON SLOT</span>
                                <span className="font-mono text-sm font-bold block text-stone-900 mt-0.5">2:00 PM</span>
                              </div>
                            </div>
                            <div className="text-right">
                              {isSlotOccupied(selectedDateStr, 'afternoon') ? (
                                <span className="text-[10px] uppercase font-mono tracking-wider font-bold bg-red-50 text-red-700 px-2.5 py-1 rounded inline-block">
                                  Paid Deposit
                                </span>
                              ) : (
                                <span className={`text-[10px] uppercase font-mono tracking-wider font-bold px-2.5 py-1 rounded inline-block ${selectedSlot === 'afternoon' ? 'bg-stone-900 text-white' : 'bg-emerald-50 text-emerald-800'}`}>
                                  {selectedSlot === 'afternoon' ? 'Selected' : 'Open'}
                                </span>
                              )}
                            </div>
                          </button>

                        </div>
                      </div>
                    )}

                  </div>

                  {/* Right Input Form (4 Columns) */}
                  <div className="lg:col-span-4 bg-stone-50 border-t lg:border-t-0 lg:border-l border-stone-200/80 p-6 sm:p-8 space-y-6">
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-widest text-stone-500 font-bold block">Appointment Info</span>
                      <h3 className="font-serif text-lg font-medium text-stone-900 my-1">Customer Verification</h3>
                      <p className="text-[11px] text-stone-500">Provide records below to secure your beauty slot.</p>
                    </div>

                    {bookingError && (
                      <div className="bg-red-50 text-red-700 text-xs rounded-lg p-3 border border-red-100 font-sans">
                        {bookingError}
                      </div>
                    )}

                    <form onSubmit={handleBookingSubmit} className="space-y-4">
                      <div>
                        <label className="text-xs text-stone-600 font-mono block mb-1 uppercase tracking-wider font-medium">Name</label>
                        <input 
                          type="text"
                          required
                          value={clientName}
                          onChange={(e) => setClientName(e.target.value)}
                          placeholder="Your Name"
                          className="w-full bg-white border border-stone-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-stone-500 font-sans"
                        />
                      </div>

                      <div>
                        <label className="text-xs text-stone-600 font-mono block mb-1 uppercase tracking-wider font-medium">Phone (for WhatsApp Dispatch)</label>
                        <input 
                          type="tel"
                          required
                          value={clientPhone}
                          onChange={(e) => setClientPhone(e.target.value)}
                          placeholder="+44 7123 456789"
                          className="w-full bg-white border border-stone-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-stone-500 font-sans"
                        />
                      </div>

                      <div>
                        <label className="text-xs text-stone-600 font-mono block mb-1 uppercase tracking-wider font-medium font-bold">Email (Optional)</label>
                        <input 
                          type="email"
                          value={clientEmail}
                          onChange={(e) => setClientEmail(e.target.value)}
                          placeholder="name@example.co.uk"
                          className="w-full bg-white border border-stone-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-stone-500 font-sans"
                        />
                      </div>

                      <div>
                        <label className="text-xs text-stone-600 font-mono block mb-1 uppercase tracking-wider font-medium">Hair Style Specifics / Styling Notes</label>
                        <textarea 
                          rows={2}
                          value={clientNotes}
                          onChange={(e) => setClientNotes(e.target.value)}
                          placeholder="Include hair length details or special colors required"
                          className="w-full bg-white border border-stone-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-stone-500 font-sans resize-none"
                        />
                      </div>

                      <div className="bg-white/80 border border-stone-150 rounded-xl p-3 space-y-1.5 text-[11px] text-stone-500">
                        <div className="flex justify-between font-mono">
                          <span className="font-semibold text-stone-800 uppercase text-[10px]">Chosen Braid Category:</span>
                          <span className="text-stone-900 font-bold">{selectedService.name}</span>
                        </div>
                        <div className="flex justify-between font-mono">
                          <span className="font-semibold text-stone-800 uppercase text-[10px]">Target Booking Date:</span>
                          <span className="text-stone-900 font-bold">{selectedDateStr || 'Select Date'}</span>
                        </div>
                        <div className="flex justify-between font-mono">
                          <span className="font-semibold text-stone-800 uppercase text-[10px]">Securing Slot Term:</span>
                          <span className="text-stone-900 font-bold">{selectedSlot === 'morning' ? 'MORNING Slot (8am)' : 'AFTERNOON Slot (2pm)'}</span>
                        </div>
                      </div>

                      {/* Payment tokenization guarantee text */}
                      <p className="text-[9px] text-stone-400 leading-normal text-center">
                        🔒 **Client Shield & Safety**: All booking deposits require a secure £15 tokenization. If you cancel, £5 will be fully refunded to your card. Financial details are kept fully private.
                      </p>

                      <button
                        type="submit"
                        disabled={bookingLoading}
                        className="w-full bg-stone-900 hover:bg-stone-800 text-white font-medium py-3 px-4 rounded-xl text-xs font-mono uppercase tracking-wider transition-all cursor-pointer flex items-center justify-center gap-2"
                      >
                        {bookingLoading ? (
                          <>
                            <div className="w-3.5 h-3.5 border-2 border-stone-300 border-t-white rounded-full animate-spin"></div>
                            Tokenizing Deposit...
                          </>
                        ) : (
                          <>
                            Proceed to Secure Deposit (£15) <ArrowRight className="w-3.5 h-3.5" />
                          </>
                        )}
                      </button>
                    </form>
                  </div>

                </div>
              </section>

              {/* CONTACT & DIRECT INQUIRY SECTION */}
              <section id="contact" className="py-20 border-t border-stone-200 bg-stone-50">
                <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-12 gap-12 items-start">
                  
                  {/* Left Column Contact Details */}
                  <div className="md:col-span-5 space-y-6">
                    <span className="text-[#C5A880] uppercase font-mono text-[10px] tracking-widest font-bold">Have Questions?</span>
                    <h2 className="font-serif text-3xl text-stone-900 tracking-tight leading-none">Contact Ugobuaye</h2>
                    <p className="text-stone-500 text-xs sm:text-sm leading-relaxed">
                      Need custom braid color blending advice, or traveling queries? Message using the secure inquiry desk, or direct ping to device on WhatsApp channels.
                    </p>

                    <div className="space-y-4 pt-4">
                      <div className="flex items-center gap-3 text-xs text-stone-600">
                        <Phone className="w-4 h-4 text-[#C5A880]" />
                        <span>WhatsApp direct support: +44 7344390095</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-stone-600">
                        <MapPin className="w-4 h-4 text-[#C5A880]" />
                        <span>Studio base: Cheshire, United Kingdom</span>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-stone-600">
                        <Globe className="w-4 h-4 text-[#C5A880]" />
                        <span>Working area: Cheshire, Liverpool, Chester, Manchester, Warrington, Crewe & Nantwich</span>
                      </div>
                    </div>

                    <div className="bg-[#F3ECDF]/60 border border-[#E9DFCB] rounded-2xl p-4 text-xs text-[#806B4D]">
                      <Info className="w-4 h-4 text-[#A68962] inline block mr-1.5 align-text-bottom" />
                      <strong>Home Service Travel Notice</strong>: Travelling services are eligible across Cheshire, Liverpool, Chester, Manchester, Warrington, Crewe, and Nantwich, UK. Please choose <span className="font-semibold">Home Service</span> addon from price menu during reservation.
                    </div>
                  </div>

                  {/* Right Column Direct Message Inquiry Form */}
                  <div className="md:col-span-7 bg-white border border-stone-200 rounded-3xl p-6 sm:p-8 shadow-sm">
                    {contactSuccess ? (
                      <div className="py-8 text-center bg-stone-50 rounded-2xl border border-stone-100">
                        <CheckCircle2 className="w-12 h-12 text-stone-800 mx-auto mb-3" />
                        <h4 className="font-serif text-lg text-stone-900 font-medium">Inquiry Received</h4>
                        <p className="text-xs text-stone-500 max-w-sm mx-auto mt-2 leading-relaxed">
                          {contactSuccess}
                        </p>
                        <button 
                          onClick={() => setContactSuccess('')}
                          className="mt-4 font-mono text-[10px] uppercase tracking-wider text-stone-600 border-b border-stone-300 pb-0.5"
                        >
                          Send another message
                        </button>
                      </div>
                    ) : (
                      <form onSubmit={handleContactSubmit} className="space-y-4">
                        <h3 className="font-serif text-lg font-medium text-stone-900 mb-2">Secure Inquiry Desk</h3>
                        
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="text-xs text-stone-600 font-mono block mb-1 uppercase tracking-wider">Your Name</label>
                            <input 
                              type="text"
                              required
                              value={contactName}
                              onChange={(e) => setContactName(e.target.value)}
                              placeholder="Name"
                              className="w-full bg-stone-50/50 border border-stone-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-stone-500"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-stone-600 font-mono block mb-1 uppercase tracking-wider">Email (Optional)</label>
                            <input 
                              type="email"
                              value={contactEmail}
                              onChange={(e) => setContactEmail(e.target.value)}
                              placeholder="name@example.com"
                              className="w-full bg-stone-50/50 border border-stone-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-stone-500"
                            />
                          </div>
                        </div>

                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                          <div>
                            <label className="text-xs text-stone-600 font-mono block mb-1 uppercase tracking-wider">Phone</label>
                            <input 
                              type="tel"
                              value={contactPhone}
                              onChange={(e) => setContactPhone(e.target.value)}
                              placeholder="+44"
                              className="w-full bg-stone-50/50 border border-stone-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-stone-500"
                            />
                          </div>
                          <div>
                            <label className="text-xs text-stone-600 font-mono block mb-1 uppercase tracking-wider">Subject</label>
                            <select 
                              value={contactSubject}
                              onChange={(e) => setContactSubject(e.target.value)}
                              className="w-full bg-stone-50/50 border border-stone-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-stone-500"
                            >
                              <option value="General Hair Inquiry">General Hair Inquiry</option>
                              <option value="Custom Hair Coloring Advice">Custom Hair Coloring Advice</option>
                              <option value="Inquire Home Services Region">Inquire Home Services Region</option>
                              <option value="Request Special Booking slot">Request Special Booking slot</option>
                            </select>
                          </div>
                        </div>

                        <div>
                          <label className="text-xs text-stone-600 font-mono block mb-1 uppercase tracking-wider">Your Message</label>
                          <textarea 
                            rows={4}
                            required
                            value={contactMessage}
                            onChange={(e) => setContactMessage(e.target.value)}
                            placeholder="Write your beauty query here..."
                            className="w-full bg-stone-50/50 border border-stone-200 rounded-lg px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-stone-500 font-sans resize-none"
                          />
                        </div>

                        <button
                          type="submit"
                          disabled={contactSending}
                          className="w-full bg-stone-900 hover:bg-stone-800 text-white font-mono text-xs uppercase tracking-wider py-3 rounded-xl transition-colors cursor-pointer flex items-center justify-center gap-2"
                        >
                          {contactSending ? 'Submitting Inquiry...' : 'Submit Inquiry & Notify Operator'}
                        </button>
                      </form>
                    )}
                  </div>

                </div>
              </section>

            </main>
          )}

          {/* CHECKOUT STATE FOR STRIPE MOCK PAYMENTS / SANDBOX */}
          {viewState === 'payment-sandbox' && tempBooking && (
            <main className="py-20 bg-stone-50/50 px-4">
              <PaymentSandbox 
                booking={tempBooking}
                service={selectedService}
                onPaymentSuccess={handlePaymentSuccess}
                onCancel={() => setViewState('intro')}
              />
            </main>
          )}

          {/* BOOKING CONFIRMED & WHATSAPP DISPATCH RECEIPT */}
          {viewState === 'booking-confirmed' && tempBooking && (
            <main className="max-w-2xl mx-auto px-4 py-20 animate-fade-in text-center">
              <div className="bg-white border border-stone-200 shadow-2xl rounded-3xl p-8 sm:p-12 space-y-6">
                
                <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-4 scale-110">
                  <CheckCircle2 className="w-10 h-10" />
                </div>

                <div className="space-y-2">
                  <span className="text-[#C5A880] uppercase tracking-widest text-[10px] font-mono font-bold">Stripe Webhook Verified</span>
                  <h2 className="font-serif text-3xl text-stone-900 font-medium">Deposit Secured & Slot Locked!</h2>
                  <p className="text-stone-500 text-xs sm:text-sm max-w-md mx-auto">
                    Your beauty appointment has been mapped onto our calendar ledger. The live slot is secured successfully!
                  </p>
                </div>

                {/* Booking receipt details breakdown */}
                <div className="bg-stone-50 rounded-2xl p-6 text-left border border-stone-150 space-y-3 font-mono text-xs text-stone-700">
                  <div className="flex justify-between border-b border-stone-200/50 pb-2">
                    <span className="font-bold text-stone-900 uppercase">Receipt Ledger:</span>
                    <span className="text-stone-500">{tempBooking.id}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Customer Name:</span>
                    <span className="text-stone-900 font-semibold">{tempBooking.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Selected Category:</span>
                    <span className="text-stone-900 font-semibold uppercase">{selectedService.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Calendar Slot:</span>
                    <span className="text-stone-900 font-semibold">{tempBooking.date} • {tempBooking.slot === 'morning' ? 'MORNING (8AM)' : 'AFTERNOON (2PM)'}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>Transaction Deposit:</span>
                    <span className="text-emerald-700 font-bold bg-emerald-50 px-2 rounded">£15.00 PAID</span>
                  </div>
                  <div className="flex justify-between border-t border-stone-200/50 pt-2 font-bold text-stone-900 text-sm">
                    <span>Payable at Cheshire Studio:</span>
                    <span className="text-stone-950 font-sans">£{tempBooking.totalAmount - 15}</span>
                  </div>
                </div>

                {/* Critical dispatch button to pass bookings back to Operator WhatsApp device */}
                <div className="bg-amber-50 border border-amber-100 rounded-2xl p-5 text-xs text-amber-900 text-left space-y-3">
                  <span className="font-bold uppercase tracking-wider block flex items-center gap-1.5"><Phone className="w-4 h-4 text-amber-700 font-bold" /> Stylist Direct Communication Dispatch REQUIRED</span>
                  <p className="leading-relaxed">
                    To completely finalize your appointment coordination on Ugobuaye's device, click the dispatch button below to forward your secure receipt and style configuration straight to her WhatsApp business number (<strong className="text-stone-950 font-mono">+44 7344390095</strong>). £5 of your deposit will be refunded if you cancel.
                  </p>
                  
                  <a 
                    href={getWhatsAppLink()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full bg-[#34D399] hover:bg-[#20BE84] text-white font-bold block text-center py-3.5 rounded-xl text-xs font-mono uppercase tracking-wider transition-all flex items-center justify-center gap-2 cursor-pointer shadow-md"
                  >
                     Forward Receipt to WhatsApp <ExternalLink className="w-4 h-4" />
                  </a>
                </div>

                <div className="pt-4 flex justify-center gap-4">
                  <button 
                    onClick={() => { setViewState('intro'); setSelectedAddons([]); }}
                    className="bg-stone-900 hover:bg-stone-800 text-white font-mono text-xs uppercase tracking-wider py-2.5 px-6 rounded-lg transition-colors cursor-pointer"
                  >
                    Back to homepage
                  </button>
                </div>

              </div>
            </main>
          )}
        </>
      )}

      {/* FOOTER SECTION */}
      <footer className="border-t border-stone-200 bg-stone-950 text-stone-400 py-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-4 gap-12">
          
          {/* Logo & About column */}
          <div className="space-y-4 col-span-1">
            <span className="font-serif text-xl font-semibold tracking-tight text-white block">
              Braids <span className="text-[#C5A880] italic">by</span> Ugobuaye
            </span>
            <p className="text-xs text-stone-500 leading-relaxed font-sans">
              Luxury hair braiding studio based in Cheshire, United Kingdom. Championing scalp integrity and beautiful structural braid patterns. 
            </p>
            <p className="text-[10px] text-stone-500 font-mono uppercase">
              Operator Device: +44 7344390095
            </p>
          </div>

          {/* Working hours & location column */}
          <div className="space-y-3 col-span-1">
            <div className="text-xs font-bold font-mono uppercase tracking-wider text-white">Daily Studio slots</div>
            <ul className="space-y-2 text-xs font-mono text-stone-500">
              <li>Morning Appt Braid Slot: 8:00 AM</li>
              <li>Afternoon Appt Braid Slot: 2:00 PM</li>
              <li className="text-stone-400 font-semibold">Available days: Mon - Sun</li>
              <li className="text-[#C5A880]">Base: Cheshire, United Kingdom</li>
            </ul>
          </div>

          {/* Social connections column */}
          <div className="space-y-3 col-span-1">
            <div className="text-xs font-bold font-mono uppercase tracking-wider text-white">Follow Social feeds</div>
            <ul className="space-y-2 text-xs font-sans text-stone-400">
              <li>
                <a href="https://instagram.com/braids.by.Ugobuaye" target="_blank" referrerPolicy="no-referrer" className="hover:text-white transition-colors flex items-center gap-1.5 font-mono">
                  <Instagram className="w-3.5 h-3.5" /> Instagram
                </a>
              </li>
              <li>
                <a href="https://tiktok.com/@braids.by.Ugobuaye" target="_blank" referrerPolicy="no-referrer" className="hover:text-white transition-colors flex items-center gap-1.5 font-mono">
                  <Globe className="w-3.5 h-3.5" /> TikTok
                </a>
              </li>
              <li>
                <a href="https://pinterest.com/braids.by.Ugobuaye" target="_blank" referrerPolicy="no-referrer" className="hover:text-white transition-colors flex items-center gap-1.5 font-mono">
                  <Camera className="w-3.5 h-3.5" /> Pinterest
                </a>
              </li>
            </ul>
          </div>

          {/* Portal Switch and metadata info */}
          <div className="space-y-3 col-span-1">
            <div className="text-xs font-bold font-mono uppercase tracking-wider text-white">Staff Admin Secure Access</div>
            <p className="text-[11px] text-stone-500 leading-normal">
              Protected by SSL and Mandatory Two-Factor (2FA) credential shields.
            </p>
            <div>
              <button
                onClick={() => {
                  if (activeTab === 'admin') {
                    setActiveTab('main');
                  } else {
                    setActiveTab('admin');
                  }
                }}
                className="bg-stone-900 border border-stone-800 hover:border-stone-700 text-xs text-stone-300 py-1.5 px-3.5 rounded-lg font-mono uppercase tracking-wider cursor-pointer"
              >
                {activeTab === 'admin' ? '← Main beauty page' : 'Staff Secure Login Key'}
              </button>
            </div>
          </div>

        </div>

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 border-t border-stone-900 mt-12 pt-6 flex flex-col sm:flex-row items-center justify-between text-[11px] text-stone-600 font-mono">
          <span>© 2026 Braids by Ugobuaye. All styling patterns reserved.</span>
          <span className="flex items-center gap-1 mt-2 sm:mt-0"><Shield className="w-3.5 h-3.5 text-[#C5A880]" /> Secured Deposit Shields Verified</span>
        </div>
      </footer>

    </div>
  );
}
