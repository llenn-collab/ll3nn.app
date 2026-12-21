import type { Command,CommandResult } from './core/commands'
declare global{
  const MAIN_WINDOW_VITE_DEV_SERVER_URL:string|undefined
  const MAIN_WINDOW_VITE_NAME:string
  interface Window{
    ll3nn:{execute<C extends Command>(command:C):CommandResult<C>;chooseFile():Promise<null>}
  }
}
export {}
