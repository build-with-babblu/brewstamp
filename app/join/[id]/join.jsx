"use client";
import { useEffect, useRef, useState } from "react";
import { ArrowRight, Coffee, CreditCard } from "lucide-react";
import { Brand, LoyaltyCard } from "../../components";
import { savedCards } from "../../../lib/browser-cards";
import { newRequestId } from "../../../lib/request-id";

export default function Join({id}) {
  const [program,setProgram]=useState(null), [name,setName]=useState(""), [error,setError]=useState(""), [busy,setBusy]=useState(false);
  const [existing,setExisting]=useState(false), [code,setCode]=useState(""), [duplicate,setDuplicate]=useState(false);
  const [separate,setSeparate]=useState(false), [label,setLabel]=useState("");
  const [saved,setSaved]=useState([]), requestId=useRef(null);
  useEffect(()=>{
    setSaved(savedCards(id));
    fetch("/api/loyalty?program="+encodeURIComponent(id)).then(async r=>{const d=await r.json();if(!r.ok)throw new Error(d.error);setProgram(d.program);}).catch(e=>setError(e.message||"Unable to load program."));
  },[id]);
  async function join(e, different=false) {
    e?.preventDefault();
    if(busy)return;
    if(different&&!label.trim()){setError("Enter a nickname to distinguish this person.");return;}
    setBusy(true);setError("");
    try {
      if(!requestId.current)requestId.current=newRequestId();
      const r=await fetch("/api/loyalty",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify(existing
        ?{action:"find-card",programId:id,code}
        :{action:"join",programId:id,customer:name,requestId:requestId.current,confirmDifferentPerson:different,memberLabel:label})});
      const d=await r.json();
      if(!r.ok){if(d.duplicate)setDuplicate(true);throw new Error(d.error);}
      window.location.assign("/card/"+d.cardId);
    } catch(e){setError(e.message||"Could not open card.");setBusy(false);}
  }
  function switchMode(value){setExisting(value);setDuplicate(false);setError("");}
  return <div className="public-page"><div className="public-brand"><Brand small/></div><div className="public-box">
    {program?<><div className="eyebrow">CAFÉ REWARDS</div><h1>Join {program.name}</h1><p>Collect stamps with each visit and unlock your reward.</p>
      {saved.length>0&&<div className="saved-cards"><strong>Cards saved on this browser</strong>{saved.map(c=><a key={c.id} className="subtle-btn" href={"/card/"+c.id}><CreditCard size={16}/> Open {c.name} · {c.id.slice(0,6).toUpperCase()}</a>)}</div>}
      <LoyaltyCard program={program} card={{stamps:0}} preview/>
      <form onSubmit={join}>
        {existing?<label className="field">Member code<input value={code} required minLength={12} maxLength={12} onChange={e=>setCode(e.target.value.toUpperCase())} placeholder="12-character code" autoCapitalize="characters"/></label>
          :<label className="field">Your name<input value={name} required maxLength={60} onChange={e=>{setName(e.target.value);setDuplicate(false);setSeparate(false);setLabel("");setError("");}} placeholder="Enter your name"/></label>}
        <button className="primary" disabled={busy}>{existing?"Open my card":"Create my card"} <ArrowRight size={16}/></button>
      </form>
      {duplicate&&!existing&&<>{separate?<><label className="field">Distinguishing nickname<input value={label} maxLength={40} onChange={e=>setLabel(e.target.value)} placeholder="e.g. Harry West"/></label><button className="subtle-btn" disabled={busy} onClick={()=>join(null,true)}>Create separate card</button></>:<><p className="form-hint">Already registered? Open your saved card or ask café staff to find it.</p><button className="subtle-btn" onClick={()=>setSeparate(true)}>I am a different person</button></>}</>}
      <button className="text-btn" onClick={()=>switchMode(!existing)}>{existing?"New member? Create a card":"Already a member? Open existing card"}</button>
      {existing&&<p className="form-hint">Forgot your code? Ask café staff to find your card and share its link.</p>}
    </>:<p>{error||"Loading loyalty program…"}</p>}
    {program&&error&&<p className="error">{error}</p>}
  </div></div>;
}
