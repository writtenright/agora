export function cedi(amount: number, digits = 2) {
  const formatted = amount.toLocaleString("en-US", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  })
  return `GH₵ ${formatted}`
}

export function rateLabel(rate: number) {
  return `${Math.round(rate * 100)}%`
}
