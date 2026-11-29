import {describe,it,expect} from 'vitest'
import {cellText,isImportable,parseCsv,parseTime,toCsv,parseDate,toInsert,toRecords,norm} from '../src/lib/csv'
describe('csv',()=>{
  it('détecte ; ou , et gère les guillemets et retours à la ligne',()=>{
    expect(parseCsv('a;b;c\n1;"x;y";3')).toEqual([['a','b','c'],['1','x;y','3']])
    expect(parseCsv('a,b\r\n"il dit ""oui""","l1\nl2"\r\n')).toEqual([['a','b'],['il dit "oui"','l1\nl2']])
    expect(parseCsv('a;b\n\n;\n1;2')).toEqual([['a','b'],['1','2']])})
  it('toCsv échappe et reste relisible (aller-retour)',()=>{
    const rows=[['Client','Adresse'],['Dupont; fils','12 "rue"\nRouen'],['',null as unknown as string]]
    const out=toCsv(rows);expect(out.startsWith('\ufeff')).toBe(true)
    expect(parseCsv(out.slice(1))).toEqual([['Client','Adresse'],['Dupont; fils','12 "rue"\nRouen']])})
  it('parseDate accepte plusieurs formats',()=>{
    expect(parseDate('2026-11-14')).toBe('2026-11-14');expect(parseDate('14/11/2026')).toBe('2026-11-14');expect(parseDate('4.1.2027')).toBe('2027-01-04')
    expect(parseDate('demain')).toBeNull();expect(parseDate('')).toBeNull()})
  it('toRecords reconnaît les en-têtes avec accents et majuscules',()=>{
    const r=toRecords(parseCsv('Client;Adresse;Ville;Date;Heure;Référence\nMartin;1 rue A;Rouen;14/11/2026;14:30;R1'))
    expect(r).toEqual([{client:'Martin',address:'1 rue A',city:'Rouen',date:'14/11/2026',time:'14:30',ref:'R1'}])})
  it('heure par défaut 09:00, fichier vide sans erreur',()=>{expect(toRecords(parseCsv('client;date\nA;2026-11-14'))[0].time).toBe('09:00');expect(toRecords([])).toEqual([])})
  it('parseDate refuse les dates impossibles',()=>{for(const d of['31/02/2026','2026-13-45','45/01/2026','29/02/2027'])expect(parseDate(d)).toBeNull();expect(parseDate('29/02/2028')).toBe('2028-02-29')})
  it('parseTime : formats français, et jamais 09:00 en silence',()=>{
    expect(['8:30','08:30','08:30:00','8h30','8H30','8 h 05'].map(parseTime)).toEqual(['08:30','08:30','08:30','08:30','08:30','08:05'])
    expect(parseTime('14')).toBe('14:00');expect(parseTime('14h')).toBe('14:00');expect(parseTime('0.3541666666666667')).toBe('08:30')
    for(const t of['25:00','12:75','matin','24'])expect(parseTime(t)).toBeNull()})
  it('cellText : date Excel, heure Excel, texte et vide',()=>{
    expect(cellText(new Date('2026-11-16T00:00:00Z'))).toBe('2026-11-16');expect(cellText(new Date('1899-12-30T08:30:00Z'))).toBe('08:30')
    expect(cellText('x')).toBe('x');expect(cellText(null)).toBe('')})
  it('ligne sans colonne supplémentaire → details vaut {} et jamais null',()=>{
    const r=toRecords(parseCsv('Client;Date\nA;16/11/2026'))[0];expect(isImportable(r)).toBe(true);expect(toInsert(r,'t1')).toMatchObject({client:'A',details:{},assigned_to:'t1'})})
  it('date ou heure illisible → ligne non importable',()=>{
    const r=toRecords(parseCsv('Client;Date;Heure\nA;31/02/2026;09:00\nB;16/11/2026;matin\nC;16/11/2026;8h30'));expect(r.map(isImportable)).toEqual([false,false,true])
    expect(toInsert(r[2],null).scheduled_at).toBe(new Date('2026-11-16T08:30').toISOString())})
  it('norm',()=>expect(norm('  Référence ')).toBe('reference'))
  it('SÉCURITÉ : neutralise les formules Excel (= + - @) sans toucher aux nombres',()=>{
    const out=toCsv([['=HYPERLINK("http://x","clic")','+1+1','-2+3','@SUM(A1)','Dupont',-5,12.5,'normal; texte']])
    const cells=parseCsv(out.slice(1))[0]
    expect(cells.slice(0,4)).toEqual(['\'=HYPERLINK("http://x","clic")',"'+1+1","'-2+3","'@SUM(A1)"])
    expect(cells.slice(4)).toEqual(['Dupont','-5','12.5','normal; texte'])})
})
