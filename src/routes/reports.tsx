import {createFileRoute} from '@tanstack/react-router';
import {Reports,validateFilters} from '@/components/rental/management';
export const Route=createFileRoute('/reports')({validateSearch:validateFilters,head:()=>({meta:[{title:'Reports | Nyumba'},{name:'description',content:'Manage your Ugandan rental portfolio — reports.'},{property:'og:title',content:'Reports | Nyumba'},{property:'og:description',content:'Manage your Ugandan rental portfolio — reports.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:Reports});
