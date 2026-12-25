import React from 'react'
import {createRoot} from 'react-dom/client'
import './Developer'
import {Shell} from './Shell'
import {RecoveryBoundary} from './RecoveryBoundary'
import './t3/upstream.css'
import './tokens.css'
import './theme.css'
const report=(event:'renderer-error'|'renderer-unhandled-rejection')=>{void window.ll3nn.recordDiagnostic(event).catch(()=>{})}
window.addEventListener('error',()=>report('renderer-error'))
window.addEventListener('unhandledrejection',()=>report('renderer-unhandled-rejection'))
createRoot(document.getElementById('root')!).render(<RecoveryBoundary report={()=>report('renderer-error')} reload={()=>location.reload()}><Shell/></RecoveryBoundary>)
