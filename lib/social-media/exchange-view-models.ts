import type {
  SocialSwapAddressVM,
  SocialSwapListingVM,
  SocialSwapProposalVM,
  SocialSwapTransactionVM,
} from '@/lib/social/types';

export interface SocialExchangeListingCardVM {
  id: string;
  title: string;
  description: string;
  status: string;
  proposalCount: number;
  wantedCategory: string;
  wantedSubcategory: string;
  wantedValueLabel: string;
  ownerUsername: string;
  ownerDisplayName: string;
  ownerAvatarUrl: string | null;
  createdAt: string | null;
  canManage: boolean;
  raw: SocialSwapListingVM;
}

export interface SocialExchangeProposalCardVM {
  id: string;
  listingId: string;
  status: string;
  message: string;
  proposerUsername: string;
  proposerDisplayName: string;
  cashTopUpLabel: string;
  offeredValueLabel: string;
  createdAt: string | null;
  canAccept: boolean;
  canDecline: boolean;
  canWithdraw: boolean;
  raw: SocialSwapProposalVM;
}

export interface SocialExchangeTimelineEventVM {
  id: string;
  eventType: string;
  actorId: string | null;
  createdAt: string | null;
  payload: Record<string, unknown>;
  label: string;
}

export interface SocialExchangeTransactionDetailVM {
  id: string;
  status: string;
  myRole: 'owner' | 'proposer' | 'participant';
  counterpartUsername: string;
  counterpartDisplayName: string;
  inspectionEndsAt: string | null;
  inspectionCountdownLabel: string | null;
  hasOpenDispute: boolean;
  createdAt: string | null;
  updatedAt: string | null;
  raw: SocialSwapTransactionVM;
}

export interface SocialExchangeAddressVM {
  id: string;
  label: string;
  fullName: string;
  city: string;
  state: string;
  postalCode: string;
  country: string;
  isDefault: boolean;
  phone: string;
  line1: string;
  line2: string;
  raw: SocialSwapAddressVM;
}

function money(value?: number | null): string {
  const numeric = Number(value ?? 0);
  if (!Number.isFinite(numeric)) return '₺0.00';
  return `₺${numeric.toFixed(2)}`;
}

function clean(value: unknown): string {
  return String(value ?? '').trim();
}

function toCountdownLabel(inspectionEndsAt?: string | null): string | null {
  const value = clean(inspectionEndsAt);
  if (!value) return null;
  const end = new Date(value).getTime();
  if (!Number.isFinite(end)) return null;
  const now = Date.now();
  const diffMs = end - now;
  if (diffMs <= 0) return 'Inspection window ended';
  const totalMinutes = Math.floor(diffMs / (1000 * 60));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}d ${hours}h remaining`;
  if (hours > 0) return `${hours}h ${minutes}m remaining`;
  return `${minutes}m remaining`;
}

function timelineEventLabel(eventType: string): string {
  const key = clean(eventType).toLowerCase();
  if (!key) return 'Timeline update';
  const labels: Record<string, string> = {
    swap_proposal_accepted: 'Proposal accepted',
    swap_address_set: 'Shipping address set',
    swap_shipped: 'Item marked shipped',
    swap_delivered_confirmed: 'Delivery confirmed',
    swap_dispute_opened: 'Dispute opened',
    swap_completed: 'Swap completed',
    swap_completed_auto: 'Swap auto-completed',
    swap_cancelled: 'Swap cancelled',
  };
  return labels[key] ?? key.replace(/_/g, ' ');
}

export function toExchangeListingCardVM(
  listing: SocialSwapListingVM,
  viewerUserId?: string | null,
): SocialExchangeListingCardVM {
  const wantedMin = money(listing.wanted_min_value);
  const wantedMax = money(listing.wanted_max_value);
  const wantedRange =
    wantedMin === '₺0.00' && wantedMax === '₺0.00'
      ? 'Any value'
      : `${wantedMin} - ${wantedMax}`;

  return {
    id: listing.id,
    title: clean(listing.title) || 'Swap Listing',
    description: clean(listing.description) || clean(listing.wanted_description) || 'No description',
    status: clean(listing.status) || 'open',
    proposalCount: Math.max(0, Number(listing.proposal_count ?? 0)),
    wantedCategory: clean(listing.wanted_category) || 'Any category',
    wantedSubcategory: clean(listing.wanted_subcategory) || '',
    wantedValueLabel: wantedRange,
    ownerUsername: clean(listing.owner_username) || 'seller',
    ownerDisplayName: clean(listing.owner_display_name) || clean(listing.owner_username) || 'Seller',
    ownerAvatarUrl: clean(listing.owner_avatar_url) || null,
    createdAt: clean(listing.created_at) || null,
    canManage:
      Boolean(listing.can_manage) ||
      (Boolean(viewerUserId) && clean(listing.owner_id) === clean(viewerUserId)),
    raw: listing,
  };
}

export function toExchangeProposalCardVM(
  proposal: SocialSwapProposalVM,
): SocialExchangeProposalCardVM {
  return {
    id: proposal.id,
    listingId: clean(proposal.listing_id),
    status: clean(proposal.status) || 'pending',
    message: clean(proposal.message) || 'No message',
    proposerUsername: clean(proposal.proposer_username) || clean(proposal.proposer_id) || 'user',
    proposerDisplayName:
      clean(proposal.proposer_display_name) || clean(proposal.proposer_username) || 'User',
    cashTopUpLabel: money(proposal.cash_top_up),
    offeredValueLabel: money(proposal.offered_value),
    createdAt: clean(proposal.created_at) || null,
    canAccept: Boolean(proposal.can_accept),
    canDecline: Boolean(proposal.can_decline),
    canWithdraw: Boolean(proposal.can_withdraw),
    raw: proposal,
  };
}

export function toExchangeTimelineEventVM(row: Record<string, unknown>): SocialExchangeTimelineEventVM {
  const id = clean(row.id) || `${clean(row.event_type)}-${clean(row.created_at)}`;
  const eventType = clean(row.event_type);
  return {
    id,
    eventType,
    actorId: clean(row.actor_id) || null,
    createdAt: clean(row.created_at) || null,
    payload:
      row.payload && typeof row.payload === 'object' && !Array.isArray(row.payload)
        ? (row.payload as Record<string, unknown>)
        : {},
    label: timelineEventLabel(eventType),
  };
}

export function toExchangeTransactionDetailVM(
  transaction: SocialSwapTransactionVM,
): SocialExchangeTransactionDetailVM {
  const roleRaw = clean(transaction.my_role).toLowerCase();
  const myRole: 'owner' | 'proposer' | 'participant' =
    roleRaw === 'owner' || roleRaw === 'proposer' ? roleRaw : 'participant';

  const counterpartUsername = clean(transaction.counterpart?.username) || 'partner';
  const counterpartDisplayName =
    clean(transaction.counterpart?.display_name) || counterpartUsername;
  const disputes = Array.isArray(transaction.disputes) ? transaction.disputes : [];
  const hasOpenDispute = disputes.some(
    (dispute) => clean(dispute.status).toLowerCase() === 'open',
  );

  return {
    id: transaction.id,
    status: clean(transaction.status) || 'accepted',
    myRole,
    counterpartUsername,
    counterpartDisplayName,
    inspectionEndsAt: clean(transaction.inspection_ends_at) || null,
    inspectionCountdownLabel: toCountdownLabel(transaction.inspection_ends_at),
    hasOpenDispute,
    createdAt: clean(transaction.created_at) || null,
    updatedAt: clean(transaction.updated_at) || null,
    raw: transaction,
  };
}

export function toExchangeAddressVM(address: SocialSwapAddressVM): SocialExchangeAddressVM {
  return {
    id: address.id,
    label: clean(address.label) || 'Address',
    fullName: clean(address.full_name) || 'Recipient',
    city: clean(address.city),
    state: clean(address.state),
    postalCode: clean(address.postal_code),
    country: clean(address.country) || 'United States',
    isDefault: Boolean(address.is_default),
    phone: clean(address.phone),
    line1: clean(address.address_line1),
    line2: clean(address.address_line2),
    raw: address,
  };
}
