// @vitest-environment jsdom
import React from 'react'
import {render,fireEvent,cleanup} from '@testing-library/react'
import {afterEach,expect,test,vi} from 'vitest'
import {RecoveryBoundary} from '../src/ui/RecoveryBoundary'
afterEach(cleanup)
test('render failure shows a recovery action and does not automatically remount',()=>{
 const report=vi.fn(),retry=vi.fn(),Broken=()=>{throw Error('sensitive fixture content')}
 const r=render(<RecoveryBoundary report={report} reload={retry}><Broken/></RecoveryBoundary>)
 expect(r.getByRole('alert')).toBeTruthy()
 expect(r.queryByText('sensitive fixture content')).toBeNull()
 expect(report).toHaveBeenCalledOnce()
 expect(retry).not.toHaveBeenCalled()
 fireEvent.click(r.getByRole('button',{name:'Reload interface'}))
 expect(retry).toHaveBeenCalledOnce()
})
