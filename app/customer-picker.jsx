"use client";
import { useRef, useState } from "react";
import { Search, UserPlus } from "lucide-react";

export default function CustomerPicker({cards,busy,onOpen,onCreate}) {
  const [mode,setMode]=useState("find"), [by,setBy]=useState("name"), [query,setQuery]=useState("");
  const [name,setName]=useState(""), [different,setDifferent]=useState(false), [duplicate,setDuplicate]=useState(false), [error,setError]=useState("");
  const requestId=useRef(null);
  const active=cards.filter(c=>!c.archived_at);
  const same=active.some(c=>c.customer.trim().toLowerCase()===name.trim().toLowerCase());
  const matches=query.trim()?active.filter(c=>by==="name"
    ?c.customer.toLowerCase().includes(query.trim().toLowerCase())
    :c.id.slice(0,12).toUpperCase().includes(query.trim().toUpperCase())):[];
  async function create(e) {
    e.preventDefault();setError("");
    if(!requestId.current)requestId.current=crypto.randomUUID();
    try {await onCreate(name,different,requestId.current);}
    catch(e){setError(e.message);if(e.duplicate)setDuplicate(true);}
  }
  function switchMode(m){setMode(m);setError("");}
  return <>
    <div className="picker-tabs"><button className={"subtle-btn "+(mode==="find"?"active-tab":"")} onClick={()=>switchMode("find")}><Search size={16}/> Find member</button>
      <button className={"subtle-btn "+(mode==="new"?"active-tab":"")} onClick={()=>switchMode("new")}><UserPlus size={16}/> New member</button></div>
    {mode==="find"?<>
      <p className="form-hint">Find an existing card before adding a stamp. Choose one search method.</p>
      <label className="field">Search by<select value={by} onChange={e=>{setBy(e.target.value);setQuery("");}}><option value="name">Customer name</option><option value="id">Member ID</option></select></label>
      <label className="field">{by==="name"?"Customer name":"Member ID"}<input value={query} onChange={e=>setQuery(by==="id"?e.target.value.toUpperCase():e.target.value)} placeholder={by==="name"?"Enter name":"Enter member ID"}/></label>
      <div className="picker-results">{matches.map(c=><button className="picker-result" key={c.id} onClick={()=>onOpen(c)}><strong>{c.customer}</strong><span>ID {c.id.slice(0,12).toUpperCase()} · {c.stamps} stamps</span></button>)}
      {query&&!matches.length&&<p className="form-hint">No matching card found.</p>}</div>
    </>:<form onSubmit={create}>
      <label className="field">New customer name<input value={name} required maxLength={60} onChange={e=>{setName(e.target.value);setDifferent(false);setDuplicate(false);setError("");}} placeholder="Enter name"/></label>
      {(same||duplicate)&&<label className="duplicate-warning"><input type="checkbox" required checked={different} onChange={e=>setDifferent(e.target.checked)}/> This is a different person with the same name.</label>}
      {error&&<p className="error">{error}</p>}
      <button className="primary" disabled={busy}>Create new card</button>
    </form>}
  </>;
}
