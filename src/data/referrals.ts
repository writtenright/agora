export const REFERRAL_BASE_RATE = 0.05
export const REFERRAL_BONUS_RATE = 0.02
export const BONUS_HALLS = ["Mensah Sarbah", "Volta Hall"] as const

export const referralLinkPath = "/referrals?ref=kofi-mensah"

export const referralTrends = {
  earned: "+18%",
  vendors: "+3 this wk",
  conversion: "+5.4%",
  pending: "Ready",
  clicks: "+124",
  rank: "#3 Legon",
  rankNote: "Top 5%",
}

/** Qualified clicks and signups behind the 64.2% conversion tile. 573 / 892 = 64.2% to 1 decimal. */
export const referralTraffic = {
  clicks: 892,
  conversions: 573,
}

export type ReferralOrder = {
  vendor: string
  hall: string
  orderValue: number
  status: "paid" | "pending"
}

/**
 * Paid rows are outside the weekend halls, so each earns 5%.
 * 8,000 + 6,400 + 4,800 + 3,600 + 3,200 + 2,400 = 28,400 × 5% = GH₵ 1,420.
 * Pending is GH₵ 4,000 × 5% plus GH₵ 2,000 × 7% (Volta Hall bonus) = GH₵ 340.
 */
export const referralOrders: ReferralOrder[] = [
  { vendor: "Kofi Boateng", hall: "Commonwealth", orderValue: 8000, status: "paid" },
  { vendor: "Ama Frimpong", hall: "Akuafo", orderValue: 6400, status: "paid" },
  { vendor: "Esi Forson", hall: "Balme", orderValue: 4800, status: "paid" },
  { vendor: "Nii Armah", hall: "Evandy", orderValue: 3600, status: "paid" },
  { vendor: "Akwasi Mensah", hall: "Legon Hall", orderValue: 3200, status: "paid" },
  { vendor: "Yaw Boateng", hall: "TF Hostel", orderValue: 2400, status: "paid" },
  { vendor: "Abena Serwaa", hall: "CCB", orderValue: 4000, status: "pending" },
  { vendor: "Kwesi Appiah", hall: "Volta Hall", orderValue: 2000, status: "pending" },
]

export const referralVendors = [
  ...referralOrders.map((row) => row.vendor),
  "Akua Mensah",
  "Kojo Asare",
  "Adwoa Boateng",
  "Selorm Tetteh",
  "Maame Esi",
  "Daniel Owusu",
]

export function isBonusHall(hall: string) {
  return BONUS_HALLS.some((name) => name === hall)
}

export function commissionRate(hall: string) {
  return REFERRAL_BASE_RATE + (isBonusHall(hall) ? REFERRAL_BONUS_RATE : 0)
}

export function commissionFor(row: ReferralOrder) {
  return Math.round(row.orderValue * commissionRate(row.hall) * 100) / 100
}

export function referralDashboard() {
  const paid = referralOrders.filter((row) => row.status === "paid")
  const pending = referralOrders.filter((row) => row.status === "pending")
  const totalEarned = paid.reduce((sum, row) => sum + commissionFor(row), 0)
  const pendingPayouts = pending.reduce((sum, row) => sum + commissionFor(row), 0)
  const conversion = (referralTraffic.conversions / referralTraffic.clicks) * 100
  return {
    totalEarned,
    pendingPayouts,
    activeVendors: referralVendors.length,
    clicks: referralTraffic.clicks,
    conversion,
    rank: referralTrends.rank,
  }
}
