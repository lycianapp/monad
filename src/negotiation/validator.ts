import { termsSchema, type Offer, type Terms } from "../domain/negotiation";

export type HotelConstraints = {
  minRateCents: number;
  openingRateCents: number;
  maxAllotment: number;
  minReleaseDays: number;
  minDepositBasisPoints: number;
};

export type AgencyConstraints = {
  maxRateCents: number;
  requestedAllotment: number;
  maxReleaseDays: number;
  maxDepositBasisPoints: number;
};

export function hotelAccepts(
  terms: Terms,
  constraints: HotelConstraints,
): boolean {
  return (
    termsSchema.safeParse(terms).success &&
    terms.roomRateCents >= constraints.minRateCents &&
    terms.dailyAllotment <= constraints.maxAllotment &&
    terms.releasePeriodDays >= constraints.minReleaseDays &&
    terms.depositBasisPoints >= constraints.minDepositBasisPoints
  );
}

export function agencyAccepts(
  terms: Terms,
  constraints: AgencyConstraints,
): boolean {
  return (
    termsSchema.safeParse(terms).success &&
    terms.roomRateCents <= constraints.maxRateCents &&
    terms.dailyAllotment >= constraints.requestedAllotment &&
    terms.releasePeriodDays <= constraints.maxReleaseDays &&
    terms.depositBasisPoints <= constraints.maxDepositBasisPoints
  );
}

export function assertCurrentOffer(
  offer: Offer,
  acceptedVersion: number,
): void {
  if (offer.version !== acceptedVersion)
    throw new Error("Cannot accept an outdated offer version");
}
