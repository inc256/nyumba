import {createFileRoute} from '@tanstack/react-router';
import {Overview} from '@/components/rental/overview';
export const Route=createFileRoute('/')({head:()=>({meta:[{title:'Overview | Nyumba'},{name:'description',content:'Your Ugandan rental portfolio, income and tenants at a glance.'},{property:'og:title',content:'Overview | Nyumba'},{property:'og:description',content:'Your Ugandan rental portfolio, income and tenants at a glance.'},{property:'og:type',content:'website'},{name:'twitter:card',content:'summary_large_image'}]}),component:Overview});
