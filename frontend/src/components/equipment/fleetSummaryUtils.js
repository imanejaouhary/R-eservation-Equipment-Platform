/**
 * Pure utility functions for FleetSummaryWidget:
 * - Strict agency ownerId validation
 * - Paginated equipment retrieval beyond 100 items
 * - Exact aggregation of statuses, availability rate, categories, and intervention list
 */

export const PAGE_SIZE = 100

/**
 * Validates that a value is a strictly positive safe integer (number or numeric string).
 * Returns the parsed integer or null if invalid.
 */
export function parsePositiveSafeInteger(val) {
  if (val === null || val === undefined || typeof val === 'boolean' || val === '') {
    return null
  }
  if (typeof val !== 'number' && typeof val !== 'string') {
    return null
  }
  const str = String(val).trim()
  if (!/^\d+$/.test(str)) {
    return null
  }
  const num = Number(str)
  if (Number.isSafeInteger(num) && num > 0) {
    return num
  }
  return null
}

/**
 * Fetches all equipment pages for a strictly validated ownerId.
 * Uses PAGE_SIZE=100 and fetches remaining pages in parallel when totalPages > 1.
 */
export async function fetchAllAgencyEquipments(getEquipmentsFn, ownerId) {
  const validOwnerId = parsePositiveSafeInteger(ownerId)
  if (!validOwnerId) {
    throw new Error('Invalid agency ownerId')
  }

  const firstRes = await getEquipmentsFn({
    ownerId: validOwnerId,
    page: 0,
    size: PAGE_SIZE,
  })
  const firstData = firstRes?.data

  let rawItems = []

  if (Array.isArray(firstData)) {
    rawItems = firstData
  } else if (firstData && Array.isArray(firstData.content)) {
    rawItems = [...firstData.content]
    const totalPages = Number(firstData.totalPages) || 1

    if (totalPages > 1) {
      const remainingPagePromises = []
      for (let page = 1; page < totalPages; page += 1) {
        remainingPagePromises.push(
          getEquipmentsFn({
            ownerId: validOwnerId,
            page,
            size: PAGE_SIZE,
          })
        )
      }

      const remainingResponses = await Promise.all(remainingPagePromises)
      for (const res of remainingResponses) {
        const pageContent = res?.data?.content
        if (Array.isArray(pageContent)) {
          rawItems.push(...pageContent)
        }
      }
    }
  }

  // Strict agency isolation + deduplication by id across page boundaries
  const seenIds = new Set()
  const isolatedItems = []

  for (const item of rawItems) {
    if (!item || parsePositiveSafeInteger(item.ownerId) !== validOwnerId) {
      continue
    }
    const itemId = parsePositiveSafeInteger(item.id)
    if (itemId !== null) {
      if (seenIds.has(itemId)) continue
      seenIds.add(itemId)
    }
    isolatedItems.push(item)
  }

  return isolatedItems
}

/**
 * Computes exact fleet statistics from a list of agency equipments.
 * Never invents missing statuses or values.
 */
export function computeFleetSummary(equipments = []) {
  const list = Array.isArray(equipments) ? equipments : []
  const total = list.length

  let operationalCount = 0
  let maintenanceCount = 0
  let outOfServiceCount = 0
  let availableCount = 0

  const categoryCountsMap = new Map()
  const needsAttentionAll = []

  for (const eq of list) {
    if (!eq) continue

    if (eq.status === 'OPERATIONAL') {
      operationalCount += 1
    } else if (eq.status === 'MAINTENANCE') {
      maintenanceCount += 1
      needsAttentionAll.push(eq)
    } else if (eq.status === 'OUT_OF_SERVICE') {
      outOfServiceCount += 1
      needsAttentionAll.push(eq)
    }

    if (eq.isAvailable === true) {
      availableCount += 1
    }

    if (eq.category) {
      categoryCountsMap.set(eq.category, (categoryCountsMap.get(eq.category) || 0) + 1)
    }
  }

  const availabilityRate = total > 0 ? Math.round((availableCount / total) * 100) : 0

  const categoryBreakdown = Array.from(categoryCountsMap.entries())
    .map(([category, count]) => ({
      category,
      count,
      percentage: total > 0 ? Math.round((count / total) * 100) : 0,
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count
      return a.category.localeCompare(b.category)
    })

  // Prioritize OUT_OF_SERVICE first, then MAINTENANCE, then newest ID
  needsAttentionAll.sort((a, b) => {
    const priority = (status) => (status === 'OUT_OF_SERVICE' ? 0 : 1)
    const pDiff = priority(a.status) - priority(b.status)
    if (pDiff !== 0) return pDiff
    return (Number(b.id) || 0) - (Number(a.id) || 0)
  })

  return {
    total,
    operationalCount,
    maintenanceCount,
    outOfServiceCount,
    availableCount,
    availabilityRate,
    categoryBreakdown,
    needsAttentionTotal: needsAttentionAll.length,
    needsAttentionItems: needsAttentionAll.slice(0, 4),
  }
}
