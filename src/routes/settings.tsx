import {createFileRoute} from '@tanstack/react-router';
import {SettingsPage,validateFilters} from '@/components/rental/management';
export const Route=createFileRoute('/settings')({validateSearch:validateFilters,head:()=>({meta:[{title:'Settings | Nyumba'},{name:'description',content:'Manage your Ugandan rental portfolio — settings.'},{property:'og:title',content:'Settings | Nyumba'},{property:'og:description',content:'Manage your Ugandan rental portfolio — settings.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:SettingsPage});
