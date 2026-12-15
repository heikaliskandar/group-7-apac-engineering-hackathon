import type { Profile } from "@/lib/users/types";

/**
 * The same people as the database seed (database/02-seed.sql), with the same ids,
 * so the mock and the real backend can be swapped without the demo changing.
 * `preferredContact` and `team` are not in the backend yet.
 */
export const MOCK_USERS: readonly Profile[] = [
  {
    id: "1",
    username: "sam",
    role: "CUSTOMER",
    fullName: "Sam Tan",
    email: "sam@example.com",
    phone: "+60 12-345 6789",
    address: "12 Jalan Bukit, 50450 Kuala Lumpur",
    policyNumber: "POL-2026-00123",
    vehiclePlate: "WXY 1234",
    vehicleModel: "Perodua Myvi 2022",
    preferredContact: "EMAIL",
  },
  {
    id: "2",
    username: "officer1",
    role: "OFFICER",
    fullName: "Officer Lee",
    email: "officer1@example.com",
    team: "Motor claims, Kuala Lumpur",
  },
  {
    id: "3",
    username: "officer2",
    role: "OFFICER",
    fullName: "Officer Wong",
    email: "officer2@example.com",
    team: "Motor claims, Kuala Lumpur",
  },
  {
    id: "4",
    username: "alex",
    role: "CUSTOMER",
    fullName: "Alex Kumar",
    email: "alex@example.com",
    phone: "+60 16-987 6543",
    address: "8 Jalan Ampang, 50450 Kuala Lumpur",
    policyNumber: "POL-2026-00456",
    vehiclePlate: "VBN 5678",
    vehicleModel: "Honda City 2021",
    preferredContact: "PHONE",
  },
];

export function findMockUser(username: string, users: readonly Profile[] = MOCK_USERS) {
  const key = username.trim().toLowerCase();
  return users.find((user) => user.username === key);
}
