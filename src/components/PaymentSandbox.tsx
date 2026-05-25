/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Shield, CreditCard, Lock, ArrowLeft, CheckCircle } from 'lucide-react';
import { Booking, BraidService } from '../types';

interface PaymentSandboxProps {
  booking: Booking;
  service: BraidService | undefined;
  onPaymentSuccess: () => void;
  onCancel: () => void;
}

export default function PaymentSandbox({ booking, service, onPaymentSuccess, onCancel }: PaymentSandboxProps) {
  const [cardNumber, setCardNumber] = useState('');
  const [expiry, setExpiry] = useState('');
  const [cvc, setCvc] = useState('');
  const [nameOnCard, setNameOnCard] = useState(booking.name);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [error, setError] = useState('');

  const formatCardNumber = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    const matches = v.match(/\d{4,16}/g);
    const match = (matches && matches[0]) || '';
    const parts = [];

    for (let i = 0, len = match.length; i < len; i += 4) {
      parts.push(match.substring(i, i + 4));
    }

    if (parts.length > 0) {
      return parts.join(' ');
    } else {
      return v;
    }
  };

  const formatExpiry = (value: string) => {
    const v = value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
    if (v.length >= 2) {
      return `${v.slice(0, 2)}/${v.slice(2, 4)}`;
    }
    return v;
  };

  const handlePay = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!cardNumber || cardNumber.length < 15) {
      setError('Please enter a valid credit card number.');
      return;
    }
    if (!expiry || !expiry.includes('/')) {
      setError('Please enter a valid expiry date (MM/YY).');
      return;
    }
    if (!cvc || cvc.length < 3) {
      setError('Please enter your card CVC security code.');
      return;
    }

    setIsProcessing(true);
    setError('');

    // Simulate Tokenization and Secure processing
    setTimeout(async () => {
      try {
        const response = await fetch('/api/bookings-confirm-mock', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            bookingId: booking.id,
            stripeSessionId: 'mock_stripe_element_token_' + Math.random().toString(36).substr(2, 9)
          }),
        });

        if (response.ok) {
          setIsProcessing(false);
          setIsComplete(true);
          setTimeout(() => {
            onPaymentSuccess();
          }, 1800);
        } else {
          setError('Failed to confirm authorization on secure server. Please try again.');
          setIsProcessing(false);
        }
      } catch (err) {
        setError('Connection error. Could not reach server.');
        setIsProcessing(false);
      }
    }, 2500);
  };

  return (
    <div id="payment_sandbox_module" className="max-w-md mx-auto bg-white border border-stone-200 shadow-xl rounded-2xl overflow-hidden mt-6">
      {/* Header */}
      <div className="bg-stone-50 border-b border-stone-100 p-6 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Shield className="w-5 h-5 text-emerald-600" />
          <span className="text-xs uppercase tracking-wider font-mono text-stone-600 font-semibold">Stripe Secure Sandbox</span>
        </div>
        <button 
          onClick={onCancel}
          className="text-stone-400 hover:text-stone-600 text-sm flex items-center gap-1 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Cancel
        </button>
      </div>

      <div className="p-6">
        {/* Dynamic State: Complete */}
        {isComplete ? (
          <div className="py-8 text-center flex flex-col items-center justify-center">
            <div className="w-16 h-16 bg-emerald-50 text-emerald-600 rounded-full flex items-center justify-center mb-4 animate-bounce">
              <CheckCircle className="w-10 h-10" />
            </div>
            <h3 className="font-serif text-2xl text-stone-900 mb-2">Deposit Secured</h3>
            <p className="text-sm text-stone-600 max-w-xs mx-auto">
              £15.00 payment authorized and tokenized successfully. Redirecting you to your receipt...
            </p>
          </div>
        ) : (
          <form onSubmit={handlePay} className="space-y-5">
            {/* Payment Summary */}
            <div className="bg-stone-50 rounded-xl p-4 border border-stone-100">
              <span className="text-xs text-stone-500 uppercase tracking-wider font-semibold block mb-1">Appointment Deposit</span>
              <div className="flex justify-between items-baseline">
                <span className="font-serif text-lg text-stone-900 font-medium">{service?.name || 'Hair Braiding Service'}</span>
                <span className="font-mono text-2xl font-bold text-stone-900">£15.00</span>
              </div>
              <p className="text-xs text-stone-500 mt-2">
                This £15.00 deposit secures your slot on <span className="font-semibold text-stone-700">{booking.date}</span> at <span className="font-semibold text-stone-700">{booking.slot === 'morning' ? '8:00 AM' : '2:00 PM'}</span>. Remaining balance is payable at the salon.
              </p>
            </div>

            {/* Tokenization Notice */}
            <div className="flex gap-3 bg-blue-50/60 border border-blue-100 rounded-lg p-3 text-xs text-blue-800">
              <Lock className="w-4 h-4 shrink-0 text-blue-600 mt-0.5" />
              <div>
                <span className="font-semibold block">Client Shield Verification Active</span>
                Sensitive financial credentials are fully tokenized at the client level and processed directly. No raw card numbers ever hit the Braids by Ugobuaye servers.
              </div>
            </div>

            {/* Error Message */}
            {error && (
              <div className="bg-red-50 text-red-700 text-xs rounded-lg p-3 border border-red-100">
                {error}
              </div>
            )}

            {/* Card Form fields */}
            <div>
              <label className="text-xs text-stone-600 font-mono block mb-1 uppercase tracking-wider font-medium">Name on Card</label>
              <input 
                type="text" 
                required
                value={nameOnCard}
                onChange={(e) => setNameOnCard(e.target.value)}
                placeholder="UGOBUEAYE G"
                className="w-full bg-white border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-stone-500 font-serif"
                disabled={isProcessing}
              />
            </div>

            <div>
              <label className="text-xs text-stone-600 font-mono block mb-1 uppercase tracking-wider font-medium">Card Number</label>
              <div className="relative">
                <input 
                  type="text" 
                  required
                  maxLength={19}
                  value={cardNumber}
                  onChange={(e) => setCardNumber(formatCardNumber(e.target.value))}
                  placeholder="4242 4242 4242 4242"
                  className="w-full bg-white border border-stone-200 rounded-lg pl-10 pr-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-stone-500 font-mono"
                  disabled={isProcessing}
                />
                <CreditCard className="w-4 h-4 text-stone-400 absolute left-3 top-3" />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="text-xs text-stone-600 font-mono block mb-1 uppercase tracking-wider font-medium">Expiry</label>
                <input 
                  type="text" 
                  required
                  maxLength={5}
                  value={expiry}
                  onChange={(e) => setExpiry(formatExpiry(e.target.value))}
                  placeholder="MM/YY"
                  className="w-full bg-white border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-stone-500 font-mono text-center"
                  disabled={isProcessing}
                />
              </div>
              <div>
                <label className="text-xs text-stone-600 font-mono block mb-1 uppercase tracking-wider font-medium">CVC Code</label>
                <input 
                  type="password" 
                  required
                  maxLength={4}
                  value={cvc}
                  onChange={(e) => setCvc(e.target.value.replace(/[^0-9]/g, ''))}
                  placeholder="•••"
                  className="w-full bg-white border border-stone-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-1 focus:ring-stone-500 font-mono text-center"
                  disabled={isProcessing}
                />
              </div>
            </div>

            {/* Test Credentials Note */}
            <p className="text-[10px] text-stone-400 text-center leading-relaxed">
              * Test Mode Enabled. Use Stripe card number <strong className="font-mono text-stone-500">4242 4242 4242 4242</strong> with any future expiry and CVV to test authorization seamlessly.
            </p>

            <button
              type="submit"
              disabled={isProcessing}
              className="w-full bg-stone-900 border border-transparent hover:bg-stone-800 text-white font-medium py-3 px-4 rounded-xl text-sm transition-colors duration-150 flex items-center justify-center gap-2 cursor-pointer shadow-md shadow-stone-950/10 disabled:opacity-50"
            >
              {isProcessing ? (
                <>
                  <div className="w-4 h-4 border-2 border-stone-300 border-t-white rounded-full animate-spin"></div>
                  Tokenizing & Authorizing Pay...
                </>
              ) : (
                `Securely Pay £15.00 Deposit`
              )}
            </button>
          </form>
        )}
      </div>

      {/* Footer */}
      <div className="bg-stone-50 border-t border-stone-100 px-6 py-4 flex items-center justify-center gap-4 text-[10px] text-stone-400">
        <span className="flex items-center gap-1"><Lock className="w-3 h-3 text-stone-400" /> SSL Encrypted</span>
        <span>•</span>
        <span>PCI-DSS Level 1 Compliant</span>
      </div>
    </div>
  );
}
