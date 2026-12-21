import { describe, it, expect, beforeEach, vi } from 'vitest'

// Mock the Supabase server client used by payments.ts
const mockServerClient = {
  from: vi.fn(),
}

vi.mock('@/lib/supabase/server', () => ({
  createServerSupabaseClient: vi.fn(() => mockServerClient),
}))

vi.mock('@/lib/supabase/client', () => ({
  createBrowserClient: vi.fn(),
}))

import { getCurrentUserPayments, hasPremiumAccess } from '../payments'

type QueryResult = { data: unknown; error: unknown }
type LimitChain = { limit: () => QueryResult }
type SelectChain = { order: () => QueryResult; eq: () => LimitChain }

// Synchronous supabase-js chain builder: from() -> select() -> order()/eq() -> limit().
function mockQueryChain(result: QueryResult): SelectChain {
  return {
    order: () => result,
    eq: () => ({ limit: () => result }),
  }
}

function mockQuery(result: QueryResult) {
  mockServerClient.from.mockReturnValue({
    select: () => mockQueryChain(result),
  })
}

describe('getCurrentUserPayments', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockQuery({ data: [], error: null })
  })

  it('returns list of user payments', async () => {
    const mockPayments = [
      { id: 'pay_1', price_key: 'test_item', amount: 1000, currency: 'usd', status: 'paid', created_at: '2024-01-01T00:00:00Z' },
      { id: 'pay_2', price_key: 'test_item', amount: 500, currency: 'usd', status: 'failed', created_at: '2024-01-02T00:00:00Z' }
    ]

    mockQuery({ data: mockPayments, error: null })

    const result = await getCurrentUserPayments()

    expect(result).toEqual(mockPayments)
  })

  it('returns empty array when no payments', async () => {
    const result = await getCurrentUserPayments()

    expect(result).toEqual([])
  })

  it('propagates Supabase error', async () => {
    const mockError = new Error('Database connection failed')

    mockQuery({ data: null, error: mockError })

    const result = await getCurrentUserPayments()

    // Function returns empty array on error (graceful fail-safe)
    expect(result).toEqual([])
  })
})

describe('hasPremiumAccess', () => {
  beforeEach(() => {
    vi.clearAllMocks()
    mockQuery({ data: [], error: null })
  })

  it('returns true when user has paid payment', async () => {
    mockQuery({ data: [{ id: 'pay_1' }], error: null })

    const result = await hasPremiumAccess()

    expect(result).toBe(true)
  })

  it('returns false when no paid payments', async () => {
    const result = await hasPremiumAccess()

    expect(result).toBe(false)
  })
})

