import {createContext,useContext,useState,type ReactNode} from 'react';
import {initialProperties,initialRooms,initialTenants,initialPayments,type Property,type Room,type Tenant,type Payment} from './data';
function useRentalState(){
 const [properties,setProperties]=useState<Property[]>(initialProperties);const [rooms,setRooms]=useState<Room[]>(initialRooms);const [tenants,setTenants]=useState<Tenant[]>(initialTenants);const [payments,setPayments]=useState<Payment[]>(initialPayments);const [reminders,setReminders]=useState<number[]>([]);
 const [categories,setCategories]=useState([{name:'Single room',rate:250000},{name:'Self-contained',rate:450000}]);
 return {properties,setProperties,rooms,setRooms,tenants,setTenants,payments,setPayments,reminders,setReminders,categories,setCategories};
}
const Context=createContext<ReturnType<typeof useRentalState>|null>(null);
export function RentalProvider({children}:{children:ReactNode}){const state=useRentalState();return <Context.Provider value={state}>{children}</Context.Provider>}
export function useRental(){const ctx=useContext(Context);if(!ctx)throw new Error('RentalProvider is required');return ctx}
