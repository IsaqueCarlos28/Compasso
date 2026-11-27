export function formatDate(value: string | null): string {
  if (!value) return '—'
  const [y, m, d] = value.split('-')
  if (!y || !m || !d) return value
  return `${d}/${m}/${y}`
}

export function formatCurrency(value: number): string {
  return value.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' })
}

export function formatMonth(value: string): string {
  const [y, m] = value.split('-')
  if (!y || !m) return value
  return `${m}/${y}`
}
