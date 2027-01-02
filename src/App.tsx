import {useEffect,useMemo,useState} from 'react';
import {Link,NavLink,Route,Routes,useNavigate,useParams} from 'react-router-dom';
import {ArrowLeft,ArrowRight,ArrowUpRight,ImagePlus,BedDouble,Building2,CalendarDays,Check,ChevronDown,CircleHelp,ClipboardList,Filter,LayoutDashboard,LogOut,MapPin,Menu,Plus,Search,Settings,ShieldCheck,Users,X} from 'lucide-react';
import {initialProjects,statusLabel,internalFlagLabel,money,getUnits} from './data';
import type {Project,RoomType,RoomUnit,UnitStatus} from './data';
import './operations.css';
import {useAuth} from './auth/AuthProvider';
import ProtectedRoute from './auth/ProtectedRoute';
import LoginPage from './auth/LoginPage';
import MediaStudio from './admin/MediaStudio';
const KEY='laria_projects_v4';
function sanitizeProjectNames(items:Project[]):Project[]{
  return items.map(p=>{
    const rawName=(p.name||'').trim();
    const isHT=/^HT(?:\\s|[-_])/i.test(rawName);
    if(isHT)return {...p,systemName:p.systemName||rawName,name:'Căn hộ tại '+(p.street||'địa chỉ đang cập nhật')};
    return p;
  });
}
function useProjects(){
  const [projects,setProjects]=useState<Project[]>(()=>{
    try{
      const saved=JSON.parse(localStorage.getItem(KEY)||'null');
      return Array.isArray(saved)?sanitizeProjectNames(saved):sanitizeProjectNames(initialProjects);
    }catch{return sanitizeProjectNames(initialProjects)}
  });
  useEffect(()=>localStorage.setItem(KEY,JSON.stringify(projects)),[projects]);
  return {projects,setProjects};
}
function Logo(){return <Link to="/" className="brand brand-image" aria-label="Laria Real Estate"><img src="/laria-logo.svg" alt="Laria Real Estate"/></Link>}
function Status({status}:{status:UnitStatus}){return <span className={'status status-'+status}>{statusLabel[status]}</span>}
function Header(){return <header className="public-header"><div className="container public-nav"><Logo/><nav><a href="#collection">Căn hộ</a><a href="#experience">Về Laria</a><a href="#contact">Liên hệ</a></nav><a className="public-nav-cta" href="#collection">Khám phá bộ sưu tập <ArrowRight size={15}/></a><button className="public-menu" aria-label="Mở menu" onClick={()=>document.querySelector('.public-header nav')?.classList.toggle('public-nav-open')}><Menu size={20}/></button></div></header>}
function HomePage({projects}:{projects:Project[]}){
  const [q,setQ]=useState(''),[district,setDistrict]=useState('Tất cả khu vực');
  const publicProjects=projects.filter(p=>!p.locked&&!/^HT(?:\\s|[-_])/i.test(p.systemName||'')&&!/^HT(?:\\s|[-_])/i.test(p.name||''));
  const listings=publicProjects.flatMap(p=>p.roomTypes.flatMap(t=>t.units.filter(u=>u.featured&&['available','coming_soon'].includes(u.status)).map(u=>({p,t,u}))));
  const filtered=listings.filter(x=>(x.p.street+' '+x.p.district+' '+x.t.name+' '+x.u.code).toLowerCase().includes(q.toLowerCase())&&(district==='Tất cả khu vực'||x.p.district===district));
  const districts=Array.from(new Set(publicProjects.map(p=>p.district).filter(Boolean))).sort();
  const hasListings=filtered.length>0;
  return <div className="public-site"><Header/>
    <section className="public-hero"><div className="public-hero-shade"/><div className="container public-hero-inner"><div className="public-hero-copy"><span className="public-kicker"><i/> LARIA REAL ESTATE · THÀNH PHỐ HỒ CHÍ MINH</span><h1>Không gian sống<br/><em>đúng chất riêng.</em></h1><p>Những căn hộ được tuyển chọn kỹ lưỡng, nơi sự tiện nghi gặp gỡ phong cách sống của bạn.</p><a className="public-primary" href="#collection">Khám phá căn hộ <ArrowRight size={16}/></a><div className="public-hero-caption">NƠI THUỘC VỀ BẠN</div></div><div className="public-hero-note"><span>01 / 03</span><b>Sống theo cách của bạn.</b><small>Tìm nơi ở phù hợp tại Sài Gòn.</small></div></div></section>
    <section className="public-intro container"><div><span className="public-eyebrow">TRẢI NGHIỆM CÙNG LARIA</span><h2>Một lựa chọn tốt<br/>bắt đầu từ sự thấu hiểu.</h2></div><p>Laria đồng hành cùng bạn trong hành trình tìm kiếm nơi ở phù hợp — từ vị trí, thiết kế đến những tiện ích tạo nên chất lượng sống mỗi ngày.</p></section>
    <section className="public-collection" id="collection"><div className="container"><div className="public-section-head"><div><span className="public-eyebrow">KHÁM PHÁ KHÔNG GIAN SỐNG</span><h2>Không gian dành cho bạn</h2><p>Tìm kiếm căn hộ theo khu vực hoặc nhu cầu của bạn.</p></div><span className="public-index">BỘ SƯU TẬP LARIA</span></div>
    <div className="public-search"><label><Search size={18}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Tìm tên đường, khu vực, loại phòng..."/></label><select value={district} onChange={e=>setDistrict(e.target.value)}><option>Tất cả khu vực</option>{districts.map(d=><option key={d}>{d}</option>)}</select></div>
    {hasListings?<><div className="public-results-line"><span>{filtered.length} không gian phù hợp</span><span>ĐƯỢC CHỌN LỌC CHO BẠN</span></div><div className="public-property-grid">{filtered.map(({p,t,u},i)=><Link className="public-property-card" to={'/property/'+p.id} key={u.id}><div className="public-property-photo"><img src={p.images?.[0]||p.image} alt={p.name}/><span className="public-photo-number">0{i+1}</span><span className="public-availability">{u.status==='available'?'Đang nhận khách':'Sắp trống'}</span></div><div className="public-property-info"><span className="public-property-area"><MapPin size={13}/>{p.ward||p.district} · {p.district}</span><h3>{p.name}</h3><div className="public-property-meta"><span>{t.name}</span><span>{u.area?u.area+' m²':'Thông tin chi tiết'}</span></div><div className="public-property-price"><b>{money(u.price)}<small> / tháng</small></b><span>Khám phá <ArrowUpRight size={15}/></span></div></div></Link>)}</div></>:<div className="public-empty-collection"><div className="public-empty-mark">L</div><div><h3>Bộ sưu tập đang được tuyển chọn</h3><p>Laria đang cập nhật những không gian sống mới. Liên hệ đội ngũ tư vấn để nhận danh sách căn hộ phù hợp với nhu cầu của bạn.</p><a href="https://zalo.me/" target="_blank" rel="noreferrer">Trao đổi cùng Laria <ArrowRight size={15}/></a></div></div>}
    </div></section>
    <section className="public-values" id="experience"><div className="container public-values-inner"><div className="public-values-image"><img src="https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?w=1400&q=85" alt="Không gian nội thất hiện đại"/><span>PHONG CÁCH SỐNG</span></div><div className="public-values-copy"><span className="public-eyebrow">HƠN CẢ MỘT NƠI Ở</span><h2>Không chỉ là<br/>một nơi để ở.</h2><p>Đó là nơi bạn bắt đầu ngày mới, tìm thấy sự cân bằng và tận hưởng nhịp sống theo cách của riêng mình.</p><div className="public-value-list"><div><b>01</b><span><strong>Lựa chọn chỉn chu</strong><small>Thông tin rõ ràng, không gian được chọn lọc.</small></span></div><div><b>02</b><span><strong>Đồng hành tận tâm</strong><small>Tư vấn phù hợp với nhu cầu thực tế.</small></span></div><div><b>03</b><span><strong>Trải nghiệm an tâm</strong><small>Hỗ trợ xuyên suốt hành trình tìm nhà.</small></span></div></div></div></div></section>
    <section className="public-contact" id="contact"><div className="container public-contact-inner"><div><span className="public-eyebrow">CÙNG LARIA TÌM NƠI Ở PHÙ HỢP</span><h2>Chốn riêng của bạn<br/>đang chờ được khám phá.</h2></div><a href="https://zalo.me/" target="_blank" rel="noreferrer" className="public-contact-button">Kết nối với Laria <ArrowUpRight size={17}/></a></div></section>
    <footer className="public-footer"><div className="container public-footer-inner"><Logo/><span>© 2027 Laria Real Estate. All rights reserved.</span><a href="#top" onClick={e=>{e.preventDefault();window.scrollTo({top:0,behavior:'smooth'})}}>LÊN ĐẦU TRANG ↑</a></div></footer>
  </div>;
}
function PublicDetail({projects}:{projects:Project[]}){const {id}=useParams();const p=projects.find(x=>x.id===id);if(!p||p.locked)return <><Header/><div className="container empty">Không tìm thấy dự án.</div></>;const units=(p.locked?[]:p.roomTypes).flatMap(t=>t.units.filter(u=>u.featured&&['available','coming_soon'].includes(u.status)).map(u=>({t,u})));return <><Header/><main className="container detail-page"><Link to="/" className="back-link"><ArrowLeft size={16}/> Trở về</Link><div className="detail-heading"><div><span className="eyebrow">{p.district}</span><h1>{p.name}</h1><p><MapPin size={15}/>{p.street}, {p.ward}, {p.district}</p></div></div><div className="detail-gallery"><img src={p.images[0]||p.image}/>{p.images[1]&&<img src={p.images[1]}/>}</div><div className="detail-layout"><section><h2>Phòng đang giới thiệu</h2><div className="public-room-list">{units.map(({t,u})=><div className="public-room" key={u.id}><div><b>{t.name} · {u.code}</b><small>{u.label}</small><Status status={u.status}/></div><strong>{money(u.price)}<small>/tháng</small></strong></div>)}</div><h2>Chi phí & chính sách</h2><div className="fee-list">{[['Tiền điện',p.electricity],['Tiền nước',p.water],['Phí dịch vụ',p.service],['Phí gửi xe',p.parking],['Tiền cọc',p.deposit],['Chính sách',p.policyNotes]].map(([k,v])=><div key={k}><span>{k}</span><b>{v}</b></div>)}</div></section><aside className="price-card"><span className="eyebrow">LIÊN HỆ TƯ VẤN</span><strong>{p.contactPhone}</strong><p>Địa chỉ chính xác sẽ được cung cấp khi tư vấn.</p><a className="button button-primary full" href="https://zalo.me/" target="_blank">Liên hệ tư vấn</a></aside></div></main></>}
const nav=[['Tổng quan','/admin',LayoutDashboard],['Dự án / Tòa nhà','/admin/projects',Building2],['Studio hình ảnh','/admin/media',ImagePlus],['Cập nhật phòng trống','/admin/availability',CalendarDays],['Nhân viên','/admin/team',Users],['Cài đặt','/admin/settings',Settings]] as const;
function Admin({projects,setProjects}:{projects:Project[];setProjects:(p:Project[])=>void}){const [open,setOpen]=useState(false);const {profile,signOut}=useAuth();return <div className="admin-shell"><aside className={'sidebar '+(open?'sidebar-open':'')}><div className="side-brand"><Logo/><button className="icon-button mobile-close" onClick={()=>setOpen(false)}><X/></button></div><div className="workspace-label">WORKSPACE</div><div className="workspace"><span className="workspace-avatar">L</span><span><b>Laria Real Estate</b><small>Quản lý vận hành</small></span></div><div className="workspace-label nav-label">MENU CHÍNH</div><nav className="side-nav">{nav.map(([label,path,Icon])=><NavLink end={path==='/admin'} to={path} key={path} onClick={()=>setOpen(false)}><Icon size={17}/>{label}</NavLink>)}</nav><div className="sidebar-bottom"><div className="help-card"><CircleHelp size={17}/><b>Cần hỗ trợ?</b><small>Liên hệ quản trị hệ thống</small></div><Link to="/" className="side-logout"><LogOut size={16}/> Xem website khách hàng</Link></div></aside><div className="admin-main"><header className="admin-topbar"><button className="icon-button mobile-menu" onClick={()=>setOpen(true)}><Menu/></button><div className="breadcrumb">Laria Workspace / Quản trị</div><div className="top-user"><span className="user-avatar">{(profile?.display_name||profile?.email||'L').slice(0,2).toUpperCase()}</span><div><b>{profile?.display_name||profile?.email}</b><small>{profile?.role==='admin'?'Quản trị viên':profile?.role==='staff'?'Nhân viên':'Sale'}</small></div><button className="button button-outline button-small" onClick={()=>signOut()}>Đăng xuất</button></div></header><div className="admin-content"><Routes><Route index element={<Dashboard projects={projects}/>}/><Route path="projects" element={<Projects projects={projects} setProjects={setProjects}/>}/><Route path="media" element={<MediaStudio projects={projects} setProjects={setProjects}/>}/><Route path="projects/:id" element={<ProjectEdit projects={projects} setProjects={setProjects}/>}/><Route path="availability" element={<Availability projects={projects} setProjects={setProjects}/>}/><Route path="team" element={<Simple title="Quản lý nhân viên" desc="Phân quyền và tài khoản sẽ được kết nối ở phiên bản backend."/>}/><Route path="settings" element={<Simple title="Cài đặt hệ thống" desc="Kết nối Google Sheets và Google Drive sẽ được bổ sung."/>}/></Routes></div></div></div>}
function Dashboard({projects}:{projects:Project[]}){const all=getUnits(projects);const count=(s:UnitStatus)=>all.filter(x=>x.status===s).length;return <><div className="page-title-row"><div><span className="eyebrow">TỔNG QUAN</span><h1>Tổng quan nguồn căn</h1><p>Quản lý dự án, loại phòng và mã phòng.</p></div><Link to="/admin/projects" className="button button-primary"><Plus size={15}/> Thêm dự án</Link></div><div className="stats-grid"><Stat label="Dự án / Tòa nhà" value={projects.length}/><Stat label="Phòng còn trống" value={count('available')}/><Stat label="Phòng sắp trống" value={count('coming_soon')}/><Stat label="Phòng đã thuê" value={count('rented')}/></div><div className="panel"><div className="panel-heading"><div><h2>Dự án gần đây</h2><p>Chọn dự án để quản lý mã phòng</p></div><Link to="/admin/projects" className="text-link">Xem tất cả <ArrowRight size={14}/></Link></div>{projects.map(p=><Link to={'/admin/projects/'+p.id} className="recent-item" key={p.id}><img src={p.image}/><div className="recent-info"><b>{p.name}</b><small>{p.street}, {p.district} · {getUnits([p]).length} mã phòng</small></div><b className="recent-price">{getUnits([p]).filter(x=>x.status==='available').length} trống</b></Link>)}</div></>}
function Stat({label,value}:{label:string;value:number}){return <div className="stat-card"><div className="stat-icon"><Building2 size={16}/></div><span>{label}</span><strong>{value}</strong></div>}
function Projects({projects,setProjects}:{projects:Project[];setProjects:(p:Project[])=>void}){const [q,setQ]=useState('');const go=useNavigate();const filtered=projects.filter(p=>(p.name+' '+p.id+' '+p.street+' '+p.district).toLowerCase().includes(q.toLowerCase()));function add(){const id='LA'+String(Date.now()).slice(-5);const p:Project={...initialProjects[0],id,name:'Dự án mới',street:'',fullAddress:'',ward:'',district:'Quận 1',contactName:'',contactPhone:'',roomTypes:[],updatedAt:new Date().toLocaleDateString('vi-VN')};setProjects([...projects,p]);go('/admin/projects/'+id)}return <><div className="page-title-row"><div><h1>Dự án / Tòa nhà</h1></div><button className="button button-primary" onClick={add}><Plus size={15}/> Thêm dự án</button></div><label className="manage-search project-search"><Search size={16}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Tìm dự án, đường, quận..."/></label><div className="project-admin-list">{filtered.map(p=><div className={'project-admin-card '+(p.locked?'project-locked':'')} key={p.id}><Link to={'/admin/projects/'+p.id} className="project-admin-link"><img src={p.image}/><div className="project-admin-main"><b>{p.name} {p.internalFlag&&<span className={'internal-flag flag-'+p.internalFlag}>{internalFlagLabel[p.internalFlag]}</span>}</b><small>{p.fullAddress||p.street+' · '+p.district}</small><div className="project-counts"><span>{p.roomTypes.length} loại phòng</span><span>{getUnits([p]).length} mã phòng</span><span className="available-count">{getUnits([p]).filter(x=>x.status==='available').length} còn trống</span></div></div></Link><button type="button" className="delete-project" onClick={()=>{if(confirm('Xóa dự án '+p.name+'? Thao tác này không thể hoàn tác.'))setProjects(projects.filter(x=>x.id!==p.id))}}>Xóa</button></div>)}</div></>}
function Field({label,value,onChange}:{label:string;value:string;onChange:(v:string)=>void}){return <label className="field"><span>{label}</span><input value={value} onChange={e=>onChange(e.target.value)}/></label>}
function ProjectEdit({projects,setProjects}:{projects:Project[];setProjects:(p:Project[])=>void}) {
  const {id}=useParams();
  const project=projects.find(x=>x.id===id);
  const [typeName,setTypeName]=useState('');
  if(!project) return <div className="empty">Không tìm thấy dự án.</div>;
  const currentProject: Project = project;

  const projectId=currentProject.id;
  const save=(patch:Partial<Project>)=>{
    setProjects(projects.map(x=>x.id===projectId?{...x,...patch,updatedAt:new Date().toLocaleDateString('vi-VN')}:x));
  };
  function addUnit(typeId:string) {
    const code=prompt('Nhập mã phòng, ví dụ A01 hoặc L02');
    if(!code?.trim()) return;
    save({roomTypes:currentProject.roomTypes.map(t=>t.id===typeId?{...t,units:[...t.units,{id:'u'+Date.now(),code:code.trim().toUpperCase(),label:'Phòng '+code.trim().toUpperCase(),price:0,status:'available',featured:false}]}:t)});
  }

  return (
    <>
      <Link to="/admin/projects" className="back-link"><ArrowLeft size={15}/> Danh sách dự án</Link>
      <div className="page-title-row">
        <div><span className="eyebrow">PROJECT · {currentProject.id}</span><h1>{currentProject.name}</h1><p>Thông tin tòa nhà và danh sách phòng.</p></div>
        <Link to="/admin/availability" className="button button-outline"><CalendarDays size={15}/> Cập nhật phòng trống</Link>
      </div>
      <div className="editor-grid">
        <section className="panel">
          <h2>Thông tin dự án</h2>
          <label className="field"><span>Phân loại nội bộ</span><select value={currentProject.internalFlag||''} onChange={e=>{const v=e.target.value as Project['internalFlag'];save({internalFlag:v,locked:v==='locked'})}}><option value="">Bình thường</option><option value="locked">Khóa dự án</option><option value="verify_owner">Xác minh chủ nhà</option><option value="difficult_owner">Chủ khó</option></select></label>
          <div className="form-grid">
            <Field label="Tên dự án" value={currentProject.name} onChange={v=>save({name:v})}/>
            <Field label="Tên đường" value={currentProject.street} onChange={v=>save({street:v})}/>
            <Field label="Phường" value={currentProject.ward} onChange={v=>save({ward:v})}/>
            <Field label="Quận" value={currentProject.district} onChange={v=>save({district:v})}/>
            <Field label="Địa chỉ đầy đủ (nội bộ)" value={currentProject.fullAddress} onChange={v=>save({fullAddress:v})}/>
            <Field label="Liên hệ chủ nhà" value={currentProject.contactName} onChange={v=>save({contactName:v})}/>
            <Field label="SĐT chủ nhà" value={currentProject.contactPhone} onChange={v=>save({contactPhone:v})}/>
            <Field label="Link ảnh đại diện" value={currentProject.image} onChange={v=>save({image:v})}/>
            <Field label="Tiền điện" value={currentProject.electricity} onChange={v=>save({electricity:v})}/>
            <Field label="Tiền nước" value={currentProject.water} onChange={v=>save({water:v})}/>
            <Field label="Phí dịch vụ" value={currentProject.service} onChange={v=>save({service:v})}/>
            <Field label="Phí gửi xe" value={currentProject.parking} onChange={v=>save({parking:v})}/>
            <Field label="Tiền cọc" value={currentProject.deposit} onChange={v=>save({deposit:v})}/>
            <Field label="Hoa hồng (nội bộ)" value={currentProject.commission} onChange={v=>save({commission:v})}/>
          </div>
          <label className="field"><span>Chính sách / ghi chú</span><textarea value={currentProject.policyNotes} onChange={e=>save({policyNotes:e.target.value})}/></label>
        </section>
        <aside className="panel">
          <img className="editor-cover" src={currentProject.image}/>
          <h2>Thông tin nội bộ</h2>
          <div className="internal-info"><span>Mã dự án</span><b>{currentProject.id}</b></div>
          <div className="internal-info"><span>Người liên hệ</span><b>{currentProject.contactName||'Chưa cập nhật'}</b></div>
          <div className="internal-info"><span>Điện thoại</span><b>{currentProject.contactPhone||'Chưa cập nhật'}</b></div>
          <p className="private-note"><ShieldCheck size={15}/> Địa chỉ đầy đủ, chủ nhà và hoa hồng chỉ dành cho nội bộ.</p>
        </aside>
      </div>
      <section className="panel room-types-panel">
        <div className="panel-heading"><div><h2>Loại phòng & mã phòng</h2><p>Mỗi mã phòng có giá, trạng thái và lựa chọn trưng bày riêng.</p></div><b>{getUnits([project]).length} mã phòng</b></div>
        {currentProject.roomTypes.map(t=><RoomTypeSection key={t.id} type={t} onAdd={()=>addUnit(t.id)} onChange={units=>save({roomTypes:currentProject.roomTypes.map(x=>x.id===t.id?{...x,units}:x)})}/>)}
        <div className="add-type-row">
          <input value={typeName} onChange={e=>setTypeName(e.target.value)} placeholder="Tên loại phòng: Studio, Duplex, Mặt trước..."/>
          <button className="button button-primary" onClick={()=>{if(typeName.trim()){save({roomTypes:[...currentProject.roomTypes,{id:'rt'+Date.now(),name:typeName.trim(),units:[]}]});setTypeName('')}}}><Plus size={14}/> Thêm loại phòng</button>
        </div>
      </section>
    </>
  );
}
function RoomTypeSection({type,onAdd,onChange}:{type:RoomType;onAdd:()=>void;onChange:(u:RoomUnit[])=>void}) {
  function patch(id:string,data:Partial<RoomUnit>) {
    onChange(type.units.map(u=>u.id===id?{...u,...data}:u));
  }
  return (
    <div className="room-type-block">
      <div className="room-type-heading">
        <div><b>{type.name}</b><small>{type.description||'Danh sách mã phòng'}</small></div>
        <span>{type.units.length} mã phòng</span>
        <button className="button button-small button-outline" onClick={onAdd}><Plus size={13}/> Thêm mã phòng</button>
      </div>
      <div className="unit-table-wrap">
        <table>
          <thead><tr><th>MÃ PHÒNG</th><th>TÊN HIỂN THỊ</th><th>GIÁ THUÊ</th><th>TRẠNG THÁI</th><th>TRƯNG BÀY</th></tr></thead>
          <tbody>
            {type.units.map(u=><tr key={u.id}>
              <td><b className="unit-code">{u.code}</b></td>
              <td>{u.label}</td>
              <td><input className="price-input" type="number" value={u.price} onChange={e=>patch(u.id,{price:Number(e.target.value)})}/></td>
              <td><select className={'status-select status-'+u.status} value={u.status} onChange={e=>{const s=e.target.value as UnitStatus;patch(u.id,{status:s,featured:s==='rented'||s==='hidden'?false:u.featured})}}>{Object.entries(statusLabel).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></td>
              <td><label className="feature-check"><input type="checkbox" checked={u.featured} disabled={u.status==='rented'||u.status==='hidden'} onChange={e=>patch(u.id,{featured:e.target.checked})}/> Hiển thị</label></td>
            </tr>)}
          </tbody>
        </table>
      </div>
    </div>
  );
}
function Availability({projects,setProjects}:{projects:Project[];setProjects:(p:Project[])=>void}){const [q,setQ]=useState(''),[filter,setFilter]=useState('all');const all=getUnits(projects);const rows=all.filter(u=>(u.code+' '+u.label+' '+u.projectName+' '+u.street).toLowerCase().includes(q.toLowerCase())&&(filter==='all'||u.status===filter));function update(pid:string,uid:string,patch:Partial<RoomUnit>){setProjects(projects.map(p=>p.id!==pid?p:{...p,roomTypes:p.roomTypes.map(t=>({...t,units:t.units.map(u=>u.id===uid?{...u,...patch}:u)}))}))}return <><div className="page-title-row"><div><span className="eyebrow">ROOM AVAILABILITY</span><h1>Cập nhật phòng trống</h1><p>Cập nhật riêng từng mã phòng trong cùng một tòa nhà.</p></div></div><div className="manage-toolbar"><label className="manage-search"><Search size={16}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Tìm mã phòng, dự án, đường..."/></label><label className="filter-select"><Filter size={15}/><select value={filter} onChange={e=>setFilter(e.target.value)}><option value="all">Tất cả trạng thái</option>{Object.entries(statusLabel).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></label><span className="muted small">{rows.length} mã phòng</span></div><div className="table-wrap"><table className="availability-table"><thead><tr><th>DỰ ÁN / ĐỊA CHỈ</th><th>LOẠI PHÒNG</th><th>MÃ PHÒNG</th><th>GIÁ THUÊ</th><th>TRẠNG THÁI</th><th>TRƯNG BÀY</th></tr></thead><tbody>{rows.map(u=><tr key={u.id}><td><b>{u.projectName}</b><small className="table-sub">{u.street}, {u.district}</small></td><td>{u.roomType}</td><td><b className="unit-code">{u.code}</b></td><td>{money(u.price)}</td><td><select className={'status-select status-'+u.status} value={u.status} onChange={e=>{const s=e.target.value as UnitStatus;update(u.projectId,u.id,{status:s,featured:s==='rented'||s==='hidden'?false:u.featured})}}>{Object.entries(statusLabel).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></td><td><label className="feature-check"><input type="checkbox" checked={u.featured} disabled={u.status==='rented'||u.status==='hidden'} onChange={e=>update(u.projectId,u.id,{featured:e.target.checked})}/> Hiển thị</label></td></tr>)}</tbody></table></div><p className="table-note"><ShieldCheck size={14}/> Dữ liệu hiện lưu trên trình duyệt; cần backend để nhiều nhân viên cùng cập nhật.</p></>}

function SalesWorkspace({projects,setProjects}:{projects:Project[];setProjects:(p:Project[])=>void}) {
  const [q,setQ]=useState('');
  const [district,setDistrict]=useState('all');
  const [status,setStatus]=useState('all');
  const [selected,setSelected]=useState<string|null>(null);
  const [notice,setNotice]=useState('');
  const visible=projects.filter(p=>!p.locked&&(p.name+' '+p.street+' '+(p.systemName||'')+' '+p.district).toLowerCase().includes(q.toLowerCase())&&(district==='all'||p.district===district));
  const units=visible.flatMap(p=>p.roomTypes.flatMap(t=>t.units.map(u=>({p,t,u}))));
  const filtered=units.filter(x=>status==='all'||x.u.status===status);
  function update(pid:string,uid:string,patch:Partial<RoomUnit>){setProjects(projects.map(p=>p.id!==pid?p:{...p,roomTypes:p.roomTypes.map(t=>({...t,units:t.units.map(u=>u.id===uid?{...u,...patch}:u)}))}));setNotice('Đã cập nhật thông tin phòng.');}
  const total=units.length, available=units.filter(x=>x.u.status==='available').length, soon=units.filter(x=>x.u.status==='coming_soon').length;
  return <div className="sales-shell">
    <header className="sales-top"><div><h1>Quản lý nguồn căn</h1></div><Link to="/" className="button button-outline">Website</Link></header>
    <div className="sales-stats"><div><span>Tổng mã phòng</span><b>{total}</b></div><div><span>Đang trống</span><b>{available}</b></div><div><span>Sắp trống</span><b>{soon}</b></div></div>
    <section className="sales-tools"><label className="manage-search"><Search size={16}/><input value={q} onChange={e=>setQ(e.target.value)} placeholder="Tìm tên hệ thống HT, địa chỉ, dự án..."/></label><select value={district} onChange={e=>setDistrict(e.target.value)}><option value="all">Tất cả khu vực</option>{Array.from(new Set(projects.map(p=>p.district))).sort().map(d=><option key={d}>{d}</option>)}</select><select value={status} onChange={e=>setStatus(e.target.value)}><option value="all">Tất cả trạng thái</option>{Object.entries(statusLabel).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select></section>
    {notice&&<div className="sales-notice"><Check size={15}/>{notice}</div>}
    <div className="sales-layout"><section className="sales-projects"><div className="sales-section-title"><h2>Danh sách dự án</h2><span>{visible.length} dự án</span></div>{visible.map(p=><button className={'sales-project '+(selected===p.id?'selected':'')} key={p.id} onClick={()=>setSelected(selected===p.id?null:p.id)}><div><b>{p.name}</b><span><MapPin size={13}/>{p.street}, {p.ward}, {p.district}</span>{p.systemName&&<small className="sales-ht">HT · {p.systemName.replace(/^HT\s*/i,'')}</small>}</div><span className="sales-project-count">{getUnits([p]).length} phòng <ChevronDown size={15}/></span></button>)}</section>
    <section className="sales-units"><div className="sales-section-title"><div><h2>{selected?'Phòng thuộc dự án đã chọn':'Cập nhật phòng'}</h2><p>Chọn trạng thái trực tiếp tại từng mã phòng.</p></div><span>{filtered.length} mã phòng</span></div>{filtered.filter(x=>!selected||x.p.id===selected).map(({p,t,u})=><div className="sales-unit" key={u.id}><div className="sales-unit-main"><b>{u.code||'Chưa có mã phòng'}</b><span>{p.street} · {t.name}</span>{p.systemName&&<small className="sales-ht">HT · {p.systemName.replace(/^HT\s*/i,'')}</small>}</div><label className="sales-price"><span>Giá thuê</span><input aria-label={'Giá thuê '+u.code} type="number" min="0" value={u.price} onChange={e=>update(p.id,u.id,{price:Number(e.target.value)})}/></label><select className={'status-select status-'+u.status} value={u.status} onChange={e=>{const s=e.target.value as UnitStatus;update(p.id,u.id,{status:s,featured:s==='rented'||s==='hidden'?false:u.featured})}}>{Object.entries(statusLabel).map(([v,l])=><option key={v} value={v}>{l}</option>)}</select><label className="feature-check"><input type="checkbox" checked={u.featured} disabled={u.status==='rented'||u.status==='hidden'} onChange={e=>update(p.id,u.id,{featured:e.target.checked})}/> Trưng bày</label></div>)}{filtered.length===0&&<div className="sales-empty">Chưa có mã phòng phù hợp. Hãy thêm loại phòng và mã phòng trong hồ sơ dự án.</div>}</section></div>
    
  </div>;
}
function Simple({title,desc}:{title:string;desc:string}){return <div className="panel simple-page"><span className="eyebrow">LARIA WORKSPACE</span><h1>{title}</h1><p>{desc}</p></div>}
export default function App(){const {projects,setProjects}=useProjects();return <Routes><Route path="/" element={<HomePage projects={projects}/>}/><Route path="/property/:id" element={<PublicDetail projects={projects}/>}/><Route path="/login" element={<LoginPage/>}/><Route path="/staff/login" element={<LoginPage/>}/><Route path="/admin/login" element={<LoginPage/>}/><Route path="/staff/*" element={<ProtectedRoute permission="projects.view"><SalesWorkspace projects={projects} setProjects={setProjects}/></ProtectedRoute>}/><Route path="/admin/*" element={<ProtectedRoute permission="projects.view"><Admin projects={projects} setProjects={setProjects}/></ProtectedRoute>}/><Route path="*" element={<HomePage projects={projects}/>}/></Routes>}
