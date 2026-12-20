import { describe, expect, it } from "vitest";
import {
  toExchangeListingCardVM,
  toExchangeProposalCardVM,
} from "@/lib/social-media/exchange-view-models";
import type { SocialSwapListingVM, SocialSwapProposalVM } from "@/lib/social/types";

describe("exchange view-model mapping", () => {
  it("returns card-safe defaults for listing fields", () => {
    const listing: SocialSwapListingVM = {
      id: "listing-1",
      title: "",
      description: "",
      wanted_description: "",
      status: null,
      owner_username: "",
      owner_display_name: "",
      owner_avatar_url: "",
      wanted_min_value: null,
      wanted_max_value: null,
      proposal_count: null,
    };

    const vm = toExchangeListingCardVM(listing, null);
    expect(vm.title).toBe("Swap Listing");
    expect(vm.description).toBe("No description");
    expect(vm.status).toBe("open");
    expect(vm.ownerUsername).toBe("seller");
    expect(vm.ownerDisplayName).toBe("Seller");
    expect(vm.wantedValueLabel).toBe("Any value");
  });

  it("maps proposal action flags and money labels safely", () => {
    const proposal: SocialSwapProposalVM = {
      id: "proposal-1",
      listing_id: "listing-1",
      status: "pending",
      message: "",
      proposer_username: "buyer",
      proposer_display_name: "Buyer",
      can_accept: true,
      can_decline: true,
      can_withdraw: false,
      offered_value: 25,
      cash_top_up: 10,
    };

    const vm = toExchangeProposalCardVM(proposal);
    expect(vm.message).toBe("No message");
    expect(vm.cashTopUpLabel).toBe("₺10.00");
    expect(vm.offeredValueLabel).toBe("₺25.00");
    expect(vm.canAccept).toBe(true);
    expect(vm.canDecline).toBe(true);
    expect(vm.canWithdraw).toBe(false);
  });
});
