'use client';

import { useState } from 'react';

export default function CheckoutForm() {
  const [shippingSameAsBilling, setShippingSameAsBilling] = useState(true);
  const [paymentMethod, setPaymentMethod] = useState('card');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    // In a real app, this would submit the order
    console.log('Order submitted');
  };

  return (
    <form id="checkout-form" onSubmit={handleSubmit} className="w-full space-y-6">
      {/* Shipping Address */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-[#0F172A] mb-6">Shipping Address</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-[#0F172A] mb-2">
              First Name <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              required
              className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
              placeholder="John"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#0F172A] mb-2">
              Last Name <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              required
              className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
              placeholder="Doe"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-[#0F172A] mb-2">
              Company Name
            </label>
            <input
              type="text"
              className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
              placeholder="Company Name (Optional)"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-[#0F172A] mb-2">
              Address <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              required
              className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
              placeholder="Street address"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#0F172A] mb-2">
              City <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              required
              className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
              placeholder="Istanbul"
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-[#0F172A] mb-2">
              Postal Code <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="text"
              required
              className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
              placeholder="34000"
            />
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-[#0F172A] mb-2">
              Country <span className="text-[#DC2626]">*</span>
            </label>
            <select
              required
              className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent bg-white"
            >
              <option value="">Select country</option>
              <option value="TR">Turkey</option>
              <option value="US">United States</option>
              <option value="GB">United Kingdom</option>
              <option value="DE">Germany</option>
              <option value="FR">France</option>
            </select>
          </div>
          <div className="md:col-span-2">
            <label className="block text-sm font-medium text-[#0F172A] mb-2">
              Phone <span className="text-[#DC2626]">*</span>
            </label>
            <input
              type="tel"
              required
              className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
              placeholder="+90 555 123 4567"
            />
          </div>
        </div>
      </div>

      {/* Billing Address */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-lg font-semibold text-[#0F172A]">Billing Address</h2>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="checkbox"
              checked={shippingSameAsBilling}
              onChange={(e) => setShippingSameAsBilling(e.target.checked)}
              className="w-4 h-4 text-[#18181B] border-gray-300 rounded focus:ring-[#18181B]"
            />
            <span className="text-sm text-[#64748B]">Same as shipping address</span>
          </label>
        </div>

        {!shippingSameAsBilling && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-2">
                First Name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                placeholder="John"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-2">
                Last Name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                placeholder="Doe"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-[#0F172A] mb-2">
                Company Name
              </label>
              <input
                type="text"
                className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                placeholder="Company Name (Optional)"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-[#0F172A] mb-2">
                Address <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                placeholder="Street address"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-2">
                City <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                placeholder="Istanbul"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-2">
                Postal Code <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                placeholder="34000"
              />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm font-medium text-[#0F172A] mb-2">
                Country <span className="text-[#DC2626]">*</span>
              </label>
              <select
                required
                className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent bg-white"
              >
                <option value="">Select country</option>
                <option value="TR">Turkey</option>
                <option value="US">United States</option>
                <option value="GB">United Kingdom</option>
                <option value="DE">Germany</option>
                <option value="FR">France</option>
              </select>
            </div>
          </div>
        )}
      </div>

      {/* Payment Method */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-[#0F172A] mb-6">Payment Method</h2>
        
        <div className="space-y-4 mb-6">
          {/* Credit Card */}
          <label className="flex items-start gap-4 p-4 border-2 rounded-lg cursor-pointer transition-colors hover:bg-[#FAFAFA]"
            style={{ borderColor: paymentMethod === 'card' ? '#18181B' : '#E5E7EB' }}>
            <input
              type="radio"
              name="payment"
              value="card"
              checked={paymentMethod === 'card'}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="mt-1 w-4 h-4 text-[#18181B] border-gray-300 focus:ring-[#18181B]"
            />
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-[#0F172A]">Credit/Debit Card</span>
                <div className="flex items-center gap-2">
                  <span className="text-xs px-2 py-1 bg-[#FAFAFA] rounded text-[#64748B]">Visa</span>
                  <span className="text-xs px-2 py-1 bg-[#FAFAFA] rounded text-[#64748B]">MasterCard</span>
                  <span className="text-xs px-2 py-1 bg-[#FAFAFA] rounded text-[#64748B]">Amex</span>
                </div>
              </div>
            </div>
          </label>

          {/* Bank Transfer */}
          <label className="flex items-start gap-4 p-4 border-2 rounded-lg cursor-pointer transition-colors hover:bg-[#FAFAFA]"
            style={{ borderColor: paymentMethod === 'transfer' ? '#18181B' : '#E5E7EB' }}>
            <input
              type="radio"
              name="payment"
              value="transfer"
              checked={paymentMethod === 'transfer'}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="mt-1 w-4 h-4 text-[#18181B] border-gray-300 focus:ring-[#18181B]"
            />
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-[#0F172A]">Bank Transfer</span>
                <span className="text-xs text-[#64748B]">Wire transfer details will be provided</span>
              </div>
            </div>
          </label>

          {/* PayPal */}
          <label className="flex items-start gap-4 p-4 border-2 rounded-lg cursor-pointer transition-colors hover:bg-[#FAFAFA]"
            style={{ borderColor: paymentMethod === 'paypal' ? '#18181B' : '#E5E7EB' }}>
            <input
              type="radio"
              name="payment"
              value="paypal"
              checked={paymentMethod === 'paypal'}
              onChange={(e) => setPaymentMethod(e.target.value)}
              className="mt-1 w-4 h-4 text-[#18181B] border-gray-300 focus:ring-[#18181B]"
            />
            <div className="flex-1">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-medium text-[#0F172A]">PayPal</span>
                <span className="text-xs text-[#64748B]">Pay with your PayPal account</span>
              </div>
            </div>
          </label>
        </div>

        {/* Card Details (shown when card is selected) */}
        {paymentMethod === 'card' && (
          <div className="pt-6 border-t border-gray-200 space-y-4">
            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-2">
                Card Number <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                maxLength={19}
                placeholder="1234 5678 9012 3456"
                className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-[#0F172A] mb-2">
                  Expiry Date <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="MM/YY"
                  maxLength={5}
                  className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-[#0F172A] mb-2">
                  CVV <span className="text-[#DC2626]">*</span>
                </label>
                <input
                  type="text"
                  required
                  placeholder="123"
                  maxLength={4}
                  className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-[#0F172A] mb-2">
                Cardholder Name <span className="text-[#DC2626]">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="John Doe"
                className="w-full h-11 px-4 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
              />
            </div>
          </div>
        )}
      </div>

      {/* Order Notes */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h2 className="text-lg font-semibold text-[#0F172A] mb-4">Order Notes (Optional)</h2>
        <textarea
          rows={4}
          placeholder="Add any special instructions or notes for your order..."
          className="w-full px-4 py-3 border border-gray-200 rounded-lg text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent resize-none"
        />
      </div>
    </form>
  );
}

