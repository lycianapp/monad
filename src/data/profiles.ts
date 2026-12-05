import type { HotelProfile } from "../domain/negotiation";

export const hotels: HotelProfile[] = [
  {
    id: "hotel-001",
    name: "Lara Coast Resort",
    location: "Lara, Antalya",
    category: "Beach resort",
  },
  {
    id: "hotel-002",
    name: "Belek Garden Hotel",
    location: "Belek, Antalya",
    category: "Golf & leisure",
  },
  {
    id: "hotel-003",
    name: "Side Azure Retreat",
    location: "Side, Antalya",
    category: "Boutique retreat",
  },
];

export const agency = { id: "agency-001", name: "Coastal Travel Agency" };
