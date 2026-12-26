import type {Library} from '../../src/core/library'
import {readUISettings} from '../../src/core/preferences'

// Seed historical coordinates (or synthetic measured geometry) before the
// operation under test. Re-enable the original policy before returning.
export function seedLegacyGeometry<T>(l:Library,seed:()=>T):T {
 const prior=l.getSetting('uiSettings',null)
 l.setSetting('uiSettings',{...readUISettings(prior),fibonacciSpacing:false})
 try{return seed()}finally{l.setSetting('uiSettings',prior)}
}
