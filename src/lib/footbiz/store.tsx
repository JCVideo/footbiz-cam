import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { initialData, type LocalData, type Role, roles } from './data';
type Session = {role:Role;club:string};
type Store = { data:LocalData; update:(fn:(data:LocalData)=>LocalData)=>void; session:Session|null; ready:boolean; login:(role:Role,club:string)=>void; logout:()=>void; reset:()=>void };
const Context=createContext<Store|null>(null);
export function DemoProvider({children}:{children:ReactNode}) {
 const [data,setData]=useState<LocalData>(initialData); const [session,setSession]=useState<Session|null>(null); const [ready,setReady]=useState(false);
 useEffect(()=>{try {const saved=localStorage.getItem('footbiz-data-v1'); if(saved) setData({...initialData,...JSON.parse(saved)}); const savedSession=localStorage.getItem('footbiz-session'); if(savedSession){const parsed=JSON.parse(savedSession);if(roles.includes(parsed.role))setSession(parsed);}}catch{localStorage.removeItem('footbiz-data-v1');}setReady(true);},[]);
 useEffect(()=>{if(ready)localStorage.setItem('footbiz-data-v1',JSON.stringify(data));},[data,ready]);
 function login(role:Role,club:string){const next={role,club};setSession(next);localStorage.setItem('footbiz-session',JSON.stringify(next));}
 function logout(){setSession(null);localStorage.removeItem('footbiz-session');}
 return <Context.Provider value={{data,update:setData,session,ready,login,logout,reset:()=>setData(structuredClone(initialData))}}>{children}</Context.Provider>;
}
export function useDemo(){const store=useContext(Context);if(!store)throw new Error('DemoProvider is required');return store;}