import type {ComponentProps} from 'react'
import {Button,type ButtonVariant,type ButtonSize} from './button'
export function ChromeButton({className='',variant,size,...props}:ComponentProps<typeof Button>){
 const c=typeof className==='string'?className:''
 const resolved:ButtonVariant=variant??(c.includes('primary-button')?'default':c.includes('secondary-button')?'outline':c.includes('destructive')?'destructive-outline':'ghost')
 const dimension:ButtonSize=size??(c.includes('icon-button')?'icon-sm':'default')
 return <Button variant={resolved} size={dimension} className={className} {...props}/>
}
