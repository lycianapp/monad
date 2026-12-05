import type { Terms } from "../domain/negotiation";
import { hotelAccepts, type HotelConstraints } from "../negotiation/validator";

// Deterministic adapter used until an LLM provider is configured.
export class HotelAgent {
  constructor(private readonly constraints: HotelConstraints) {}

  accepts(terms: Terms): boolean {
    return hotelAccepts(terms, this.constraints);
  }

  propose(base: Terms, round: number): Terms {
    return {
      ...base,
      roomRateCents: Math.max(
        this.constraints.minRateCents,
        this.constraints.openingRateCents - (round - 1) * 500,
      ),
      dailyAllotment: Math.min(
        base.dailyAllotment,
        this.constraints.maxAllotment,
      ),
      releasePeriodDays: this.constraints.minReleaseDays,
      depositBasisPoints: this.constraints.minDepositBasisPoints,
    };
  }
}
