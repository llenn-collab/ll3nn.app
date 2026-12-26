import {GEOMETRY_EPSILON, nearestSequence, normalizeSpacingPolicy, reflowStrategies, sequenceWithin, immediatePairs, diagonalPairs, overlapPairs, evaluateScope, buildSpatialScopes, unitRects, type SpatialInput, type Axis, type ReflowStrategy, type SpacingPolicy, type SpatialUnit} from './spatialGrammar'
// Shared deterministic planning/commit engine (Wayfinder #28).
// Every mutation asks for a world-coordinate plan; the planner validates the
// complete post-mutation geometry against the strict Fibonacci oracle before a
// transaction may commit. Infeasible requests return the untouched input and a
// reason, so the caller retains the last valid arrangement and the user's text.
export type PlanRect = {id: string; x: number; y: number; width: number; height: number; locked: boolean}
export type PlanStep = {axis: Axis; unitId: string; from: number; to: number; gap: number; neighborId: string; reason: string}
export type PlanFailure = 'invalid' | 'locked' | 'infeasible' | 'cancelled' | 'budget'
export type PlanResult =
  | {ok: true; units: PlanRect[]; steps: PlanStep[]; strategy: ReflowStrategy}
  | {ok: false; code: PlanFailure; reason: string; units: PlanRect[]; steps: PlanStep[]; strategy: ReflowStrategy}
export type PlanInput = {
  units: PlanRect[]
  moving: string[]
  desired?: Record<string, Partial<Pick<PlanRect, 'x' | 'y' | 'width' | 'height'>>>
  policy: SpacingPolicy
  strategy?: ReflowStrategy
  cancel?: () => boolean
  maxSteps?: number
}
const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value)
const sizeOf = (axis: Axis) => axis === 'x' ? 'width' : 'height'
const crossAxis = (axis: Axis): Axis => axis === 'x' ? 'y' : 'x'
const crossSize = (axis: Axis) => axis === 'x' ? 'height' : 'width'
const clone = (units: PlanRect[]): PlanRect[] => units.map(unit => ({...unit}))
const pairKey = (axis: Axis, a: string, b: string) => [axis, a, b].join('|')
function crossOverlap(a: PlanRect, b: PlanRect, axis: Axis) {
  const cross = crossAxis(axis), dim = crossSize(axis)
  return Math.min(a[cross] + a[dim], b[cross] + b[dim]) - Math.max(a[cross], b[cross]) > GEOMETRY_EPSILON
}
// Immediate neighbours in one axis lane. The planner never reasons about all
// pairs, only the units that can actually constrain each other.
export type PlanPair = {axis: Axis; left: PlanRect; right: PlanRect; gap: number}
function asSpatial(units: PlanRect[]): SpatialUnit[] {
  return units.map(unit => ({...unit, kind: 'placement', members: [unit.id]}))
}
export function planPairs(units: PlanRect[], axis: Axis): PlanPair[] {
  const spatial = asSpatial(units), dim = sizeOf(axis), pairs = new Map<string, PlanPair>()
  const add = (a: PlanRect, b: PlanRect, gap?: number) => {
    const [left, right] = [a, b].sort((a, b) => a[axis] - b[axis] || a.id.localeCompare(b.id))
    const key = pairKey(axis, left.id, right.id)
    pairs.set(key, {axis, left, right, gap: gap ?? right[axis] - (left[axis] + left[dim])})
  }
  // Use the same sibling adjacency and projected distances as the oracle.
  for (const pair of immediatePairs(spatial, axis)) add(pair.left, pair.right, pair.gap)
  for (const pair of diagonalPairs(spatial)) if (pair.axis === axis) add(pair.left, pair.right, pair.gap)
  for (const {left, right} of overlapPairs(spatial)) {
    const x = Math.min(left.x + left.width, right.x + right.width) - Math.max(left.x, right.x)
    const y = Math.min(left.y + left.height, right.y + right.height) - Math.max(left.y, right.y)
    if (axis === (x <= y ? 'x' : 'y')) add(left, right)
  }
  return [...pairs.values()].sort((a, b) => a.axis.localeCompare(b.axis) || a.left.id.localeCompare(b.left.id) || a.right.id.localeCompare(b.right.id))
}
export function gapIsValid(gap: number, policy: SpacingPolicy): boolean {
  if (!(gap > GEOMETRY_EPSILON)) return false
  if (gap < policy.minGap - GEOMETRY_EPSILON || gap > policy.maxGap + GEOMETRY_EPSILON) return false
  return Math.abs(nearestSequence(gap, policy) - gap) <= GEOMETRY_EPSILON
}
function overlaps(a: PlanRect, b: PlanRect) {
  return a.x + a.width > b.x + GEOMETRY_EPSILON && b.x + b.width > a.x + GEOMETRY_EPSILON && a.y + a.height > b.y + GEOMETRY_EPSILON && b.y + b.height > a.y + GEOMETRY_EPSILON
}
function collides(units: PlanRect[], changed: Set<string>): boolean {
  for (const a of units) {
    if (!changed.has(a.id)) continue
    for (const b of units) if (a.id !== b.id && overlaps(a, b)) return true
  }
  return false
}
function validate(input: PlanInput): string | null {
  if (!Array.isArray(input.units) || !input.units.length || input.units.length > 10000) return 'Invalid layout'
  const ids = new Set<string>()
  for (const unit of input.units) {
    if (!unit || typeof unit.id !== 'string' || !unit.id || ids.has(unit.id)) return 'Invalid layout identity'
    ids.add(unit.id)
    if (![unit.x, unit.y, unit.width, unit.height].every(finite) || unit.width <= 0 || unit.height <= 0) return 'Invalid layout geometry'
  }
  if (!Array.isArray(input.moving) || !input.moving.length || input.moving.some(id => !ids.has(id))) return 'Invalid moving selection'
  for (const [id, patch] of Object.entries(input.desired ?? {})) {
    if (!ids.has(id)) return 'Unknown desired geometry'
    if (!patch || Object.entries(patch).some(([key, value]) => !['x', 'y', 'width', 'height'].includes(key) || !finite(value))) return 'Invalid desired geometry'
    if ((patch.width !== undefined && patch.width <= 0) || (patch.height !== undefined && patch.height <= 0)) return 'Invalid desired geometry'
  }
  return null
}
function targetGap(pair: PlanPair, policy: SpacingPolicy, strategy: ReflowStrategy, original?: number): number {
  if (strategy === 'compact') return policy.minGap
  if (strategy === 'spacious') return policy.maxGap
  if (strategy === 'preserve-spacing' && original !== undefined && original > GEOMETRY_EPSILON && original >= policy.minGap - GEOMETRY_EPSILON && original <= policy.maxGap + GEOMETRY_EPSILON && Math.abs(nearestSequence(original, policy) - original) <= GEOMETRY_EPSILON) return original
  return nearestSequence(pair.gap, policy)
}
// Position a single unlocked unit so that its gap to one side becomes `target`
// while its other immediate gap and every collision check stay valid.
function positionUnit(units: PlanRect[], unit: PlanRect, axis: Axis, target: number, anchor: PlanRect, relative: 'before' | 'after', policy: SpacingPolicy): boolean {
  if (unit.locked) return false
  const dim = sizeOf(axis)
  const start = relative === 'before' ? anchor[axis] - target - unit[dim] : anchor[axis] + anchor[dim] + target
  if (!finite(start)) return false
  const trial = clone(units), next = trial.find(candidate => candidate.id === unit.id)!
  const from = next[axis]
  next[axis] = start
  if (Math.abs(start - from) <= GEOMETRY_EPSILON) return false
  for(const peer of units){
    if(peer.id===unit.id||!crossOverlap(unit,peer,axis))continue
    if(unit[axis]+unit[dim]<=peer[axis]+GEOMETRY_EPSILON&&next[axis]>=peer[axis]+peer[dim]-GEOMETRY_EPSILON)return false
    if(peer[axis]+peer[dim]<=unit[axis]+GEOMETRY_EPSILON&&next[axis]+next[dim]<=peer[axis]+GEOMETRY_EPSILON)return false
  }
  for (const pair of planPairs(trial, axis)) if ((pair.left.id === unit.id || pair.right.id === unit.id) && !gapIsValid(pair.gap, policy)) return false
  if (collides(trial, new Set([unit.id]))) return false
  units.find(candidate => candidate.id === unit.id)![axis] = start
  return true
}
// Translate the complete chain on one side of a violating pair. Topology is
// preserved (relative order and internal gaps are rigid) and locked members
// make the whole translation infeasible rather than partially applied.
function translateChain(units: PlanRect[], pair: PlanPair, policy: SpacingPolicy, target: number, side: 'left' | 'right'): {steps: PlanStep[]} | null {
  const axis = pair.axis, dim = sizeOf(axis), margin = GEOMETRY_EPSILON
  const lane = units.filter(unit => crossOverlap(unit, pair.left, axis) || crossOverlap(unit, pair.right, axis))
  const chain = side === 'right'
    ? lane.filter(unit => unit[axis] >= pair.right[axis] - margin).sort((a, b) => a[axis] - b[axis])
    : lane.filter(unit => unit[axis] + unit[dim] <= pair.left[axis] + pair.left[dim] + margin).sort((a, b) => a[axis] - b[axis])
  if (!chain.length || chain.some(unit => unit.locked)) return null
  const delta = side === 'right'
    ? (pair.left[axis] + pair.left[dim] + target) - pair.right[axis]
    : (pair.right[axis] - target) - (pair.left[axis] + pair.left[dim])
  if (!finite(delta) || Math.abs(delta) <= GEOMETRY_EPSILON) return null
  const changed = new Set(chain.map(unit => unit.id))
  const trial = clone(units)
  for (const unit of trial) if (changed.has(unit.id)) unit[axis] += delta
  if (collides(trial, changed)) return null
  const beforeInvalid = new Set(planPairs(units, axis).filter(candidate => !gapIsValid(candidate.gap, policy)).map(candidate => pairKey(axis, candidate.left.id, candidate.right.id)))
  for (const candidate of planPairs(trial, axis)) {
    if (!changed.has(candidate.left.id) && !changed.has(candidate.right.id)) continue
    if (gapIsValid(candidate.gap, policy)) continue
    if (!beforeInvalid.has(pairKey(axis, candidate.left.id, candidate.right.id))) return null
  }
  const steps = chain.map(unit => ({axis, unitId: unit.id, from: unit[axis], to: unit[axis] + delta, gap: target, neighborId: side === 'right' ? pair.left.id : pair.right.id, reason: side === 'right' ? 'Shift right chain' : 'Shift left chain'}))
  for (const unit of units) if (changed.has(unit.id)) unit[axis] += delta
  return {steps}
}
export function planSpacing(input: PlanInput): PlanResult {
  const strategy: ReflowStrategy = reflowStrategies.includes(input.strategy as ReflowStrategy) ? input.strategy as ReflowStrategy : 'adaptive'
  const policy = normalizeSpacingPolicy(input.policy)
  const original = clone(input.units ?? [])
  const failure = (code: PlanFailure, reason: string): PlanResult => ({ok: false, code, reason, units: original, steps: [], strategy})
  if (input.cancel?.()) return failure('cancelled', 'The operation was cancelled.')
  const invalid = validate(input)
  if (invalid) return failure('invalid', invalid)
  const desired = input.desired ?? {}
  const candidate = clone(original)
  for (const unit of candidate) {
    const patch = desired[unit.id]
    if (!patch) continue
    const next = {...unit, ...patch}
    if (unit.locked && (['x', 'y', 'width', 'height'] as const).some(key => patch[key] !== undefined && Math.abs((patch[key] as number) - unit[key]) > GEOMETRY_EPSILON)) return failure('locked', 'Locked material blocks arrangement')
    Object.assign(unit, next)
  }
  if (!policy.enabled) return {ok: true, units: candidate, steps: [], strategy}
  const affected = new Set([...input.moving, ...(input.desired ? Object.keys(input.desired) : [])])
  const originalGaps = new Map<string, number>()
  for (const pair of [...planPairs(original, 'x'), ...planPairs(original, 'y')]) originalGaps.set(pairKey(pair.axis, pair.left.id, pair.right.id), pair.gap)
  const wasInvalid=(pair:PlanPair)=>{
    const gap=originalGaps.get(pairKey(pair.axis,pair.left.id,pair.right.id))
    return gap!==undefined&&!gapIsValid(gap,policy)
  }

  // A normalization request has no requested geometry: prefer translating the
  // later chain so earlier anchors stay where the owner placed them.
  const preferChain = !Object.keys(desired).length
  const repaired = new Map<string, number>()
  const steps: PlanStep[] = []
  const maxSteps = Math.max(1, Math.min(input.maxSteps ?? 128, 4096))
  for (let step = 0; step < maxSteps; step++) {
    if (input.cancel?.()) return failure('cancelled', 'The operation was cancelled.')
    const violations = (['x', 'y'] as const).flatMap(axis => planPairs(candidate, axis).filter(pair => !gapIsValid(pair.gap, policy))).filter(pair => affected.has(pair.left.id) || affected.has(pair.right.id) || !wasInvalid(pair))
    // Moving an intervening unit may expose an invalid gap between previously
    // non-adjacent stationary units. This is not a grandfathered legacy gap.
    for(const pair of violations)if(!wasInvalid(pair)&&!affected.has(pair.left.id)&&!affected.has(pair.right.id)){
      affected.add(pair.left.id);affected.add(pair.right.id)
    }
    if (!violations.length) {
      const remaining = evaluateScope({id: 'plan', kind: 'root', units: asSpatial(candidate), children: []}, policy).filter(v => affected.has(v.unitId) || affected.has(v.neighborId))
      if (remaining.length) return failure('infeasible', remaining[0].message)
      return {ok: true, units: candidate, steps, strategy}
    }
    const pair = violations[0]
    const key = pairKey(pair.axis, pair.left.id, pair.right.id)
    const target = targetGap(pair, policy, strategy, originalGaps.get(key))
    if (repaired.get(key) === target && gapIsValid(target, policy)) return failure('infeasible', 'Touching spacing constraints cannot both be satisfied without moving locked material.')
    let applied = false
    const translate = () => {
      if (strategy === 'preserve-positions') return false
      const sides: ('left' | 'right')[] = preferChain ? ['right', 'left'] : ['left', 'right']
      for (const side of sides) {
        const translation = translateChain(candidate, pair, policy, target, side)
        if (translation) {steps.push(...translation.steps);return true}
      }
      return false
    }
    // Prefer moving the later unit on equal displacement so earlier anchors stay stable.
    const movable = [pair.right, pair.left].filter(unit => affected.has(unit.id) && !unit.locked)
    const reposition = () => {
      // A nearest individual gap may make the opposite fixed gap invalid.
      // Search the remaining configured sequence before moving neighbours.
      const alternatives=sequenceWithin(policy).filter(gap=>gap!==target).sort((a,b)=>strategy==='compact'?a-b:strategy==='spacious'?b-a:Math.abs(a-pair.gap)-Math.abs(b-pair.gap)||b-a)
      for (const gap of [target,...alternatives]) for (const unit of movable) {
        const anchor=unit.id===pair.left.id?pair.right:pair.left
        const from=unit[pair.axis]
        if (positionUnit(candidate,unit,pair.axis,gap,anchor,unit.id===pair.left.id?'before':'after',policy)) {
          const moved = candidate.find(candidateUnit => candidateUnit.id === unit.id)!
          steps.push({axis: pair.axis, unitId: unit.id, from, to: moved[pair.axis], gap, neighborId: anchor.id, reason: 'Reposition moving unit; neighbours fixed'})
          return true
        }
      }
      return false
    }
    if (preferChain) applied = translate() || reposition()
    else applied = reposition() || translate()
    if (!applied) return failure('infeasible', 'The nearest valid spacing needs locked or displaced neighbours; existing geometry retained.')
    repaired.set(key, target)
    for (const change of steps) affected.add(change.unitId)
    void step
  }
  return failure('budget', 'The bounded spacing search did not converge; existing geometry retained.')
}
// Every documented mutation path funnels through planSpacing. These adapters
// keep the call sites explicit about what the gesture changed.
export function planMove(input: {units: PlanRect[]; ids: string[]; delta: {x: number; y: number}; policy: SpacingPolicy; strategy?: ReflowStrategy; cancel?: () => boolean}): PlanResult {
  const moving = new Set(input.ids)
  const desired: Record<string, Partial<Pick<PlanRect, 'x' | 'y'>>> = Object.fromEntries(input.units.filter(unit => moving.has(unit.id)).map(unit => [unit.id, {x: unit.x + input.delta.x, y: unit.y + input.delta.y}]))
  return planSpacing({units: input.units, moving: input.ids, desired, policy: input.policy, strategy: input.strategy, cancel: input.cancel})
}
export function planResize(input: {units: PlanRect[]; id: string; width?: number; height?: number; x?: number; y?: number; policy: SpacingPolicy; strategy?: ReflowStrategy; cancel?: () => boolean}): PlanResult {
  const patch: Partial<Pick<PlanRect, 'x' | 'y' | 'width' | 'height'>> = {}
  if (input.width !== undefined) patch.width = input.width
  if (input.height !== undefined) patch.height = input.height
  if (input.x !== undefined) patch.x = input.x
  if (input.y !== undefined) patch.y = input.y
  return planSpacing({units: input.units, moving: [input.id], desired: {[input.id]: patch}, policy: input.policy, strategy: input.strategy, cancel: input.cancel})
}
// Explicit, undoable Normalize canvas spacing (Q54). Only invalid gaps are
// repaired; a locked blocker is reported rather than silently relaxed.
export function planNormalize(units: PlanRect[], policy: SpacingPolicy, cancel?: () => boolean): PlanResult {
  return planSpacing({units, moving: units.map(unit => unit.id), policy, strategy: 'adaptive', cancel, maxSteps: Math.max(64, units.length * 8)})
}
export function describePlanFailure(result: Extract<PlanResult, {ok: false}>): string {
  if (result.code === 'locked') return 'Unlock the protected material or section first.'
  if (result.code === 'cancelled') return 'Arrangement cancelled.'
  if (result.code === 'budget') return 'This arrangement is too constrained to resolve automatically.'
  if (result.code === 'invalid') return result.reason
  return result.reason
}
// Benchmarkable budget: the planner is linear in immediate neighbour pairs per
// repair pass. Expose the theoretical bound so tests can assert the limit.
export function planBudget(unitCount: number) {
  return {passes: Math.max(64, unitCount * 8), pairChecksPerPass: unitCount * 4}
}
void sequenceWithin

// Place a generated batch as independent units, preserving its internal
// offsets. Test the actual member geometry, not only its bounding rectangle.
// Search is bounded; never accept a new violation when the budget runs out.
export function planBatchTranslation(fixed:PlanRect[],batch:PlanRect[],policy:SpacingPolicy,maxTrials=2048,previous?:PlanRect[]):PlanRect[]{
  if(!policy.enabled||!batch.length)return clone(batch)
  const moving=new Set(batch.map(u=>u.id))
  const violations=(units:PlanRect[])=>evaluateScope({id:'batch',kind:'root',units:asSpatial(units),children:[]},policy)
  const legacy=previous?violations(previous):[]
  const check=(units:PlanRect[])=>violations(units).every(v=>!moving.has(v.unitId)&&!moving.has(v.neighborId)&&(!previous||legacy.some(old=>old.axis===v.axis&&old.code===v.code&&old.unitId===v.unitId&&old.neighborId===v.neighborId&&Math.abs(old.gap-v.gap)<=GEOMETRY_EPSILON)))
  const baseline=clone(batch)
  if(check([...fixed,...baseline]))return baseline
  // A rigid translation cannot repair an invalid internal arrangement.
  if(!check(baseline))throw new Error('Generated batch has invalid internal spacing')
  const candidates=(axis:Axis)=>{
    const dim=sizeOf(axis),values=new Set<number>([0])
    for(const a of fixed)for(const b of batch){
      for(const gap of sequenceWithin(policy)){
        values.add(a[axis]+a[dim]+gap-b[axis])
        values.add(a[axis]-gap-b[axis]-b[dim])
      }
      // Align projections without creating an independent touching edge.
      values.add(a[axis]-b[axis]);values.add(a[axis]+a[dim]-b[axis]-b[dim])
    }
    return [...values].filter(finite).sort((a,b)=>Math.abs(a)-Math.abs(b)||b-a)
  }
  if(fixed.length*batch.length>10000)throw new Error('Batch placement exceeds the bounded spacing search')
  const xs=candidates('x'),ys=candidates('y')
  // Merge sorted per-x candidate sequences without constructing their product.
  const queue=xs.slice(0,maxTrials).map(x=>({x,j:0}))
  // At equal displacement prefer the larger compliant exterior gaps,
  // independent of which side of a stationary neighbor the batch occupies.
  const score=(trial:PlanRect[])=>{const pairs=(['x','y'] as const).flatMap(axis=>planPairs([...fixed,...trial],axis));return pairs.filter(p=>moving.has(p.left.id)!==moving.has(p.right.id)).reduce((sum,p)=>sum+p.gap,0)}
  let best:PlanRect[]|undefined,bestDistance=Infinity,bestScore=-Infinity
  for(let n=0;n<maxTrials&&queue.length;n++){
    queue.sort((a,b)=>a.x*a.x+ys[a.j]**2-b.x*b.x-ys[b.j]**2||b.x-a.x||ys[b.j]-ys[a.j])
    const next=queue.shift()!,dy=ys[next.j],dx=next.x,distance=dx*dx+dy*dy
    if(distance>bestDistance+GEOMETRY_EPSILON)break
    if(++next.j<ys.length)queue.push(next)
    if(!dx&&!dy)continue
    const trial=batch.map(u=>({...u,x:u.x+dx,y:u.y+dy}))
    if(check([...fixed,...trial])){
      const rank=score(trial)
      if(distance<bestDistance-GEOMETRY_EPSILON||!best||rank>bestScore){best=trial;bestDistance=distance;bestScore=rank}
    }
  }
  if(best)return best
  // A crowded local neighborhood can consume the near-origin budget. Try
  // the four exterior lanes with top/left alignment and the configured gap
  // before declaring infeasibility. The actual member oracle still decides.
  const min=(units:PlanRect[],axis:Axis)=>Math.min(...units.map(u=>u[axis]))
  const max=(units:PlanRect[],axis:Axis)=>Math.max(...units.map(u=>u[axis]+u[sizeOf(axis)]))
  const exterior:{dx:number;dy:number}[]=[]
  for(const axis of ['x','y'] as const){
    const cross=crossAxis(axis)
    const crossOffsets=[0,min(fixed,cross)-min(batch,cross),max(fixed,cross)-max(batch,cross)]
    for(const gap of [...new Set([policy.preferredGap,...sequenceWithin(policy)])]){
      for(const shift of [max(fixed,axis)+gap-min(batch,axis),min(fixed,axis)-gap-max(batch,axis)]){
        for(const aligned of crossOffsets)exterior.push(axis==='x'?{dx:shift,dy:aligned}:{dx:aligned,dy:shift})
      }
    }
  }
  exterior.sort((a,b)=>a.dx*a.dx+a.dy*a.dy-b.dx*b.dx-b.dy*b.dy||b.dx-a.dx||b.dy-a.dy)
  for(const {dx,dy} of exterior){
    const trial=batch.map(u=>({...u,x:u.x+dx,y:u.y+dy}))
    if(check([...fixed,...trial]))return trial
  }
  throw new Error('No compliant batch position found within the bounded spacing search')
}

// Renderer and database use this exact adapter for independent root units.
// Other containers remain atomic obstacles until their collective transaction
// path can translate the entire subtree.
export function planIndependentGeometry(input:SpatialInput,changes:Record<string,Partial<Pick<PlanRect,'x'|'y'|'width'|'height'>>>,policy:SpacingPolicy):PlanResult{
  const scope=buildSpatialScopes(input)[0],desired=Object.fromEntries(Object.entries(changes).map(([id,g])=>['placement:'+id,g]))
  const moving=Object.keys(desired),selected=new Set(moving),units=unitRects(scope).map(u=>({...u,locked:u.locked||!u.id.startsWith('placement:')}))
  const planFor=(fixed:boolean)=>planSpacing({units:units.map(u=>({...u,locked:u.locked||fixed&&!selected.has(u.id)})),moving,desired,policy,strategy:policy.reflowStrategy})
  const first=planFor(true)
  return first.ok||policy.reflowStrategy==='preserve-positions'?first:planFor(false)
}
