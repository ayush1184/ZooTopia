function defaultFormat(n) {
  return `$${Number(n).toFixed(2)}`
}

/**
 * Shows list/reg price struck through and member price when discountFraction > 0.
 */
export default function MemberPriceDisplay({
  amount,
  discountFraction,
  format = defaultFormat,
  className = '',
}) {
  const n = Number(amount)
  if (!Number.isFinite(n)) {
    return <span className={className}>—</span>
  }
  const f = Number(discountFraction) || 0
  if (f <= 0) {
    return <span className={`tabular-nums ${className}`.trim()}>{format(n)}</span>
  }
  const discounted = Math.round(n * (1 - f) * 100) / 100
  return (
    <span className={`tabular-nums ${className}`.trim()}>
      <span className="line-through text-muted-foreground decoration-foreground/35 mr-1.5">{format(n)}</span>
      <span className="font-semibold text-primary">{format(discounted)}</span>
    </span>
  )
}
