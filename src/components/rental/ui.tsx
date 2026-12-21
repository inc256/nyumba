import type {ReactNode} from 'react';
import {ArrowUpRight,Plus} from 'lucide-react';
export function Button({children,onClick,secondary=false,type='button',disabled=false}:{children:ReactNode;onClick?:(()=>void)|undefined;secondary?:boolean;type?:'button'|'submit';disabled?:boolean}){return <button type={type} disabled={disabled} onClick={onClick} className={`btn ${secondary?'btn-secondary':'btn-primary'}`}>{children}</button>}
export function PageHeading({title,description,action,onAction}:{title:string;description:string;action?:string;onAction?:()=>void}){return <div className="page-heading"><div><h1>{title}</h1><p>{description}</p></div>{action&&<Button onClick={onAction}><Plus size={16}/>{action}</Button>}</div>}
export function Panel({title,subtitle,children,action}:{title:string;subtitle?:string;children:ReactNode;action?:ReactNode}){return <section className="panel"><div className="panel-heading"><div><h2>{title}</h2>{subtitle&&<p>{subtitle}</p>}</div>{action}</div>{children}</section>}
export function Badge({children,kind='neutral'}:{children:ReactNode;kind?:string}){return <span className={`status status-${kind}`}>{children}</span>}
export function Avatar({name,small=false}:{name:string;small?:boolean}){return <span className={`avatar ${small?'avatar-small':''}`}>{name.split(' ').map(s=>s[0]).slice(0,2).join('')}</span>}
export function Empty(){return <div className="empty">No results found. Try a different search or filter.</div>}
export function TextLink({children,onClick}:{children:ReactNode;onClick:()=>void}){return <button className="text-link" onClick={onClick}>{children}<ArrowUpRight size={14}/></button>}
