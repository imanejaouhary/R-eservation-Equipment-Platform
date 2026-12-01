import { describe, it } from 'node:test'
import assert from 'node:assert/strict'
import {
  PAGE_SIZE,
  parsePositiveSafeInteger,
  fetchAllAgencyEquipments,
  computeFleetSummary,
} from './fleetSummaryUtils.js'

describe('parsePositiveSafeInteger', () => {
  it('accepts positive integers and positive numeric strings', () => {
    assert.equal(parsePositiveSafeInteger(1), 1)
    assert.equal(parsePositiveSafeInteger('42'), 42)
    assert.equal(parsePositiveSafeInteger(' 7 '), 7)
  })

  it('rejects null, empty, boolean, zero, negative, float, and non-numeric values', () => {
    assert.equal(parsePositiveSafeInteger(null), null)
    assert.equal(parsePositiveSafeInteger(undefined), null)
    assert.equal(parsePositiveSafeInteger(''), null)
    assert.equal(parsePositiveSafeInteger(true), null)
    assert.equal(parsePositiveSafeInteger(false), null)
    assert.equal(parsePositiveSafeInteger(0), null)
    assert.equal(parsePositiveSafeInteger(-5), null)
    assert.equal(parsePositiveSafeInteger('3.14'), null)
    assert.equal(parsePositiveSafeInteger('abc'), null)
  })
})

describe('fetchAllAgencyEquipments', () => {
  it('rejects invalid ownerId without calling API', async () => {
    let called = false
    const mockApi = async () => {
      called = true
      return { data: [] }
    }

    await assert.rejects(() => fetchAllAgencyEquipments(mockApi, null), /Invalid agency ownerId/)
    await assert.rejects(() => fetchAllAgencyEquipments(mockApi, 0), /Invalid agency ownerId/)
    assert.equal(called, false)
  })

  it('fetches all pages beyond 100 items, deduplicates, and isolates strictly by ownerId', async () => {
    const page0Items = Array.from({ length: PAGE_SIZE }, (_, idx) => ({
      id: idx + 1,
      ownerId: 10,
      status: 'OPERATIONAL',
      isAvailable: true,
      category: 'TRACTOR',
    }))
    const page1Items = [
      { id: 100, ownerId: 10, status: 'OPERATIONAL', isAvailable: true, category: 'TRACTOR' }, // duplicate boundary
      { id: 101, ownerId: 10, status: 'MAINTENANCE', isAvailable: false, category: 'HARVESTER' },
      { id: 102, ownerId: 99, status: 'OPERATIONAL', isAvailable: true, category: 'SEEDER' }, // foreign owner
    ]

    const requestedPages = []
    const mockApi = async (params) => {
      requestedPages.push(params.page)
      if (params.page === 0) {
        return { data: { content: page0Items, totalPages: 2, totalElements: 102 } }
      }
      return { data: { content: page1Items, totalPages: 2, totalElements: 102 } }
    }

    const items = await fetchAllAgencyEquipments(mockApi, 10)
    assert.deepEqual(requestedPages, [0, 1])
    assert.equal(items.length, 101)
    assert.equal(items.some((eq) => eq.ownerId !== 10), false)
  })
})

describe('computeFleetSummary', () => {
  it('returns zeroed metrics for empty list without inventing data', () => {
    const summary = computeFleetSummary([])
    assert.equal(summary.total, 0)
    assert.equal(summary.operationalCount, 0)
    assert.equal(summary.maintenanceCount, 0)
    assert.equal(summary.outOfServiceCount, 0)
    assert.equal(summary.availableCount, 0)
    assert.equal(summary.availabilityRate, 0)
    assert.deepEqual(summary.categoryBreakdown, [])
    assert.equal(summary.needsAttentionTotal, 0)
    assert.deepEqual(summary.needsAttentionItems, [])
  })

  it('calculates exact status counts, availability rate, categories, and prioritized intervention list', () => {
    const equipments = [
      { id: 1, name: 'T1', category: 'TRACTOR', status: 'OPERATIONAL', isAvailable: true },
      { id: 2, name: 'T2', category: 'TRACTOR', status: 'OPERATIONAL', isAvailable: false },
      { id: 3, name: 'H1', category: 'HARVESTER', status: 'MAINTENANCE', isAvailable: false },
      { id: 4, name: 'S1', category: 'SEEDER', status: 'OUT_OF_SERVICE', isAvailable: false },
      { id: 5, name: 'P1', category: 'PLOW', status: 'MAINTENANCE', isAvailable: false },
      { id: 6, name: 'P2', category: 'PLOW', status: 'MAINTENANCE', isAvailable: false },
      { id: 7, name: 'I1', category: 'IRRIGATION', status: 'OUT_OF_SERVICE', isAvailable: false },
    ]

    const summary = computeFleetSummary(equipments)
    assert.equal(summary.total, 7)
    assert.equal(summary.operationalCount, 2)
    assert.equal(summary.maintenanceCount, 3)
    assert.equal(summary.outOfServiceCount, 2)
    assert.equal(summary.availableCount, 1)
    assert.equal(summary.availabilityRate, 14) // Math.round(1/7 * 100)
    assert.equal(summary.needsAttentionTotal, 5)
    assert.equal(summary.needsAttentionItems.length, 4)
    // OUT_OF_SERVICE prioritized before MAINTENANCE, newest id first
    assert.deepEqual(
      summary.needsAttentionItems.map((e) => e.id),
      [7, 4, 6, 5]
    )
    assert.deepEqual(summary.categoryBreakdown[0], {
      category: 'PLOW',
      count: 2,
      percentage: 29,
    })
  })
})
