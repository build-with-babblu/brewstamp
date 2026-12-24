"use client";
import { Coffee, Sparkles } from "lucide-react";

export function Brand({ small = false }) {
  return <div className={"brand " + (small ? "brand-small" : "")}><span className="brand-mark"><Coffee size={23} strokeWidth={2.1}/></span><span>BuildStamp<span className="brand-dot">.</span></span></div>;
}

export function LoyaltyCard({ program, card, preview = false }) {
  const count = program.goal;
  return <div className="loyal-card" style={{ "--card-color": program.color }}>
    <div className="card-art" aria-hidden="true">
      <svg viewBox="0 0 240 200" fill="none">
        <g stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
          <path d="M40 84h113l-8 48c-3 21-22 35-47 35s-44-14-47-35z"/>
          <path d="M153 92h16c28 0 27 37-3 40h-20M40 84c0-8 25-14 57-14s56 6 56 14-25 14-56 14-57-6-57-14z"/>
          <path d="M31 166c18 15 110 24 142 0M73 60c-15-17 20-24 4-43M99 59c-15-18 23-29 9-48M125 59c-14-15 18-25 10-40"/>
          <path d="M65 114c2 23 7 34 19 39M60 84c14-7 54-8 74 0"/>
        </g>
      </svg>
    </div>
    <div className="loyal-top"><span className="card-icon">{program.logo ? <img src={program.logo} alt="Café logo"/> : <Coffee size={19}/>}</span><span>DIGITAL LOYALTY CARD</span></div>
    <div className="loyal-name">{program.name}</div>
    <div className="loyal-reward">{program.reward}</div>
    <div className="stamp-row" aria-label={`${card?.stamps || 0} of ${count} stamps`}>
      {Array.from({length:count}, (_,i)=><span className={"stamp " + (i < (card?.stamps || 0) ? "filled" : "")} key={i}>{i < (card?.stamps || 0) ? <Coffee size={15}/> : i+1}</span>)}
    </div>
    <div className="loyal-bottom"><span>{preview ? "CARD PREVIEW" : (card?.customer || "MEMBER CARD")+(card?.member_label?" · "+card.member_label:"")}</span><span><Sparkles size={13}/> {card?.stamps || 0}/{count} stamps</span></div>
    {!preview && card?.id && <div className="member-code">Member code · {card.id.slice(0,12).toUpperCase()}</div>}
  </div>;
}
