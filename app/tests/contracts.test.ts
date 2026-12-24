import {readFileSync,readdirSync} from 'node:fs'
import {test,expect} from 'vitest'
import {agentSchemas} from '../src/core/agentSchemas'
import {validatePortable} from '../src/core/portable'
test('agent contract matches runtime schema',()=>expect(JSON.parse(readFileSync('contracts/agent-commands.json','utf8'))).toEqual(agentSchemas))
test('published portable examples validate',()=>{
 const examples=readdirSync('contracts/examples').filter(f=>f.endsWith('.json'))
 expect(examples.length).toBeGreaterThan(0)
 for(const file of examples)expect(()=>validatePortable(JSON.parse(readFileSync('contracts/examples/'+file,'utf8')))).not.toThrow()
})
