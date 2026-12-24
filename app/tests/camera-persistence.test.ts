import {test,expect,vi} from 'vitest'
import {CameraPersistence} from '../src/ui/cameraPersistence'
test('coalesces, retries failures, and clears stale writes on a library switch',()=>{
 vi.useFakeTimers()
 try{
 const q=new CameraPersistence(),a={x:0,y:0,scale:1},b={x:1,y:2,scale:2}
 const write=vi.fn().mockImplementationOnce(()=>{throw Error('unavailable')})
 q.enqueue('a',a,write);q.enqueue('a',b,write)
 vi.advanceTimersByTime(200);expect(write).toHaveBeenCalledTimes(1);expect(write).toHaveBeenLastCalledWith('a',b)
 q.flush(write);expect(write).toHaveBeenCalledTimes(2)
 q.enqueue('b',a,write);q.clear();vi.runAllTimers();expect(write).toHaveBeenCalledTimes(2)
 }finally{vi.useRealTimers()}
})
