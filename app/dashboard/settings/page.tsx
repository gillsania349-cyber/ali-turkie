'use client';

import { useState } from 'react';
import DashboardSidebar from '@/components/DashboardSidebar';

export default function SettingsPage() {
  const [profileData, setProfileData] = useState({
    storeName: 'Fashion Store',
    username: 'fashionstore',
    email: 'contact@fashionstore.com',
    phone: '+90 555 123 4567',
  });

  const [businessData, setBusinessData] = useState({
    businessName: 'Fashion Store Ltd.',
    taxId: '1234567890',
    address: 'İstanbul, Turkey',
    website: 'www.fashionstore.com',
  });

  const [payoutData, setPayoutData] = useState({
    bankName: 'Example Bank',
    accountNumber: '**** **** **** 1234',
    accountHolder: 'Fashion Store Ltd.',
  });

  const [notifications, setNotifications] = useState({
    emailNotifications: true,
    orderAlerts: true,
    marketingEmails: false,
    weeklyReports: true,
  });

  return (
    <div className="min-h-screen bg-[#FAFAFA] flex">
      <DashboardSidebar />

      {/* Main Content */}
      <main className="flex-1 lg:ml-64 overflow-y-auto">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Page Header */}
          <div className="mb-8">
            <h2 className="text-2xl font-semibold text-[#0F172A] mb-2">Settings</h2>
            <p className="text-sm text-[#64748B]">Manage your account and business preferences</p>
          </div>

          <div className="space-y-6">
            {/* Profile Settings */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-[#0F172A] mb-4">Profile Information</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-2">Store Name</label>
                  <input
                    type="text"
                    value={profileData.storeName}
                    onChange={(e) => setProfileData({ ...profileData, storeName: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-2">Username</label>
                  <input
                    type="text"
                    value={profileData.username}
                    onChange={(e) => setProfileData({ ...profileData, username: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-2">Email</label>
                  <input
                    type="email"
                    value={profileData.email}
                    onChange={(e) => setProfileData({ ...profileData, email: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-2">Phone</label>
                  <input
                    type="tel"
                    value={profileData.phone}
                    onChange={(e) => setProfileData({ ...profileData, phone: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Business Information */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-[#0F172A] mb-4">Business Details</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-2">Business Name</label>
                  <input
                    type="text"
                    value={businessData.businessName}
                    onChange={(e) => setBusinessData({ ...businessData, businessName: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-2">Tax ID</label>
                  <input
                    type="text"
                    value={businessData.taxId}
                    onChange={(e) => setBusinessData({ ...businessData, taxId: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-2">Address</label>
                  <input
                    type="text"
                    value={businessData.address}
                    onChange={(e) => setBusinessData({ ...businessData, address: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-2">Website</label>
                  <input
                    type="text"
                    value={businessData.website}
                    onChange={(e) => setBusinessData({ ...businessData, website: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Payout Settings */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-[#0F172A] mb-4">Payout Settings</h3>
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-2">Bank Name</label>
                  <input
                    type="text"
                    value={payoutData.bankName}
                    onChange={(e) => setPayoutData({ ...payoutData, bankName: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-2">Account Number</label>
                  <input
                    type="text"
                    value={payoutData.accountNumber}
                    onChange={(e) => setPayoutData({ ...payoutData, accountNumber: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-[#0F172A] mb-2">Account Holder</label>
                  <input
                    type="text"
                    value={payoutData.accountHolder}
                    onChange={(e) => setPayoutData({ ...payoutData, accountHolder: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-200 rounded-xl text-sm text-[#0F172A] focus:outline-none focus:ring-2 focus:ring-[#18181B] focus:border-transparent"
                  />
                </div>
              </div>
            </div>

            {/* Notification Preferences */}
            <div className="bg-white rounded-xl border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-[#0F172A] mb-4">Notification Preferences</h3>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-[#0F172A]">Email Notifications</p>
                    <p className="text-xs text-[#64748B]">Receive important updates via email</p>
                  </div>
                  <button
                    onClick={() => setNotifications({ ...notifications, emailNotifications: !notifications.emailNotifications })}
                    className={`relative w-11 h-6 rounded-full transition-colors ${
                      notifications.emailNotifications ? 'bg-[#18181B]' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                        notifications.emailNotifications ? 'translate-x-5' : ''
                      }`}
                    />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-[#0F172A]">Order Alerts</p>
                    <p className="text-xs text-[#64748B]">Get notified when new orders arrive</p>
                  </div>
                  <button
                    onClick={() => setNotifications({ ...notifications, orderAlerts: !notifications.orderAlerts })}
                    className={`relative w-11 h-6 rounded-full transition-colors ${
                      notifications.orderAlerts ? 'bg-[#18181B]' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                        notifications.orderAlerts ? 'translate-x-5' : ''
                      }`}
                    />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-[#0F172A]">Marketing Emails</p>
                    <p className="text-xs text-[#64748B]">Receive promotional content and tips</p>
                  </div>
                  <button
                    onClick={() => setNotifications({ ...notifications, marketingEmails: !notifications.marketingEmails })}
                    className={`relative w-11 h-6 rounded-full transition-colors ${
                      notifications.marketingEmails ? 'bg-[#18181B]' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                        notifications.marketingEmails ? 'translate-x-5' : ''
                      }`}
                    />
                  </button>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-sm font-medium text-[#0F172A]">Weekly Reports</p>
                    <p className="text-xs text-[#64748B]">Get weekly performance summaries</p>
                  </div>
                  <button
                    onClick={() => setNotifications({ ...notifications, weeklyReports: !notifications.weeklyReports })}
                    className={`relative w-11 h-6 rounded-full transition-colors ${
                      notifications.weeklyReports ? 'bg-[#18181B]' : 'bg-gray-300'
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 left-0.5 w-5 h-5 bg-white rounded-full transition-transform ${
                        notifications.weeklyReports ? 'translate-x-5' : ''
                      }`}
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Save Button */}
            <div className="flex justify-end">
              <button className="h-11 px-6 bg-[#18181B] text-white rounded-xl font-medium hover:bg-[#0F172A] transition-colors">
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
}

