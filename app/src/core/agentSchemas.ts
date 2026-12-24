// Shared discovery contract: all MCP arguments are validated again by the domain service.
const string={type:'string'},id={type:'string',minLength:1,maxLength:200},ids={type:'array',items:id},number={type:'number'}
const object=(properties:Record<string,unknown>,required:string[]=[])=>({type:'object',properties,required,additionalProperties:false})
const geometry=object({x:number,y:number,width:{type:'number',minimum:80,maximum:100000}},['x','y','width'])
const doc={type:'object',properties:{type:{const:'doc'},content:{type:'array',items:{type:'object'}}},required:['type','content']}
const changes={type:'array',maxItems:1000,items:object({id,operation:{enum:['add','edit','trash','connect','arrange','material']},command:{type:'object',description:'Owner-reviewed domain command; see capabilities.materialOperations.'},geometry,content:doc,placementId:id,baseRevisionId:id,fromId:id,toId:id,explanation:string,dependencies:ids},['id','operation','dependencies'])}
const submit=object({requestId:id,title:string,summary:string,workspaceId:{type:['string','null']},newWorkspace:object({kind:{enum:['Canvas','Universe']},name:string},['kind','name']),changes},['requestId','title','workspaceId','changes'])
export const agentSchemas={
 capabilities:object({}),schema:object({}),list:object({}),read:object({workspaceId:id},['workspaceId']),search:object({query:string},['query']),element:object({id},['id']),neighbors:object({id},['id']),media:object({hash:{type:'string',pattern:'^[0-9a-f]{64}$'}},['hash']),export:object({workspaceIds:ids,placementIds:ids},['workspaceIds']),layout:object({workspaceId:id,source:string,offset:object({x:number,y:number},['x','y']),layout:{enum:['automatic','hierarchical','mind map','horizontal flow','vertical flow','grid','clustered','freeform']}},['workspaceId','source','offset']),validate:submit,submit,status:object({id},['id']),requests:object({}),revise:object({id,version:{type:'integer',minimum:1},changes},['id','version','changes'])
}
