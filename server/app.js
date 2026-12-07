import express from "express"
import { createListing, findListings } from "./listings-repository.js"

const app = express()
app.disable("x-powered-by")
app.use(express.json({ limit: "16kb" }))

const listingTypes = new Set(["product", "service", "task"])

app.get("/api/health", (_request, response) => {
  response.json({ data: { status: "ok" } })
})

app.get("/api/listings", (request, response) => {
  const { type, category, hall, q, limit: rawLimit } = request.query

  if (type && (typeof type !== "string" || !listingTypes.has(type))) {
    return response.status(400).json({
      error: { code: "INVALID_TYPE", message: "Type must be product, service, or task." },
    })
  }

  for (const [name, value, maxLength] of [
    ["category", category, 80],
    ["hall", hall, 80],
    ["q", q, 100],
  ]) {
    if (value !== undefined && (typeof value !== "string" || value.length > maxLength)) {
      return response.status(400).json({
        error: { code: "INVALID_QUERY", message: `${name} must be a text value under ${maxLength} characters.` },
      })
    }
  }

  let limit = 100
  if (rawLimit !== undefined) {
    if (typeof rawLimit !== "string" || !/^\d+$/.test(rawLimit)) {
      return response.status(400).json({
        error: { code: "INVALID_LIMIT", message: "Limit must be a whole number from 1 to 100." },
      })
    }
    limit = Number(rawLimit)
    if (limit < 1 || limit > 100) {
      return response.status(400).json({
        error: { code: "INVALID_LIMIT", message: "Limit must be a whole number from 1 to 100." },
      })
    }
  }

  const listings = findListings({ type, category, hall, q, limit })
  return response.json({ data: listings, meta: { count: listings.length } })
})

app.post("/api/listings", (request, response) => {
  const body = request.body
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return response.status(400).json({
      error: { code: "INVALID_BODY", message: "Send listing details as a JSON object." },
    })
  }

  const type = typeof body.type === "string" ? body.type.trim() : ""
  const title = typeof body.title === "string" ? body.title.trim() : ""
  const category = typeof body.category === "string" ? body.category.trim() : ""
  const hall = typeof body.hall === "string" ? body.hall.trim() : ""
  const description = typeof body.description === "string" ? body.description.trim() : ""
  const price = Number(body.price)

  if (!listingTypes.has(type)) {
    return response.status(400).json({
      error: { code: "INVALID_TYPE", message: "Choose a product, service, or task listing." },
    })
  }
  if (title.length < 3 || title.length > 100) {
    return response.status(400).json({
      error: { code: "INVALID_TITLE", message: "Title must be between 3 and 100 characters." },
    })
  }
  if (!category || category.length > 80 || !hall || hall.length > 80) {
    return response.status(400).json({
      error: { code: "INVALID_DETAILS", message: "Choose a category and campus location." },
    })
  }
  if (!Number.isFinite(price) || price <= 0 || price > 1_000_000) {
    return response.status(400).json({
      error: { code: "INVALID_PRICE", message: "Enter a price or budget above zero and below GH₵ 1,000,000." },
    })
  }
  if (description.length < 10 || description.length > 1500) {
    return response.status(400).json({
      error: { code: "INVALID_DESCRIPTION", message: "Description must be between 10 and 1,500 characters." },
    })
  }

  const listing = createListing({ type, title, category, hall, price, description })
  return response.status(201).json({ data: listing })
})

app.use("/api", (_request, response) => {
  response.status(404).json({
    error: { code: "NOT_FOUND", message: "API route not found." },
  })
})

app.use((error, _request, response, _next) => {
  if (error.status === 413) {
    return response.status(413).json({
      error: { code: "PAYLOAD_TOO_LARGE", message: "Listing details are too large. Shorten the description and try again." },
    })
  }
  if (error instanceof SyntaxError && "body" in error) {
    return response.status(400).json({
      error: { code: "INVALID_JSON", message: "The listing request must contain valid JSON." },
    })
  }
  console.error("Unhandled API error:", error.message)
  response.status(500).json({
    error: { code: "INTERNAL_ERROR", message: "Something went wrong. Please try again." },
  })
})

const port = Number(process.env.PORT || 3001)
app.listen(port, "127.0.0.1", () => {
  console.log(`Agora API listening at http://127.0.0.1:${port}`)
})

