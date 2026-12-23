"use client";
import { useEffect, useState } from "react";
import { RefreshCw, Gift, Copy } from "lucide-react";
import { Brand, LoyaltyCard } from "../../components";
import { rememberCard } from "../../../lib/browser-cards";

export default function CardView({id}) {
  const [data,setData]=useState(null),[error,setError]=useState(""),[message,setMessage]=useState("");
  async function refresh() {
    try {const r=await fetch("/api/loyalty?card="+encodeURIComponent(id),{cache:"no-store"});const d=await r.json();if(!r.ok)throw new Error(d.error);setData(d);setError("");rememberCard(d.program.id,d.card);}
    catch(e){setError(e.message||"Unable to load card.");}
  }
  useEffect(()=>{refresh();const t=setInterval(refresh,15000);return()=>clearInterval(t);},[id]);
  return <div className="public-page"><div className="public-brand"><Brand small/></div><div className="public-box">
    <div className="eyebrow">YOUR DIGITAL CARD</div><h1>My loyalty card</h1>
    {data?<><LoyaltyCard program={data.program} card={data.card}/>
      <p className="card-message">{data.card.stamps>=data.program.goal?<><Gift size={18}/> Reward ready! Ask café staff to redeem it.</>:"Show this card to café staff after each purchase."}</p>
      <div className="panel-actions"><button className="subtle-btn" onClick={refresh}><RefreshCw size={16}/> Refresh</button><button className="subtle-btn" onClick={async()=>{try{await navigator.clipboard.writeText(window.location.href);setMessage("Card link copied.");}catch{setMessage("Copy the address from your browser.");}}}><Copy size={16}/> Copy card link</button></div>
      {message&&<p>{message}</p>}
    </>:<p>{error||"Loading your card…"}</p>}
  </div></div>;
}
