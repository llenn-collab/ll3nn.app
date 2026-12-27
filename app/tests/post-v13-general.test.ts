import {expect,test} from 'vitest'
import {normalizeGeneral,resolveStartup,resolveCreationDefaults,resolveCaptureDestination} from '../src/core/generalPreferences'
import {readUISettings,updateUISettings,defaultUISettings} from '../src/core/preferences'
import type {Navigation} from '../src/core/commands'
import type {Workspace} from '../src/core/types'
const live=[{id:'a',kind:'Canvas',name:'A'},{id:'b',kind:'Universe',name:'B'},{id:'c',kind:'Canvas',name:'C'}] as Workspace[]
const nav={projects:[{id:'p',name:'P',createdAt:0},{id:'q',name:'Q',createdAt:0}],membership:{a:'p',b:'p',c:'q'},recent:['b','a','c'],pinned:[],settled:[]} as Navigation
test('normalizes missing, malformed and legacy general defaults',()=>{
 expect(normalizeGeneral(null)).toMatchObject({startup:'last',defaultKind:'Canvas',startupPanel:'remember',restoreCamera:true,defaultName:'',externalLinks:'preview'})
 expect(normalizeGeneral({startup:'bogus',defaultKind:'bad',restoreCamera:'false',captureWorkspaceId:5})).toEqual(normalizeGeneral(null))
})
test('startup uses live preference targets and deterministic fallbacks',()=>{
 expect(resolveStartup(normalizeGeneral({startup:'workspace',startupWorkspaceId:'b'}),live,nav,'a')).toBe('b')
 expect(resolveStartup(normalizeGeneral({startup:'project',startupProjectId:'p'}),live,nav,'c')).toBe('b')
 expect(resolveStartup(normalizeGeneral({startup:'workspace',startupWorkspaceId:'gone'}),live,nav,'c')).toBe('c')
 expect(resolveStartup(normalizeGeneral(null),live,nav,'gone')).toBe('a')
 expect(resolveStartup(normalizeGeneral(null),[],nav,'gone')).toBe(null)
})
test('explicit choices override defaults; stale ids fall back',()=>{
 const p=normalizeGeneral({defaultKind:'Universe',defaultProjectId:'q',defaultName:'Note',captureWorkspaceId:'b'})
 expect(resolveCreationDefaults(p,nav,'a')).toEqual({kind:'Universe',projectId:'q',name:'Note'})
 expect(resolveCreationDefaults(p,nav,'a',{kind:'Canvas',projectId:null,name:'Explicit'})).toEqual({kind:'Canvas',projectId:null,name:'Explicit'})
 expect(resolveCreationDefaults({...p,defaultProjectId:'gone'},nav,'a').projectId).toBe('p')
 expect(resolveCaptureDestination(p,live,'a')).toBe('b')
 expect(resolveCaptureDestination(p,live,'a','c')).toBe('c')
 expect(resolveCaptureDestination({...p,captureWorkspaceId:'gone'},live,'a')).toBe('a')
})
test('general patches and reset preserve unrelated settings and normalize legacy data',()=>{
 const old=readUISettings({canvasFontSize:22,appZoom:125,general:{...normalizeGeneral(null),defaultName:'Existing'}})
 const next=updateUISettings(old,{general:{...old.general,defaultKind:'Universe'}})
 expect(next.general.defaultName).toBe('Existing')
 expect(next.appZoom).toBe(125)
 expect(updateUISettings(next,{general:defaultUISettings.general}).general).toEqual(normalizeGeneral(null))
 expect(readUISettings({appZoom:125}).general).toEqual(normalizeGeneral(null))
})
