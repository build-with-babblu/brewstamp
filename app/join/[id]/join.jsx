"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Coffee } from "lucide-react";
import { Brand, LoyaltyCard } from "../../components";

export default function Join({id}) {
  const [program,setProgram]=useState(null), [name,setName]=useState(""), [error,setError]=useState(""), [busy,setBusy]=useState(false);
  const [existing,setExisting]=useState(false), [code,setCode]=useState("");
  useEffect(()=>{fetch("/api/loyalty?program="+encodeURIComponent(id)).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error);setProgram(d.program);}).catch(e=>setError(e.message||"Unable to load program."));},[id]);
  async function join(e) {
    e.preventDefault();setBusy(true);setError("");
    try {
      const r=await fetch("/api/loyalty",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(existing?{action:"find-card",programId:id,code}:{action:"join",programId:id,customer:name})});
      const d=await r.json();if(!r.ok)throw new Error(d.error);
      window.location.assign("/card/"+d.cardId);
    } catch(e){setError(e.message||"Could not create card.");setBusy(false);}
  }
  return <div className="public-page"><div className="public-brand"><Brand small/></div><div className="public-box">
    {program?<><div className="eyebrow">CAFÉ REWARDS</div><h1>Join {program.name}</h1><p>Collect stamps with each visit and unlock your reward.</p>
      <LoyaltyCard program={program} card={{stamps:0}} preview/>
      <form onSubmit={join}>{existing?<label className="field">Member code<input value={code} required minLength={12} maxLength={12} onChange={e=>setCode(e.target.value)} placeholder="12-character code"/></label>:<label className="field">Your name<input value={name} required maxLength={60} onChange={e=>setName(e.target.value)} placeholder="Enter your name"/></label>}<button className="primary" disabled={busy}><Coffee size={17}/> {existing?"Open my card":"Create my card"} <ArrowRight size={16}/></button></form>
      <button className="text-btn" onClick={()=>{setExisting(!existing);setError("");}}>{existing?"New member? Create a card":"Already a member? Open existing card"}</button>
    </>:<p>{error||"Loading loyalty program…"}</p>}
    {program&&error&&<p className="error">{error}</p>}
  </div></div>;
}
