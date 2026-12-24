import {test,expect} from 'vitest'
import {validateRendererCommand} from '../src/core/commandBoundary'
test('renderer boundary rejects wrong field types and unexpected fields before execution',()=>{
 for(const command of [null,[],{type:'unrecognized'},{type:'trash',ids:'not-an-array'},{type:'trash',ids:[42]},{type:'read',id:42},{type:'create',kind:'Unknown',name:'X'},{type:'setUISettings',patch:[]},{type:'list',extra:true}])expect(()=>validateRendererCommand(command)).toThrow(/Invalid renderer command/)
})
test('renderer boundary preserves valid optional fields and typed media bytes',()=>{
 for(const command of [{type:'list'},{type:'read',id:'w'},{type:'create',kind:'Canvas',name:'Example'},{type:'edit',id:'p',content:{type:'doc',content:[]},measuredWidth:undefined},{type:'importImage',workspaceId:'w',geometry:{x:0,y:0,width:80},bytes:new Uint8Array([1]),mime:'image/png'}])expect(validateRendererCommand(command)).toBe(command)
})
