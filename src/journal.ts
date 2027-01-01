export const journalKeys=['arrakis-archive-state-v1','arrakis-progress-v1'] as const;
type Pair<T> = readonly [T,T];
type StorageAccess = Pick<Storage,'getItem'|'setItem'>;
export type SaveStatus = 'unavailable' | 'changed' | 'unsupported' | null;

export class JournalStorage {
  private readonly access:()=>StorageAccess;
  private observed:[string|null|undefined,string|null|undefined];

  constructor(access:()=>StorageAccess){
    this.access=access;
    this.observed=[this.read(0),this.read(1)];
  }
  get initial():Pair<string|null>{
    return [this.observed[0]??null,this.observed[1]??null];
  }
  private read(index:0|1){
    try{return this.access().getItem(journalKeys[index]);}catch{return undefined;}
  }
  save(values:Pair<string>, retry=false):SaveStatus{
    const indexes=[0,1] as const;
    for(const i of indexes){
      const live=this.read(i), prior=this.observed[i];
      if(live===undefined)return 'unavailable';
      if(prior===undefined){
        if(!retry)return 'unavailable';
        if(live!==null)return 'changed';
      }else if(live!==prior)return 'changed';
      if(live!==null){
        try{if(JSON.parse(live)?.version!==1)return 'unsupported';}
        catch{return 'unsupported';}
      }
    }
    try{
      for(const i of indexes){
        if(values[i]!==this.observed[i]){
          this.access().setItem(journalKeys[i],values[i]);
          this.observed[i]=values[i];
        }
      }
      return null;
    }catch{return 'unavailable';}
  }
}
