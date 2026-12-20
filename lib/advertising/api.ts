import { tokenStorage } from '@/lib/auth';
import type { CreateCheckoutResponse } from '@/lib/api';
import type { AdScope } from './packages';

const API = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000';

function authHeaders(): Record<string, string> {
  const token = tokenStorage.getAccessToken();
  return token
    ? { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' }
    : { 'Content-Type': 'application/json' };
}

export type AdTargetType = 'brand' | 'product';

export type AdCampaign = {
  id: string;
  scope: AdScope;
  packageId: string;
  packageName?: string;
  method: 'featured' | 'external';
  targetType?: AdTargetType;
  brandId?: string | null;
  brandName?: string | null;
  productId: string | null;
  productName: string | null;
  status: string;
  priceTry: number;
  durationDays: number;
  placements: string[];
  channels: string[];
  startsAt: string | null;
  endsAt: string | null;
  impressions: number;
  clicks: number;
  visits: number;
  customers?: number;
  favourites: number;
  spendUsedTry: number;
  adminNotes?: string | null;
  rejectionReason?: string | null;
  /** Homepage featured strip position (1 = first column). */
  homeSlot?: number | null;
  /** Search / catalog boost position (1 = top of similar results). */
  searchRank?: number | null;
  createdAt: string;
  sellerBrandName?: string | null;
};

export type FeaturedAdProduct = {
  id: string;
  name: string;
  slug: string;
  imageUrl: string | null;
};

export const advertisingApi = {
  createCampaign: async (body: {
    packageId: string;
    scope: AdScope;
    targetType?: AdTargetType;
    productId?: string;
    productName?: string;
    brandId?: string;
    brandName?: string;
  }) => {
    const res = await fetch(`${API}/advertising/campaigns`, {
      method: 'POST',
      headers: authHeaders(),
      body: JSON.stringify(body),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = Array.isArray(data.message) ? data.message.join(' ') : data.message;
      throw new Error(msg || 'Could not create campaign');
    }
    return data as AdCampaign;
  },

  payCampaign: async (id: string) => {
    const res = await fetch(`${API}/advertising/campaigns/${id}/pay`, {
      method: 'POST',
      headers: authHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = Array.isArray(data.message) ? data.message.join(' ') : data.message;
      throw new Error(msg || 'Payment failed');
    }
    // With PayTR live the campaign comes back unpaid plus the iframe to pay it in.
    return data as AdCampaign & { payment?: CreateCheckoutResponse };
  },

  myCampaigns: async () => {
    const res = await fetch(`${API}/advertising/campaigns/me`, { headers: authHeaders() });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = Array.isArray(data.message) ? data.message.join(' ') : data.message;
      throw new Error(msg || 'Failed to load campaigns');
    }
    return (data.campaigns || []) as AdCampaign[];
  },

  activate: async (id: string) => {
    const res = await fetch(`${API}/advertising/campaigns/${id}/activate`, {
      method: 'POST',
      headers: authHeaders(),
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      const msg = Array.isArray(data.message) ? data.message.join(' ') : data.message;
      throw new Error(msg || 'Could not activate');
    }
    return data as AdCampaign;
  },

  featuredProducts: async (limit = 16, scope: AdScope = 'wholesale') => {
    const res = await fetch(
      `${API}/advertising/featured-products?limit=${limit}&scope=${scope}`,
    );
    const data = await res.json().catch(() => ({}));
    if (!res.ok) return [] as FeaturedAdProduct[];
    return (data.products || []) as FeaturedAdProduct[];
  },
};
