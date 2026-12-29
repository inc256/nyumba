import {useState} from 'react';
import {useNavigate,useSearch} from '@tanstack/react-router';
import {Building2,Search,Plus,ArrowUpRight,MapPin,Pencil,Info,Download,Send,Wallet,ChevronDown} from 'lucide-react';
import {toast} from 'sonner';
import {useRental} from './store';
import {useAuth} from '@/lib/auth-context';
import {money,balanceFor,paidFor,daysFrom,reminderKind,rentDueDate,today,type Property,type Room,type Tenant} from './data';
import {PageHeading,Panel,Button,Badge,Avatar,Empty} from './ui';
import {Modal,PaymentDialog,TenantDetail} from './dialogs';
import {CollectionChart} from './overview';
export function validateFilters(raw:Record<string,unknown>):{q?:string;property?:string;status?:string;category?:string;building?:string;tab?:string}{const result:{q?:string;property?:string;status?:string;category?:string;building?:string;tab?:string}={};for(const k of ['q','property','status','category','building','tab'] as const){if(typeof raw[k]==='string'&&raw[k])result[k]=raw[k]}return result}
function useFilters(){const s=useSearch({strict:false}) as ReturnType<typeof validateFilters>;const navigate=useNavigate();const set=(key:keyof ReturnType<typeof validateFilters>,value:string)=>{void navigate({to:'.',search:{...s,[key]:value||undefined}})};return {s,set}}
function Filters({placeholder='Search...',property=false,statuses=[],categories=false,buildings=false}:{placeholder?:string;property?:boolean;statuses?:string[];categories?:boolean;buildings?:boolean}){const {s,set}=useFilters();const {properties,rooms,categories:cats}=useRental();return <div className="filter-bar"><div className="filter-search"><Search size={16}/><input aria-label={placeholder} placeholder={placeholder} value={s.q??''} onChange={e=>set('q',e.target.value)}/></div>{property&&<select aria-label="Filter by property" value={s.property??''} onChange={e=>set('property',e.target.value)}><option value="">All properties</option>{properties.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select>}{buildings&&<select aria-label="Filter by building" value={s.building??''} onChange={e=>set('building',e.target.value)}><option value="">All buildings</option>{[...new Set(rooms.filter(r=>!s.property||r.propertyId===Number(s.property)).map(r=>r.building))].map(b=><option key={b}>{b}</option>)}</select>}{categories&&<select aria-label="Filter by category" value={s.category??''} onChange={e=>set('category',e.target.value)}><option value="">All categories</option>{cats.map(c=><option key={c.name}>{c.name}</option>)}</select>}{statuses.length>0&&<select aria-label="Filter by status" value={s.status??''} onChange={e=>set('status',e.target.value)}><option value="">All statuses</option>{statuses.map(s=><option key={s}>{s}</option>)}</select>}</div>}
export function Properties(){const {properties,setProperties,rooms,setRooms}=useRental();const {s}=useFilters();const [edit,setEdit]=useState<Property|null|undefined>(undefined);const [selected,setSelected]=useState<number|null>(null);const [building,setBuilding]=useState<string|null>(null);const [roomDetail,setRoomDetail]=useState<Room|null>(null);const p=properties.find(p=>p.id===selected);const filtered=properties.filter(p=>`${p.name} ${p.location}`.toLowerCase().includes((s.q??'').toLowerCase()));return <><PageHeading title="Properties" description="A home for every part of your rental portfolio." action="Add property" onAction={()=>setEdit(null)}/><div className="section-toolbar"><span className="muted">{properties.length} properties · {properties.reduce((s,p)=>s+p.buildings.length,0)} buildings · {rooms.length} rooms</span></div><Panel title="Property portfolio" action={<Badge>Property → Buildings → Rooms</Badge>}><Filters placeholder="Search properties..."/></Panel><div className="property-grid">{filtered.map(p=>{const rs=rooms.filter(r=>r.propertyId===p.id);return <div className="property-card" key={p.id}><div className="property-cover"><Building2/><Badge>{p.buildings.length} buildings</Badge></div><div className="property-card-content"><h2>{p.name}</h2><p><MapPin size={12} className="inline"/> {p.location}</p><div className="property-stats"><div><strong>{rs.length}</strong><small>Total rooms</small></div><div><strong>{rs.filter(r=>r.status==='Occupied').length}</strong><small>Occupied</small></div><div><strong>{rs.filter(r=>r.status==='Vacant').length}</strong><small>Vacant</small></div></div><button className="text-link" onClick={()=>setSelected(p.id)}>View property <ArrowUpRight size={15}/></button></div></div>})}</div>{filtered.length===0&&<Empty/>}{edit!==undefined&&<Modal title={edit?'Edit property':'Add a property'} description="Organize your buildings and rooms under a property." onClose={()=>setEdit(undefined)}><form className="form-grid" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);const item={id:edit?.id??Math.max(0,...properties.map(p=>p.id))+1,name:String(f.get('name')),location:String(f.get('location')),buildings:edit?.buildings??[]};setProperties(edit?properties.map(p=>p.id===edit.id?item:p):[...properties,item]);setEdit(undefined);toast.success('Property saved')}}><label className="full">Property name<input name="name" required defaultValue={edit?.name??''} placeholder="e.g. Ntinda Heights"/></label><label className="full">Location<input name="location" required defaultValue={edit?.location??''} placeholder="e.g. Ntinda, Kampala"/></label><div className="dialog-footer full"><Button secondary onClick={()=>setEdit(undefined)}>Cancel</Button><Button type="submit">Save property</Button></div></form></Modal>}{p&&<Modal title={p.name} description={p.location} onClose={()=>setSelected(null)}><div className="section-toolbar"><span>{p.buildings.length} buildings</span><div className="row-actions"><Button secondary onClick={()=>{setEdit(p);setSelected(null)}}><Pencil size={13}/>Edit property</Button><Button onClick={()=>setBuilding('')}><Plus size={14}/>Add building</Button></div></div>{p.buildings.map(b=><div className="building-card" key={b}><header><strong>{b}</strong><button className="text-link" onClick={()=>setBuilding(b)}>Edit building <Pencil size={12}/></button></header><div className="room-chips">{rooms.filter(r=>r.propertyId===p.id&&r.building===b).map(r=><button key={r.id} className={`room-chip ${r.status.toLowerCase()}`} onClick={()=>setRoomDetail(r)}>{r.number} · {r.status}</button>)}</div>{!rooms.some(r=>r.propertyId===p.id&&r.building===b)&&<p className="muted">No rooms yet. Add rooms from the Rooms page.</p>}</div>)}{p.buildings.length===0&&<Empty/>}</Modal>}{building!==null&&p&&<Modal title={building?'Edit building':'Add building'} description={`Building in ${p.name}`} onClose={()=>setBuilding(null)}><form className="form-grid" onSubmit={e=>{e.preventDefault();const value=String(new FormData(e.currentTarget).get('name'));if(p.buildings.includes(value)&&value!==building){toast.error('A building with this name already exists');return}setProperties(properties.map(item=>item.id===p.id?{...item,buildings:building?item.buildings.map(b=>b===building?value:b):[...item.buildings,value]}:item));if(building)setRooms(rooms.map(r=>r.propertyId===p.id&&r.building===building?{...r,building:value}:r));setBuilding(null);toast.success('Building saved')}}><label className="full">Building name<input name="name" required defaultValue={building}/></label><div className="dialog-footer full"><Button type="submit">Save building</Button></div></form></Modal>}{roomDetail&&<RoomForm room={roomDetail} onClose={()=>setRoomDetail(null)}/>}</>}
function RoomForm({room,onClose}:{room:Room|null;onClose:()=>void}){const {rooms,setRooms,properties,categories,tenants}=useRental();const [pid,setPid]=useState(room?.propertyId??properties[0]?.id??1);const p=properties.find(p=>p.id===pid);const [category,setCategory]=useState(room?.category??'Single room');const [rate,setRate]=useState(room?.rent??categories.find(c=>c.name===category)?.rate??250000);const assigned=tenants.find(t=>t.roomId===room?.id);return <Modal title={room?'Edit room':'Add room'} description="Set the category, rental rate and availability." onClose={onClose}><form className="form-grid" onSubmit={e=>{e.preventDefault();const f=new FormData(e.currentTarget);const item={id:room?.id??Math.max(...rooms.map(r=>r.id),0)+1,number:String(f.get('number')),propertyId:pid,building:String(f.get('building')),category,rent:rate,status:assigned?'Occupied':String(f.get('status'))};setRooms(room?rooms.map(r=>r.id===room.id?item:r):[...rooms,item]);toast.success('Room saved');onClose()}}><label>Property<select value={pid} onChange={e=>setPid(Number(e.target.value))}>{properties.map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label><label>Building<select name="building" key={pid} required defaultValue={room?.building}>{p?.buildings.map(b=><option key={b}>{b}</option>)}</select></label><label>Room identifier<input name="number" required defaultValue={room?.number??''}/></label><label>Category<select value={category} onChange={e=>{setCategory(e.target.value);setRate(categories.find(c=>c.name===e.target.value)?.rate??0)}}>{categories.map(c=><option key={c.name}>{c.name}</option>)}</select></label><label>Monthly rent (UGX)<input type="number" min="1" required value={rate} onChange={e=>setRate(Number(e.target.value))}/></label><label>Status<select name="status" defaultValue={room?.status??'Vacant'} disabled={!!assigned}>{assigned?<option>Occupied</option>:<><option>Vacant</option><option>Unavailable</option></>}</select></label><div className="form-note full">{assigned?`Assigned to ${assigned.name}. Manage the tenancy on the Tenants page.`:'Occupied status is set automatically when a tenant is assigned.'} Individual room rates can override category defaults.</div><div className="dialog-footer full"><Button secondary onClick={onClose}>Cancel</Button><Button type="submit" disabled={!p?.buildings.length}>Save room</Button></div></form></Modal>}
export function Rooms(){const {rooms,tenants,properties}=useRental();const {s}=useFilters();const [edit,setEdit]=useState<Room|null|undefined>(undefined);const filtered=rooms.filter(r=>(!s.property||r.propertyId===Number(s.property))&&(!s.status||r.status===s.status)&&(!s.category||r.category===s.category)&&(!s.building||r.building===s.building)&&r.number.toLowerCase().includes((s.q??'').toLowerCase()));return <><PageHeading title="Rooms" description="Find vacant rooms and keep every space accounted for." action="Add room" onAction={()=>setEdit(null)}/><div className="summary-strip">{['Occupied','Vacant','Unavailable'].map(st=><div className="summary-item" key={st}><small>{st} rooms</small><strong>{rooms.filter(r=>r.status===st).length}</strong></div>)}</div><Panel title="All rooms" subtitle={`${filtered.length} rooms in your portfolio`}><Filters placeholder="Search room identifier..." property statuses={['Occupied','Vacant','Unavailable']} categories buildings/><div className="table-wrap"><table><thead><tr>{['Room','Property','Building','Category','Monthly rent','Status','Assigned tenant',''].map((h,i)=><th key={i}>{h}</th>)}</tr></thead><tbody>{filtered.map(r=><tr key={r.id}><td><strong>{r.number}</strong></td><td>{properties.find(p=>p.id===r.propertyId)?.name}</td><td>{r.building}</td><td>{r.category}</td><td className="amount-cell">{money(r.rent)}</td><td><Badge kind={r.status==='Occupied'?'success':r.status==='Vacant'?'neutral':'warning'}>{r.status}</Badge></td><td>{tenants.find(t=>t.roomId===r.id)?.name??'—'}</td><td><button className="text-link" onClick={()=>setEdit(r)}>Edit <Pencil size={12}/></button></td></tr>)}</tbody></table></div>{filtered.length===0&&<Empty/>}</Panel>{edit!==undefined&&<RoomForm room={edit} onClose={()=>setEdit(undefined)}/>}</>}
function TenantForm({ tenant, onClose }: { tenant: Tenant | null; onClose: () => void }) {
  const { tenants, setTenants, rooms, setRooms, properties } = useRental();
  const [rid, setRid] = useState(
    tenant?.roomId ?? rooms.find((room) => room.status === "Vacant")?.id ?? 0,
  );
  const [rent, setRent] = useState(
    tenant?.rent ?? rooms.find((room) => room.id === rid)?.rent ?? 250000,
  );
  const [start, setStart] = useState(tenant?.start ?? today);

  return (
    <Modal
      title={tenant ? "Edit tenant" : "Register tenant"}
      description="Add personal information and assign an available room."
      onClose={onClose}
    >
      <form
        className="form-grid"
        onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const item = {
            id: tenant?.id ?? Math.max(0, ...tenants.map((item) => item.id)) + 1,
            name: String(form.get("name")),
            email: String(form.get("email")).trim().toLowerCase(),
            phone: String(form.get("phone")),
            identification: String(form.get("identification")),
            roomId: rid,
            rent,
            start,
            due: rentDueDate(start),
            charges: Number(form.get("charges")),
          };
          setTenants(
            tenant
              ? tenants.map((existing) => (existing.id === tenant.id ? item : existing))
              : [...tenants, item],
          );
          setRooms(
            rooms.map((room) =>
              room.id === rid
                ? { ...room, status: "Occupied" }
                : room.id === tenant?.roomId
                  ? { ...room, status: "Vacant" }
                  : room,
            ),
          );
          onClose();
        }}
      >
        <label>
          Full name
          <input name="name" required defaultValue={tenant?.name} />
        </label>
        <label>
          Email address
          <input name="email" type="email" required defaultValue={tenant?.email ?? ""} />
        </label>
        <label>
          Phone number
          <input
            name="phone"
            required
            type="tel"
            placeholder="+256 7XX XXXXXX"
            defaultValue={tenant?.phone}
          />
        </label>
        <label className="full">
          Identification details
          <input name="identification" required defaultValue={tenant?.identification} />
        </label>
        <label className="full">
          Assigned room
          <select
            required
            value={rid}
            onChange={(event) => {
              const nextRoomId = Number(event.target.value);
              setRid(nextRoomId);
              setRent(rooms.find((room) => room.id === nextRoomId)?.rent ?? 250000);
            }}
          >
            <option value="0" disabled>
              Select a room
            </option>
            {rooms
              .filter((room) => room.status === "Vacant" || room.id === tenant?.roomId)
              .map((room) => (
                <option key={room.id} value={room.id}>
                  {properties.find((property) => property.id === room.propertyId)?.name} ·{" "}
                  {room.building} · {room.number}
                </option>
              ))}
          </select>
        </label>
        <label>
          Monthly rent override (UGX)
          <input
            type="number"
            min="1"
            required
            value={rent}
            onChange={(event) => setRent(Number(event.target.value))}
          />
        </label>
        <label>
          Additional charges (UGX)
          <input
            type="number"
            name="charges"
            min="0"
            required
            defaultValue={tenant?.charges ?? 0}
          />
        </label>
        <label>
          Tenancy start date
          <input
            type="date"
            name="start"
            required
            value={start}
            onChange={(event) => setStart(event.target.value)}
          />
        </label>
        <label>
          Rent due date
          <input type="date" value={rentDueDate(start)} readOnly />
        </label>
        <p className="form-note full">
          Calculated monthly from the tenancy start day. Dates at the end of a month adjust to the
          last day of shorter months.
        </p>
        <div className="dialog-footer full">
          <Button secondary onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" disabled={rid === 0}>
            Save tenant
          </Button>
        </div>
      </form>
    </Modal>
  );
}
export function Tenants(){const {tenants,rooms,properties,payments}=useRental();const {s}=useFilters();const [edit,setEdit]=useState<Tenant|null|undefined>(undefined);const [detail,setDetail]=useState<number|null>(null);const filtered=tenants.filter(t=>{const r=rooms.find(r=>r.id===t.roomId);return `${t.name} ${t.phone}`.toLowerCase().includes((s.q??'').toLowerCase())&&(!s.property||r?.propertyId===Number(s.property))&&(!s.status||(s.status==='Paid'?balanceFor(t,payments)===0:balanceFor(t,payments)>0))});return <><PageHeading title="Tenants" description="Good relationships start with a well-organized tenant directory." action="Register tenant" onAction={()=>setEdit(null)}/><Panel title="Tenant directory" subtitle={`${tenants.length} active tenants across your properties`}><Filters placeholder="Search name or phone..." property statuses={['Paid','Outstanding']}/><div className="table-wrap"><table><thead><tr>{['Tenant','Property / Room','Monthly rent','Outstanding','Start date','Account',''].map((h,i)=><th key={i}>{h}</th>)}</tr></thead><tbody>{filtered.map(t=>{const r=rooms.find(r=>r.id===t.roomId);return <tr key={t.id}><td><button className="tenant-cell" onClick={()=>setDetail(t.id)}><Avatar name={t.name} small/><div><strong>{t.name}</strong><small>{t.phone}</small></div></button></td><td>{properties.find(p=>p.id===r?.propertyId)?.name}<small>{r?.building} · {r?.number}</small></td><td>{money(t.rent)}</td><td className={balanceFor(t,payments)>0?'danger-text amount-cell':'amount-cell'}>{money(balanceFor(t,payments))}</td><td>{t.start}</td><td><Badge kind="success">Active</Badge></td><td><div className="row-actions"><button onClick={()=>setDetail(t.id)}>View</button><button onClick={()=>setEdit(t)}>Edit</button></div></td></tr>})}</tbody></table></div>{!filtered.length&&<Empty/>}</Panel>{edit!==undefined&&<TenantForm tenant={edit} onClose={()=>setEdit(undefined)}/>}{detail!==null&&<TenantDetail id={detail} onClose={()=>setDetail(null)}/>}</>}
export function Payments(){const {payments,tenants,rooms,properties,addCharge}=useRental();const {s,set}=useFilters();const [pay,setPay]=useState(false);const [detail,setDetail]=useState<number|null>(null);const [charge,setCharge]=useState(false);const [gateway,setGateway]=useState(false);const tab=s.tab??'Payment history';const filtered=payments.filter(p=>{const t=tenants.find(t=>t.id===p.tenantId);const r=rooms.find(r=>r.id===t?.roomId);return `${t?.name} ${p.reference}`.toLowerCase().includes((s.q??'').toLowerCase())&&(!s.status||s.status===p.status)&&(!s.property||r?.propertyId===Number(s.property))});return <><PageHeading title="Rent & Payments" description="Keep rent records clear, accurate and up to date." action="Record payment" onAction={()=>setPay(true)}/><div className="notice"><Info size={17}/>Payments are records only. No money is transferred and no payment gateway is connected.</div><div className="section-toolbar"><div className="report-tabs">{['Payment history','Monthly rent records'].map(t=><button key={t} className={tab===t?'active':''} onClick={()=>set('tab',t)}>{t}</button>)}</div><div className="row-actions"><Button secondary onClick={()=>setCharge(true)}>Add charge</Button><Button secondary onClick={()=>setGateway(true)}>Payment gateway preview</Button></div></div><Panel title={tab} subtitle={new Date().toLocaleDateString('en-GB',{month:'long',year:'numeric'})}><Filters placeholder="Search tenant or reference..." property statuses={tab==='Payment history'?['Paid','Pending','Failed']:[]}/><div className="table-wrap"><table><thead><tr>{(tab==='Payment history'?['Tenant','Amount','Payment date','Reference','Method','Status']:['Tenant','Rent due','Rent amount','Charges','Paid','Outstanding']).map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{tab==='Payment history'?filtered.map(p=><tr key={p.id}><td><button className="text-link" onClick={()=>setDetail(p.tenantId)}>{tenants.find(t=>t.id===p.tenantId)?.name}</button></td><td className="amount-cell">{money(p.amount)}</td><td>{p.date}</td><td>{p.reference}</td><td>{p.method}</td><td><Badge kind={p.status==='Paid'?'success':p.status==='Pending'?'warning':'danger'}>{p.status}</Badge></td></tr>):tenants.filter(t=>t.name.toLowerCase().includes((s.q??'').toLowerCase())&&(!s.property||rooms.find(r=>r.id===t.roomId)?.propertyId===Number(s.property))).map(t=><tr key={t.id}><td><button className="text-link" onClick={()=>setDetail(t.id)}>{t.name}</button></td><td>{t.due}</td><td>{money(t.rent)}</td><td>{money(t.charges)}</td><td>{money(paidFor(t.id,payments))}</td><td className="amount-cell">{money(balanceFor(t,payments))}</td></tr>)}</tbody></table></div>{tab==='Payment history'&&!filtered.length&&<Empty/>}</Panel>{pay&&<PaymentDialog onClose={()=>setPay(false)}/>}{detail!==null&&<TenantDetail id={detail} onClose={()=>setDetail(null)}/>}{charge&&<Modal title="Add an additional charge" description="Add a recurring or one-time charge to the selected tenant." onClose={()=>setCharge(false)}><form className="form-grid" onSubmit={async e=>{e.preventDefault();const f=new FormData(e.currentTarget);const saved=await addCharge({tenantId:Number(f.get('tenant')),amount:Number(f.get('amount')),description:String(f.get('type')),recurring:String(f.get('frequency'))==='Recurring'});if(saved){toast.success('Charge record saved.');setCharge(false)}}}><label className="full">Tenant<select name="tenant" required>{tenants.map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label><label>Charge type<select name="type"><option>Garbage collection</option><option>Security fee</option></select></label><label>Frequency<select name="frequency"><option>Recurring</option><option>One-time</option></select></label><label className="full">Amount (UGX)<input name="amount" type="number" min="1" required defaultValue="5000"/></label><div className="dialog-footer full"><Button type="submit" disabled={!tenants.length}>Add charge</Button></div></form></Modal>}{gateway&&<Gateway onClose={()=>setGateway(false)}/>}</>}
function Gateway({onClose}:{onClose:()=>void}){const [step,setStep]=useState(0);return <Modal title="Payment gateway preview" description="An illustrative Ugandan online payment experience. No provider is connected." onClose={onClose}><div className="notice"><Info size={17}/>Demo only · No account credentials or funds required</div>{step===0?<><div className="form-grid"><label>Gateway provider<select><option>Ugandan payment gateway (proposed)</option></select></label><label>Supported method<select><option>MTN Mobile Money</option><option>Airtel Money</option><option>Visa / Mastercard</option></select></label></div><div className="dialog-footer"><Button onClick={()=>setStep(1)}>Preview payment flow</Button></div></>:step===1?<><div className="form-note">1. Select method → 2. Confirm on phone → 3. See confirmation<br/>Sample amount: UGX 250,000 · Phone: +256 772 123456</div><div className="dialog-footer"><Button secondary onClick={()=>setStep(0)}>Back</Button><Button onClick={()=>setStep(2)}>Simulate confirmation</Button></div></>:<><div className="form-note"><Badge kind="success">Demo confirmed</Badge><p className="mt-3">The illustrative flow is complete. No payment was made and no tenant account was changed.</p></div><div className="dialog-footer"><Button onClick={onClose}>Done</Button></div></>}</Modal>}
export function Arrears(){const {tenants,rooms,properties,payments,reminders,setReminders}=useRental();const {s}=useFilters();const [detail,setDetail]=useState<number|null>(null);const [pay,setPay]=useState<number|null>(null);const [confirm,setConfirm]=useState<number|null>(null);const overdue=tenants.filter(t=>reminderKind(t,payments)==='overdue');const filtered=overdue.filter(t=>t.name.toLowerCase().includes((s.q??'').toLowerCase())&&(!s.property||rooms.find(r=>r.id===t.roomId)?.propertyId===Number(s.property)));return <><PageHeading title="Late rent" description="Stay on top of outstanding rent, without losing sight of your tenants."/><div className="summary-strip"><div className="summary-item"><small>Total overdue rent</small><strong>{money(overdue.reduce((s,t)=>s+balanceFor(t,payments),0))}</strong></div><div className="summary-item"><small>Tenants with overdue rent</small><strong>{overdue.length}</strong></div><div className="summary-item"><small>Demo reminders marked sent</small><strong>{reminders.length}</strong></div></div><div className="notice"><Info size={18}/><div>Reminder schedule: 5 days before rent is due, then when overdue. Tenants remain here until their balance is settled. All reminders are simulated.</div></div><Panel title="Outstanding accounts" subtitle="As of 17 December 2026"><Filters placeholder="Search overdue tenants..." property/><div className="table-wrap"><table><thead><tr>{['Tenant','Property / Room','Amount due','Paid','Outstanding','Overdue','Last reminder','Actions'].map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{filtered.map(t=>{const r=rooms.find(r=>r.id===t.roomId);return <tr key={t.id}><td><button className="text-link" onClick={()=>setDetail(t.id)}>{t.name}</button></td><td>{properties.find(p=>p.id===r?.propertyId)?.name}<small>{r?.number}</small></td><td>{money(t.rent+t.charges)}</td><td>{money(paidFor(t.id,payments))}</td><td className="danger-text amount-cell">{money(balanceFor(t,payments))}</td><td><Badge kind="danger">{-daysFrom(t.due)} days</Badge></td><td>{reminders.includes(t.id)?'17 Dec 2026':'12 Dec 2026'}<small>Simulated</small></td><td><div className="row-actions"><button onClick={()=>setConfirm(t.id)}>Reminder</button><button onClick={()=>setPay(t.id)}>Payment</button><button onClick={()=>setDetail(t.id)}>History</button></div></td></tr>})}</tbody></table></div>{!filtered.length&&<Empty/>}</Panel>{detail!==null&&<TenantDetail id={detail} onClose={()=>setDetail(null)}/>}{pay!==null&&<PaymentDialog tenantId={pay} onClose={()=>setPay(null)}/>}{confirm!==null&&<Modal title="Mark reminder as sent?" description="This only updates the demo reminder date. No SMS or email will be sent." onClose={()=>setConfirm(null)}><p>Tenant: <strong>{tenants.find(t=>t.id===confirm)?.name}</strong></p><div className="dialog-footer"><Button secondary onClick={()=>setConfirm(null)}>Cancel</Button><Button onClick={()=>{setReminders([...new Set([...reminders,confirm])]);setConfirm(null);toast.success('Simulated reminder marked as sent')}}><Send size={14}/>Mark as sent</Button></div></Modal>}</>}
export function Reports(){const {tenants,payments,rooms,properties}=useRental();const {s,set}=useFilters();const tab=s.tab??'Monthly rental income';const [from,setFrom]=useState('2026-12-01');const [to,setTo]=useState('2026-12-31');const dated=payments.filter(p=>p.date>=from&&p.date<=to);const collected=dated.filter(p=>p.status==='Paid').reduce((s,p)=>s+p.amount,0);return <><PageHeading title="Reports" description="A clear picture of how your rental business is doing."/><div className="section-toolbar"><div className="heading-actions"><label className="date-select">From<input aria-label="Report start date" type="date" value={from} onChange={e=>setFrom(e.target.value)}/></label><label className="date-select">To<input aria-label="Report end date" type="date" min={from} value={to} onChange={e=>setTo(e.target.value)}/></label></div><Button secondary onClick={()=>toast.info('Export preview only. No report file is generated in this prototype.')}><Download size={15}/>Export report</Button></div><div className="report-tabs">{['Monthly rental income','Collection summary','Outstanding rent','Occupancy','Vacant rooms','Payment history'].map(t=><button key={t} className={tab===t?'active':''} onClick={()=>set('tab',t)}>{t}</button>)}</div><div className="summary-strip"><div className="summary-item"><small>Income in selected dates</small><strong>{money(collected)}</strong></div><div className="summary-item"><small>Outstanding rent · Current</small><strong>{money(tenants.reduce((s,t)=>s+balanceFor(t,payments),0))}</strong></div><div className="summary-item"><small>Occupancy · Current</small><strong>{Math.round(rooms.filter(r=>r.status==='Occupied').length/rooms.length*100)}%</strong></div></div>{tab==='Monthly rental income'&&<Panel title="Monthly rental income" subtitle="Six-month collection trend · July–December 2026"><div className="chart-legend"><span><i className="legend-expected"/>Expected</span><span><i className="legend-collected"/>Collected</span></div><CollectionChart/></Panel>}<Panel title={tab==='Monthly rental income'?'Income by property':tab} subtitle={['Outstanding rent','Occupancy','Vacant rooms'].includes(tab)?'Current portfolio snapshot; date range applies to payment income.':`Payment period: ${from} to ${to}`}><div className="table-wrap"><table><thead><tr>{(tab==='Vacant rooms'?['Room','Property','Building','Monthly rent']:tab==='Outstanding rent'?['Tenant','Due date','Outstanding']:tab==='Payment history'?['Tenant','Date','Amount','Method','Status']:['Property','Rooms','Occupied','Vacant','Income in period']).map(h=><th key={h}>{h}</th>)}</tr></thead><tbody>{tab==='Vacant rooms'?rooms.filter(r=>r.status==='Vacant').map(r=><tr key={r.id}><td>{r.number}</td><td>{properties.find(p=>p.id===r.propertyId)?.name}</td><td>{r.building}</td><td>{money(r.rent)}</td></tr>):tab==='Outstanding rent'?tenants.filter(t=>balanceFor(t,payments)>0).map(t=><tr key={t.id}><td>{t.name}</td><td>{t.due}</td><td>{money(balanceFor(t,payments))}</td></tr>):tab==='Payment history'?dated.map(p=><tr key={p.id}><td>{tenants.find(t=>t.id===p.tenantId)?.name}</td><td>{p.date}</td><td>{money(p.amount)}</td><td>{p.method}</td><td><Badge kind={p.status==='Paid'?'success':'warning'}>{p.status}</Badge></td></tr>):properties.map(p=>{const rs=rooms.filter(r=>r.propertyId===p.id);const ids=tenants.filter(t=>rs.some(r=>r.id===t.roomId)).map(t=>t.id);return <tr key={p.id}><td>{p.name}</td><td>{rs.length}</td><td>{rs.filter(r=>r.status==='Occupied').length}</td><td>{rs.filter(r=>r.status==='Vacant').length}</td><td>{money(dated.filter(pay=>ids.includes(pay.tenantId)&&pay.status==='Paid').reduce((s,p)=>s+p.amount,0))}</td></tr>})}</tbody></table></div>{tab==='Payment history'&&dated.length===0&&<Empty/>}</Panel></>}
export function SettingsPage() {
  const { categories, setCategories, properties } = useRental();
  const { profile } = useAuth();
  const { s, set } = useFilters();
  const tab = s.tab ?? "Landlord profile";
  const [gateway, setGateway] = useState(false);
  const [newCategory, setNewCategory] = useState(false);

  return (
    <>
      <PageHeading title="Settings" description="A few simple preferences to make Nyumba yours." />
      <div className="settings-layout">
        <nav className="settings-tabs">
          {["Landlord profile", "Property information", "Rent & charges", "Room categories", "Reminders", "Payment gateway"].map((item) => (
            <button key={item} className={tab === item ? "active" : ""} onClick={() => set("tab", item)}>{item}</button>
          ))}
        </nav>
        <Panel title={tab} subtitle={tab === "Room categories" ? "Category defaults are saved to your Supabase account." : "Some display preferences are local to this session."}>
          <form className="settings-form" key={tab} onSubmit={(event) => {
            event.preventDefault();
            toast.info("Room category changes save automatically. Other preferences are not persisted.");
          }}>
            {tab === "Landlord profile" ? (
              <>
                <div className="detail-profile full"><Avatar name={profile?.full_name || profile?.email || "Landlord"} /><div><h2>{profile?.full_name || "Landlord"}</h2><p>{profile?.email}</p></div></div>
                <div className="form-note full">Account identity and email verification are managed by Supabase Auth.</div>
                <label>Currency<select><option>UGX — Ugandan Shilling</option></select></label>
              </>
            ) : tab === "Property information" ? (
              <>
                <div className="form-note full">Manage names, locations and buildings from the Properties page.</div>
                {properties.map((property) => <div className="settings-row" key={property.id}><div><strong>{property.name}</strong><p>{property.location}</p></div><Badge>{property.buildings.length} buildings</Badge></div>)}
              </>
            ) : tab === "Rent & charges" ? (
              <>
                <label>Default rent due day<input type="number" min="1" max="28" defaultValue="5" required /></label>
                <label>Default monthly rent (UGX)<input type="number" min="1" defaultValue="250000" required /></label>
                <label>Garbage collection (UGX)<input type="number" min="0" defaultValue="5000" /></label>
                <label>Garbage frequency<select><option>Recurring monthly</option><option>One-time</option></select></label>
                <label>Security fee (UGX)<input type="number" min="0" defaultValue="10000" /></label>
                <label>Security frequency<select><option>Recurring monthly</option><option>One-time</option></select></label>
                <div className="form-note full">These preferences are illustrative and do not change existing tenant rent or charges.</div>
              </>
            ) : tab === "Room categories" ? (
              <>
                <div className="form-note full">Category defaults fill new room forms. Individual room or tenant rates may override these.</div>
                {categories.map((category, index) => <label className="full" key={category.name}>{category.name} — Default rate (UGX)
                  <input type="number" min="1" value={category.rate} onChange={(event) => setCategories(categories.map((item, itemIndex) => itemIndex === index ? { ...item, rate: Number(event.target.value) } : item))} />
                </label>)}
                <div className="full"><Button secondary onClick={() => setNewCategory(true)}><Plus size={14} />Add custom category</Button></div>
              </>
            ) : tab === "Reminders" ? (
              <>
                <div className="notice full"><Info size={16} />No notifications are sent. Reminder preferences are visual only.</div>
                {[
                  ["Upcoming rent reminder", "Show a reminder 5 days before the due date."],
                  ["Overdue rent alert", "Notify when rent becomes overdue."],
                  ["Payment confirmation", "Show a confirmation after a payment."],
                  ["Keep defaulters visible", "Show outstanding accounts until the full balance is settled."],
                ].map(([title, description]) => <div className="settings-row" key={title}><div><strong>{title}</strong><p>{description}</p></div><input type="checkbox" aria-label={title} defaultChecked /></div>)}
              </>
            ) : (
              <>
                <div className="notice full"><Wallet size={17} />Not connected · No payment gateway is configured.</div>
                <label>Proposed provider<select><option>Ugandan payment gateway</option></select></label>
                <label>Environment<select><option>Illustrative preview</option></select></label>
                <div className="full"><p className="muted">Payments remain records only; no provider processes transactions.</p>
                  <div className="mt-5"><Button secondary onClick={() => setGateway(true)}>Preview payment flow</Button></div>
                </div>
              </>
            )}
            {tab !== "Property information" && tab !== "Landlord profile" && tab !== "Room categories" && (
              <div className="dialog-footer full"><Button type="submit">Save local preferences</Button></div>
            )}
          </form>
        </Panel>
      </div>
      {gateway && <Gateway onClose={() => setGateway(false)} />}
      {newCategory && <Modal title="Add room category" description="Create a custom category and default rental rate." onClose={() => setNewCategory(false)}>
        <form className="form-grid" onSubmit={(event) => {
          event.preventDefault();
          const form = new FormData(event.currentTarget);
          const name = String(form.get("name"));
          if (categories.some((category) => category.name.toLowerCase() === name.toLowerCase())) {
            toast.error("This category already exists");
            return;
          }
          setCategories([...categories, { name, rate: Number(form.get("rate")) }]);
          setNewCategory(false);
        }}>
          <label>Category name<input name="name" required placeholder="e.g. Two-bedroom" /></label>
          <label>Default rate (UGX)<input name="rate" type="number" min="1" required /></label>
          <div className="dialog-footer full"><Button type="submit">Add category</Button></div>
        </form>
      </Modal>}
    </>
  );
}
