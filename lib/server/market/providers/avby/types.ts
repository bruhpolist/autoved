export type AvbyRecord = Record<string, unknown>;
export interface AvbyOption {id:number;label:string;name?:string;disabled?:boolean;metadata?:{yearFrom?:number;yearTo?:number}}
export interface AvbyMapping {brand:AvbyOption;model:AvbyOption;generations:AvbyOption[];generationIds:number[]}
export interface AvbyProperty {name:string;value:unknown;property?:number}
export interface AvbySearchBody {page:number;properties:AvbyProperty[];sorting:number}
export interface AvbyPage {adverts:AvbyRecord[];count:number;page:number;pageCount:number;observedAt:Date}
export function record(value:unknown):value is AvbyRecord{return !!value&&typeof value==='object'&&!Array.isArray(value);}
