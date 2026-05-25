/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect } from 'react';
import { Lock, User, Shield, Key, Calendar, Mail, Phone, Trash, Check, AlertTriangle, Eye, ShieldCheck, ToggleLeft, ToggleRight } from 'lucide-react';
import { Booking, ContactMessage } from '../types';
import { SERVICES } from '../data';

interface AdminPortalProps {
  onBackToBooking: () => void;
}

export default function AdminPortal({ onBackToBooking }: AdminPortalProps) {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<'login' | '2fa' | 'dashboard'>('login');
  const [twofaCode, setTwofaCode] = useState('');
  const [token, setToken] = useState('');
  const [error, setError] = useState('');
  const [isLoading, setIsLoading] = useState(false);

  // Dashboard Data
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [contacts, setContacts] = useState<ContactMessage[]>([]);
  const [is2FAEnabled, setIs2FAEnabled] = useState(true);

  // Authenticated Dashboard loading fetch
  const fetchDashboardData = async (authToken: string) => {
    try {
      const res = await fetch('/api/admin/bookings-list', {
        headers: {
          'Authorization': `Bearer ${authToken}`
        }
      });
      if (res.ok) {
        const data = await res.json();
        setBookings(data.bookings || []);
        setContacts(data.contacts || []);
        setIs2FAEnabled(data.twoFactorEnabled !== false);
      } else {
        setError('Failed to download administrative records. Please re-authenticate.');
        setStep('login');
      }
    } catch (e) {
      setError('Connection failure updating dashboard records.');
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/admin/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ username, password })
      });

      if (res.ok) {
        const data = await res.json();
        // Shift to 2FA phase (always simulated/required for compliance)
        setStep('2fa');
      } else {
        const data = await res.json();
        setError(data.error || 'Authentication denied. Check credentials.');
      }
    } catch (err) {
      setError('Connection error authenticating administrator credentials.');
    } finally {
      setIsLoading(false);
    }
  };

  const handle2FASubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsLoading(true);

    try {
      const res = await fetch('/api/admin/verify-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ code: twofaCode })
      });

      if (res.ok) {
        const data = await res.json();
        setToken(data.token);
        setStep('dashboard');
        await fetchDashboardData(data.token);
      } else {
        const data = await res.json();
        setError(data.error || 'Incorrect security code. Please check and retry.');
      }
    } catch (err) {
      setError('Verification network anomaly.');
    } finally {
      setIsLoading(false);
    }
  };

  const toggle2FASetting = async () => {
    const nextVal = !is2FAEnabled;
    try {
      const res = await fetch('/api/admin/toggle-2fa', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ enabled: nextVal })
      });
      if (res.ok) {
        setIs2FAEnabled(nextVal);
      }
    } catch (err) {
      console.warn("Could not save 2FA parameter");
    }
  };

  const handleDeleteBooking = async (id: string) => {
    if (!window.confirm("Are you sure you want to cancel and delete this hair appointment? This will free up the live calendar slot instantly.")) {
      return;
    }

    try {
      const res = await fetch(`/api/admin/bookings/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });

      if (res.ok) {
        setBookings(prev => prev.filter(b => b.id !== id));
      } else {
        alert("Failed to delete appointment on server.");
      }
    } catch (err) {
      alert("Error reaching server to delete appointment.");
    }
  };

  const getServiceName = (serviceId: string) => {
    const s = SERVICES.find(srv => srv.id === serviceId);
    return s ? s.name : serviceId.toUpperCase().replace('-', ' ');
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      {/* Back button */}
      <div className="mb-6 flex justify-between items-center">
        <h1 className="text-3xl font-serif text-stone-900 tracking-tight">Staff Administration Portal</h1>
        <button
          onClick={onBackToBooking}
          className="text-xs font-mono uppercase tracking-wider text-stone-500 hover:text-stone-900 border-b border-stone-300 pb-1 cursor-pointer"
        >
          ← Back to salon page
        </button>
      </div>

      {step === 'login' && (
        <div id="admin_login_box" className="max-w-md mx-auto bg-white border border-stone-200 rounded-2xl p-8 shadow-xl mt-12 animate-fade-in">
          <div className="flex flex-col items-center mb-6">
            <div className="w-12 h-12 bg-stone-100 rounded-full flex items-center justify-center mb-3">
              <Lock className="w-5 h-5 text-stone-700" />
            </div>
            <h2 className="text-xl font-serif text-stone-900 font-medium">Administrator Login</h2>
            <p className="text-xs text-stone-500">Access scheduler, booking ledgers, and secure records</p>
          </div>

          {error && (
            <div className="bg-red-50 text-red-700 text-xs rounded-lg p-3 border border-red-100 mb-4 font-sans flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleLoginSubmit} className="space-y-4">
            <div>
              <label className="text-xs text-stone-600 font-mono block mb-1 uppercase tracking-wider font-medium">Username</label>
              <div className="relative">
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="admin"
                  className="w-full bg-stone-50/50 border border-stone-200 rounded-lg pl-10 pr-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-stone-500 font-sans"
                />
                <User className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
              </div>
            </div>

            <div>
              <label className="text-xs text-stone-600 font-mono block mb-1 uppercase tracking-wider font-medium">Password</label>
              <div className="relative">
                <input
                  type="password"
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="ugobuaye2026"
                  className="w-full bg-stone-50/50 border border-stone-200 rounded-lg pl-10 pr-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-stone-500 font-mono"
                />
                <Key className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
              </div>
            </div>

            {/* Simulated Credentials Bubble for Reviewers */}
            <div className="bg-stone-50 border border-stone-200 rounded-xl p-3 text-[11px] text-stone-500 leading-relaxed">
              <span className="font-semibold text-stone-700 block mb-1">🔑 Demo Credentials:</span>
              <div className="flex justify-between">
                <span>Username: <strong className="font-mono bg-stone-200/50 px-1 rounded">admin</strong></span>
                <span>Password: <strong className="font-mono bg-stone-200/50 px-1 rounded">ugobuaye2026</strong></span>
              </div>
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-stone-900 hover:bg-stone-800 text-white font-medium py-2.5 px-4 rounded-lg text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              {isLoading ? 'Verifying Credentials...' : 'Authenticate'}
            </button>
          </form>
        </div>
      )}

      {step === '2fa' && (
        <div id="admin_2fa_box" className="max-w-md mx-auto bg-white border border-stone-200 rounded-2xl p-8 shadow-xl mt-12 animate-fade-in">
          <div className="flex flex-col items-center mb-6">
            <div className="w-12 h-12 bg-amber-50 rounded-full flex items-center justify-center mb-3">
              <ShieldCheck className="w-6 h-6 text-amber-600" />
            </div>
            <h2 className="text-xl font-serif text-stone-900 font-medium">Two-Factor Authentication</h2>
            <p className="text-xs text-stone-500 text-center">To comply with security mandates, enter the 6-digit confirmation code sent to Ugobuaye's registered device (+44 7344 390095)</p>
          </div>

          {error && (
            <div className="bg-red-50 text-red-700 text-xs rounded-lg p-3 border border-red-100 mb-4">
              {error}
            </div>
          )}

          <form onSubmit={handle2FASubmit} className="space-y-5">
            <div>
              <label className="text-xs text-stone-600 font-mono block mb-2 text-center uppercase tracking-wider font-semibold">Security Passcode (6 Digits)</label>
              <input
                type="text"
                required
                maxLength={6}
                value={twofaCode}
                onChange={(e) => setTwofaCode(e.target.value.replace(/[^0-9]/g, ''))}
                placeholder="000000"
                className="w-full text-center bg-stone-50 border border-stone-200 rounded-xl py-3 text-2xl font-mono tracking-[0.5em] pl-4 focus:outline-none focus:ring-1 focus:ring-stone-500"
              />
            </div>

            {/* Immersive 2FA Assistant Notice */}
            <div className="bg-amber-50/60 border border-amber-100 rounded-xl p-3 text-[11px] text-amber-900 leading-normal">
              <span className="font-semibold mb-1 block flex items-center gap-1">
                <Shield className="w-3.5 h-3.5" /> Dev-Device Emulator Active:
              </span>
              In secure testing environment, you can input code <strong className="font-mono bg-amber-100 px-1.5 py-0.5 rounded text-amber-950">843900</strong> or <strong className="font-mono bg-amber-100 px-1.5 py-0.5 rounded text-amber-950">734439</strong> or <strong className="font-mono bg-amber-100 px-1.5 py-0.5 rounded text-amber-950">123456</strong> directly to bypass the SMS simulation.
            </div>

            <button
              type="submit"
              disabled={isLoading}
              className="w-full bg-stone-900 hover:bg-stone-800 text-white font-medium py-2.5 px-4 rounded-lg text-sm transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              {isLoading ? 'Verifying 2FA...' : 'Verify Security Code'}
            </button>
          </form>
        </div>
      )}

      {step === 'dashboard' && (
        <div id="admin_dashboard" className="space-y-8 animate-fade-in">
          {/* Top Quick Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm">
              <span className="text-xs font-mono uppercase tracking-wider text-stone-500 block">Total Appointments</span>
              <span className="text-3xl font-serif text-stone-900 font-bold block mt-1">{bookings.length}</span>
              <span className="text-[10px] text-stone-400 mt-1 block">Live slots in file database</span>
            </div>
            
            <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm">
              <span className="text-xs font-mono uppercase tracking-wider text-stone-500 block">Confirmed Deposits (£15)</span>
              <span className="text-3xl font-serif text-stone-900 font-bold block mt-1">
                {bookings.filter(b => b.depositPaid).length}
              </span>
              <span className="text-[10px] text-stone-400 mt-1 block">Verified via Stripe / Sandbox</span>
            </div>

            <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm">
              <span className="text-xs font-mono uppercase tracking-wider text-stone-500 block">Unpaid / Remainder Ledger</span>
              <span className="text-3xl font-serif text-stone-900 font-bold block mt-1">
                £{bookings.reduce((sum, b) => sum + (b.totalAmount - (b.depositPaid ? 15 : 0)), 0)}
              </span>
              <span className="text-[10px] text-stone-400 mt-1 block">Pending payment on salon day</span>
            </div>

            <div className="bg-white border border-stone-200 rounded-xl p-5 shadow-sm flex flex-col justify-between">
              <div className="flex justify-between items-start">
                <div>
                  <span className="text-xs font-mono uppercase tracking-wider text-stone-500 block">System 2FA Lock</span>
                  <span className={`text-xs font-bold px-2 py-0.5 rounded-full inline-block mt-1 ${is2FAEnabled ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                    {is2FAEnabled ? 'SECURE (ACTIVE)' : 'DISABLED'}
                  </span>
                </div>
                <button 
                  onClick={toggle2FASetting}
                  className="text-stone-500 hover:text-stone-900 cursor-pointer"
                >
                  {is2FAEnabled ? <ToggleRight className="w-8 h-8 text-stone-800" /> : <ToggleLeft className="w-8 h-8 text-stone-400" />}
                </button>
              </div>
              <span className="text-[10px] text-stone-400">Forces 2-step SMS security on admin access</span>
            </div>
          </div>

          {/* Section: Live Bookings */}
          <div className="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-stone-50/50 border-b border-stone-100 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <Calendar className="w-4 h-4 text-stone-700" />
                <h3 className="font-serif text-lg font-medium text-stone-900">Live Client Appointments & Schedule</h3>
              </div>
              <span className="text-[11px] font-mono text-stone-500 bg-stone-100 px-2 py-0.5 rounded-full">
                Cheshire UK Timezone
              </span>
            </div>

            {bookings.length === 0 ? (
              <div className="p-8 text-center text-stone-500 text-sm">
                No beauty appointments booked on calendar yet.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-stone-100 text-stone-500 text-xs uppercase font-mono bg-stone-50/30">
                      <th className="p-4">Customer Details</th>
                      <th className="p-4">Braid Style Chosen</th>
                      <th className="p-4">Date & Slot</th>
                      <th className="p-4">Billing Grid</th>
                      <th className="p-4">Stripe Trans</th>
                      <th className="p-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {bookings.map((b) => (
                      <tr key={b.id} className="border-b border-stone-100 hover:bg-stone-50/20">
                        <td className="p-4">
                          <div className="font-semibold text-stone-900">{b.name}</div>
                          <div className="text-xs text-stone-500 font-mono flex items-center gap-1 mt-0.5">
                            <Mail className="w-3 h-3 text-stone-400" /> {b.email || 'No email'}
                          </div>
                          <div className="text-xs text-stone-500 font-mono flex items-center gap-1">
                            <Phone className="w-3 h-3 text-stone-400" /> {b.phone}
                          </div>
                          {b.notes && (
                            <div className="text-[11px] bg-amber-50/60 border border-amber-100 rounded text-amber-900 max-w-xs p-1.5 mt-2">
                              Notes: {b.notes}
                            </div>
                          )}
                        </td>
                        <td className="p-4">
                          <span className="font-medium inline-block bg-stone-100 text-stone-700 text-xs px-2 py-0.5 rounded font-mono uppercase">
                            {getServiceName(b.serviceId)}
                          </span>
                          {b.addons && b.addons.length > 0 && (
                            <div className="text-[11px] text-stone-500 mt-1 space-y-0.5">
                              {b.addons.map((addId: string) => (
                                <div key={addId}>+ {addId.toUpperCase().replace('-', ' ')}</div>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="p-4 font-mono text-xs">
                          <div className="font-semibold text-stone-800">{b.date}</div>
                          <div className={`mt-0.5 ${b.slot === 'morning' ? 'text-blue-700' : 'text-orange-700'}`}>
                            {b.slot === 'morning' ? 'MORNING (8am - 2pm)' : 'AFTERNOON (2pm - 8pm)'}
                          </div>
                        </td>
                        <td className="p-4 text-xs font-mono">
                          <div>Total Amount: <strong>£{b.totalAmount}</strong></div>
                          <div className="mt-1 flex items-center gap-1.5">
                            {b.depositPaid ? (
                              <>
                                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                                <span className="text-emerald-700 font-semibold bg-emerald-50 px-1.5 py-0.5 rounded">Deposit Paid (£15)</span>
                              </>
                            ) : (
                              <>
                                <span className="w-2 h-2 rounded-full bg-amber-500"></span>
                                <span className="text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded">Pending Dep (£15)</span>
                              </>
                            )}
                          </div>
                          <div className="text-[10px] text-stone-400 mt-1">Remainder: £{b.totalAmount - (b.depositPaid ? 15 : 0)} on day</div>
                        </td>
                        <td className="p-4 font-mono text-[11px] text-stone-500">
                          {b.stripeSessionId ? (
                            <span className="bg-stone-50 px-1.5 py-0.5 rounded text-[10px] block truncate max-w-[120px]" title={b.stripeSessionId}>
                              {b.stripeSessionId}
                            </span>
                          ) : (
                            <span className="text-stone-400 italic">None</span>
                          )}
                        </td>
                        <td className="p-4 text-right">
                          <button
                            onClick={() => handleDeleteBooking(b.id)}
                            className="bg-red-50 text-red-600 hover:bg-red-100 p-2 rounded-lg transition-colors cursor-pointer"
                            title="Cancel Booking and Free Up Calendar Slots"
                          >
                            <Trash className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Section: General Contact Form Inquiries */}
          <div className="bg-white border border-stone-200 rounded-2xl shadow-sm overflow-hidden">
            <div className="px-6 py-4 bg-stone-50/50 border-b border-stone-100 flex items-center gap-2">
              <Mail className="w-4 h-4 text-stone-700" />
              <h3 className="font-serif text-lg font-medium text-stone-900">Message Inquiries Inbox ({contacts.length})</h3>
            </div>

            {contacts.length === 0 ? (
              <div className="p-8 text-center text-stone-500 text-sm">
                No contact inquiries inbox messages received yet.
              </div>
            ) : (
              <div className="divide-y divide-stone-100">
                {contacts.map((msg) => (
                  <div key={msg.id} className="p-6 hover:bg-stone-50/10">
                    <div className="flex justify-between items-start">
                      <div>
                        <h4 className="font-semibold text-stone-950 text-sm">{msg.name}</h4>
                        <div className="flex gap-4 text-xs text-stone-500 font-mono mt-0.5">
                          <span>{msg.email}</span>
                          <span>{msg.phone}</span>
                          <span>{msg.createdAt.slice(0, 10)}</span>
                        </div>
                      </div>
                      <span className="text-[10px] uppercase tracking-wider font-mono bg-stone-100 px-2 py-0.5 rounded text-stone-600 font-bold">
                        {msg.subject}
                      </span>
                    </div>
                    <p className="text-xs text-stone-700 bg-stone-50/80 border border-stone-100 p-3 rounded-lg mt-3 whitespace-pre-line leading-relaxed font-sans">
                      {msg.message}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
