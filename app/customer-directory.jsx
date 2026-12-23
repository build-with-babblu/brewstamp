"use client";
import { useState } from "react";
import { Search, Plus, Gift, Copy, Archive, RotateCcw, Minus, X, Pencil } from "lucide-react";

const memberCode = id => id.slice(0,12).toUpperCase();

export default function CustomerDirectory({cards,goal,mode,origin,busy,onAction,onCopy,initialQuery=""}) {
  const [query,setQuery]=useState(initialQuery), [archived,setArchived]=useState(false), [confirm,setConfirm]=useState(null);
  const [label,setLabel]=useState("");
  const filtered=cards.filter(c=>Boolean(c.archived_at)===archived &&
    (c.customer.toLowerCase().includes(query.trim().toLowerCase()) || memberCode(c.id).includes(query.trim().toUpperCase())));
  const labels={"archive":"Archive card","restore":"Restore card","remove-stamp":"Remove one stamp","label":"Edit member nickname"};
  async function apply() {
    if(!confirm)return;
    const ok=await onAction(confirm.card,confirm.action,label.trim());
    if(ok)setConfirm(null);
  }
  return <section className="panel">
    <div className="panel-heading"><h2>{archived?"Archived cards":"Customer cards"}</h2><span className="count-pill">{filtered.length} members</span></div>
    <div className="customer-tools">
      <label className="search-field"><Search size={17}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search name or member code" aria-label="Search name or member code"/></label>
      <button className="subtle-btn" onClick={()=>setArchived(!archived)}>{archived?<><RotateCcw size={16}/> Active cards</>:<><Archive size={16}/> Archived</>}</button>
    </div>
    {filtered.length?<div className="customer-list">{filtered.map(c=><div className="customer-row" key={c.id}>
      <span className="initials">{c.customer.slice(0,1).toUpperCase()}</span>
      <div className="customer-info"><strong>{c.customer}{c.member_label?" · "+c.member_label:""}</strong><span className="member-label">ID {memberCode(c.id)}</span>
        <span>{c.stamps}/{goal} stamps · {c.rewards} rewards</span>
        <div className="progress"><i style={{width:Math.min(100,c.stamps/goal*100)+"%"}}/></div>
      </div>
      <div className="customer-actions">
        {archived?<button className="subtle-btn" disabled={busy} onClick={()=>setConfirm({card:c,action:"restore"})}><RotateCcw size={15}/> Restore</button>:<>
          {mode==="live"&&<button className="icon-btn" aria-label={"Copy card link for "+c.customer} onClick={()=>onCopy(origin+"/card/"+c.id)}><Copy size={16}/></button>}
          <button className="icon-btn" aria-label={"Edit nickname for "+c.customer} onClick={()=>{setLabel(c.member_label||"");setConfirm({card:c,action:"label"});}}><Pencil size={15}/></button>
          <button className="subtle-btn" disabled={busy} onClick={()=>onAction(c,c.stamps>=goal?"redeem":"stamp")}>{c.stamps>=goal?<><Gift size={16}/> Redeem</>:<><Plus size={16}/> Stamp</>}</button>
          {c.stamps>0&&<button className="subtle-btn" disabled={busy} onClick={()=>setConfirm({card:c,action:"remove-stamp"})}><Minus size={15}/> Stamp</button>}
          <button className="subtle-btn" disabled={busy} onClick={()=>setConfirm({card:c,action:"archive"})}><Archive size={15}/> Archive</button>
        </>}
      </div>
    </div>)}</div>:<div className="empty">{query?"No matching customers.":archived?"No archived cards.":"No customers yet. Share your join link."}</div>}
    {confirm&&<div className="overlay"><div className="dialog" role="dialog" aria-modal="true" aria-label={labels[confirm.action]}>
      <div className="dialog-head"><h2>{labels[confirm.action]}</h2><button className="icon-btn" onClick={()=>setConfirm(null)} aria-label="Cancel"><X size={17}/></button></div>
      <p>Confirm for <strong>{confirm.card.customer}</strong></p><p>Member ID {memberCode(confirm.card.id)}</p>
      {confirm.action==="label"?<label className="field">Distinguishing nickname<input value={label} maxLength={40} onChange={e=>setLabel(e.target.value)} placeholder="e.g. Harry West"/></label>:
      <p className="form-hint">{confirm.action==="archive"?"This card will move to Archived. You can restore it later.":confirm.action==="restore"?"The card will return to the active customer list.":"This subtracts one stamp from the current card."}</p>}
      <div className="panel-actions"><button className="primary" disabled={busy} onClick={apply}>Confirm</button><button className="subtle-btn" onClick={()=>setConfirm(null)}>Cancel</button></div>
    </div></div>}
  </section>;
}
