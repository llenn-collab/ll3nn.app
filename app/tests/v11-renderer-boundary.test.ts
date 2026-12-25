import {test,expect} from 'vitest'
import {validateRendererCommand} from '../src/core/commandBoundary'
test('native renderer accepts hierarchy gesture fields but rejects unknown keys and invalid types',()=>{
 const command={type:'transformSelection',ids:['one'],anchor:{x:0,y:0},delta:{x:1,y:2},scale:1,sectionId:null,exact:true,heights:{one:80}}
 expect(validateRendererCommand(command)).toEqual(command)
 expect(validateRendererCommand({type:'duplicateSelection',ids:['one'],exact:true})).toBeTruthy()
 expect(validateRendererCommand({type:'pull',sourceId:'one',destination:'two',geometry:{x:0,y:0,width:100},expectedRevisionId:'r',wholeGroup:true})).toBeTruthy()
 expect(()=>validateRendererCommand({...command,exact:'true'})).toThrow()
 expect(()=>validateRendererCommand({...command,other:true})).toThrow()
})
