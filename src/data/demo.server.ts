import "server-only";
import type { HotelConstraints } from "../negotiation/validator";

// Prototype constraints stay on the server and are never sent in event payloads.
export const hotelConstraints: Record<string, HotelConstraints> = {
  "hotel-001": {
    minRateCents: 7_800,
    openingRateCents: 9_800,
    maxAllotment: 60,
    minReleaseDays: 7,
    minDepositBasisPoints: 1_500,
  },
  "hotel-002": {
    minRateCents: 8_400,
    openingRateCents: 10_400,
    maxAllotment: 50,
    minReleaseDays: 10,
    minDepositBasisPoints: 2_000,
  },
  "hotel-003": {
    minRateCents: 9_800,
    openingRateCents: 11_800,
    maxAllotment: 55,
    minReleaseDays: 7,
    minDepositBasisPoints: 1_500,
  },
};
