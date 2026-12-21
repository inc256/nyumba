import {createFileRoute} from '@tanstack/react-router';
import {Arrears,validateFilters} from '@/components/rental/management';
export const Route=createFileRoute('/arrears')({validateSearch:validateFilters,head:()=>({meta:[{title:'Late rent | Nyumba'},{name:'description',content:'Manage late rent in your Ugandan rental portfolio.'},{property:'og:title',content:'Late rent | Nyumba'},{property:'og:description',content:'Manage late rent in your Ugandan rental portfolio.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:Arrears});
