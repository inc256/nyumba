import {createFileRoute} from '@tanstack/react-router';
import {Arrears,validateFilters} from '@/components/rental/management';
export const Route=createFileRoute('/arrears')({validateSearch:validateFilters,head:()=>({meta:[{title:'Arrears | Nyumba'},{name:'description',content:'Manage your Ugandan rental portfolio — arrears.'},{property:'og:title',content:'Arrears | Nyumba'},{property:'og:description',content:'Manage your Ugandan rental portfolio — arrears.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:Arrears});
