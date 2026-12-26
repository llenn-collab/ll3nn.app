import {pathOf} from './groups'
import type {Placement, Section} from './types'
// Strict hierarchical Fibonacci spatial grammar (Wayfinder #17/#18).
// World units equal logical pixels at 100% zoom. Geometry is never rounded for
// the compliance decision: the reported gap is the exact world distance and a
// value is compliant only when it matches a configured sequence member within
// GEOMETRY_EPSILON. Zoom, camera position and device scale are not inputs.
export const FIBONACCI_SEQUENCE = [1, 2, 3, 5, 8, 13, 21, 34, 55, 89, 144, 233, 377, 610, 987, 1597, 2584, 4181, 6765, 10946, 17711, 28657, 46368, 75025, 121393] as const
export const SEQUENCE_MIN = FIBONACCI_SEQUENCE[0]
export const SEQUENCE_MAX = FIBONACCI_SEQUENCE[FIBONACCI_SEQUENCE.length - 1]
export const GEOMETRY_EPSILON = 0.001
export const COLLAPSED_SECTION_HEIGHT = 44
export type Axis = 'x' | 'y'
export type ReflowStrategy = 'adaptive' | 'preserve-positions' | 'preserve-spacing' | 'compact' | 'spacious'
export const reflowStrategies: readonly ReflowStrategy[] = ['adaptive', 'preserve-positions', 'preserve-spacing', 'compact', 'spacious']
export type SpacingPolicy = {
  enabled: boolean
  minGap: number
  maxGap: number
  preferredGap: number
  hierarchyGap: number
  reflowStrategy: ReflowStrategy
  measurements: boolean
}
// Q51–Q57: hard constraints (sequence membership, min/max, contact/overlap) are
// distinct from preferences (preferred gap, strategy, measurement toggles).
export const defaultSpacingPolicy: SpacingPolicy = {enabled: true, minGap: SEQUENCE_MIN, maxGap: SEQUENCE_MAX, preferredGap: 13, hierarchyGap: 13, reflowStrategy: 'adaptive', measurements: false}
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
export const isSequenceValue = (value: unknown): value is number => finite(value) && FIBONACCI_SEQUENCE.some(gap => gap === value)
export function sequenceWithin(policy: Pick<SpacingPolicy, 'minGap' | 'maxGap'>): number[] {
  const min = isSequenceValue(policy.minGap) ? policy.minGap : SEQUENCE_MIN
  const max = isSequenceValue(policy.maxGap) ? policy.maxGap : SEQUENCE_MAX
  return FIBONACCI_SEQUENCE.filter(gap => gap >= min && gap <= max)
}
// Equal distance prefers the larger Fibonacci value (Q33, 17→21 and 11→13).
export function nearestSequence(value: number, policy: Pick<SpacingPolicy, 'minGap' | 'maxGap'>): number {
  if (!finite(value)) throw new Error('Invalid gap')
  const allowed = sequenceWithin(policy)
  if (!allowed.length) throw new Error('Invalid Fibonacci range')
  return [...allowed].sort((a, b) => Math.abs(a - value) - Math.abs(b - value) || b - a)[0]
}
// A stored setting is repaired deterministically: unknown values fall back to
// the nearest configured value, then the whole range is validated.
export function normalizeSpacingPolicy(input: Partial<SpacingPolicy> | null | undefined): SpacingPolicy {
  const source = input && typeof input === 'object' ? input : {}
  const min = isSequenceValue(source.minGap) ? source.minGap : SEQUENCE_MIN
  const maxCandidate = isSequenceValue(source.maxGap) ? source.maxGap : SEQUENCE_MAX
  const max = maxCandidate >= min ? maxCandidate : SEQUENCE_MAX
  const range = {minGap: min, maxGap: max}
  const preferred = isSequenceValue(source.preferredGap) && source.preferredGap >= min && source.preferredGap <= max ? source.preferredGap : nearestSequence(finite(source.preferredGap) ? source.preferredGap : 13, range)
  const hierarchy = isSequenceValue(source.hierarchyGap) && source.hierarchyGap >= min && source.hierarchyGap <= max ? source.hierarchyGap : nearestSequence(finite(source.hierarchyGap) ? source.hierarchyGap : preferred, range)
  return {
    enabled: typeof source.enabled === 'boolean' ? source.enabled : true,
    minGap: min, maxGap: max, preferredGap: preferred, hierarchyGap: hierarchy,
    reflowStrategy: reflowStrategies.includes(source.reflowStrategy as ReflowStrategy) ? source.reflowStrategy as ReflowStrategy : 'adaptive',
    measurements: typeof source.measurements === 'boolean' ? source.measurements : false
  }
}
export type SpatialUnit = {
  id: string
  kind: 'placement' | 'group' | 'section'
  x: number; y: number; width: number; height: number
  locked: boolean
  // Constituent placement/section identities. A container unit is atomic for
  // its parent scope, so its members never participate in that scope.
  members: string[]
}
export type SpatialScope = {
  id: string
  kind: 'root' | 'section' | 'group'
  units: SpatialUnit[]
  children: SpatialScope[]
  // Collapsed sections are atomic externally; their interior is not evaluated.
  skipped?: boolean
}
export type SpatialViolation = {
  code: 'overlap' | 'contact' | 'gap-not-fibonacci' | 'gap-below-min' | 'gap-above-max' | 'diagonal-projection'
  scopeId: string
  axis: Axis
  unitId: string
  neighborId: string
  gap: number
  expected: {min: number; max: number}
  message: string
}
export type SpatialReport = {ok: boolean; violations: SpatialViolation[]; scopes: number; unitCount: number; policy: SpacingPolicy}
export type SpatialInput = {
  placements: Pick<Placement, 'id' | 'x' | 'y' | 'width' | 'locked' | 'groupId' | 'groupPath' | 'sectionId'>[]
  sections?: Pick<Section, 'id' | 'parentId' | 'x' | 'y' | 'width' | 'height' | 'collapsed' | 'locked'>[]
  // Measured world heights. A placement without a measurement cannot be placed
  // in a row reliably, so the caller must supply the current rendered height.
  heights: Record<string, number>
}
const crossAxis = (axis: Axis): Axis => axis === 'x' ? 'y' : 'x'
const sizeOf = (axis: Axis): 'width' | 'height' => axis === 'x' ? 'width' : 'height'
const crossSize = (axis: Axis): 'width' | 'height' => axis === 'x' ? 'height' : 'width'
export const sectionVisibleHeight = (section: Pick<Section, 'height' | 'collapsed'>) => section.collapsed ? Math.min(section.height, COLLAPSED_SECTION_HEIGHT) : section.height
export function groupEnvelope<T extends {id: string; x: number; y: number; width: number; height: number; locked?: boolean}>(members: T[]) {
  const x = Math.min(...members.map(p => p.x)), y = Math.min(...members.map(p => p.y))
  return {x, y, width: Math.max(...members.map(p => p.x + p.width)) - x, height: Math.max(...members.map(p => p.y + p.height)) - y}
}
const validHeight = (value: unknown): value is number => finite(value) && value > 0 && value <= 1_000_000
function placementUnit(p: SpatialInput['placements'][number], heights: Record<string, number>, inheritedLocked = false): SpatialUnit {
  const height = validHeight(heights[p.id]) ? heights[p.id] : 80
  return {id: 'placement:' + p.id, kind: 'placement', x: p.x, y: p.y, width: p.width, height, locked: inheritedLocked || !!p.locked || pathOf(p as never).some(g => g.locked), members: [p.id]}
}
function sectionUnit(s: NonNullable<SpatialInput['sections']>[number]): SpatialUnit {
  return {id: 'section:' + s.id, kind: 'section', x: s.x, y: s.y, width: s.width, height: sectionVisibleHeight(s), locked: !!s.locked, members: [s.id]}
}
// Build the explicit hierarchy once: root, each visible section recursively and
// each nested group recursively. Containers appear only as one unit in their
// parent; their members are evaluated in their own child scope.
export function buildSpatialScopes(input: SpatialInput): SpatialScope[] {
  const sections = input.sections ?? []
  const sectionById = new Map(sections.map(s => [s.id, s]))
  const root = makeScope('root', 'root', input.placements.filter(p => !p.sectionId), [], sections.filter(s => !s.parentId), input.heights, sections)
  return [root]
  function withinSection(id: string | null | undefined, ancestor: string): boolean {
    const seen = new Set<string>()
    while (id && !seen.has(id)) {
      if (id === ancestor) return true
      seen.add(id); id = sectionById.get(id)?.parentId
    }
    return false
  }
  function makeScope(kind: SpatialScope['kind'], id: string, placements: SpatialInput['placements'], prefix: string[], childSections: typeof sections, heights: Record<string, number>, allSections: typeof sections, inheritedLocked = false): SpatialScope {
    const units: SpatialUnit[] = []
    const children: SpatialScope[] = []
    const groupsAtDepth = new Map<string, SpatialInput['placements']>()
    const loose: SpatialInput['placements'] = []
    for (const p of placements) {
      const path = pathOf(p as never)
      const group = path[prefix.length]
      if (group) groupsAtDepth.set(group.id, [...(groupsAtDepth.get(group.id) ?? []), p])
      else loose.push(p)
    }
    for (const p of loose) units.push(placementUnit(p, heights, inheritedLocked))
    for (const [groupId, members] of [...groupsAtDepth].sort(([a], [b]) => a.localeCompare(b))) {
      const envelope = groupEnvelope(members.map(p => placementUnit(p, heights)))
      units.push({id: 'group:' + groupId, kind: 'group', ...envelope, locked: inheritedLocked || members.some(p => p.locked || pathOf(p as never).some(g => g.locked)), members: members.map(p => p.id)})
      children.push(makeScope('group', 'group:' + groupId, members, [...prefix, groupId], [], heights, allSections, inheritedLocked))
    }
    for (const section of [...childSections].sort((a, b) => a.id.localeCompare(b.id))) {
      const envelopeLocked = inheritedLocked || !!section.locked || allSections.some(s => s.locked && withinSection(s.id, section.id)) || input.placements.some(p => withinSection(p.sectionId, section.id) && (p.locked || pathOf(p as never).some(g => g.locked)))
      units.push({...sectionUnit(section), locked: envelopeLocked})
      if (!section.collapsed) {
        const inside = input.placements.filter(p => (p.sectionId ?? null) === section.id)
        children.push(makeScope('section', 'section:' + section.id, inside, [], allSections.filter(s => s.parentId === section.id), heights, allSections, inheritedLocked || !!section.locked))
      } else children.push({id: 'section:' + section.id, kind: 'section', units: [], children: [], skipped: true})
    }
    return {id, kind, units, children}
  }
}
type Pair = {left: SpatialUnit; right: SpatialUnit; axis: Axis; gap: number; overlapped: boolean}
function crossOverlap(a: SpatialUnit, b: SpatialUnit, axis: Axis) {
  const cross = crossAxis(axis), dim = crossSize(axis)
  return Math.min(a[cross] + a[dim], b[cross] + b[dim]) - Math.max(a[cross], b[cross]) > GEOMETRY_EPSILON
}
// Immediate neighbours only: along the axis, the closest unit on each side whose
// perpendicular projection genuinely overlaps. Every documented row, column,
// tie, sparse and nested case reduces to these pairs; all-pairs is never used.
export function immediatePairs(units: SpatialUnit[], axis: Axis): Pair[] {
  const dim = sizeOf(axis), pairs: Pair[] = [], seen = new Set<string>()
  for (const unit of units) {
    const peers = units.filter(other => other.id !== unit.id && crossOverlap(unit, other, axis))
    const before = peers.filter(other => other[axis] + other[dim] <= unit[axis] + GEOMETRY_EPSILON).sort((a, b) => (b[axis] + b[dim]) - (a[axis] + a[dim]) || a.id.localeCompare(b.id))[0]
    const after = peers.filter(other => other[axis] >= unit[axis] + unit[dim] - GEOMETRY_EPSILON).sort((a, b) => a[axis] - b[axis] || a.id.localeCompare(b.id))[0]
    for (const [left, right] of [[before, unit], [unit, after]] as const) {
      if (!left || !right) continue
      const key = [axis, left.id, right.id].sort().join('|')
      if (seen.has(key)) continue
      seen.add(key)
      pairs.push({left, right, axis, gap: right[axis] - (left[axis] + left[dim]), overlapped: false})
    }
  }
  return pairs.sort((a, b) => a.axis.localeCompare(b.axis) || a.left.id.localeCompare(b.left.id) || a.right.id.localeCompare(b.right.id))
}
// Independent units may not touch or overlap on both projections. Overlap is
// detected once per unordered pair, independent of an axis lane.
export function overlapPairs(units: SpatialUnit[]): {left: SpatialUnit; right: SpatialUnit; gap: number}[] {
  const pairs: {left: SpatialUnit; right: SpatialUnit; gap: number}[] = []
  for (let i = 0; i < units.length; i++) for (let j = i + 1; j < units.length; j++) {
    const a = units[i], b = units[j]
    const gapX = b.x - (a.x + a.width), gapY = b.y - (a.y + a.height)
    const overlapX = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > GEOMETRY_EPSILON
    const overlapY = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y) > GEOMETRY_EPSILON
    if (overlapX && overlapY) pairs.push({left: a, right: b, gap: Math.min(gapX, gapY)})
  }
  return pairs
}
// Isolated diagonal neighbours constrain both independent projections (Q13):
// the horizontal edge gap and the vertical edge gap must each be valid; the
// Euclidean diagonal itself is never measured.
export function diagonalPairs(units: SpatialUnit[]): Pair[] {
  const pairs: Pair[] = [], seen = new Set<string>()
  for (const unit of units) {
    const isolated = (['x', 'y'] as const).every(axis => !units.some(other => other.id !== unit.id && crossOverlap(unit, other, axis)))
    if (!isolated) continue
    // Nearest in each quadrant by sum of edge projections; the actual
    // compliance test uses the two independent gaps, never diagonal length.
    const candidates = new Map<string, {other: SpatialUnit; gapX: number; gapY: number}>()
    for (const other of units) {
      if (other.id === unit.id) continue
      const gapX = Math.max(0, other.x - (unit.x + unit.width), unit.x - (other.x + other.width))
      const gapY = Math.max(0, other.y - (unit.y + unit.height), unit.y - (other.y + other.height))
      const quadrant = (other.x >= unit.x ? 'R' : 'L') + (other.y >= unit.y ? 'D' : 'U')
      const previous = candidates.get(quadrant)
      if (!previous || gapX + gapY < previous.gapX + previous.gapY || gapX + gapY === previous.gapX + previous.gapY && other.id.localeCompare(previous.other.id) < 0)
        candidates.set(quadrant, {other, gapX, gapY})
    }
    for (const {other, gapX, gapY} of candidates.values()) {
      const key = ['diagonal', unit.id, other.id].sort().join('|')
      if (seen.has(key)) continue
      seen.add(key)
      const [left, right] = [unit, other].sort((a, b) => a.id.localeCompare(b.id))
      pairs.push({left, right, axis: 'x', gap: gapX, overlapped: false}, {left, right, axis: 'y', gap: gapY, overlapped: false})
    }
  }
  return pairs
}
function describe(code: SpatialViolation['code'], gap: number, policy: SpacingPolicy, axis: Axis, diagonal = false): string {
  const measured = Math.round(gap * 1000) / 1000
  const where = diagonal ? ' diagonal projection' : axis === 'x' ? ' horizontal gap' : ' vertical gap'
  if (code === 'overlap') return 'Independent elements overlap at this ' + (axis === 'x' ? 'horizontal' : 'vertical') + ' projection.'
  if (code === 'contact') return 'Neighbouring elements touch; the minimum gap is ' + policy.minGap + '.'
  if (code === 'gap-below-min') return 'The' + where + ' of ' + measured + ' is below the configured minimum ' + policy.minGap + '.'
  if (code === 'gap-above-max') return 'The' + where + ' of ' + measured + ' exceeds the configured maximum ' + policy.maxGap + '.'
  return 'The' + where + ' of ' + measured + ' is not a Fibonacci value between ' + policy.minGap + ' and ' + policy.maxGap + '.'
}
function classify(pair: Pair, scopeId: string, policy: SpacingPolicy, diagonal = false): SpatialViolation | null {
  const violation = (code: SpatialViolation['code']): SpatialViolation => ({code, scopeId, axis: pair.axis, unitId: pair.left.id, neighborId: pair.right.id, gap: pair.gap, expected: {min: policy.minGap, max: policy.maxGap}, message: describe(code, pair.gap, policy, pair.axis, diagonal)})
  if (pair.overlapped || pair.gap < -GEOMETRY_EPSILON) return violation('overlap')
  const validGap = pair.gap > GEOMETRY_EPSILON && pair.gap >= policy.minGap - GEOMETRY_EPSILON && pair.gap <= policy.maxGap + GEOMETRY_EPSILON && Math.abs(nearestSequence(pair.gap, policy) - pair.gap) <= GEOMETRY_EPSILON
  if (validGap) return null
  if (pair.gap <= GEOMETRY_EPSILON) return violation('contact')
  if (pair.gap < policy.minGap - GEOMETRY_EPSILON) return violation('gap-below-min')
  if (pair.gap > policy.maxGap + GEOMETRY_EPSILON) return violation('gap-above-max')
  return violation(diagonal ? 'diagonal-projection' : 'gap-not-fibonacci')
}
export function evaluateScope(scope: SpatialScope, policy: SpacingPolicy): SpatialViolation[] {
  if (!policy.enabled || scope.skipped) return []
  const violations: SpatialViolation[] = []
  for (const axis of ['x', 'y'] as const) for (const pair of immediatePairs(scope.units, axis)) {
    const violation = classify(pair, scope.id, policy)
    if (violation) violations.push(violation)
  }
  for (const pair of overlapPairs(scope.units)) {
    violations.push({code: 'overlap', scopeId: scope.id, axis: 'x', unitId: pair.left.id, neighborId: pair.right.id, gap: pair.gap, expected: {min: policy.minGap, max: policy.maxGap}, message: describe('overlap', pair.gap, policy, 'x')})
  }
  for (const pair of diagonalPairs(scope.units)) {
    const violation = classify(pair, scope.id, policy, true)
    if (violation) violations.push(violation)
  }
  const seen = new Set<string>()
  return violations.filter(v => {
    const key = [v.code, v.axis, v.unitId, v.neighborId].sort().join('|')
    if (seen.has(key)) return false
    seen.add(key); return true
  }).sort((a, b) => a.scopeId.localeCompare(b.scopeId) || a.axis.localeCompare(b.axis) || a.unitId.localeCompare(b.unitId) || a.neighborId.localeCompare(b.neighborId) || a.code.localeCompare(b.code))
}
export function evaluateSpatial(input: SpatialInput, policy: SpacingPolicy): SpatialReport {
  const normal = normalizeSpacingPolicy(policy)
  const scopes = buildSpatialScopes(input)
  const violations: SpatialViolation[] = []
  let scopeCount = 0, unitCount = 0
  const walk = (scope: SpatialScope) => {
    if (scope.skipped) return
    scopeCount++; unitCount += scope.units.length
    violations.push(...evaluateScope(scope, normal))
    scope.children.forEach(walk)
  }
  scopes.forEach(walk)
  return {ok: violations.length === 0, violations, scopes: scopeCount, unitCount, policy: normal}
}
// True when two independent units are at least one valid gap apart on both
// projections, or share an allowed alignment. Used by the planner and by the
// Settings normalization preview.
export function unitsCompliant(a: SpatialUnit, b: SpatialUnit, policy: SpacingPolicy): boolean {
  const gapX = Math.max(0, b.x - (a.x + a.width), a.x - (b.x + b.width))
  const gapY = Math.max(0, b.y - (a.y + a.height), a.y - (b.y + b.height))
  const okay = (gap: number) => gap > GEOMETRY_EPSILON && gap >= policy.minGap - GEOMETRY_EPSILON && gap <= policy.maxGap + GEOMETRY_EPSILON && Math.abs(nearestSequence(gap, policy) - gap) <= GEOMETRY_EPSILON
  const overlap = a.x + a.width > b.x + GEOMETRY_EPSILON && b.x + b.width > a.x + GEOMETRY_EPSILON && a.y + a.height > b.y + GEOMETRY_EPSILON && b.y + b.height > a.y + GEOMETRY_EPSILON
  if (overlap) return false
  const alignedX = Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) > GEOMETRY_EPSILON
  const alignedY = Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y)) > GEOMETRY_EPSILON
  if (alignedY) return okay(gapX)
  if (alignedX) return okay(gapY)
  return okay(gapX) && okay(gapY)
}
// The deepest scope that contains every supplied placement identity as one
// atomic unit. The planner and drag preview use this so a gesture never repairs
// unrelated or legacy geometry outside its own scope.
export function scopeForSelection(input: SpatialInput, ids: string[], policy: SpacingPolicy): {scope: SpatialScope; moving: string[]} | null {
  const scopes: {scope: SpatialScope; depth: number}[] = []
  const walk = (scope: SpatialScope, depth: number) => { if (!scope.skipped) { scopes.push({scope, depth}); scope.children.forEach(child => walk(child, depth + 1)) } }
  buildSpatialScopes(input).forEach(scope => walk(scope, 0))
  const unique = [...new Set(ids)]
  const matches = scopes.filter(({scope}) => unique.every(id => scope.units.some(unit => unit.members.includes(id))))
  if (!matches.length) return null
  // A wholly selected container is one atomic unit in its parent scope; only a
  // partial selection of its members is planned inside the container.
  const atomic = matches.filter(({scope}) => {
    const unitIds = new Set(unique.map(id => scope.units.find(unit => unit.members.includes(id))!.id))
    if (unitIds.size !== 1) return false
    const unit = scope.units.find(candidate => candidate.id === [...unitIds][0])!
    return unit.members.length === unique.length && unique.every(id => unit.members.includes(id))
  })
  const chosen = (atomic.length ? atomic.sort((a, b) => a.depth - b.depth || a.scope.id.localeCompare(b.scope.id))[0] : matches.sort((a, b) => b.depth - a.depth || a.scope.id.localeCompare(b.scope.id))[0]).scope
  const moving = [...new Set(unique.map(id => chosen.units.find(unit => unit.members.includes(id))!.id))]
  void policy
  return {scope: chosen, moving}
}
export function unitRects(scope: SpatialScope): {id: string; x: number; y: number; width: number; height: number; locked: boolean}[] {
  return scope.units.map(unit => ({id: unit.id, x: unit.x, y: unit.y, width: unit.width, height: unit.height, locked: unit.locked}))
}
// Measurement helpers shared by Settings and the canvas overlay.
export function edgeDistance(a: SpatialUnit, b: SpatialUnit, axis: Axis): number {
  const dim = sizeOf(axis)
  return Math.max(0, b[axis] - (a[axis] + a[dim]), a[axis] - (b[axis] + b[dim]))
}
export function measureSpacing(scope: SpatialScope, axis: Axis, policy: SpacingPolicy) {
  return immediatePairs(scope.units, axis).map(pair => ({axis, from: pair.left.id, to: pair.right.id, distance: pair.gap, compliant: Math.abs(nearestSequence(pair.gap, policy) - pair.gap) <= GEOMETRY_EPSILON && pair.gap >= policy.minGap - GEOMETRY_EPSILON && pair.gap <= policy.maxGap + GEOMETRY_EPSILON && pair.gap > GEOMETRY_EPSILON}))
}
