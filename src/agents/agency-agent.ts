import type { Terms } from "../domain/negotiation";
import {
  agencyAccepts,
  type AgencyConstraints,
} from "../negotiation/validator";

export class AgencyAgent {
  constructor(private readonly constraints: AgencyConstraints) {}

  accepts(terms: Terms): boolean {
    return agencyAccepts(terms, this.constraints);
  }

  propose(base: Terms, round: number): Terms {
    return {
      ...base,
      roomRateCents: Math.min(
        this.constraints.maxRateCents,
        7_000 + (round - 1) * 500,
      ),
      dailyAllotment: this.constraints.requestedAllotment,
      releasePeriodDays: Math.min(
        base.releasePeriodDays,
        this.constraints.maxReleaseDays,
      ),
      depositBasisPoints: Math.min(
        base.depositBasisPoints,
        this.constraints.maxDepositBasisPoints,
      ),
    };
  }
}
