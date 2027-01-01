import { restoreArchive } from './archive.ts';
import { restoreProgress } from './learning.ts';

export const journalKeys=['arrakis-archive-state-v1','arrakis-progress-v1'] as const;
export const journalKey='arrakis-journal-v2';
export const recoveryKey='arrakis-journal-recovery-v1';
type Pair<T> = readonly [T,T];
type StorageAccess = Pick<Storage,'getItem'|'setItem'|'removeItem'>;
type Observation = [string|undefined] | [null,...Pair<string|null|undefined>];
type Committed = [string] | [null,...Pair<string|null>];
type Recovery = {version:1; before:Committed; snapshot:string};
export type SaveStatus = 'unavailable' | 'changed' | 'unsupported' | 'recovery' | 'blocked-recovery' | 'invalid-recovery' | null;

function record(raw:string|null):Record<string,unknown>|null{
  try {
    const data:unknown=JSON.parse(raw??'null');
    return data&&typeof data==='object'&&!Array.isArray(data)?data as Record<string,unknown>:null;
  }catch{return null;}
}

// Compare the saved shape with the existing V1 decoders without depending on JSON key order.
function matches(input:unknown, decoded:unknown):boolean{
  if(input===decoded)return true;
  if(!input||!decoded||typeof input!=='object'||typeof decoded!=='object'||
    Array.isArray(input)!==Array.isArray(decoded))return false;
  const keys=Object.keys(decoded);
  const fields=input as Record<string,unknown>;
  return Object.keys(input).length===keys.length&&Object.entries(decoded).every(([key,value])=>
    Object.hasOwn(fields,key)&&matches(fields[key],value));
}
function unpack(raw:string):Pair<string>|null{
  const data=record(raw);
  if(data?.version!==2||!data.archive||!data.progress)return null;
  const archive=JSON.stringify(data.archive), progress=JSON.stringify(data.progress);
  return matches(data.archive,restoreArchive(archive))&&matches(data.progress,restoreProgress(progress))
    ?[archive,progress]:null;
}
function hasReadAll(seen:Observation):seen is Committed{
  return seen.every(value=>value!==undefined);
}
function decodeRecovery(raw:string):Recovery|null{
  const data=record(raw);
  if(data?.version!==1||typeof data.snapshot!=='string'||!unpack(data.snapshot))return null;
  const before=data.before;
  if(!Array.isArray(before))return null;
  if(before.length===1&&typeof before[0]==='string'&&unpack(before[0]))
    return {version:1,before:[before[0]],snapshot:data.snapshot};
  if(before.length===3&&before[0]===null&&(before[1]===null||typeof before[1]==='string')&&
    (before[2]===null||typeof before[2]==='string'))
    return {version:1,before:[null,before[1],before[2]],snapshot:data.snapshot};
  return null;
}
function compare(before:Observation,live:Committed,retry:boolean):SaveStatus{
  if(before[0]===undefined){
    if(!retry)return 'unavailable';
    return live.every(value=>value===null)?null:'changed';
  }
  if(before.length!==live.length)return 'changed';
  for(const [index,prior] of before.entries()){
    if(prior===undefined){
      if(!retry)return 'unavailable';
      if(live[index]!==null)return 'changed';
    }else if(live[index]!==prior)return 'changed';
  }
  return null;
}

export class JournalStorage {
  private readonly access:()=>StorageAccess;
  private readonly tab:()=>StorageAccess;
  private observed:Observation;
  readonly initial:Pair<string|null>;
  readonly startup:SaveStatus;

  constructor(access:()=>StorageAccess,tab:()=>StorageAccess){
    this.access=access;
    this.tab=tab;
    this.observed=this.observe();
    const [journal,legacyArchive,legacyProgress]=this.observed;
    const committed=typeof journal==='string'?unpack(journal):null;
    const legacy:Pair<string|null>=[legacyArchive??null,legacyProgress??null];
    this.initial=journal===null?legacy:committed??[null,null];
    this.startup=!hasReadAll(this.observed)?'unavailable':
      typeof journal==='string'&&!committed?'unsupported':
      journal===null&&legacy.some(raw=>raw!==null&&record(raw)?.version!==1)?'unsupported':null;

    const raw=this.read(tab,recoveryKey);
    if(typeof raw!=='string')return;
    const pending=decodeRecovery(raw);
    if(!pending){
      this.startup??='invalid-recovery';
      return;
    }
    if(committed&&journal===pending.snapshot){
      this.discardRecovery();
      return;
    }
    if(this.startup==='unavailable'){this.startup='blocked-recovery';return;}
    if(this.startup)return;
    const live=this.observed;
    if(!hasReadAll(live)||compare(pending.before,live,false)){
      this.startup='changed';
      return;
    }
    this.initial=unpack(pending.snapshot)!;
    this.startup='recovery';
  }

  private read(access:()=>StorageAccess,key:string):string|null|undefined{
    try{return access().getItem(key);}catch{return undefined;}
  }
  private observe():Observation{
    const journal=this.read(this.access,journalKey);
    return journal===null?[null,this.read(this.access,journalKeys[0]),this.read(this.access,journalKeys[1])]:[journal];
  }

  discardRecovery():boolean{
    try{this.tab().removeItem(recoveryKey);return true;}catch{return false;}
  }

  private stage(before:Committed,snapshot:string){
    try{
      const recovery:Recovery={version:1,before,snapshot};
      this.tab().setItem(recoveryKey,JSON.stringify(recovery));
    }catch{ /* Keep any earlier recoverable copy intact. */ }
  }

  save(values:Pair<string>,retry=false):SaveStatus{
    if(this.startup==='blocked-recovery')return this.startup;
    const snapshot=JSON.stringify({version:2,archive:JSON.parse(values[0]),progress:JSON.parse(values[1])});
    const live=this.observe();
    if(!hasReadAll(live)){
      if((!this.startup||this.startup==='recovery')&&hasReadAll(this.observed))this.stage(this.observed,snapshot);
      return 'unavailable';
    }
    const conflict=compare(this.observed,live,retry);
    if(conflict)return conflict;
    if(this.startup==='unsupported'||this.startup==='invalid-recovery'||this.startup==='changed')return this.startup;
    if(live.length===3&&live.slice(1).some(raw=>raw!==null&&record(raw)?.version!==1))return 'unsupported';

    try{
      if(snapshot!==live[0])this.access().setItem(journalKey,snapshot);
    }catch{
      this.stage(live,snapshot);
      return 'unavailable';
    }
    this.observed=[snapshot];
    this.discardRecovery();
    return null;
  }
}
