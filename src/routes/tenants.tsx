import {createFileRoute} from '@tanstack/react-router';
import {Tenants,validateFilters} from '@/components/rental/management';
export const Route=createFileRoute('/tenants')({validateSearch:validateFilters,head:()=>({meta:[{title:'Tenants | Nyumba'},{name:'description',content:'Manage your Ugandan rental portfolio — tenants.'},{property:'og:title',content:'Tenants | Nyumba'},{property:'og:description',content:'Manage your Ugandan rental portfolio — tenants.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:Tenants});
