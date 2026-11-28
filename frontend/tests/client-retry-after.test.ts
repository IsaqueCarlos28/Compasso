import { afterEach, describe, expect, it, vi } from 'vitest'
import { parseRetryAfterSeconds } from '../src/services/api/client'
import { getRateLimitMessage } from '../src/services/api/errors'

describe('parseRetryAfterSeconds', () => {
  afterEach(() => {
    vi.useRealTimers()
  })

  it('parses integer seconds', () => {
    expect(parseRetryAfterSeconds('45')).toBe(45)
    expect(parseRetryAfterSeconds('0')).toBe(0)
  })

  it('parses future HTTP-date relative to current time', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-28T12:00:00Z'))
    const future = new Date('2026-11-28T12:00:45Z').toUTCString()
    expect(parseRetryAfterSeconds(future)).toBe(45)
  })

  it('returns 0 for past HTTP-date and never returns negative', () => {
    vi.useFakeTimers()
    vi.setSystemTime(new Date('2026-11-28T12:00:00Z'))
    const past = new Date('2026-11-28T11:59:30Z').toUTCString()
    expect(parseRetryAfterSeconds(past)).toBe(0)
  })

  it('returns null when header is absent, empty or invalid', () => {
    expect(parseRetryAfterSeconds(null)).toBeNull()
    expect(parseRetryAfterSeconds('')).toBeNull()
    expect(parseRetryAfterSeconds('   ')).toBeNull()
    expect(parseRetryAfterSeconds('not-a-date')).toBeNull()
    expect(parseRetryAfterSeconds('-1')).toBeNull()
  })

  it('keeps getRateLimitMessage fallback when retryAfterSeconds is unavailable or invalid', () => {
    expect(getRateLimitMessage({ status: 429, problem: null, headers: null, retryAfterSeconds: null }, 'Aguarde.')).toBe(
      'Aguarde.',
    )
    expect(
      getRateLimitMessage({ status: 429, problem: null, headers: null, retryAfterSeconds: Number.NaN }, 'Aguarde.'),
    ).toBe('Aguarde.')
  })
})
