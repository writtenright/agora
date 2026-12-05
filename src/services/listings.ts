export type Listing = {
  id: string
  type: 'product' | 'service' | 'task'
  title: string
  category: string
  hall: string
  price: number
  image: string
  color: string
  note: string
  description?: string
}

type ListingResponse = {
  data: Listing[]
  meta: { count: number }
}

type ApiErrorResponse = {
  error?: { message?: string }
}

export type NewListing = {
  type: Listing['type']
  title: string
  category: string
  hall: string
  price: number
  description: string
}

export async function fetchListings(
  filters: { type?: Listing['type']; category?: string; hall?: string; q?: string } = {},
  signal?: AbortSignal,
): Promise<Listing[]> {
  const query = new URLSearchParams()
  for (const [key, value] of Object.entries(filters)) {
    if (value) query.set(key, value)
  }

  const suffix = query.size ? `?${query.toString()}` : ''
  const response = await fetch(`/api/listings${suffix}`, { signal })
  const payload = await response.json() as ListingResponse | ApiErrorResponse

  if (!response.ok) {
    throw new Error(('error' in payload && payload.error?.message) || 'Could not load marketplace listings.')
  }
  if (!('data' in payload) || !Array.isArray(payload.data)) {
    throw new Error('The marketplace returned an invalid response.')
  }

  return payload.data
}

export async function createListing(input: NewListing): Promise<Listing> {
  const response = await fetch('/api/listings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  })
  const payload = await response.json() as { data?: Listing } & ApiErrorResponse

  if (!response.ok) {
    throw new Error(payload.error?.message || 'Could not publish your listing.')
  }
  if (!payload.data?.id) {
    throw new Error('The marketplace returned an invalid listing.')
  }

  return payload.data
}

