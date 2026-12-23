"use client";
import { useRef, useState } from "react";
import { Search, UserPlus } from "lucide-react";
import { newRequestId } from "../lib/request-id";

export default function CustomerPicker({cards,busy,onOpen,onCreate,onRefresh}) {
  const [mode,setMode]=useState("find"), [query,setQuery]=useState(""), [name,setName]=useState("");
  const [separate,setSeparate]=useState(false), [label,setLabel]=useState(""), [duplicate,setDuplicate]=useState(false);
  const [error,setError]=useState(""), [submitting,setSubmitting]=useState(false);
  const requestId=useRef(null);
  const active=cards.filter(c=>!c.archived_at);
  const matches=query.trim()?active.filter(c=>c.customer.toLowerCase().includes(query.trim().toLowerCase()) || c.id.slice(0,12).toUpperCase().includes(query.trim().toUpperCase())):[];
  const same=active.filter(c=>c.customer.trim().toLowerCase()===name.trim().toLowerCase());
  async function create(e) {
    e.preventDefault();if(busy||submitting)return;
    setError("");setSubmitting(true);
    try {
      if(!requestId.current)requestId.current=newRequestId();
      await onCreate(name,separate,requestId.current,label);
    } catch(e){setError(e.message||"Could not create card.");if(e.duplicate){setDuplicate(true);setSeparate(false);}}
    finally {setSubmitting(false);}
  }
  return <>
    <div className="picker-tabs"><button className={"subtle-btn "+(mode==="find"?"active-tab":"")} onClick={()=>{setMode("find");setError("");}}><Search size={16}/> Find member</button>
      <button className={"subtle-btn "+(mode==="new"?"active-tab":"")} onClick={()=>{setMode("new");setError("");}}><UserPlus size={16}/> New member</button></div>
    {mode==="find"?<>
      <label className="field">Search by name or ID<input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Type customer name"/></label>
      <p className="form-hint">Select the existing card to manage its stamps.</p>
      <div className="picker-results">{matches.map(c=><button className="picker-result" key={c.id} onClick={()=>onOpen(c)}><strong>{c.customer}{c.member_label?" · "+c.member_label:""}</strong><span>{c.stamps} stamps · ID {c.id.slice(0,12).toUpperCase()}</span></button>)}</div>
      {query&&!matches.length&&<p className="form-hint">No matching card. <button className="text-btn" onClick={onRefresh}>Refresh members</button></p>}
    </>:<form onSubmit={create}>
      <label className="field">Customer name<input value={name} required maxLength={60} onChange={e=>{setName(e.target.value);setSeparate(false);setLabel("");setDuplicate(false);setError("");requestId.current=null;}} placeholder="Enter name"/></label>
      {(same.length>0||duplicate)&&!separate?<>
        <p className="duplicate-warning">This name is already registered. Open the existing card to add a stamp.</p>
        <div className="picker-results">{same.map(c=><button type="button" className="picker-result" key={c.id} onClick={()=>onOpen(c)}><strong>Open {c.customer}{c.member_label?" · "+c.member_label:""}</strong><span>{c.stamps} stamps · ID {c.id.slice(0,12).toUpperCase()}</span></button>)}</div>
        <button type="button" className="text-btn" onClick={()=>{setQuery(name);setMode("find");onRefresh();}}>Find existing card</button>
        <button type="button" className="subtle-btn" onClick={()=>setSeparate(true)}>This is a different person</button>
      </>:<>
        {separate&&<label className="field">Distinguishing nickname<input value={label} required maxLength={40} onChange={e=>setLabel(e.target.value)} placeholder="e.g. Harry West"/></label>}
        <button className="primary" disabled={busy||submitting}>{busy||submitting?"Creating…":"Create new card"}</button>
      </>}
      {error&&<p className="error">{error}</p>}
    </form>}
  </>;
}
