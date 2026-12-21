import { contextBridge, ipcRenderer } from 'electron'
import type { Command, CommandResult } from './core/commands'
const api={
  execute<C extends Command>(command:C):CommandResult<C>{
    const result=ipcRenderer.sendSync('library:execute',command)
    if(!result?.ok)throw new Error(result?.error??'Library unavailable')
    return result.value
  },
  chooseFile:()=>ipcRenderer.invoke('library:choose-file')
}
contextBridge.exposeInMainWorld('ll3nn',api)
