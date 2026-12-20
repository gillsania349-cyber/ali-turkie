import http from "node:http";
import { URL } from "node:url";

const args = process.argv.slice(2);
const portArgIndex = args.findIndex((arg) => arg === "--port");
const port =
  portArgIndex >= 0 && args[portArgIndex + 1]
    ? Number(args[portArgIndex + 1])
    : 4505;

const nowIso = () => new Date().toISOString();

const ownerProduct = {
  id: "product-owner-1",
  slug: "owner-jacket",
  user_id: "user-1",
  username: "owner",
  display_name: "Owner User",
  title: "Vintage Jacket",
  description: "Owner listed exchange item",
  category: "Apparel",
  brand: "Retro",
  condition: "good",
  listing_type: "closet",
  status: "active",
  available_quantity: 2,
  price: 120,
  currency: "USD",
  is_exchangeable: true,
  likes_count: 6,
  comment_count: 1,
  views_count: 22,
  social_product_media: [
    {
      id: "media-owner-1",
      media_url: "https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?w=800",
      is_primary: true,
      sort_order: 1,
      created_at: "2026-01-01T00:00:00.000Z",
    },
  ],
};

const proposerProduct = {
  id: "product-proposer-1",
  slug: "proposer-boots",
  user_id: "user-2",
  username: "trader",
  display_name: "Trader User",
  title: "Leather Boots",
  description: "Proposal offered item",
  category: "Footwear",
  brand: "Trail",
  condition: "like-new",
  listing_type: "closet",
  status: "active",
  available_quantity: 1,
  price: 95,
  currency: "USD",
  is_exchangeable: true,
  likes_count: 2,
  comment_count: 0,
  views_count: 14,
  social_product_media: [
    {
      id: "media-proposer-1",
      media_url: "https://images.unsplash.com/photo-1542291026-7eec264c27ff?w=800",
      is_primary: true,
      sort_order: 1,
      created_at: "2026-01-01T00:00:00.000Z",
    },
  ],
};

function createInitialState() {
  return {
    listing: {
      id: "listing-1",
      owner_id: "user-1",
      offered_product_id: ownerProduct.id,
      offered_quantity: 1,
      title: "Swap my jacket",
      description: "Looking to exchange for boots.",
      wanted_category: "Footwear",
      wanted_subcategory: "Boots",
      wanted_description: "Any neutral color.",
      wanted_min_value: 80,
      wanted_max_value: 140,
      status: "open",
      owner_username: "owner",
      owner_display_name: "Owner User",
      owner_avatar_url: "https://randomuser.me/api/portraits/men/40.jpg",
      proposal_count: 1,
      can_manage: true,
      created_at: nowIso(),
      updated_at: nowIso(),
      social_products: ownerProduct,
      offered_product_preview: {
        product_id: ownerProduct.id,
        title: ownerProduct.title,
        primary_image_url: ownerProduct.social_product_media[0].media_url,
        price: ownerProduct.price,
        offered_quantity: 1,
        available_quantity: ownerProduct.available_quantity,
        condition: ownerProduct.condition,
        owner_id: ownerProduct.user_id,
      },
    },
    proposals: [
      {
        id: "proposal-1",
        listing_id: "listing-1",
        proposer_id: "user-2",
        proposer_username: "trader",
        proposer_display_name: "Trader User",
        offered_product_id: proposerProduct.id,
        offered_quantity: 1,
        offered_value: 95,
        cash_top_up: 5,
        message: "I can swap with my boots + $5 top-up.",
        status: "pending",
        can_accept: true,
        can_decline: true,
        can_withdraw: false,
        created_at: nowIso(),
        updated_at: nowIso(),
        offered_product: proposerProduct,
        offered_product_preview: {
          product_id: proposerProduct.id,
          title: proposerProduct.title,
          primary_image_url: proposerProduct.social_product_media[0].media_url,
          price: proposerProduct.price,
          offered_quantity: 1,
          available_quantity: proposerProduct.available_quantity,
          condition: proposerProduct.condition,
          owner_id: proposerProduct.user_id,
        },
        listing: null,
      },
    ],
    transactions: [],
    addresses: [
      {
        id: "addr-1",
        user_id: "user-1",
        label: "Home",
        full_name: "Owner User",
        phone: "+1 555 0101",
        address_line1: "12 Market Street",
        address_line2: "",
        city: "Karachi",
        state: "Sindh",
        postal_code: "74000",
        country: "United States",
        is_default: true,
        is_active: true,
        created_at: nowIso(),
        updated_at: nowIso(),
      },
    ],
    timeline: [],
    analytics: [],
    savedSearches: [],
    disputes: [],
    disputeMessages: [],
    disputeEvidence: [],
  };
}

let state = createInitialState();

function replyJson(res, statusCode, payload) {
  const body = JSON.stringify(payload);
  res.writeHead(statusCode, {
    "Content-Type": "application/json",
    "Content-Length": Buffer.byteLength(body),
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Headers":
      "Content-Type, Authorization, x-social-correlation-id",
    "Access-Control-Allow-Methods": "GET,POST,PATCH,DELETE,OPTIONS",
  });
  res.end(body);
}

function notFound(res) {
  replyJson(res, 404, { message: "Not found" });
}

function parseBody(req) {
  return new Promise((resolve) => {
    let raw = "";
    req.on("data", (chunk) => {
      raw += chunk;
    });
    req.on("end", () => {
      if (!raw.trim()) {
        resolve({});
        return;
      }
      try {
        resolve(JSON.parse(raw));
      } catch {
        resolve({});
      }
    });
  });
}

function listingWithDynamicProposalCount() {
  return {
    ...state.listing,
    proposal_count: state.proposals.length,
    updated_at: nowIso(),
  };
}

function managerFeed() {
  return {
    listings: [listingWithDynamicProposalCount()],
    proposals: state.proposals.map((proposal) => ({
      ...proposal,
      listing: listingWithDynamicProposalCount(),
    })),
    transactions: state.transactions,
    viewerUserId: "user-1",
    counts: {
      listings: 1,
      proposals: state.proposals.length,
      transactions: state.transactions.length,
    },
  };
}

function listingResponse() {
  return {
    listing: listingWithDynamicProposalCount(),
    proposals: state.proposals.map((proposal) => ({
      ...proposal,
      listing: listingWithDynamicProposalCount(),
    })),
    transaction: state.transactions[0] ?? null,
    timeline: state.timeline,
    viewerScope: {
      isOwner: true,
      isAuthenticated: true,
      viewerUserId: "user-1",
    },
  };
}

function ensureTransactionFromProposal(proposal) {
  if (state.transactions.length > 0) return state.transactions[0];
  const created = {
    id: "transaction-1",
    listing_id: state.listing.id,
    accepted_proposal_id: proposal.id,
    owner_id: "user-1",
    proposer_id: "user-2",
    status: "accepted",
    my_role: "owner",
    my_item: ownerProduct,
    their_item: proposerProduct,
    counterpart: {
      user_id: "user-2",
      username: "trader",
      display_name: "Trader User",
      avatar_url: "https://randomuser.me/api/portraits/women/41.jpg",
    },
    disputes: [],
    timeline: [],
    created_at: nowIso(),
    updated_at: nowIso(),
  };
  state.transactions = [created];
  return created;
}

function toSearchGroups({ q = "", scope = "all" }) {
  const query = String(q || "")
    .trim()
    .toLowerCase();
  const normalizedScope = String(scope || "all").toLowerCase();
  const include = (key) => normalizedScope === "all" || normalizedScope === key;

  const userItems = [
    {
      user_id: "user-1",
      username: "owner",
      display_name: "Owner User",
      avatar_url: "https://randomuser.me/api/portraits/men/40.jpg",
    },
    {
      user_id: "user-2",
      username: "trader",
      display_name: "Trader User",
      avatar_url: "https://randomuser.me/api/portraits/women/41.jpg",
    },
  ].filter((entry) =>
    !query
      ? true
      : `${entry.username} ${entry.display_name}`.toLowerCase().includes(query),
  );

  const postItems = [
    {
      id: "post-1",
      title: "Vintage style post",
      caption: "Vintage jacket fit check",
      created_at: nowIso(),
    },
  ].filter((entry) =>
    !query ? true : `${entry.title} ${entry.caption}`.toLowerCase().includes(query),
  );

  const reelItems = [
    {
      id: "reel-1",
      title: "Boots styling reel",
      caption: "Daily outfit reel",
      created_at: nowIso(),
    },
  ].filter((entry) =>
    !query ? true : `${entry.title} ${entry.caption}`.toLowerCase().includes(query),
  );

  const productItems = [ownerProduct, proposerProduct].filter((entry) =>
    !query
      ? true
      : `${entry.title} ${entry.description} ${entry.brand}`.toLowerCase().includes(query),
  );

  const exchangeItems = [listingWithDynamicProposalCount()].filter((entry) =>
    !query ? true : `${entry.title} ${entry.description}`.toLowerCase().includes(query),
  );

  const groups = [];
  if (include("users")) groups.push({ key: "users", status: userItems.length ? "ok" : "empty", items: userItems, nextCursor: null });
  if (include("posts")) groups.push({ key: "posts", status: postItems.length ? "ok" : "empty", items: postItems, nextCursor: null });
  if (include("reels")) groups.push({ key: "reels", status: reelItems.length ? "ok" : "empty", items: reelItems, nextCursor: null });
  if (include("shop")) groups.push({ key: "shop", status: productItems.length ? "ok" : "empty", items: productItems, nextCursor: null });
  if (include("closet")) groups.push({ key: "closet", status: productItems.length ? "ok" : "empty", items: productItems, nextCursor: null });
  if (include("products")) groups.push({ key: "products", status: productItems.length ? "ok" : "empty", items: productItems, nextCursor: null });
  if (include("exchange")) groups.push({ key: "exchange", status: exchangeItems.length ? "ok" : "empty", items: exchangeItems, nextCursor: null });

  return {
    query,
    scope: normalizedScope,
    groups,
    nextCursor: null,
    status: groups.some((group) => group.items.length > 0) ? "ok" : "empty",
    retryable: false,
  };
}

const server = http.createServer(async (req, res) => {
  if (!req.url || !req.method) {
    notFound(res);
    return;
  }

  if (req.method === "OPTIONS") {
    replyJson(res, 200, { ok: true });
    return;
  }

  const url = new URL(req.url, `http://127.0.0.1:${port}`);
  const { pathname } = url;

  if (pathname === "/__test/reset" && req.method === "POST") {
    state = createInitialState();
    replyJson(res, 200, { ok: true });
    return;
  }

  const forceFailure =
    url.searchParams.get("q") === "__fail__" ||
    pathname.includes("__fail__");

  if (forceFailure && pathname.startsWith("/social/")) {
    replyJson(res, 500, { message: "Forced failure for resilience testing." });
    return;
  }

  if (pathname === "/social/feed" && req.method === "GET") {
    replyJson(res, 200, {
      mode: "all",
      posts: [],
      reels: [],
      closet: [ownerProduct],
      ranked: [{ content_type: "product", content_id: ownerProduct.id }],
      nextCursor: null,
    });
    return;
  }

  if (pathname === "/social/explore/feed" && req.method === "GET") {
    replyJson(res, 200, {
      tab: url.searchParams.get("tab") ?? "all",
      items: [],
      nextCursor: null,
    });
    return;
  }

  if (pathname === "/social/feature-flags" && req.method === "GET") {
    const now = nowIso();
    replyJson(res, 200, {
      flags: {
        social_exchange_managed_flow: {
          key: "social_exchange_managed_flow",
          enabled: true,
          source: "service",
          updatedAt: now,
        },
        social_reels_enhanced_overlay: {
          key: "social_reels_enhanced_overlay",
          enabled: true,
          source: "service",
          updatedAt: now,
        },
        social_messages_rich_share: {
          key: "social_messages_rich_share",
          enabled: true,
          source: "service",
          updatedAt: now,
        },
        social_observability_tracking: {
          key: "social_observability_tracking",
          enabled: true,
          source: "service",
          updatedAt: now,
        },
      },
    });
    return;
  }

  if (pathname === "/social/analytics/events" && req.method === "POST") {
    const body = await parseBody(req);
    const events = Array.isArray(body.events) ? body.events : [];
    state.analytics.push(...events);
    replyJson(res, 200, { accepted: events.length, dropped: 0 });
    return;
  }

  if (pathname === "/social/users/search" && req.method === "GET") {
    replyJson(res, 200, { items: [], nextCursor: null });
    return;
  }

  if (pathname === "/social/search/global" && req.method === "GET") {
    const q = url.searchParams.get("q") ?? "";
    const scope = url.searchParams.get("scope") ?? "all";
    replyJson(res, 200, toSearchGroups({ q, scope }));
    return;
  }

  if (pathname === "/social/search/saved" && req.method === "GET") {
    replyJson(res, 200, state.savedSearches);
    return;
  }

  if (pathname === "/social/search/saved" && req.method === "POST") {
    const body = await parseBody(req);
    const query = String(body.query || "").trim();
    if (!query) {
      replyJson(res, 400, { message: "query is required" });
      return;
    }
    const scope = String(body.scope || "all").trim().toLowerCase();
    const existing = state.savedSearches.find(
      (entry) => entry.query.toLowerCase() === query.toLowerCase() && entry.scope === scope,
    );
    if (existing) {
      existing.last_used_at = nowIso();
      existing.updated_at = nowIso();
      replyJson(res, 200, existing);
      return;
    }
    const created = {
      id: `saved-${Date.now()}`,
      user_id: "user-1",
      query,
      scope,
      filters: body.filters ?? null,
      created_at: nowIso(),
      updated_at: nowIso(),
      last_used_at: nowIso(),
    };
    state.savedSearches.unshift(created);
    replyJson(res, 200, created);
    return;
  }

  const deleteSavedSearchMatch = pathname.match(/^\/social\/search\/saved\/([^/]+)$/);
  if (deleteSavedSearchMatch && req.method === "DELETE") {
    const before = state.savedSearches.length;
    state.savedSearches = state.savedSearches.filter(
      (entry) => entry.id !== deleteSavedSearchMatch[1],
    );
    if (state.savedSearches.length === before) {
      notFound(res);
      return;
    }
    replyJson(res, 200, { success: true, id: deleteSavedSearchMatch[1] });
    return;
  }

  if (pathname === "/social/reels" && req.method === "GET") {
    replyJson(res, 200, { reels: [], nextCursor: null });
    return;
  }

  if (pathname === "/social/shop/search" && req.method === "GET") {
    replyJson(res, 200, { results: [ownerProduct], nextCursor: null });
    return;
  }

  if (pathname === "/social/closet/search" && req.method === "GET") {
    replyJson(res, 200, { results: [ownerProduct], nextCursor: null });
    return;
  }

  if (pathname === "/social/taxonomy" && req.method === "GET") {
    replyJson(res, 200, []);
    return;
  }

  if (pathname === "/social/profiles/me" && req.method === "GET") {
    replyJson(res, 200, {
      profile: {
        user_id: "user-1",
        username: "owner",
        display_name: "Owner User",
        avatar_url: "https://randomuser.me/api/portraits/men/40.jpg",
        followers_count: 10,
        following_count: 8,
        counts: {
          posts: 0,
          reels: 0,
          products: 1,
          followers: 10,
          following: 8,
        },
        viewerRelationship: {
          isSelf: true,
          isFollowing: false,
          isFollowedBy: false,
        },
      },
      posts: [],
      products: [ownerProduct],
      reels: [],
    });
    return;
  }

  if (pathname.startsWith("/social/profiles/") && req.method === "GET") {
    const username = pathname.replace("/social/profiles/", "");
    if (!username || username === "me") {
      notFound(res);
      return;
    }
    replyJson(res, 200, {
      profile: {
        user_id: "user-3",
        username,
        display_name: "Profile User",
        avatar_url: "https://randomuser.me/api/portraits/men/20.jpg",
        followers_count: 5,
        following_count: 3,
        counts: {
          posts: 0,
          reels: 0,
          products: 0,
          followers: 5,
          following: 3,
        },
        viewerRelationship: {
          isSelf: false,
          isFollowing: false,
          isFollowedBy: false,
        },
      },
      posts: [],
      products: [],
      reels: [],
    });
    return;
  }

  if (pathname.startsWith("/social/products/") && req.method === "GET") {
    replyJson(res, 200, {
      product: ownerProduct,
      similarProducts: [proposerProduct],
    });
    return;
  }

  if (pathname === "/social/products/my" && req.method === "GET") {
    replyJson(res, 200, [ownerProduct, proposerProduct]);
    return;
  }

  if (pathname === "/social/messages/threads" && req.method === "GET") {
    replyJson(res, 200, []);
    return;
  }

  if (pathname === "/social/notifications" && req.method === "GET") {
    replyJson(res, 200, []);
    return;
  }

  if (pathname === "/social/exchange" && req.method === "GET") {
    replyJson(res, 200, [listingWithDynamicProposalCount()]);
    return;
  }

  if (pathname === "/social/exchange" && req.method === "POST") {
    const body = await parseBody(req);
    state.listing = {
      ...state.listing,
      id: "listing-created",
      title: String(body.title || "Created listing"),
      offered_product_id: String(body.offeredProductId || ownerProduct.id),
      offered_quantity: Number(body.offeredQuantity || 1),
      status: "open",
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    state.proposals = [];
    state.transactions = [];
    state.timeline = [];
    replyJson(res, 200, listingWithDynamicProposalCount());
    return;
  }

  if (pathname === "/social/exchange/my" && req.method === "GET") {
    replyJson(res, 200, managerFeed());
    return;
  }

  if (pathname === "/social/exchange/addresses" && req.method === "GET") {
    replyJson(res, 200, state.addresses);
    return;
  }

  if (pathname === "/social/exchange/addresses" && req.method === "POST") {
    const body = await parseBody(req);
    const created = {
      id: `addr-${state.addresses.length + 1}`,
      user_id: "user-1",
      label: String(body.label || "Address"),
      full_name: String(body.fullName || "Owner User"),
      phone: String(body.phone || ""),
      address_line1: String(body.addressLine1 || ""),
      address_line2: String(body.addressLine2 || ""),
      city: String(body.city || ""),
      state: String(body.state || ""),
      postal_code: String(body.postalCode || ""),
      country: String(body.country || "United States"),
      is_default: false,
      is_active: true,
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    state.addresses.push(created);
    replyJson(res, 200, created);
    return;
  }

  if (pathname === "/social/exchange/disputes" && req.method === "GET") {
    const statusFilter = String(url.searchParams.get("status") || "")
      .trim()
      .toLowerCase();
    const items = (state.disputes ?? []).filter((entry) =>
      statusFilter && statusFilter !== "all"
        ? String(entry.status || "").toLowerCase() === statusFilter
        : true,
    );
    replyJson(res, 200, {
      items: items.map((entry) => ({
        ...entry,
        transaction: state.transactions.find((transaction) => transaction.id === entry.transaction_id) || null,
        listing: listingWithDynamicProposalCount(),
        viewer_role: "support",
        queue_state: {
          priority: entry.priority ?? "normal",
          sla_due_at: entry.sla_due_at ?? null,
          is_overdue:
            Boolean(entry.sla_due_at) &&
            new Date(String(entry.sla_due_at)).getTime() < Date.now(),
        },
      })),
      nextCursor: null,
    });
    return;
  }

  const disputeDetailMatch = pathname.match(/^\/social\/exchange\/disputes\/([^/]+)$/);
  if (disputeDetailMatch && req.method === "GET") {
    const dispute = state.disputes.find((entry) => entry.id === disputeDetailMatch[1]);
    if (!dispute) {
      notFound(res);
      return;
    }
    const transaction =
      state.transactions.find((entry) => entry.id === dispute.transaction_id) ?? null;
    replyJson(res, 200, {
      dispute,
      transaction,
      listing: listingWithDynamicProposalCount(),
      messages: (state.disputeMessages ?? []).filter(
        (entry) => entry.dispute_id === dispute.id,
      ),
      evidence: (state.disputeEvidence ?? []).filter(
        (entry) => entry.dispute_id === dispute.id,
      ),
      timeline: state.timeline,
      viewerRole: "support",
      isSupportView: true,
    });
    return;
  }

  const disputeMessageMatch = pathname.match(
    /^\/social\/exchange\/disputes\/([^/]+)\/messages$/,
  );
  if (disputeMessageMatch && req.method === "POST") {
    const dispute = state.disputes.find((entry) => entry.id === disputeMessageMatch[1]);
    if (!dispute) {
      notFound(res);
      return;
    }
    const body = await parseBody(req);
    const message = {
      id: `dispute-message-${Date.now()}`,
      dispute_id: dispute.id,
      transaction_id: dispute.transaction_id,
      sender_id: "support-user-1",
      body: String(body.body || ""),
      message_type: "comment",
      is_internal: Boolean(body.isInternal),
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    state.disputeMessages.push(message);
    dispute.last_activity_at = nowIso();
    dispute.updated_at = nowIso();
    replyJson(res, 200, {
      dispute,
      transaction:
        state.transactions.find((entry) => entry.id === dispute.transaction_id) ?? null,
      listing: listingWithDynamicProposalCount(),
      messages: state.disputeMessages.filter((entry) => entry.dispute_id === dispute.id),
      evidence: state.disputeEvidence.filter((entry) => entry.dispute_id === dispute.id),
      timeline: state.timeline,
      viewerRole: "support",
      isSupportView: true,
    });
    return;
  }

  const disputeEvidenceMatch = pathname.match(
    /^\/social\/exchange\/disputes\/([^/]+)\/evidence$/,
  );
  if (disputeEvidenceMatch && req.method === "POST") {
    const dispute = state.disputes.find((entry) => entry.id === disputeEvidenceMatch[1]);
    if (!dispute) {
      notFound(res);
      return;
    }
    const body = await parseBody(req);
    const evidence = {
      id: `dispute-evidence-${Date.now()}`,
      dispute_id: dispute.id,
      transaction_id: dispute.transaction_id,
      uploaded_by: "support-user-1",
      file_url: String(body.fileUrl || body.file_url || ""),
      file_type: String(body.fileType || body.file_type || ""),
      note: String(body.note || ""),
      is_internal: Boolean(body.isInternal),
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    state.disputeEvidence.push(evidence);
    dispute.last_activity_at = nowIso();
    dispute.updated_at = nowIso();
    replyJson(res, 200, {
      dispute,
      transaction:
        state.transactions.find((entry) => entry.id === dispute.transaction_id) ?? null,
      listing: listingWithDynamicProposalCount(),
      messages: state.disputeMessages.filter((entry) => entry.dispute_id === dispute.id),
      evidence: state.disputeEvidence.filter((entry) => entry.dispute_id === dispute.id),
      timeline: state.timeline,
      viewerRole: "support",
      isSupportView: true,
    });
    return;
  }

  const disputeUpdateMatch = pathname.match(/^\/social\/exchange\/disputes\/([^/]+)$/);
  if (disputeUpdateMatch && req.method === "PATCH") {
    const dispute = state.disputes.find((entry) => entry.id === disputeUpdateMatch[1]);
    if (!dispute) {
      notFound(res);
      return;
    }
    const body = await parseBody(req);
    const action = String(body.action || "").toLowerCase();
    if (action === "resolve") {
      dispute.status = "resolved";
      dispute.resolution_notes = String(body.resolutionNotes || body.resolution_notes || "");
      dispute.resolved_by = "support-user-1";
      dispute.resolved_at = nowIso();
    }
    if (action === "escalate") {
      dispute.status = "escalated";
      dispute.escalated_at = nowIso();
    }
    if (action === "reopen") {
      dispute.status = "open";
      dispute.resolved_by = null;
      dispute.resolved_at = null;
    }
    if (body.priority) {
      dispute.priority = String(body.priority);
    }
    dispute.updated_at = nowIso();
    replyJson(res, 200, {
      dispute,
      transaction:
        state.transactions.find((entry) => entry.id === dispute.transaction_id) ?? null,
      listing: listingWithDynamicProposalCount(),
      messages: state.disputeMessages.filter((entry) => entry.dispute_id === dispute.id),
      evidence: state.disputeEvidence.filter((entry) => entry.dispute_id === dispute.id),
      timeline: state.timeline,
      viewerRole: "support",
      isSupportView: true,
    });
    return;
  }

  const exchangeListingMatch = pathname.match(/^\/social\/exchange\/([^/]+)$/);
  if (exchangeListingMatch && req.method === "GET") {
    if (exchangeListingMatch[1] !== state.listing.id && exchangeListingMatch[1] !== "listing-1") {
      notFound(res);
      return;
    }
    replyJson(res, 200, listingResponse());
    return;
  }

  if (exchangeListingMatch && req.method === "PATCH") {
    const body = await parseBody(req);
    const action = String(body.action || "").toLowerCase();
    if (action === "close") state.listing.status = "closed";
    if (action === "cancel") state.listing.status = "cancelled";
    if (action === "reopen") state.listing.status = "open";
    state.listing.updated_at = nowIso();
    replyJson(res, 200, listingWithDynamicProposalCount());
    return;
  }

  const proposalCreateMatch = pathname.match(
    /^\/social\/exchange\/([^/]+)\/proposals$/,
  );
  if (proposalCreateMatch && req.method === "POST") {
    const body = await parseBody(req);
    const created = {
      id: `proposal-${state.proposals.length + 1}`,
      listing_id: state.listing.id,
      proposer_id: "user-2",
      proposer_username: "trader",
      proposer_display_name: "Trader User",
      offered_product_id: String(body.offeredProductId || proposerProduct.id),
      offered_quantity: Number(body.offeredQuantity || 1),
      offered_value: Number(body.offeredValue || proposerProduct.price),
      cash_top_up: Number(body.cashTopUp || 0),
      message: String(body.message || "New proposal"),
      status: "pending",
      can_accept: true,
      can_decline: true,
      can_withdraw: false,
      created_at: nowIso(),
      updated_at: nowIso(),
      offered_product: proposerProduct,
      offered_product_preview: {
        product_id: proposerProduct.id,
        title: proposerProduct.title,
        primary_image_url: proposerProduct.social_product_media[0].media_url,
        price: proposerProduct.price,
        offered_quantity: Number(body.offeredQuantity || 1),
        available_quantity: proposerProduct.available_quantity,
        condition: proposerProduct.condition,
        owner_id: proposerProduct.user_id,
      },
      listing: listingWithDynamicProposalCount(),
    };
    state.proposals.push(created);
    state.listing.proposal_count = state.proposals.length;
    replyJson(res, 200, created);
    return;
  }

  const proposalActionMatch = pathname.match(
    /^\/social\/exchange\/proposals\/([^/]+)$/,
  );
  if (proposalActionMatch && req.method === "PATCH") {
    const proposal = state.proposals.find((item) => item.id === proposalActionMatch[1]);
    if (!proposal) {
      notFound(res);
      return;
    }
    const body = await parseBody(req);
    const action = String(body.action || "").toLowerCase();

    if (action === "accept") {
      for (const item of state.proposals) {
        if (item.id === proposal.id) {
          item.status = "accepted";
          item.can_accept = false;
          item.can_decline = false;
          item.can_withdraw = false;
        } else if (item.status === "pending") {
          item.status = "declined";
          item.can_accept = false;
          item.can_decline = false;
          item.can_withdraw = false;
        }
        item.updated_at = nowIso();
      }
      state.listing.status = "accepted";
      state.listing.updated_at = nowIso();
      const transaction = ensureTransactionFromProposal(proposal);
      state.timeline.push({
        id: `timeline-${state.timeline.length + 1}`,
        event_type: "swap_proposal_accepted",
        actor_id: "user-1",
        created_at: nowIso(),
        payload: { proposal_id: proposal.id, transaction_id: transaction.id },
      });
    } else if (action === "decline") {
      proposal.status = "declined";
      proposal.can_accept = false;
      proposal.can_decline = false;
      proposal.can_withdraw = false;
      proposal.updated_at = nowIso();
    } else if (action === "withdraw") {
      proposal.status = "withdrawn";
      proposal.can_accept = false;
      proposal.can_decline = false;
      proposal.can_withdraw = false;
      proposal.updated_at = nowIso();
    }

    replyJson(res, 200, proposal);
    return;
  }

  const transactionActionMatch = pathname.match(
    /^\/social\/exchange\/transactions\/([^/]+)\/(address|shipments|confirm-delivery|disputes)$/,
  );
  if (transactionActionMatch) {
    const transaction = state.transactions.find(
      (item) => item.id === transactionActionMatch[1],
    );
    if (!transaction) {
      notFound(res);
      return;
    }
    const [, , action] = transactionActionMatch;
    const body = await parseBody(req);
    if (action === "address" && req.method === "PATCH") {
      transaction.owner_address_id = String(body.addressId || "addr-1");
      if (transaction.status === "accepted") {
        transaction.status = "shipping_pending";
      }
      transaction.updated_at = nowIso();
      state.timeline.push({
        id: `timeline-${state.timeline.length + 1}`,
        event_type: "swap_address_set",
        actor_id: "user-1",
        created_at: nowIso(),
        payload: { address_id: transaction.owner_address_id },
      });
      replyJson(res, 200, transaction);
      return;
    }
    if (action === "shipments" && req.method === "POST") {
      transaction.status = "in_transit";
      transaction.owner_shipped_at = nowIso();
      transaction.updated_at = nowIso();
      state.timeline.push({
        id: `timeline-${state.timeline.length + 1}`,
        event_type: "swap_shipped",
        actor_id: "user-1",
        created_at: nowIso(),
        payload: {
          carrier: String(body.carrier || ""),
          tracking_number: String(body.trackingNumber || ""),
        },
      });
      replyJson(res, 200, transaction);
      return;
    }
    if (action === "confirm-delivery" && req.method === "PATCH") {
      transaction.status = "inspection";
      transaction.inspection_ends_at = new Date(
        Date.now() + 72 * 60 * 60 * 1000,
      ).toISOString();
      transaction.updated_at = nowIso();
      state.timeline.push({
        id: `timeline-${state.timeline.length + 1}`,
        event_type: "swap_delivered_confirmed",
        actor_id: "user-1",
        created_at: nowIso(),
        payload: {},
      });
      replyJson(res, 200, transaction);
      return;
    }
    if (action === "disputes" && req.method === "POST") {
      const createdDispute = {
        id: `dispute-${Date.now()}`,
        transaction_id: transaction.id,
        opened_by: "user-1",
        status: "open",
        priority: "normal",
        reason: String(body.reason || "Issue reported"),
        resolution_notes: String(body.details || ""),
        sla_due_at: new Date(Date.now() + 72 * 60 * 60 * 1000).toISOString(),
        last_activity_at: nowIso(),
        created_at: nowIso(),
        updated_at: nowIso(),
      };
      transaction.status = "disputed";
      transaction.disputes = [
        ...(transaction.disputes ?? []),
        createdDispute,
      ];
      transaction.updated_at = nowIso();
      state.disputes = [createdDispute, ...state.disputes];
      state.timeline.push({
        id: `timeline-${state.timeline.length + 1}`,
        event_type: "swap_dispute_opened",
        actor_id: "user-1",
        created_at: nowIso(),
        payload: { reason: String(body.reason || "Issue reported") },
      });
      replyJson(res, 200, transaction);
      return;
    }
  }

  if (pathname === "/social/exchange/transactions" && req.method === "GET") {
    replyJson(res, 200, state.transactions);
    return;
  }

  notFound(res);
});

server.listen(port, "127.0.0.1", () => {
  console.log(`[mock-social-api] listening on http://127.0.0.1:${port}`);
});
