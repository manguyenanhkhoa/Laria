import {ReactNode} from 'react';
import {Navigate,useLocation} from 'react-router-dom';
import {useAuth,Permission} from './AuthProvider';
export default function ProtectedRoute({children,permission}:{children:ReactNode;permission?:Permission}){
  const {user,profile,loading,can}=useAuth();
  const location=useLocation();
  if(loading)return <div className="auth-loading">Đang xác thực tài khoản…</div>;
  if(!user){const loginPath=location.pathname.startsWith("/admin")?"/admin/login":"/staff/login";return <Navigate to={loginPath} replace state={{from:location.pathname}}/>;}
  if(!profile)return <div className="auth-denied"><h2>Tài khoản chưa được cấp quyền</h2><p>Liên hệ quản trị viên Laria để kích hoạt tài khoản.</p></div>;
  if(permission&&!can(permission))return <div className="auth-denied"><h2>Không đủ quyền truy cập</h2><p>Tài khoản của bạn chưa được cấp quyền cho chức năng này.</p></div>;
  return <>{children}</>;
}
