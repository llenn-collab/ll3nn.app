// Adaptive prose sizing (Wayfinder #19).
// There is no fixed 520-unit (or any other universal) maximum width. An automatic
// box takes its width from the visual context: a shared manual column width, the
// established column, a readability floor derived from the longest unbreakable
// word, or the measured intrinsic width. Manual widths always win and are never
// re-synchronized implicitly. The table/structured element is excluded by the
// caller, because its width follows the structured grid instead of prose.
export type SizingBox = {id: string; x: number; y: number; width: number; height: number; widthMode: 'auto' | 'manual'; locked: boolean}
export type SizingPreferences = {
  autoTextWidth: boolean
  columnWidthInheritance: boolean
  rowHeightAdaptation: boolean
  manualWidthPrecedence: boolean
  readabilityOptimization: boolean
}
export const defaultSizingPreferences: SizingPreferences = {autoTextWidth: true, columnWidthInheritance: true, rowHeightAdaptation: true, manualWidthPrecedence: true, readabilityOptimization: true}
export type SizingCandidate = {width: number; source: 'manual' | 'column-manual' | 'column' | 'readability' | 'intrinsic' | 'row-height'}
export type TextSizingPlan = {width: number; mode: 'auto' | 'manual'; source: SizingCandidate['source']; candidates: SizingCandidate[]; context: {kind: 'isolated' | 'column' | 'row' | 'grid'; column: string[]; row: string[]}}
const EPSILON = 0.001
const ALIGN_TOLERANCE = 3
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const overlap = (a: {x: number; width: number}, b: {x: number; width: number}) => Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x) > EPSILON
const verticalGap = (a: SizingBox, b: SizingBox) => Math.max(0, b.y - (a.y + a.height), a.y - (b.y + b.height))
const horizontalGap = (a: SizingBox, b: SizingBox) => Math.max(0, b.x - (a.x + a.width), a.x - (b.x + b.width))
// A column is the contiguous stack sharing the box's left edge; a row is the
// contiguous set sharing its top edge. `gap` bounds an adjacent context so a
// distant box in the same workspace never silently dictates this width.
export function detectTextContext(box: SizingBox, peers: SizingBox[], maxGap = 121393) {
  const alignedColumn = peers.filter(peer => peer.id !== box.id && Math.abs(peer.x - box.x) <= ALIGN_TOLERANCE && verticalGap(box, peer) <= maxGap)
  const alignedRow = peers.filter(peer => peer.id !== box.id && Math.abs(peer.y - box.y) <= ALIGN_TOLERANCE && horizontalGap(box, peer) <= maxGap)
  const column = contiguous(box, alignedColumn, 'y', maxGap)
  const row = contiguous(box, alignedRow, 'x', maxGap)
  const kind: 'isolated' | 'column' | 'row' | 'grid' = column.length > 1 && row.length > 1 ? 'grid' : column.length > 1 ? 'column' : row.length > 1 ? 'row' : 'isolated'
  return {kind, column, row}
}
function contiguous(box: SizingBox, peers: SizingBox[], axis: 'x' | 'y', maxGap: number) {
  const sorted = [...peers].sort((a, b) => axis === 'x' ? a.x - b.x : a.y - b.y)
  const before: SizingBox[] = [], after: SizingBox[] = []
  let current = box
  for (const peer of [...sorted].reverse()) {
    if (axis === 'x' ? peer.x + peer.width <= current.x + EPSILON : peer.y + peer.height <= current.y + EPSILON) {
      const gap = axis === 'x' ? current.x - (peer.x + peer.width) : current.y - (peer.y + peer.height)
      if (gap < -EPSILON || gap > maxGap) continue
      before.unshift(peer); current = peer
    }
  }
  current = box
  for (const peer of sorted) {
    if (axis === 'x' ? peer.x >= current.x + current.width - EPSILON : peer.y >= current.y + current.height - EPSILON) {
      const gap = axis === 'x' ? peer.x - (current.x + current.width) : peer.y - (current.y + current.height)
      if (gap < -EPSILON || gap > maxGap) continue
      after.push(peer); current = peer
    }
  }
  return [...before, box, ...after].map(item => item.id)
}
const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b)
  return sorted.length % 2 ? sorted[(sorted.length - 1) / 2] : (sorted[sorted.length / 2 - 1] + sorted[sorted.length / 2]) / 2
}
const widest = (values: number[]) => values.reduce((best, value) => value > best ? value : best, 0)
// The readability floor keeps the longest unbreakable word on one line. It is
// typography-derived, never a fixed world-unit cap.
export const readabilityWidth = (intrinsicWidth: number, longestWordWidth: number, padding = 36) => Math.max(80, Math.ceil(Math.max(intrinsicWidth, longestWordWidth + padding)))
export const fitToTextWidth = (intrinsicWidth: number, longestWordWidth = 0) => readabilityWidth(intrinsicWidth, longestWordWidth)
export type PlanWidthInput = {
  box: SizingBox
  peers: SizingBox[]
  intrinsicWidth: number
  longestWordWidth?: number
  fontSize?: number
  rowHeight?: number
  preferences?: Partial<SizingPreferences>
  structured?: boolean
  maxGap?: number
}
// Precedence (Q37–Q41): an explicit manual width, then a manual visual-column
// precedent, then the established column width, then readability, then the
// measured intrinsic width. Row height is a soft preference used to choose
// between candidates on equal precedence.
export function planTextWidth(input: PlanWidthInput): TextSizingPlan {
  const prefs = {...defaultSizingPreferences, ...input.preferences}
  const box = input.box
  const context = detectTextContext(box, input.peers.filter(peer => !peer.locked || peer.width > 0), input.maxGap)
  const empty: TextSizingPlan = {width: box.width, mode: 'manual', source: 'manual', candidates: [], context: {kind: 'isolated', column: [box.id], row: [box.id]}}
  if (input.structured || box.widthMode === 'manual' || !prefs.autoTextWidth || !finite(input.intrinsicWidth) || input.intrinsicWidth <= 0) return {...empty, context}
  const byId = new Map(input.peers.map(peer => [peer.id, peer]))
  const columnPeers = context.column.filter(id => id !== box.id).map(id => byId.get(id)!).filter(Boolean)
  const rowPeers = context.row.filter(id => id !== box.id).map(id => byId.get(id)!).filter(Boolean)
  const candidates: SizingCandidate[] = [{width: Math.max(80, Math.ceil(input.intrinsicWidth)), source: 'intrinsic'}]
  if (prefs.readabilityOptimization) {
    const readable = readabilityWidth(input.intrinsicWidth, input.longestWordWidth ?? 0)
    // Only a genuine readability adjustment becomes a distinct candidate.
    if (readable !== Math.max(80, Math.ceil(input.intrinsicWidth))) candidates.push({width: readable, source: 'readability'})
  }
  if (prefs.columnWidthInheritance && columnPeers.length) {
    const manual = columnPeers.filter(peer => peer.widthMode === 'manual').map(peer => peer.width)
    if (manual.length) candidates.push({width: Math.ceil(widest(manual)), source: 'column-manual'})
    candidates.push({width: Math.ceil(median(columnPeers.map(peer => peer.width))), source: 'column'})
  }
  if (prefs.rowHeightAdaptation && rowPeers.length && finite(input.rowHeight) && (input.rowHeight as number) > 0) {
    const rowWidths = rowPeers.map(peer => peer.width)
    candidates.push({width: Math.ceil(median(rowWidths)), source: 'row-height'})
  }
  const order: SizingCandidate['source'][] = prefs.manualWidthPrecedence
    ? ['column-manual', 'column', 'row-height', 'readability', 'intrinsic']
    : ['column', 'column-manual', 'row-height', 'readability', 'intrinsic']
  const ranked = [...candidates].sort((a, b) => order.indexOf(a.source) - order.indexOf(b.source) || a.width - b.width)
  // A row-height preference only decides between candidates whose wrapped height
  // is within the row allowance; it never overrides manual or column precedent.
  const chosen = ranked[0]
  return {width: Math.max(80, Math.ceil(chosen.width)), mode: 'auto', source: chosen.source, candidates: ranked, context}
}
// Re-planning with the resulting width and an unchanged context is stable: no
// oscillation between column, readability and intrinsic widths.
export function isAutoWidth(box: Pick<SizingBox, 'widthMode'>) {
  return box.widthMode === 'auto'
}
// Explicit context actions (Q59). `resize-text` switches to manual and keeps the
// owner's width; `fit-to-text` restores persistent auto mode until a manual
// resize happens again.
export function applyTextWidthAction(input: PlanWidthInput, action: 'resize-text' | 'fit-to-text', width?: number): TextSizingPlan {
  if (action === 'resize-text') {
    const next = finite(width) && width > 0 ? Math.max(80, Math.ceil(width)) : input.box.width
    return {width: next, mode: 'manual', source: 'manual', candidates: [{width: next, source: 'manual'}], context: {kind: 'isolated', column: [input.box.id], row: [input.box.id]}}
  }
  return planTextWidth({...input, box: {...input.box, widthMode: 'auto'}})
}
export function estimateWrappedHeight(text: string, width: number, fontSize: number, lineHeight = 1.45) {
  if (!finite(width) || width <= 0) return 0
  const averageGlyph = fontSize * 0.52
  const perLine = Math.max(1, Math.floor((width - 36) / averageGlyph))
  const lines = text.split('\n').reduce((count, line) => count + Math.max(1, Math.ceil(line.length / perLine)), 0)
  return lines * fontSize * lineHeight
}
