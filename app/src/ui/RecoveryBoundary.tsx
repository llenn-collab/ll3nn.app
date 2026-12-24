import {Component,type ReactNode} from 'react'
import {Button} from './t3/button'
import {CircleAlertIcon} from 'lucide-react'
type Props={children:ReactNode;report:()=>void;reload:()=>void}
export class RecoveryBoundary extends Component<Props,{failed:boolean}>{
 state={failed:false}
 static getDerivedStateFromError(){return {failed:true}}
 componentDidCatch(){try{this.props.report()}catch{/* recovery must remain usable */}}
 render(){return this.state.failed?<main role="alert" className="flex h-screen flex-col items-center justify-center gap-4 bg-background p-6 text-foreground">
 <CircleAlertIcon className="size-8 text-muted-foreground"/>
 <h1 className="text-lg font-semibold">The interface stopped responding</h1>
 <p className="max-w-md text-center text-sm text-muted-foreground">Saved library changes remain on disk. Reloading may discard unsaved edits. No library data is reset or deleted.</p>
 <Button onClick={this.props.reload}>Reload interface</Button>
 </main>:this.props.children}
}
