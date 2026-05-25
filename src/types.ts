/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export interface BraidService {
  id: string;
  name: string;
  price: number;
  description: string;
  category: 'braids' | 'other';
  image: string; // Refers to the generated image paths or placeholders
}

export interface AddonService {
  id: string;
  name: string;
  price: number;
  description: string;
}

export interface Booking {
  id: string;
  name: string;
  phone: string;
  email: string;
  serviceId: string;
  date: string; // YYYY-MM-DD
  slot: 'morning' | 'afternoon'; // morning (8am-2pm), afternoon (2pm-8pm)
  addons: string[]; // IDs of addon services chosen
  totalAmount: number;
  depositAmount: number;
  depositPaid: boolean;
  stripeSessionId?: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  notes?: string;
  createdAt: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string;
  subject: string;
  message: string;
  createdAt: string;
}
