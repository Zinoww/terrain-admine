export function parseCsv(text:string):string[][]{
  const first=text.split(/\r?\n/)[0]??'',d=(first.match(/;/g)?.length??0)>(first.match(/,/g)?.length??0)?';':','
  const rows:string[][]=[];let row:string[]=[],cur='',q=false
  for(let i=0;i<text.length;i++){const c=text[i]
    if(q){if(c==='"'){if(text[i+1]==='"'){cur+='"';i++}else q=false}else cur+=c}
    else if(c==='"')q=true
    else if(c===d){row.push(cur);cur=''}
    else if(c==='\n'||c==='\r'){if(c==='\r'&&text[i+1]==='\n')i++;row.push(cur);rows.push(row);row=[];cur=''}
    else cur+=c}
  if(cur!==''||row.length){row.push(cur);rows.push(row)}
  return rows.filter(r=>r.some(c=>c.trim()!==''))
}
// Protection « injection de formule » : Excel exécute une cellule texte qui commence par = + - @ (ou tabulation).
// On la préfixe d'une apostrophe. Les vrais nombres (type number) ne sont pas touchés.
const safe=(c:string|number|null|undefined)=>{const s=String(c??'');return typeof c==='string'&&/^[=+\-@\t\r]/.test(s)?`'${s}`:s}
export const toCsv=(rows:(string|number|null|undefined)[][])=>'\ufeff'+rows.map(r=>r.map(c=>{const s=safe(c);return /[";\n\r]/.test(s)?`"${s.replace(/"/g,'""')}"`:s}).join(';')).join('\r\n')
export function download(name:string,content:string){const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([content],{type:'text/csv;charset=utf-8'}));a.download=name;a.click();URL.revokeObjectURL(a.href)}
export const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase()
const pad=(s:string|number)=>String(s).padStart(2,'0')
/** AAAA-MM-JJ seulement si la date existe vraiment (le 31/02 est refusé, pas décalé au 3 mars). */
function isoDay(y:string,m:string,d:string):string|null{
  const iso=`${y}-${pad(m)}-${pad(d)}`,t=new Date(`${iso}T00:00:00Z`)
  return !Number.isNaN(t.getTime())&&t.toISOString().startsWith(iso)?iso:null
}
export function parseDate(s:string):string|null{
  const t=s.trim();let m=t.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return isoDay(m[1],m[2],m[3])
  if(/^\d{10}$/.test(t))return new Date(Number(t)*1000).toISOString().slice(0,10)
  m=t.match(/^(\d{1,2})([/.-])(\d{1,2})[/.-](\d{4})$/);if(!m)return null
  const[,a,sep,b,y]=m
  // JJ/MM par défaut ; MM/JJ uniquement quand le 2e nombre ne peut pas être un mois
  return sep==='/'&&Number(b)>12?isoDay(y,a,b):isoDay(y,b,a)
}
/** HH:MM, ou null si l'heure est illisible. Accepte 8:30, 8h30, 14h, 14 et les fractions de jour d'Excel. */
export function parseTime(s:string):string|null{
  const t=s.trim().toLowerCase()
  if(/^0?\.\d+$/.test(t)){const min=Math.round(Number(t)*1440);return min<1440?`${pad(Math.floor(min/60))}:${pad(min%60)}`:null}
  const m=t.match(/^(\d{1,2})(?:\s*[:h]\s*(\d{2})?(?::\d{2})?)?$/);if(!m)return null
  const h=Number(m[1]),min=Number(m[2]??0)
  return h<24&&min<60?`${pad(h)}:${pad(min)}`:null
}
/** Texte d'une cellule Excel. Les dates sont en UTC ; une heure seule est datée de 1899-1900. */
export function cellText(c:unknown):string{
  if(!(c instanceof Date))return String(c??'')
  return c.getUTCFullYear()<=1900?c.toISOString().slice(11,16):c.toISOString().slice(0,10)
}
export interface ImportRecord{client:string;address:string;city:string;date:string;time:string;ref:string;details?:Record<string,string>}
export const isImportable=(r:ImportRecord):boolean=>!!r.client&&parseDate(r.date)!==null&&parseTime(r.time)!==null
/** Ligne à insérer. `details` vaut {} et jamais null : la colonne est NOT NULL (migration 007). */
export function toInsert(r:ImportRecord,assignedTo:string|null){
  return{ref:r.ref||null,client:r.client,address:r.address||null,city:r.city||null,postal_code:r.details?.['code postal']||null,
    scheduled_at:new Date(`${parseDate(r.date)}T${parseTime(r.time)}`).toISOString(),assigned_to:assignedTo,details:r.details??{}}
}
export function toRecords(rows:string[][]):ImportRecord[]{
  if(!rows.length)return[]
  const[h,...b]=rows,k=h.map(norm)
  const g=(r:string[],...names:string[])=>{for(const n of names){const i=k.indexOf(n);if(i>=0&&r[i]&&r[i].trim())return r[i].trim()}return''}
  return b.map(r=>{
    const record:ImportRecord={client:g(r,'client','nom','nom occupant','occupant logement'),address:g(r,'adresse logement','adresse','address'),city:g(r,'ville','city'),date:g(r,'date rdv','date du rendez-vous (timestamp)','date'),time:g(r,'heure de debut','heure de début','heure','time')||'09:00',ref:g(r,'reference dossier','référence dossier','reference','ref')}
    const details:Record<string,string>={}
    for(let i=0;i<k.length;i++){
      const key=k[i],value=(r[i]??'').trim()
      if(value&&![ 'client','nom','adresse','address','ville','city','date','heure','time','reference','ref' ].includes(key))details[key]=value
    }
    if(Object.keys(details).length)record.details=details
    return record
  })
}
