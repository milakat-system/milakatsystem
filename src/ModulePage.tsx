import { useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Search, Plus, Save, RefreshCw, Archive, X, QrCode } from 'lucide-react'
import { supabase } from './lib/supabase'

type Field = { key:string; label:string; type?:'text'|'date'|'number'|'select'|'textarea'; options?:string[]; required?:boolean; wide?:boolean }
type Row = Record<string, any>

const commonEmployee:Field[] = [
 {key:'main_code',label:'کۆدی سەرەکی',required:true},
 {key:'governorate',label:'ناوی پارێزگا',required:true},
 {key:'district',label:'ناوی قەزا',required:true},
 {key:'department_name',label:'ناوی فەرمانگە',required:true},
 {key:'employee_no',label:'ژمارە',required:true},
]
const nameFields:Field[] = [
 {key:'first_name',label:'ناوی یەکەم',required:true},
 {key:'second_name',label:'ناوی دووەم'},
 {key:'third_name',label:'ناوی سێیەم'},
 {key:'fourth_name',label:'ناوی چوارەم'},
]
const commonTail:Field[] = [
 {key:'gender',label:'ڕەگەز',type:'select',options:['نێر','مێ']},
 {key:'certificate',label:'بڕوانامە'},
 {key:'specialization',label:'پسپۆڕی'},
 {key:'certificate_year',label:'ساڵی بڕوانامە'},
 {key:'employee_address',label:'ناونیشانی فەرمانبەری'},
 {key:'date_of_birth',label:'بەرواری لەدایکبوون',type:'date'},
 {key:'milak_type',label:'جۆری میلاک'},
 {key:'employment_date',label:'بەرواری دامەزراندن',type:'date'},
 {key:'salary_amount',label:'بڕی مووچە (دینار)',type:'number'},
 {key:'biometric_code',label:'کۆدی بایۆمێتری'},
 {key:'upn',label:'کۆدی UPN'},
]
const permanentGrade:Field[]=[{key:'grade',label:'پلە'},{key:'stage',label:'قۆناغ'}]
const employeeBase:Field[]=[...commonEmployee,...permanentGrade,...nameFields,...commonTail,{key:'notes',label:'تێبینی',type:'textarea',wide:true}]
const details:Record<string,Field[]> = {
 permanent:[], contract:[], daily:[
  {key:'mother_three_name',label:'ناوی سیانی دایک'},
  {key:'job_address',label:'ناونیشانی کار'},
  {key:'family_status',label:'باری خێزانی'},
  {key:'certificate',label:'بڕوانامە'},
  {key:'residence_address',label:'ناونیشانی نیشتەجێبوون'},
  {key:'driver_license_type',label:'جۆری مۆڵەتی شۆفێری'},
  {key:'appointment_order_no',label:'ژمارەی فەرمانی دامەزراندن'},
  {key:'appointment_order_date',label:'بەرواری فەرمانی دامەزراندن',type:'date'},
  {key:'department_name',label:'ناوی فەرمانگە'},
  {key:'national_card_no',label:'ژمارەی کارتی نیشتمانی'},
  {key:'family_card_no',label:'ژمارەی خێزانی'},
  {key:'upn',label:'کۆدی UPN'},
  {key:'first_start_date',label:'ڕێکەوتی یەکەم دەستبەکاربوون',type:'date'},
 ]
}
const movementNames:Record<string,string> = {
 'add-permanent':'addition_permanent','add-contract':'addition_contract',
 'reduce-permanent':'departure_permanent','reduce-contract':'departure_contract',
 'hire-permanent':'appointment_permanent','hire-contract':'appointment_contract',
 'transfer-permanent':'secondment_permanent','transfer-contract':'secondment_contract'
}
const movementEmployee:Field[]=[...commonEmployee,...( [] as Field[]),...nameFields,...commonTail]
const movementFieldsByModule:Record<string,Field[]> = {
 'add-permanent':[...commonEmployee,...permanentGrade,...nameFields,...commonTail,
  {key:'milak_change',label:'گۆڕانکاری میلاكات'},{key:'institution_name',label:'ناوی دامەزراوە'},
  {key:'effective_date',label:'بەرواری دەستبەکاربوون',type:'date'},{key:'related_party',label:'لایەنی پەیوەندیدار'},
  {key:'notes',label:'تێبینی',type:'textarea',wide:true}],
 'add-contract':[...commonEmployee,...nameFields,...commonTail,
  {key:'milak_change',label:'گۆڕانکاری میلاكات'},{key:'institution_name',label:'ناوی دامەزراوە'},
  {key:'effective_date',label:'بەرواری دەستبەکاربوون',type:'date'},{key:'related_party',label:'لایەنی پەیوەندیدار'},
  {key:'notes',label:'تێبینی',type:'textarea',wide:true}],
 'reduce-permanent':[...commonEmployee,...permanentGrade,...nameFields,...commonTail,
  {key:'milak_change',label:'گۆڕانکاری میلاكات'},{key:'institution_name',label:'ناوی دامەزراوە'},
  {key:'effective_date',label:'بەرواری دەست لەکار هەڵگرتن',type:'date'},{key:'related_party',label:'لایەنی پەیوەندیدار'},
  {key:'notes',label:'تێبینی',type:'textarea',wide:true}],
 'reduce-contract':[...commonEmployee,...nameFields,...commonTail,
  {key:'milak_change',label:'گۆڕانکاری میلاكات'},{key:'institution_name',label:'ناوی دامەزراوە'},
  {key:'effective_date',label:'بەرواری دەست لەکار هەڵگرتن',type:'date'},{key:'related_party',label:'لایەنی پەیوەندیدار'},
  {key:'notes',label:'تێبینی',type:'textarea',wide:true}],
 'hire-permanent':[ {key:'certificate',label:'بڕوانامە'},{key:'grade',label:'پلە'},{key:'stage',label:'قۆناغ'},{key:'salary_amount',label:'بڕی مووچە (دینار)',type:'number'}],
 'hire-contract':[ {key:'certificate',label:'بڕوانامە'},{key:'salary_amount',label:'بڕی مووچە (دینار)',type:'number'}],
 'transfer-permanent':[...commonEmployee,...permanentGrade,...nameFields,...commonTail,
  {key:'milak_change',label:'گۆڕانکاری میلاكات'},{key:'institution_name',label:'ناوی دامەزراوە'},
  {key:'effective_date',label:'بەرواری دەستبەکاربوون',type:'date'},{key:'order_number',label:'ژمارەی نووسراو'},
  {key:'order_date',label:'بەرواری نووسراو',type:'date'},{key:'related_party',label:'لایەنی پەیوەندیدار'},
  {key:'notes',label:'تێبینی',type:'textarea',wide:true}],
 'transfer-contract':[...commonEmployee,...nameFields,...commonTail,
  {key:'milak_change',label:'گۆڕانکاری میلاكات'},{key:'institution_name',label:'ناوی دامەزراوە'},
  {key:'effective_date',label:'بەرواری دەستبەکاربوون',type:'date'},{key:'order_number',label:'ژمارەی نووسراو'},
  {key:'order_date',label:'بەرواری نووسراو',type:'date'},{key:'related_party',label:'لایەنی پەیوەندیدار'},
  {key:'notes',label:'تێبینی',type:'textarea',wide:true}]
}
const movementFields:Field[] = [{key:'employee_id',label:'فەرمانبەر',type:'select',options:[]}]
const otherConfigs:Record<string,{table:string;fields:Field[];title:string}> = {
 departments:{table:'departments',title:'زانیاری فەرمانگە',fields:[
  {key:'main_code',label:'کۆدی سەرەکی',required:true},{key:'governorate',label:'ناوی پارێزگا',required:true},
  {key:'district',label:'ناوی قەزا',required:true},{key:'department_name',label:'ناوی فەرمانگە',required:true}]},
 responsibles:{table:'department_responsibles',title:'لێپرسراوی فەرمانگە',fields:[
  {key:'main_code',label:'کۆدی سەرەکی',required:true},{key:'governorate',label:'ناوی پارێزگا',required:true},
  {key:'district',label:'ناوی قەزا',required:true},{key:'department_name',label:'ناوی فەرمانگە',required:true},
  {key:'responsible_name',label:'ناوی لێپرسراو',required:true},{key:'employee_address',label:'ناونیشانی فەرمانبەری'},
  {key:'certificate',label:'بڕوانامە'},{key:'responsibility_title',label:'لێپرسارێتی'},
  {key:'mobile_number',label:'ژمارەی مۆبایل'},{key:'notes',label:'تێبینی',type:'textarea',wide:true}]},
 salary:{table:'pay_grades',title:'مووچە و پلە و قۆناغ',fields:[
  {key:'grade',label:'پلە',required:true},{key:'stage',label:'قۆناغ',required:true},
  {key:'salary_amount',label:'بڕی مووچە (دینار)',type:'number',required:true},
  {key:'salary_increment',label:'بڕی سەرمووچە (دینار)',type:'number'},
  {key:'grade_year',label:'ساڵی پلەبەرزی'}]},
 unpaid:{table:'unpaid_leaves',title:'مۆڵەتی بێ مووچە',fields:[
  {key:'employee_no',label:'ژمارە',required:true},{key:'upn',label:'کۆدی UPN'},
  {key:'full_name',label:'ناوی چواری'},{key:'employee_address',label:'ناونیشانی فەرمانبەری'},
  {key:'grade',label:'پلە'},{key:'stage',label:'قۆناغ'},
  {key:'base_salary',label:'مووچەی بنەڕەتی',type:'number'},
  {key:'total_allowances',label:'کۆی دەرماڵەکان',type:'number'},
  {key:'total_salary',label:'کۆی مووچە',type:'number'},
  {key:'start_date',label:'ڕێکەوتی دەست لەکار هەڵگرتن',type:'date'},
  {key:'return_date',label:'ڕێکەوتی دەست بەکاربوونەوە',type:'date'},
  {key:'leave_duration',label:'ماوەی مۆڵەت'},
  {key:'accounting_unit_name',label:'ناوی فەرمانگە/یەکەی ژمێریاری'},
  {key:'governorate',label:'پارێزگا'}]},
 addresses:{table:'employee_addresses',title:'ناونیشانی فەرمانبەرێتی',fields:[
  {key:'language_code',label:'بەشی زمان',type:'select',options:['ku','ar'],required:true},
  {key:'address_code',label:'کۆدی ناونیشان',required:true},
  {key:'address_title',label:'ناونیشانی فەرمانبەرێتی',required:true}]}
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
 const dailyFields:Field[]=[{key:'main_code',label:'کۆدی سەرەکی',required:true},{key:'full_name',label:'ناوی چواری',required:true},{key:'mother_three_name',label:'ناوی سیانی دایک'},{key:'gender',label:'ڕەگەز',type:'select',options:['نێر','مێ']},{key:'date_of_birth',label:'بەرواری لەدایکبوون',type:'date'},{key:'job_address',label:'ناونیشانی کار'},{key:'family_status',label:'باری خێزانی'},{key:'certificate',label:'بڕوانامە'},{key:'residence_address',label:'ناونیشانی نیشتەجێبوون'},{key:'driver_license_type',label:'جۆری مۆڵەتی شۆفێری'},{key:'appointment_order_no',label:'ژمارەی فەرمانی دامەزراندن'},{key:'appointment_order_date',label:'بەرواری فەرمانی دامەزراندن',type:'date'},{key:'department_name',label:'ناوی فەرمانگە'},{key:'national_card_no',label:'ژمارەی کارتی نیشتمانی'},{key:'family_card_no',label:'ژمارەی خێزانی'},{key:'upn',label:'کۆدی UPN'},{key:'first_start_date',label:'ڕێکەوتی یەکەم دەستبەکاربوون',type:'date'}];\n const fields=useMemo(()=>employeeType?(moduleId==='daily'?dailyFields:[...commonEmployee,...(employeeType==='permanent'?permanentGrade:[]),...nameFields,...commonTail,{key:'notes',label:'تێبینی',type:'textarea',wide:true}]):isMovement?(movementFieldsByModule[moduleId]||movementFields):config?.fields||[],[employeeType,isMovement,config,moduleId])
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
 const visible=rows.filter(r=>JSON.stringify({...r,...(r.form_data||{})}).toLowerCase().includes(search.toLowerCase()))
 const dynamicFields=fields.map(f=>f.key==='department_id'?{...f,options:departments.map(d=>d.id)}:f.key==='employee_id'?{...f,options:employees.map(e=>e.id)}:f)
 function startNew(){setEditing(null);setForm(blank(fields));setError('');setMessage('')}
 function editRow(r:Row){setEditing(r.id);const next={...blank(fields),...(r.form_data||{}),...r};if(r.department_id)next.department_id=r.department_id;if(r.employee_id)next.employee_id=r.employee_id;setForm(next);setError('');setMessage('')}
 async function save(e:FormEvent){
  e.preventDefault();if(!supabase)return
  setSaving(true);setError('');setMessage('')
  const values:Row={}
  for(const f of fields){const v=form[f.key];if(v!==''&&v!==undefined&&v!==null)values[f.key]=f.type==='number'?Number(v):v}
  let failure:any=null
  if(employeeType){
   values.employment_type=employeeTypeCode;values.status='active';values.form_data={...extra,...form,full_name:composedName};\n   const matchedDepartment=departments.find(d=>String(d.main_code)===String(form.main_code));if(matchedDepartment)values.department_id=matchedDepartment.id;else {const depResult=await supabase.from('departments').insert({main_code:form.main_code,governorate:form.governorate,district:form.district,department_name:form.department_name}).select('id').single();if(depResult.error){setError('فەرمانگەکە لە داتابەیس تۆمار نەکرا: '+depResult.error.message);setSaving(false);return}values.department_id=depResult.data.id}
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
   values.movement_type=movementNames[moduleId];values.form_data={...extra,...form,full_name:composedName}; if(form.main_code){const d=departments.find(x=>String(x.main_code)===String(form.main_code));if(d)values.department_id=d.id} const emp=employees.find(x=>String(x.employee_no)===String(form.employee_no));if(emp)values.employee_id=emp.id; if(!values.employee_id&&moduleId!=='hire-permanent'&&moduleId!=='hire-contract'){setError('فەرمانبەر بە ژمارەی تۆمارکراو نەدۆزرایەوە؛ تکایە ژمارە و کۆدی فەرمانگە بپشکنە.');setSaving(false);return}
   const result=editing?await supabase.from('employee_movements').update(values).eq('id',editing):await supabase.from('employee_movements').insert(values)
   failure=result.error
  } else if(config){
   values.form_data={...extra,...form}; if(moduleId==='responsibles'&&form.main_code){const d=departments.find(x=>String(x.main_code)===String(form.main_code));if(d)values.department_id=d.id} if(moduleId==='unpaid'){const emp=employees.find(x=>String(x.employee_no)===String(form.employee_no)||String(x.upn)===String(form.upn));if(emp)values.employee_id=emp.id;else {setError('فەرمانبەر بە ژمارە یان کۆدی UPN نەدۆزرایەوە.');setSaving(false);return} const unpaidPayload:Row={employee_id:values.employee_id,start_date:values.start_date,return_date:values.return_date,base_salary:values.base_salary,total_allowances:values.total_allowances,accounting_unit_name:values.accounting_unit_name,governorate:values.governorate,form_data:{...extra,...form}};const result=editing?await supabase.from(config.table as any).update(unpaidPayload).eq('id',editing):await supabase.from(config.table as any).insert(unpaidPayload);failure=result.error}else {const result=moduleId==='responsibles'?await supabase.from(config.table as any).upsert(values,{onConflict:'department_id'}):editing?await supabase.from(config.table as any).update(values).eq('id',editing):await supabase.from(config.table as any).insert(values);failure=result.error}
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
   <div className="record-grid">{dynamicFields.map(f=><label key={f.key} className={f.wide?'wide':''}><span>{f.label}{f.required?' *':''}</span>{f.type==='textarea'?<textarea value={form[f.key]||''} required={f.required} onChange={e=>setForm((v:Row)=>({...v,[f.key]:e.target.value}))}/>:f.type==='select'?<select value={form[f.key]||''} required={f.required} onChange={e=>setForm((v:Row)=>({...v,[f.key]:e.target.value}))}><option value="">هەڵبژێرە</option>{(f.key==='department_id'?departments.map(d=>({id:d.id,label:d.department_name+' - '+d.main_code})):f.key==='employee_id'?employees.map(x=>({id:x.id,label:x.employee_no+' - '+x.full_name})): (f.options||[]).map(x=>({id:x,label:x}))).map(o=><option key={o.id} value={o.id}>{o.label}</option>)}</select>:<input type={f.key==='upn'?'text':f.type||'text'} inputMode={f.key==='upn'?'numeric':undefined} maxLength={f.key==='upn'?13:undefined} pattern={f.key==='upn'?'[0-9]{13}':undefined} placeholder={f.key==='upn'?'13 ژمارەی لاتینی':f.type==='date'?'YYYY/MM/DD':undefined} value={form[f.key]||''} required={f.required} onChange={e=>setForm((v:Row)=>({...v,[f.key]:f.key==='upn'?e.target.value.replace(/[^0-9]/g,'').slice(0,13):e.target.value}))}/>}</label>)}</div>
   <div className="form-actions"><button className="primary compact" disabled={saving}><Save size={15}/>{saving?'پاشەکەوت دەکرێت...':'پاشەکەوتکردن'}</button><button type="button" className="secondary" onClick={startNew}>پاککردنەوە</button></div>
  </form>}
  <div className="data-table-wrap">{loading?<p className="muted">چاوەڕێ بکە...</p>:<table className="data-table"><thead><tr>{(employeeType?['employee_no','full_name','department_id','employment_date']:isMovement?['employee_id','movement_date','institution_name','order_number']:fields.map(f=>f.key)).map(k=><th key={k}>{fields.find(f=>f.key===k)?.label||({employee_no:'کۆدی سەرەکی',full_name:'ناوی فەرمانبەر',department_id:'فەرمانگە',employee_id:'فەرمانبەر',movement_date:'بەرواری گۆڕانکاری',institution_name:'ناوی دامەزراوە',order_number:'ژمارەی فەرمان'} as any)[k]||k}</th>)}<th>کردار</th></tr></thead><tbody>{visible.map(r=><tr key={r.id}>{(employeeType?['employee_no','full_name','department_id','employment_date']:isMovement?['employee_id','movement_date','institution_name','order_number']:fields.map(f=>f.key)).map(k=><td key={k}>{labelFor(k,r)}</td>)}<td><div className="row-actions"><button className="secondary" onClick={()=>editRow(r)}>دەستکاری</button><button className="danger-btn" onClick={()=>void archiveRow(r.id)}><Archive size={13}/></button></div></td></tr>)}</tbody></table>}</div>
  {!loading&&visible.length===0&&<p className="muted empty-result">هیچ تۆمارێک نەدۆزرایەوە.</p>}
 </section>
}
function ModuleHeader({title,onRefresh}:{title:string;onRefresh:()=>void}){return <div className="panel-head"><div><h2>{title}</h2><p className="muted">تۆمار و بەڕێوەبردنی زانیاریی ئەم بەشە بە جیاوازی</p></div><button className="secondary refresh-btn" onClick={onRefresh}><RefreshCw size={14}/> نوێکردنەوە</button></div>}
