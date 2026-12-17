export const money = (n: number) => 'UGX ' + n.toLocaleString('en-UG');
export type Property = { id: number; name: string; location: string; buildings: string[] };
export type Room = { id: number; number: string; propertyId: number; building: string; category: string; rent: number; status: string };
export type Tenant = { id: number; name: string; phone: string; identification: string; roomId: number; rent: number; start: string; due: string; charges: number };
export type Payment = { id: number; tenantId: number; amount: number; date: string; method: string; reference: string; status: string };
export const today = '2026-12-17';
export const initialProperties: Property[] = [
 {id:1,name:'Ntinda Heights',location:'Ntinda, Kampala',buildings:['Block A','Block B']},
 {id:2,name:'Kisaasi Gardens',location:'Kisaasi, Kampala',buildings:['Main Block','Garden Block']},
 {id:3,name:'Kireka Residences',location:'Kireka, Wakiso',buildings:['Block A']},
 {id:4,name:'Namugongo Court',location:'Namugongo, Wakiso',buildings:['East Wing','West Wing']},
 {id:5,name:'Najja Apartments',location:'Najjanankumbi, Kampala',buildings:['Main Block']},
];
export const initialRooms: Room[] = initialProperties.flatMap(p => p.buildings.flatMap((b,bi) => Array.from({length:4},(_,i) => ({id:p.id*100+bi*10+i+1,number:`${String.fromCharCode(65+bi)}-${String(i+1).padStart(2,'0')}`,propertyId:p.id,building:b,category:i%2?'Self-contained':'Single room',rent:i%2?450000:250000,status:i===3?'Vacant':p.id===5&&i===2?'Unavailable':'Occupied'}))));
const names = ['Sarah Namukasa','David Mukasa','Grace Nambatya','Joseph Kato','Aisha Nakato','Peter Ssembatya','Mary Nansubuga','Brian Ssemakula','Esther Nabirye','Daniel Okello','Fatuma Namuli','Samuel Mugisha','Rebecca Atim','Isaac Ssekandi','Agnes Nankya','Moses Lwanga','Ruth Akello','Paul Wasswa','Joan Nakitende','Ahmed Ssemanda','Susan Nakibuuka','James Ouma','Harriet Nambi'];
export const initialTenants: Tenant[] = initialRooms.filter(r => r.status==='Occupied').map((r,i)=>({id:i+1,name:names[i]??'Alex Ssekitoleko',phone:`+256 7${i%2?'7':'0'}${String(1234567+i*1873)}`,identification:`CM${14002300+i}UG`,roomId:r.id,rent:r.rent,start:'2026-03-01',due:i%5===0?'2026-12-22':i%5===1?'2026-12-20':'2026-12-05',charges:15000}));
export const initialPayments: Payment[] = initialTenants.filter(t=>t.id%4!==0).map(t=>({id:t.id,tenantId:t.id,amount:t.id%4===2?150000:t.rent+t.charges,date:`2026-12-${String(17-(t.id%8)).padStart(2,'0')}`,method:t.id%2?'MTN Mobile Money':'Bank transfer',reference:`NYM-2026-${1000+t.id}`,status:t.id===3?'Pending':t.id===7?'Failed':'Paid'}));
export function paidFor(id:number,payments:Payment[]){return payments.filter(p=>p.tenantId===id&&p.status==='Paid').reduce((s,p)=>s+p.amount,0)}
export function balanceFor(t:Tenant,payments:Payment[]){return Math.max(0,t.rent+t.charges-paidFor(t.id,payments))}
export function daysFrom(date:string){return Math.round((Date.parse(date)-Date.parse(today))/86400000)}
export function reminderKind(t:Tenant,payments:Payment[]){if(balanceFor(t,payments)===0)return 'settled';const days=daysFrom(t.due);return days<0?'overdue':days<=5?'upcoming':'none'}
export const monthlyHistory=[{month:'Jul',expected:6.8,collected:5.8},{month:'Aug',expected:7.1,collected:6.4},{month:'Sep',expected:7.4,collected:6.8},{month:'Oct',expected:7.4,collected:6.3},{month:'Nov',expected:7.7,collected:7.1}];
