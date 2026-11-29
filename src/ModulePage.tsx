import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Search, Plus, Save, RefreshCw, Archive, X, QrCode } from 'lucide-react'
import { supabase } from './lib/supabase'

type Field = { key:string; label:string; type?:'text'|'date'|'number'|'select'|'textarea'; options?:string[]; required?:boolean; wide?:boolean }
type Row = Record<string, any>
const employeeBase:Field[] = [
 {key:'employee_no',label:'کۆدی سەرەکی',required:true},
 {key:'department_id',label:'فەرمانگە',type:'select',options:[],required:true},
 {key:'full_name',label:'ناوی چواری',required:true},
 {key:'gender',label:'ڕەگەز',type:'select',options:['نێر','مێ']},
 {key:'date_of_birth',label:'بەرواری لەدایکبوون',type:'date'},
 {key:'certificate',label:'بڕوانامە'},
 {key:'specialization',label:'پسپۆڕی'},
 {key:'certificate_year',label:'ساڵی بڕوانامە'},
 {key:'employee_address',label:'ناونیشانی فەرمانبەر'},
 {key:'residence_address',label:'ناونیشانی نیشتەجێبوون'},
 {key:'institution_name',label:'ناوی دامەزراوە'},
 {key:'milak_type',label:'جۆری میلاک'},
 {key:'employment_date',label:'بەرواری دامەزراندن',type:'date'},
 {key:'salary_amount',label:'مووچە بە دینار',type:'number'},
 {key:'biometric_code',label:'کۆدی بایۆمەتری'},
 {key:'upn',label:'کۆدی UPN'},
 {key:'notes',label:'تێبینی',type:'textarea',wide:true},
]
const details:Record<string,Field[]> = {
 permanent:[{key:'grade',label:'پلە'},{key:'stage',label:'قۆناغ'},{key:'grade_year',label:'ساڵی پلە'}],
 contract:[{key:'contract_reference',label:'ژمارەی گرێبەست'},{key:'contract_start',label:'بەرواری دەستپێکی گرێبەست',type:'date'},{key:'contract_end',label:'بەرواری کۆتایی گرێبەست',type:'date'}],
 daily:[
  {key:'mother_three_name',label:'ناوی سیانی دایک'},{key:'job_address',label:'ناونیشانی کار'},
  {key:'family_status',label:'باری خێزانی',type:'select',options:['خێزاندار','بێ هاوسەر','جیابووەوە','هاوسەر مردووە']},
  {key:'driver_license_type',label:'جۆری مۆڵەتی شۆفێری'},
  {key:'appointment_order_no',label:'ژمارەی فەرمانی دامەزراندن'},
  {key:'appointment_order_date',label:'بەرواری فەرمانی دامەزراندن',type:'date'},
  {key:'national_card_no',label:'ژمارەی کارتی نیشتمانی'},
  {key:'family_card_no',label:'ژمارەی کارتی خێزانی'},
  {key:'first_start_date',label:'ڕێکەوتی یەکەم دەستبەکاربوون',type:'date'},
  {key:'annual_start_date',label:'ڕێکەوتی دەستبەکاربوونی ساڵانە',type:'date'},
 ]
}
const movementNames:Record<string,string> = {
 'add-permanent':'addition_permanent','add-contract':'addition_contract',
 'reduce-permanent':'departure_permanent','reduce-contract':'departure_contract',
 'hire-permanent':'appointment_permanent','hire-contract':'appointment_contract',
 'transfer-permanent':'secondment_permanent','transfer-contract':'secondment_contract'
}
const movementFields:Field[] = [
 {key:'employee_id',label:'فەرمانبەر',type:'select',options:[] ,required:true},
 {key:'movement_date',label:'بەرواری گۆڕانکاری',type:'date',required:true},
 {key:'institution_name',label:'ناوی دامەزراوە'},
 {key:'effective_date',label:'بەرواری کاریگەر',type:'date'},
 {key:'order_number',label:'ژمارەی فەرمان'},
 {key:'order_date',label:'بەرواری فەرمان',type:'date'},
 {key:'related_party',label:'لایەنی پەیوەندیدار'},
 {key:'notes',label:'تێبینی',type:'textarea',wide:true}
]
const otherConfigs:Record<string,{table:string;fields:Field[];title:string}> = {
 departments:{table:'departments',title:'زانیاری فەرمانگە',fields:[
  {key:'main_code',label:'کۆدی سەرەکی',required:true},{key:'governorate',label:'پارێزگا',required:true},
  {key:'district',label:'قەزا',required:true},{key:'department_name',label:'ناوی فەرمانگە',required:true}
 ]},
 responsibles:{table:'department_responsibles',title:'لێپرسراوی فەرمانگە',fields:[
  {key:'department_id',label:'فەرمانگە',type:'select',options:[],required:true},{key:'responsible_name',label:'ناوی لێپرسراو',required:true},
  {key:'employee_address',label:'ناونیشانی فەرمانبەر'},{key:'certificate',label:'بڕوانامە'},
  {key:'responsibility_title',label:'پلەی بەرپرسیارێتی'},{key:'mobile_number',label:'ژمارەی مۆبایل'},
  {key:'notes',label:'تێبینی',type:'textarea',wide:true}
 ]},
 salary:{table:'pay_grades',title:'پلە و قۆناغ و مووچە',fields:[
  {key:'grade',label:'پلە',required:true},{key:'stage',label:'قۆناغ',required:true},
  {key:'salary_amount',label:'مووچە',type:'number',required:true},{key:'salary_increment',label:'زیادبوونی مووچە',type:'number'},
  {key:'grade_year',label:'ساڵی پلە'}
 ]},
 unpaid:{table:'unpaid_leaves',title:'مۆڵەتی بێ مووچە',fields:[
  {key:'employee_id',label:'فەرمانبەر',type:'select',options:[],required:true},
  {key:'start_date',label:'بەرواری دەستپێک',type:'date',required:true},{key:'return_date',label:'بەرواری گەڕانەوە',type:'date'},
  {key:'base_salary',label:'مووچەی بنەڕەتی',type:'number'},{key:'total_allowances',label:'کۆی پێدراوەکان',type:'number'},
  {key:'accounting_unit_name',label:'ناوی یەکەی ژمێریاری'},{key:'governorate',label:'پارێزگا'},
  {key:'notes',label:'تێبینی',type:'textarea',wide:true}
 ]},
 addresses:{table:'employee_addresses',title:'ناونیشانی فەرمانبەرێتی',fields:[
  {key:'language_code',label:'زمان',type:'select',options:['ku','ar'],required:true},
  {key:'address_code',label:'کۆدی ناونیشان',required:true},{key:'address_title',label:'ناونیشان',required:true},
  {key:'sort_order',label:'ڕیزبەندی',type:'number'}
 ]}
}
const titles:Record<string,string> = {
 permanent:'فەرمانبەرانی هەمیشەیی',contract:'فەرمانبەرانی گرێبەست',daily:'فەرمانبەرانی کرێی ڕۆژانە',
 'add-permanent':'زیادبوونی فەرمانبەرانی هەمیشەیی','add-contract':'زیادبوونی فەرمانبەرانی گرێبەست',
 'reduce-permanent':'کەمبوونی فەرمانبەرانی هەمیشەیی','reduce-contract':'کەمبوونی فەرمانبەرانی گرێبەست',
 'hire-permanent':'دامەزراندنی فەرمانبەری هەمیشەیی','hire-contract':'دامەزراندنی فەرمانبەری گرێبەست',
 'transfer-permanent':'تەنسیبی فەرمانبەرانی هەمیشەیی','transfer-contract':'تەنسیبی فەرمانبەرانی گرێبەست',
 'permanent-info':'زانیاری فەرمانبەری هەمیشەیی','contract-info':'زانیاری فەرمانبەری گرێبەست',
 attachments:'هاوپێچ و بەڵگەنامەکانی فەرمانبەران',qr:'کۆدی QR و بارکۆدی فەرمانبەران'
}
function blank(fields:Field[]) { return Object.fromEntries(fields.map(f=>[f.key,''])) }
export default function ModulePage({moduleId}:{moduleId:string}) {
 const [rows,setRows]=useState<Row[]>([])
 const [departments,setDepartments]=useState<Row[]>([])
 const [employees,setEmployees]=useState<Row[]>([])
 const [form,setForm]=useState<Row>({})
 const [editing,setEditing]=useState<string|null>(null)
 const [search,setSearch]=useState('')
 const [loading,setLoading]=useState(true)
 const [saving,setSaving]=useState(false)
 const [error,setError]=useState('')
 const [message,setMessage]=useState('')
 const title=titles[moduleId] || otherConfigs[moduleId]?.title || 'بەش'
 const employeeType=moduleId==='permanent'?'permanent':moduleId==='contract'?'contract':moduleId==='daily'?'daily':null
 const isMovement=Boolean(movementNames[moduleId])
 const config=otherConfigs[moduleId]
 const isEmployeeInfo=moduleId==='permanent-info'||moduleId==='contract-info'
 const fields=useMemo(()=>employeeType?[...employeeBase,...(details[employeeType]||[])]:isMovement?movementFields:config?.fields||[],[employeeType,isMovement,config])
 const employeeTypeCode=employeeType==='permanent'?'permanent':employeeType==='contract'?'contract':'daily_wage'
 const table=employeeType?'employees':isMovement?'employee_movements':config?.table||'employees'
 async function load() {
  if(!supabase){setLoading(false);setError('پەیوەندی بە داتابەیس ئامادە نییە.');return}
  setLoading(true);setError('')
  if(employeeType||isEmployeeInfo||moduleId==='qr'||moduleId==='attachments') {
   let q=supabase.from('employees').select('*').order('created_at',{ascending:false}).limit(250)
   if(employeeType) q=q.eq('employment_type',employeeTypeCode)
   if(moduleId==='permanent-info') q=q.eq('employment_type','permanent')
   if(moduleId==='contract-info') q=q.eq('employment_type','contract')
   const {data,error:e}=await q
   if(e)setError(e.message);else setRows(data||[])
  } else if(isMovement) {
   const {data,error:e}=await supabase.from('employee_movements').select('*').eq('movement_type',movementNames[moduleId]).order('created_at',{ascending:false}).limit(200)
   if(e)setError(e.message);else setRows(data||[])
  } else if(config) {
   const {data,error:e}=await supabase.from(config.table as any).select('*').order('created_at',{ascending:false}).limit(200)
   if(e)setError(e.message);else setRows(data||[])
  }
  const [{data:dep},{data:emp}] = await Promise.all([
   supabase.from('departments').select('id,department_name,main_code').order('department_name'),
   supabase.from('employees').select('id,employee_no,full_name').order('full_name').limit(1000)
  ])
  setDepartments(dep||[]);setEmployees(emp||[])
  setLoading(false)
 }
 useEffect(()=>{void load()},[moduleId])
 const visible=rows.filter(r=>JSON.stringify(r).toLowerCase().includes(search.toLowerCase()))
 const dynamicFields=fields.map(f=>f.key==='department_id'?{...f,options:departments.map(d=>d.id)}:f.key==='employee_id'?{...f,options:employees.map(e=>e.id)}:f)
 function startNew(){setEditing(null);setForm(blank(fields));setError('');setMessage('')}
 function editRow(r:Row){setEditing(r.id);const next={...blank(fields),...r};if(r.department_id)next.department_id=r.department_id;if(r.employee_id)next.employee_id=r.employee_id;setForm(next);setError('');setMessage('')}
 async function save(e:FormEvent){
  e.preventDefault();if(!supabase)return
  setSaving(true);setError('');setMessage('')
  const values:Row={}
  for(const f of fields){const v=form[f.key];if(v!==''&&v!==undefined&&v!==null)values[f.key]=f.type==='number'?Number(v):v}
  let failure:any=null
  if(employeeType){
   values.employment_type=employeeTypeCode;values.status='active';values.first_name=String(values.full_name||'').trim().split(/\\s+/)[0]||''
   let result:any
   if(editing) result=await supabase.from('employees').update(values).eq('id',editing).select('id').single()
   else result=await supabase.from('employees').insert(values).select('id').single()
   failure=result.error
   if(!failure){
    const id=result.data.id
    const detail:Row={employee_id:id}
    for(const f of details[employeeType]||[]){const v=form[f.key];if(v!==''&&v!==undefined)detail[f.key]=f.type==='number'?Number(v):v}
    const childTable=employeeType==='permanent'?'permanent_employee_details':employeeType==='contract'?'contract_employee_details':'daily_wage_employee_details'
    const child=editing?await supabase.from(childTable as any).update(detail).eq('employee_id',id):await supabase.from(childTable as any).insert(detail)
    failure=child.error
   }
  } else if(isMovement){
   values.movement_type=movementNames[moduleId]
   const result=editing?await supabase.from('employee_movements').update(values).eq('id',editing):await supabase.from('employee_movements').insert(values)
   failure=result.error
  } else if(config){
   const result=moduleId==='responsibles'?await supabase.from(config.table as any).upsert(values,{onConflict:'department_id'}):editing?await supabase.from(config.table as any).update(values).eq('id',editing):await supabase.from(config.table as any).insert(values)
   failure=result.error
  }
  if(failure)setError('پاشەکەوتکردن سەرکەوتوو نەبوو: '+failure.message)
  else{setMessage('زانیارییەکان بە سەرکەوتوویی پاشەکەوت کران.');startNew();await load()}
  setSaving(false)
 }
 async function archiveRow(id:string){
  if(!supabase||!confirm('دڵنیایت لە ناچالاککردن/سڕینەوەی ئەم تۆمارە؟'))return
  const result=employeeType?await supabase.from('employees').update({status:'inactive'}).eq('id',id):isMovement?await supabase.from('employee_movements').delete().eq('id',id):await supabase.from(config!.table as any).delete().eq('id',id)
  if(result.error)setError('ئەم کردارە ئەنجام نەدرا: '+result.error.message)
  else{setMessage(employeeType?'تۆمارەکە ناچالاک کرا.':'تۆمارەکە سڕایەوە.');await load()}
 }
 const labelFor=(key:string,r:Row)=>key==='department_id'?departments.find(d=>d.id===r[key])?.department_name||'—':key==='employee_id'?employees.find(e=>e.id===r[key])?.full_name||'—':String(r[key]??'—')
 if(isEmployeeInfo||moduleId==='qr'||moduleId==='attachments')return <section className="panel data-module" dir="rtl">
  <ModuleHeader title={title} onRefresh={load} />
  {moduleId==='attachments'&&<div className="notice">بەپێی داواکاریی پێشووت، بارکردنی وێنە و PDF چالاک نەکراوە. ئەم بەشە تەنها زانیاریی پەیوەندیدار پیشان دەدات.</div>}
  <div className="searchbox"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder="گەڕان بە کۆدی سەرەکی یان ناوی فەرمانبەر"/></div>
  {loading?<p className="muted">چاوەڕێ بکە...</p>:<div className="data-table-wrap"><table className="data-table"><thead><tr><th>کۆدی سەرەکی</th><th>ناوی فەرمانبەر</th><th>فەرمانگە</th><th>بارکۆدی بایۆمەتری</th><th>UPN</th>{moduleId==='qr'&&<th>QR Token</th>}</tr></thead><tbody>{visible.map(r=><tr key={r.id}><td>{r.employee_no||'—'}</td><td>{r.full_name||'—'}</td><td>{departments.find(d=>d.id===r.department_id)?.department_name||'—'}</td><td>{r.biometric_code||'—'}</td><td>{r.upn||'—'}</td>{moduleId==='qr'&&<td>{r.qr_token||'QR تۆمار نەکراوە'}</td>}</tr>)}</tbody></table></div>}
  {error&&<p className="error">{error}</p>}
 </section>
 return <section className="panel data-module" dir="rtl">
  <ModuleHeader title={title} onRefresh={load} />
  <div className="module-toolbar"><div className="searchbox"><Search size={16}/><input value={search} onChange={e=>setSearch(e.target.value)} placeholder={employeeType?'گەڕان بە کۆدی سەرەکی یان ناوی فەرمانبەر':'گەڕان لە تۆمارەکان...'}/></div><button className="primary compact" onClick={startNew}><Plus size={15}/> تۆماری نوێ</button></div>
  {error&&<p className="error">{error}</p>}{message&&<p className="success">{message}</p>}
  {form && Object.keys(form).length>0&&<form className="record-form" onSubmit={save}>
   <div className="form-heading"><h3>{editing?'دەستکاریکردنی تۆمار':'زیادکردنی تۆماری نوێ'}</h3><button type="button" className="icon-btn" onClick={()=>setForm({})}><X size={18}/></button></div>
   <div className="record-grid">{dynamicFields.map(f=><label key={f.key} className={f.wide?'wide':''}><span>{f.label}{f.required?' *':''}</span>{f.type==='textarea'?<textarea value={form[f.key]||''} required={f.required} onChange={e=>setForm((v:Row)=>({...v,[f.key]:e.target.value}))}/>:f.type==='select'?<select value={form[f.key]||''} required={f.required} onChange={e=>setForm((v:Row)=>({...v,[f.key]:e.target.value}))}><option value="">هەڵبژێرە</option>{(f.key==='department_id'?departments.map(d=>({id:d.id,label:d.department_name+' - '+d.main_code})):f.key==='employee_id'?employees.map(x=>({id:x.id,label:x.employee_no+' - '+x.full_name})): (f.options||[]).map(x=>({id:x,label:x}))).map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select>:<input type={f.type||'text'} value={form[f.key]||''} required={f.required} onChange={e=>setForm((v:Row)=>({...v,[f.key]:e.target.value}))}/>}</label>)}</div>
   <div className="form-actions"><button className="primary compact" disabled={saving}><Save size={15}/>{saving?'پاشەکەوت دەکرێت...':'پاشەکەوتکردن'}</button><button type="button" className="secondary" onClick={startNew}>پاککردنەوە</button></div>
  </form>}
  <div className="data-table-wrap">{loading?<p className="muted">چاوەڕێ بکە...</p>:<table className="data-table"><thead><tr>{(employeeType?['employee_no','full_name','department_id','employment_date']:isMovement?['employee_id','movement_date','institution_name','order_number']:fields.map(f=>f.key)).map(k=><th key={k}>{fields.find(f=>f.key===k)?.label||({employee_no:'کۆدی سەرەکی',full_name:'ناوی فەرمانبەر',department_id:'فەرمانگە',employee_id:'فەرمانبەر',movement_date:'بەرواری گۆڕانکاری',institution_name:'ناوی دامەزراوە',order_number:'ژمارەی فەرمان'} as any)[k]||k}</th>)}<th>کردار</th></tr></thead><tbody>{visible.map(r=><tr key={r.id}>{(employeeType?['employee_no','full_name','department_id','employment_date']:isMovement?['employee_id','movement_date','institution_name','order_number']:fields.map(f=>f.key)).map(k=><td key={k}>{labelFor(k,r)}</td>)}<td><div className="row-actions"><button className="secondary" onClick={()=>editRow(r)}>دەستکاری</button><button className="danger-btn" onClick={()=>void archiveRow(r.id)}><Archive size={13}/></button></div></td></tr>)}</tbody></table>}</div>
  {!loading&&visible.length===0&&<p className="muted empty-result">هیچ تۆمارێک نەدۆزرایەوە.</p>}
 </section>
}
function ModuleHeader({title,onRefresh}:{title:string;onRefresh:()=>void}){return <div className="panel-head"><div><h2>{title}</h2><p className="muted">تۆمار و بەڕێوەبردنی زانیاریی ئەم بەشە بە جیاوازی</p></div><button className="secondary refresh-btn" onClick={onRefresh}><RefreshCw size={14}/> نوێکردنەوە</button></div>}
