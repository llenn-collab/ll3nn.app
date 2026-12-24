import {useState} from 'react'
import {SearchIcon,PlusIcon,SettingsIcon,ChevronLeftIcon,ChevronRightIcon} from 'lucide-react'
import {Button} from './button'
import {Input} from './input'
import {Switch} from './switch'
import {Checkbox} from './checkbox'
import {Badge} from './badge'
import {Kbd} from './kbd'
import {Group,GroupSeparator} from './group'
export function DesignGallery(){
 const [enabled,setEnabled]=useState(true),[checked,setChecked]=useState(false),[value,setValue]=useState(''),[count,setCount]=useState(0)
 return <div className="flex flex-col gap-6 pb-4" data-design-gallery>
  <p className="text-sm text-muted-foreground">Live upstream T3 primitives · design-system gate 0.5.2. Interactive samples; no library changes.</p>
  <section className="flex flex-col gap-3"><h3 className="text-sm font-medium">Buttons and states</h3><div className="flex flex-wrap items-center gap-2"><Button onClick={()=>setCount(count+1)}>Primary {count||''}</Button><Button variant="outline">Outline</Button><Button variant="secondary">Secondary</Button><Button variant="ghost">Ghost</Button><Button variant="destructive">Destructive</Button><Button disabled>Disabled</Button></div><div className="flex flex-wrap gap-2 items-center"><Button variant="ghost" size="icon" aria-label="Search"><SearchIcon/></Button><Button variant="outline" size="icon-sm" aria-label="Settings"><SettingsIcon/></Button><Button size="sm" variant="outline"><PlusIcon/>New workspace</Button><Kbd variant="outline">⌘K</Kbd></div></section>
  <section className="flex flex-col gap-3"><h3 className="text-sm font-medium">Inputs and preferences</h3><Input aria-label="Prototype input" placeholder="Search workspaces…" value={value} onChange={e=>setValue(e.target.value)}/><Input aria-label="Invalid example" aria-invalid placeholder="Invalid field"/><Input disabled placeholder="Disabled field"/><div className="flex items-center gap-3"><Switch aria-label="Prototype switch" checked={enabled} onCheckedChange={setEnabled}/><span className="text-sm">{enabled?'Enabled':'Disabled'}</span><Checkbox aria-label="Prototype checkbox" checked={checked} onCheckedChange={setChecked}/><span className="text-sm">{checked?'Checked':'Unchecked'}</span></div></section>
  <section className="flex flex-col gap-3"><h3 className="text-sm font-medium">Grouped actions and status</h3><Group><Button variant="outline" size="icon" aria-label="Previous"><ChevronLeftIcon/></Button><GroupSeparator/><Button variant="outline">100%</Button><GroupSeparator/><Button variant="outline" size="icon" aria-label="Next"><ChevronRightIcon/></Button></Group><div className="flex flex-wrap gap-2"><Badge variant="success">Saved</Badge><Badge variant="warning">Pending</Badge><Badge variant="error">Conflict</Badge><Badge variant="secondary">Draft</Badge></div></section>
 </div>
}
