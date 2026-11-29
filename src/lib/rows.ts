import {supabase} from './supabase'
const PAGE=1000

export interface RowsResult<T>{data:T[]|null;error:{message:string}|null}

/** Lit TOUTES les lignes d'une table (Supabase plafonne chaque réponse, 1000 par défaut), puis les trie.
 *  On avance par identifiant jusqu'à une page vide : fiable même si le plafond du projet est plus bas. */
export async function allRows<T extends{id:string}>(table:string,columns:string,compare:(a:T,b:T)=>number=()=>0):Promise<RowsResult<T>>{
  let rows:T[]=[],after=''
  for(;;){
    const first=supabase.from(table).select(columns).order('id').limit(PAGE)
    const{data,error}=await(after?first.gt('id',after):first)
    if(error)return{data:null,error}
    const page=(data??[]) as unknown as T[]
    if(!page.length)return{data:[...rows].sort(compare),error:null}
    rows=[...rows,...page]
    after=page[page.length-1].id
  }
}
/** Tri du plus récent au plus ancien. Compare des instants : le format de date peut varier. */
export const newest=<K extends string>(key:K)=>(a:Record<K,string>,b:Record<K,string>):number=>Date.parse(b[key])-Date.parse(a[key])
