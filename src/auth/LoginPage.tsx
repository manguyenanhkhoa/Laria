import {FormEvent,useState} from 'react';
import {Link,Navigate,useLocation,useNavigate} from 'react-router-dom';
import {LockKeyhole,LogIn} from 'lucide-react';
import {useAuth} from './AuthProvider';
export default function LoginPage(){
  const {signIn,user,profile,loading}=useAuth();
  const [email,setEmail]=useState('');const [password,setPassword]=useState('');
  const [error,setError]=useState('');const [busy,setBusy]=useState(false);
  const navigate=useNavigate();const location=useLocation();const defaultDestination=location.pathname.startsWith('/admin')?'/admin':'/staff';
  async function submit(e:FormEvent){e.preventDefault();setError('');setBusy(true);try{await signIn(email,password);navigate((location.state as {from?:string}|null)?.from||defaultDestination,{replace:true});}catch(err){setError(err instanceof Error?err.message:'Không thể đăng nhập.');}finally{setBusy(false);}}
  if(!loading&&user&&profile)return <Navigate to={defaultDestination} replace/>;
  return <main className="login-page"><section className="login-card"><Link to="/" className="login-brand"><span className="brand-mark">L</span><span><b>LARIA</b><small>REAL ESTATE · WORKSPACE</small></span></Link><div className="login-intro"><span className="eyebrow">KHU VỰC NỘI BỘ</span><h1>Đăng nhập</h1><p>Sử dụng tài khoản do quản trị viên Laria cấp.</p></div><form onSubmit={submit}><label>Email<input type="email" autoComplete="username" value={email} onChange={e=>setEmail(e.target.value)} required/></label><label>Mật khẩu<input type="password" autoComplete="current-password" value={password} onChange={e=>setPassword(e.target.value)} required/></label>{error&&<p className="login-error">{error}</p>}<button disabled={busy}>{busy?'Đang đăng nhập…':<><LogIn size={16}/> Đăng nhập</>}</button></form><p className="login-security"><LockKeyhole size={14}/> Không có đăng ký công khai. Tài khoản do Admin tạo.</p><Link to="/" className="login-back">← Trở về website</Link></section></main>;
}
