import {createContext,useContext,useEffect,useMemo,useState,ReactNode} from 'react';
import type {Session,User} from '@supabase/supabase-js';
import {supabase,isSupabaseConfigured} from '../lib/supabase';

export type Permission =
  | 'projects.view' | 'projects.create' | 'projects.edit'
  | 'rooms.update' | 'public.manage' | 'accounts.manage'
  | 'internal.view' | 'drive.sync';
export type Profile = {id:string;email:string;display_name:string;role:'admin'|'staff'|'sale';permissions:Permission[];active:boolean};
type AuthContextValue = {
  session:Session|null; user:User|null; profile:Profile|null; loading:boolean;
  signIn:(email:string,password:string)=>Promise<void>;
  signOut:()=>Promise<void>; can:(permission:Permission)=>boolean;
};
const AuthContext=createContext<AuthContextValue|null>(null);
export function AuthProvider({children}:{children:ReactNode}){
  const [session,setSession]=useState<Session|null>(null);
  const [profile,setProfile]=useState<Profile|null>(null);
  const [loading,setLoading]=useState(true);
  useEffect(()=>{
    if(!supabase){setLoading(false);return;}
    let alive=true;
    supabase.auth.getSession().then(({data})=>{if(alive){setSession(data.session);}});
    const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,next)=>{setSession(next);if(!next)setProfile(null);});
    return ()=>{alive=false;subscription.unsubscribe();};
  },[]);
  useEffect(()=>{
    let alive=true;
    async function load(){
      if(!supabase||!session?.user){setProfile(null);setLoading(false);return;}
      setLoading(true);
      const {data,error}=await supabase.from('profiles').select('id,email,display_name,role,permissions,active').eq('id',session.user.id).maybeSingle();
      if(alive){
        setProfile(!error&&data&&data.active?data as Profile:null);
        setLoading(false);
      }
    }
    load();
    return ()=>{alive=false;};
  },[session?.user?.id]);
  const value=useMemo<AuthContextValue>(()=>({
    session,user:session?.user??null,profile,loading,
    signIn:async(email,password)=>{
      if(!supabase)throw new Error('Chưa cấu hình Supabase. Hãy thêm VITE_SUPABASE_URL và VITE_SUPABASE_ANON_KEY.');
      const {error}=await supabase.auth.signInWithPassword({email:email.trim(),password});
      if(error)throw error;
    },
    signOut:async()=>{if(supabase)await supabase.auth.signOut();},
    can:(permission)=>Boolean(profile?.active&&(profile.role==='admin'||profile.permissions?.includes(permission)))
  }),[session,profile,loading]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth(){const value=useContext(AuthContext);if(!value)throw new Error('useAuth must be used inside AuthProvider');return value;}
export function AuthConfigured(){return isSupabaseConfigured;}
