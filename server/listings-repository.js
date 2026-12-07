import { randomUUID } from "node:crypto"
import { seedListings } from "./data/listings.js"

// Keep data access out of the route so this can later be replaced with Supabase.
export function findListings({ type, category, hall, q, limit }) {
  const normalizedQuery = q?.toLocaleLowerCase()

  return seedListings
    .filter((listing) => !type || listing.type === type)
    .filter((listing) => !category || listing.category.toLocaleLowerCase() === category.toLocaleLowerCase())
    .filter((listing) => !hall || listing.hall.toLocaleLowerCase().includes(hall.toLocaleLowerCase()))
    .filter((listing) => !normalizedQuery || [
      listing.title,
      listing.category,
      listing.hall,
      listing.note,
    ].some((value) => value.toLocaleLowerCase().includes(normalizedQuery)))
    .slice(0, limit)
}

export function createListing(input) {
  const listing = {
    id: randomUUID(),
    type: input.type,
    title: input.title,
    category: input.category,
    hall: input.hall,
    price: input.price,
    image: "photo-1523275335684-37898b6baf30",
    color: input.type === "service" ? "#e7ece8" : "#e9e8e1",
    note: input.description,
    description: input.description,
  }

  seedListings.unshift(listing)
  return listing
}

