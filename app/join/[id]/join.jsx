"use client";
import { useEffect, useState } from "react";
import { ArrowRight, Coffee } from "lucide-react";
import { Brand, LoyaltyCard } from "../../components";

export default function Join({id}) {
  const [program,setProgram]=useState(null), [name,setName]=useState(""), [error,setError]=useState(""), [busy,setBusy]=useState(false);
  useEffect(()=>{fetch("/api/loyalty?program="+encodeURIComponent(id)).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error);setProgram(d.program);}).catch(e=>setError(e.message||"Unable to load program."));},[id]);
  async function join(e) {
    e.preventDefault();setBusy(true);setError("");
    try {
      const r=await fetch("/api/loyalty",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"join",programId:id,customer:name})});
      const d=await r.json();if(!r.ok)throw new Error(d.error);
      window.location.assign("/card/"+d.cardId);
    } catch(e){setError(e.message||"Could not create card.");setBusy(false);}
  }
  return <div className="public-page"><div className="public-brand"><Brand small/></div><div className="public-box">
    {program?<><div className="eyebrow">CAFÉ REWARDS</div><h1>Join {program.name}</h1><p>Collect stamps with each visit and unlock your reward.</p>
      <LoyaltyCard program={program} card={{stamps:0}} preview/>
      <form onSubmit={join}><label className="field">Your name<input value={name} required maxLength={60} onChange={e=>setName(e.target.value)} placeholder="Enter your name"/></label><button className="primary" disabled={busy}><Coffee size={17}/> Create my card <ArrowRight size={16}/></button></form></>:<p>{error||"Loading loyalty program…"}</p>}
    {program&&error&&<p className="error">{error}</p>}
  </div></div>;
}
