import {useMemo,useState} from 'react';
import {ArrowLeft,Check,ImagePlus,LoaderCircle,Trash2,Upload} from 'lucide-react';
import type {Project} from '../data';
import {supabase} from '../lib/supabase';

type Props={projects:Project[];setProjects:(p:Project[])=>void};
type Item={file:File;preview:string;processed?:Blob;busy?:boolean;url?:string;error?:string};
async function watermark(file:File,position:'bottom-right'|'bottom-left'|'center',opacity:number):Promise<Blob>{
  const bitmap=await createImageBitmap(file);
  const max=2200,scale=Math.min(1,max/Math.max(bitmap.width,bitmap.height));
  const canvas=document.createElement('canvas');canvas.width=Math.round(bitmap.width*scale);canvas.height=Math.round(bitmap.height*scale);
  const ctx=canvas.getContext('2d');if(!ctx)throw new Error('Trình duyệt không hỗ trợ xử lý ảnh.');
  ctx.drawImage(bitmap,0,0,canvas.width,canvas.height);
  const w=canvas.width,h=canvas.height,pad=Math.max(22,Math.round(w*.035));
  const fontSize=Math.max(18,Math.round(w*.026));
  ctx.save();ctx.globalAlpha=opacity;ctx.font='600 '+fontSize+'px Arial';ctx.textAlign='right';ctx.textBaseline='middle';
  const label='LARIA  /  REAL ESTATE';const tw=ctx.measureText(label).width;const boxW=tw+fontSize*1.6,boxH=fontSize*2.1;
  let x=w-pad-boxW,y=h-pad-boxH;
  if(position==='bottom-left'){x=pad;y=h-pad-boxH;}
  if(position==='center'){x=(w-boxW)/2;y=(h-boxH)/2;}
  ctx.fillStyle='rgba(35,22,25,.42)';ctx.fillRect(x,y,boxW,boxH);
  ctx.fillStyle='#fff';ctx.textAlign='center';ctx.fillText(label,x+boxW/2,y+boxH/2);
  ctx.restore();bitmap.close();
  return await new Promise((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error('Không thể xuất ảnh.')),'image/webp',.9));
}
export default function MediaStudio({projects,setProjects}:Props){
 const [projectId,setProjectId]=useState(projects[0]?.id||'');
 const [position,setPosition]=useState<'bottom-right'|'bottom-left'|'center'>('bottom-right');
 const [opacity,setOpacity]=useState(.78);
 const [items,setItems]=useState<Item[]>([]);
 const [saving,setSaving]=useState(false);
 const project=projects.find(p=>p.id===projectId);
 const ready=items.filter(x=>x.url);
 const canUpload=Boolean(supabase&&project&&items.some(x=>x.processed)&&!saving);
 function addFiles(files:FileList|null){if(!files)return;const next=Array.from(files).filter(f=>f.type.startsWith('image/')).map(file=>({file,preview:URL.createObjectURL(file)}));setItems(old=>[...old,...next]);}
 async function process(){const next=await Promise.all(items.map(async item=>{if(item.processed||item.url)return item;try{return {...item,processed:await watermark(item.file,position,opacity),error:undefined};}catch(e){return {...item,error:e instanceof Error?e.message:'Lỗi xử lý ảnh'};}}));setItems(next);}
 async function upload(){if(!supabase||!project)return;setSaving(true);try{const next=[...items];for(let i=0;i<next.length;i++){const item=next[i];if(item.url||!item.processed)continue;const path=project.id+'/'+Date.now()+'-'+i+'.webp';const {error}=await supabase.storage.from('laria-public-media').upload(path,item.processed,{contentType:'image/webp',upsert:false});if(error)throw error;const {data}=supabase.storage.from('laria-public-media').getPublicUrl(path);next[i]={...item,url:data.publicUrl};}setItems(next);const urls=next.map(x=>x.url).filter(Boolean) as string[];const merged=[...new Set([...(project.images||[]),...urls])];setProjects(projects.map(p=>p.id===project.id?{...p,images:merged,image:merged[0]||p.image}:p));}catch(e){alert(e instanceof Error?e.message:'Không thể tải ảnh lên. Kiểm tra cấu hình Supabase Storage.');}finally{setSaving(false);}}
 return <div className="media-studio"><div className="page-title-row"><div><span className="eyebrow">THƯ VIỆN HÌNH ẢNH</span><h1>Studio hình ảnh Laria</h1><p>Chuẩn hóa ảnh căn hộ và tạo watermark trước khi đăng website.</p></div></div>
 {!supabase&&<div className="media-warning">Chưa kết nối Supabase. Cần cấu hình Supabase và tạo bucket laria-public-media trước khi tải ảnh.</div>}
 <section className="panel media-controls"><label className="field"><span>Dự án nhận ảnh</span><select value={projectId} onChange={e=>setProjectId(e.target.value)}>{projects.map(p=><option key={p.id} value={p.id}>{p.name} · {p.district}</option>)}</select></label>
 <div className="media-settings"><label className="field"><span>Vị trí watermark</span><select value={position} onChange={e=>setPosition(e.target.value as typeof position)}><option value="bottom-right">Góc dưới bên phải</option><option value="bottom-left">Góc dưới bên trái</option><option value="center">Chính giữa</option></select></label><label className="field"><span>Độ rõ watermark: {Math.round(opacity*100)}%</span><input type="range" min=".25" max="1" step=".05" value={opacity} onChange={e=>setOpacity(Number(e.target.value))}/></label></div>
 <label className="media-drop"><ImagePlus size={25}/><b>Chọn ảnh căn hộ</b><span>JPG, PNG, WEBP · Có thể chọn nhiều ảnh cùng lúc</span><input type="file" accept="image/*" multiple onChange={e=>addFiles(e.target.files)}/></label>
 <div className="media-actions"><button className="button button-outline" onClick={process} disabled={!items.length}>Xem trước watermark</button><button className="button button-primary" onClick={upload} disabled={!canUpload}><Upload size={15}/>{saving?'Đang tải ảnh...':'Lưu ảnh vào thư viện'}</button></div>
 </section>
 <div className="media-gallery">{items.map((item,i)=><article className="media-item" key={item.preview}><div className="media-thumb"><img src={item.preview}/>{item.processed&&<span className="media-watermark-preview">LARIA / REAL ESTATE</span>}</div><div className="media-item-footer"><span title={item.file.name}>{item.file.name}</span>{item.url?<Check size={16}/>:<button className="icon-button" onClick={()=>setItems(old=>old.filter((_,n)=>n!==i))}><Trash2 size={15}/></button>}</div>{item.error&&<small className="media-error">{item.error}</small>}{item.url&&<small className="media-success">Đã tải lên · Đã gắn vào dự án</small>}</article>)}</div>
 {project?.images?.length?<section className="panel media-existing"><h2>Ảnh hiện có của dự án</h2><div className="media-gallery">{project.images.map((url,i)=><img key={url} src={url} alt={'Ảnh '+(i+1)}/>)}</div></section>:null}
 </div>;
}
