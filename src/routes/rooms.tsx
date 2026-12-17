import {createFileRoute} from '@tanstack/react-router';
import {Rooms,validateFilters} from '@/components/rental/management';
export const Route=createFileRoute('/rooms')({validateSearch:validateFilters,head:()=>({meta:[{title:'Rooms | Nyumba'},{name:'description',content:'Manage your Ugandan rental portfolio — rooms.'},{property:'og:title',content:'Rooms | Nyumba'},{property:'og:description',content:'Manage your Ugandan rental portfolio — rooms.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:Rooms});
