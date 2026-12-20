'use client';

import { useEffect, useState } from 'react';
import { tokenStorage } from '@/lib/auth';
import {
  subMerchantApi,
  type OnboardSubMerchantRequest,
  type SubMerchantBrandScope,
  type SubMerchantRecord,
  type SubMerchantType,
} from '@/lib/api';

interface PaymentSettingsFormProps {
  /** 'wholesale_brand' | 'retail_brand' | 'social_user' */
  brandScope: SubMerchantBrandScope;
  /** Required for wholesale/retail brand scopes. */
  brandId?: string;
  /** Theme accent (purple for retail, blue for wholesale, etc.). */
  accent?: 'purple' | 'blue' | 'emerald';
}

const STATUS_BADGE: Record<string, { label: string; cls: string }> = {
  draft: { label: 'Draft — not submitted', cls: 'bg-gray-100 text-gray-700' },
  submitted: { label: 'Submitted', cls: 'bg-blue-50 text-blue-700' },
  active: { label: 'Active — receiving payouts', cls: 'bg-green-50 text-green-700' },
  rejected: { label: 'Rejected by PayTR', cls: 'bg-red-50 text-red-700' },
  suspended: { label: 'Suspended', cls: 'bg-amber-50 text-amber-700' },
};

const ACCENTS = {
  purple: { ring: 'focus:ring-[var(--gp-acc,#7A2E4A)]', btn: 'bg-[#18181B] hover:bg-black' },
  blue: { ring: 'focus:ring-blue-600', btn: 'bg-blue-600 hover:bg-blue-700' },
  emerald: { ring: 'focus:ring-emerald-600', btn: 'bg-emerald-600 hover:bg-emerald-700' },
};

const EMPTY: OnboardSubMerchantRequest = {
  brandScope: 'retail_brand',
  subMerchantType: 'LIMITED_OR_JOINT_STOCK_COMPANY',
  iban: '',
  contactName: '',
  contactSurname: '',
  email: '',
  gsmNumber: '',
  address: '',
  legalCompanyTitle: '',
  taxOffice: '',
  taxNumber: '',
  identityNumber: '',
};

export default function PaymentSettingsForm({
  brandScope,
  brandId,
  accent = 'purple',
}: PaymentSettingsFormProps) {
  const theme = ACCENTS[accent];
  const isSocial = brandScope === 'social_user';

  const [form, setForm] = useState<OnboardSubMerchantRequest>({
    ...EMPTY,
    brandScope,
    brandId,
    subMerchantType: isSocial ? 'PERSONAL' : 'LIMITED_OR_JOINT_STOCK_COMPANY',
  });
  const [record, setRecord] = useState<SubMerchantRecord | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  useEffect(() => {
    const load = async () => {
      try {
        const token = tokenStorage.getAccessToken();
        if (!token) return;
        const mine = await subMerchantApi.getMine(token);
        const match =
          mine.find((m) => m.brand_scope === brandScope && (!brandId || m.brand_id === brandId)) ||
          mine.find((m) => m.brand_scope === brandScope) ||
          null;
        if (match) {
          setRecord(match);
          setForm((f) => ({
            ...f,
            subMerchantType: match.sub_merchant_type,
            iban: match.iban || '',
            contactName: match.contact_name || '',
            contactSurname: match.contact_surname || '',
            email: match.email || '',
            gsmNumber: match.gsm_number || '',
            legalCompanyTitle: match.legal_company_title || '',
            taxNumber: match.tax_number || '',
          }));
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load payment settings');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [brandScope, brandId]);

  const set = <K extends keyof OnboardSubMerchantRequest>(
    key: K,
    value: OnboardSubMerchantRequest[K],
  ) => setForm((f) => ({ ...f, [key]: value }));

  const isCompany = form.subMerchantType !== 'PERSONAL';

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    // Light client-side validation mirroring the backend rules.
    if (!/^TR\d{24}$/.test(form.iban.replace(/\s/g, ''))) {
      setError('IBAN must be a valid Turkish IBAN (TR + 24 digits).');
      return;
    }
    if (form.subMerchantType === 'PERSONAL' && !/^\d{11}$/.test(form.identityNumber || '')) {
      setError('TC Identity Number must be 11 digits for individual sellers.');
      return;
    }
    if (isCompany && (!form.legalCompanyTitle || !form.taxOffice || !form.taxNumber)) {
      setError('Company title, tax office and tax number are required for companies.');
      return;
    }

    try {
      setSaving(true);
      const token = tokenStorage.getAccessToken();
      if (!token) {
        setError('You are not signed in.');
        return;
      }
      const payload: OnboardSubMerchantRequest = {
        ...form,
        brandScope,
        brandId: isSocial ? undefined : brandId,
        iban: form.iban.replace(/\s/g, ''),
      };
      const res = await subMerchantApi.upsertMine(payload, token);
      setSuccess('Payment details saved. They will be submitted to PayTR once approved by an admin.');
      setRecord((r) => (r ? { ...r, status: res.status } : r));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save payment details');
    } finally {
      setSaving(false);
    }
  };

  const handleRetry = async () => {
    setError('');
    setSuccess('');
    try {
      setSaving(true);
      const token = tokenStorage.getAccessToken();
      if (!token) return;
      const res = await subMerchantApi.submitMine(token);
      setSuccess(
        res.status === 'active'
          ? 'Sub-merchant is now active — you can receive payouts.'
          : `Submission returned status: ${res.status}.`,
      );
      setRecord((r) => (r ? { ...r, status: res.status } : r));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Submission to PayTR failed');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <p className="text-sm text-gray-500">Loading payment settings…</p>
      </div>
    );
  }

  const inputCls = `w-full px-4 py-2.5 border border-gray-300 rounded-lg text-sm text-gray-900 focus:outline-none focus:ring-2 ${theme.ring} focus:border-transparent`;
  const badge = record ? STATUS_BADGE[record.status] : null;

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Status banner */}
      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between flex-wrap gap-3">
          <div>
            <h3 className="text-lg font-semibold text-gray-900">Payout Account</h3>
            <p className="text-sm text-gray-600 mt-1">
              Bank and identity details PayTR needs to send you your earnings.
            </p>
          </div>
          {badge && (
            <span className={`px-3 py-1 rounded-full text-xs font-medium ${badge.cls}`}>
              {badge.label}
            </span>
          )}
        </div>
        {record?.status === 'rejected' && (
          <div className="mt-4 flex items-center justify-between gap-3 bg-red-50 border border-red-200 rounded-lg p-3">
            <p className="text-sm text-red-800">
              PayTR rejected your details. Fix them below, save, then retry.
            </p>
            <button
              type="button"
              onClick={handleRetry}
              disabled={saving}
              className="px-3 py-1.5 text-xs font-medium rounded-lg border border-red-300 text-red-700 hover:bg-red-100 disabled:opacity-50"
            >
              Retry submission
            </button>
          </div>
        )}
      </div>

      {error && (
        <div className="p-4 bg-red-50 border border-red-200 rounded-xl">
          <p className="text-sm text-red-800">{error}</p>
        </div>
      )}
      {success && (
        <div className="p-4 bg-green-50 border border-green-200 rounded-xl">
          <p className="text-sm text-green-800">{success}</p>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-6 space-y-4">
        {/* Seller type */}
        {!isSocial && (
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">Seller Type</label>
            <select
              value={form.subMerchantType}
              onChange={(e) => set('subMerchantType', e.target.value as SubMerchantType)}
              className={inputCls}
            >
              <option value="LIMITED_OR_JOINT_STOCK_COMPANY">Limited / Joint-Stock Company</option>
              <option value="PRIVATE_COMPANY">Private Company (Sole Proprietor)</option>
              <option value="PERSONAL">Individual</option>
            </select>
          </div>
        )}

        {/* Company fields */}
        {isCompany && (
          <>
            <div>
              <label className="block text-sm font-medium text-gray-900 mb-2">
                Legal Company Title <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={form.legalCompanyTitle || ''}
                onChange={(e) => set('legalCompanyTitle', e.target.value)}
                className={inputCls}
                placeholder="ACME Tekstil San. ve Tic. Ltd. Şti."
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Tax Office <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.taxOffice || ''}
                  onChange={(e) => set('taxOffice', e.target.value)}
                  className={inputCls}
                  placeholder="Fatih"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-900 mb-2">
                  Tax Number <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  value={form.taxNumber || ''}
                  onChange={(e) => set('taxNumber', e.target.value)}
                  className={inputCls}
                  placeholder="1234567890"
                />
              </div>
            </div>
          </>
        )}

        {/* Individual identity */}
        {form.subMerchantType === 'PERSONAL' && (
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              TC Identity Number <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              inputMode="numeric"
              maxLength={11}
              value={form.identityNumber || ''}
              onChange={(e) => set('identityNumber', e.target.value.replace(/\D/g, ''))}
              className={inputCls}
              placeholder="11-digit TC kimlik"
            />
            <p className="mt-1 text-xs text-gray-500">
              Required by PayTR to verify individual sellers. Stored securely.
            </p>
          </div>
        )}

        {/* IBAN */}
        <div>
          <label className="block text-sm font-medium text-gray-900 mb-2">
            IBAN <span className="text-red-500">*</span>
          </label>
          <input
            type="text"
            value={form.iban}
            onChange={(e) => set('iban', e.target.value.toUpperCase())}
            className={inputCls}
            placeholder="TR00 0000 0000 0000 0000 0000 00"
          />
        </div>

        {/* Contact */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              Contact Name <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.contactName}
              onChange={(e) => set('contactName', e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              Contact Surname <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={form.contactSurname}
              onChange={(e) => set('contactSurname', e.target.value)}
              className={inputCls}
            />
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">
              Email <span className="text-red-500">*</span>
            </label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => set('email', e.target.value)}
              className={inputCls}
            />
          </div>
          <div>
            <label className="block text-sm font-medium text-gray-900 mb-2">Phone (GSM)</label>
            <input
              type="tel"
              value={form.gsmNumber || ''}
              onChange={(e) => set('gsmNumber', e.target.value)}
              className={inputCls}
              placeholder="+90 5xx xxx xx xx"
            />
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-900 mb-2">
            Address <span className="text-red-500">*</span>
          </label>
          <textarea
            value={form.address}
            onChange={(e) => set('address', e.target.value)}
            rows={3}
            className={`${inputCls} resize-none`}
            placeholder="Registered business / billing address"
          />
        </div>
      </div>

      <div className="flex items-center justify-end">
        <button
          type="submit"
          disabled={saving}
          className={`px-6 py-2.5 ${theme.btn} text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50`}
        >
          {saving ? 'Saving…' : 'Save Payout Details'}
        </button>
      </div>
    </form>
  );
}
