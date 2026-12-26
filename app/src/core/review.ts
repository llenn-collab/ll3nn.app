import type {OwnerSnapshot} from './connectionGraph'
import type {Connection,Document,Placement} from './types'
export type PlacementChange={id:string;operation:'upsert'|'remove';source:Placement;targetId:string|null;targetRevisionId:string|null;originalRevisionId:string|null}
export type ConnectionChange={id:string;operation:'connect'|'disconnect';source:Connection;targetId:string|null;sourceEndpoints:[string,string];sourceOwners?:[OwnerSnapshot,OwnerSnapshot]}
export type Change=PlacementChange|ConnectionChange
export type Dependency={id:string;version:number}
export type Proposal={id:string;fromWorkspaceId:string;toWorkspaceId:string;status:'pending'|'accepted'|'rejected'|'withdrawn';version:number;changes:Change[];dependencies:Dependency[];createdAt:number;resolvedAt:number|null;paused?:boolean;rejectedCount?:number;acceptedIds?:string[]}
export type ChangeReview={id:string;operation:Change['operation'];sourceId:string;targetId:string|null;submitted:Document|null;original:Document|null;current:Document|null;sourceChanged:boolean;targetChanged:boolean;conflict:boolean;label:string}
export type ProposalReview={proposal:Proposal;changes:ChangeReview[];token:string;blocked:string[];dependencyChanged:boolean}
export type Resolution={mode:'submitted'|'current'}|{mode:'combined';content:Document}
export type Resolutions=Record<string,Resolution>
export type PushOptions={removeIds?:string[];connectionIds?:string[];disconnectIds?:string[];dependencies?:Record<string,string[]>;targets?:Record<string,string>}
export function isPlacementChange(c:Change):c is PlacementChange{return c.operation==='upsert'||c.operation==='remove'}
