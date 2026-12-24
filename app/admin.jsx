"use client";
import { useEffect, useState } from "react";
import { Brand } from "./components";
import { Check, Copy, Plus, Store } from "lucide-react";

export default function Admin({ initialKey = "" }) {
  const [key,setKey]=useState(initialKey),[cafes,setCafes]=useState([]),[name,setName]=useState(""),[busy,setBusy]=useState(false),[error,setError]=useState(""),[notice,setNotice]=useState(""),[origin,setOrigin]=useState("");
  async function request(path,body) {
    const response=await fetch("/api/loyalty"+path,{method:body?"POST":"GET",headers:{"x-admin-key":key,"Content-Type":"application/json"},...(body?{body:JSON.stringify(body)}:{})});
    const data=await response.json();if(!response.ok)throw new Error(data.error||"Could not complete request.");return data;
  }
  async function refresh(secret=key) {
    const response=await fetch("/api/loyalty?admin=1",{headers:{"x-admin-key":secret},cache:"no-store"});const data=await response.json();if(!response.ok)throw new Error(data.error||"Admin access failed.");setCafes(data.cafes||[]);setError("");
  }
  useEffect(()=>{setOrigin(window.location.origin);if(initialKey){localStorage.setItem("brewstamp-admin",initialKey);refresh(initialKey).catch(e=>setError(e.message));}else{const saved=localStorage.getItem("brewstamp-admin");if(saved){setKey(saved);refresh(saved).catch(e=>setError(e.message));}}},[]);
  async function create(e){e.preventDefault();if(busy)return;setBusy(true);setError("");try{const data=await request("",{action:"create-cafe",name});setName("");setNotice("Café workspace created. Copy and securely send its owner link.");await refresh();setCafes(items=>[data.cafe,...items.filter(x=>x.id!==data.cafe.id)]);}catch(e){setError(e.message);}finally{setBusy(false);}}
  async function copy(text){try{await navigator.clipboard.writeText(text);setNotice("Owner link copied.");}catch{setNotice("Copy failed. Select the owner link and copy it manually.");}}
  return <div className="admin-shell"><header className="admin-top"><Brand/><span className="status live"><i/>Admin console</span></header><main className="admin-content"><div className="eyebrow">PLATFORM ADMIN</div><h1>Café workspaces</h1><p className="admin-intro">Create a café workspace, then share its private owner link. Café owners can manage up to three offers inside their workspace.</p>
    {!key&&<form className="panel admin-form" onSubmit={e=>{e.preventDefault();localStorage.setItem("brewstamp-admin",key);refresh().catch(x=>setError(x.message));}}><label className="field">Admin key<input type="password" value={key} onChange={e=>setKey(e.target.value)} placeholder="Enter your BREWSTAMP_ADMIN_KEY" required/></label><button className="primary">Open admin dashboard</button></form>}
    {key&&<form className="panel admin-form" onSubmit={create}><h2>Create café workspace</h2><p>Add the café’s name. The owner can create up to 3 loyalty offers after opening their link.</p><label className="field">Café name<input maxLength={70} required value={name} onChange={e=>setName(e.target.value)} placeholder="e.g. Momo Hut"/></label><button className="primary" disabled={busy}><Plus size={17}/>{busy?"Creating…":"Create café & owner link"}</button></form>}
    {error&&<div className="admin-error" role="alert">{error}</div>}{notice&&<div className="preview-banner">{notice}</div>}
    {key&&<section className="panel admin-list"><div className="panel-heading"><h2>Created cafés</h2><span className="count-pill">{cafes.length} cafés</span></div>{cafes.length?cafes.map(c=><article className="admin-cafe" key={c.id}><div className="admin-cafe-title"><span className="stat-icon mint"><Store size={19}/></span><div><strong>{c.name}</strong><span>{c.offer_count} / 3 offers</span></div></div><label className="field">Private owner link<input readOnly value={`${origin}/#owner=${c.owner_key}`} onFocus={e=>e.target.select()}/></label><button className="subtle-btn" onClick={()=>copy(`${origin}/#owner=${c.owner_key}`)}><Copy size={16}/> Copy owner link</button></article>):<div className="empty">No café workspaces yet. Create one above.</div>}</section>}
    <p className="admin-foot">Keep this admin key private. Anyone with it can create café workspaces and view owner links.</p>
  </main></div>;
}
