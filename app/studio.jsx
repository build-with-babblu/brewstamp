"use client";
import { useEffect, useState } from "react";
import { LayoutDashboard, CreditCard, Users, QrCode, Settings2, Coffee, Plus, ArrowUpRight, Gift, Sparkles, Stamp, Share2, Copy, Check, X, ChevronRight, Store, Menu, UserPlus, RotateCcw, ExternalLink, Info, Palette, Link2 } from "lucide-react";
import QRCode from "qrcode";
import { Brand, LoyaltyCard } from "./components";
import CustomerDirectory from "./customer-directory";
import CustomerPicker from "./customer-picker";
import ScanCard from "./scan-card";

const colors = ["#285b4c","#8b452f","#435b85","#704c76","#263c3a"];
const sample = {
  program: {id:"sample", name:"The Daily Grind", reward:"Buy 8 coffees, get 1 free", goal:8, color:colors[0]},
  cards: [
    {id:"s1",customer:"Aarav Mehta",stamps:5,rewards:0},
    {id:"s2",customer:"Sara Khan",stamps:8,rewards:0},
    {id:"s3",customer:"Riya Shah",stamps:3,rewards:1},
    {id:"s4",customer:"Kabir Rao",stamps:2,rewards:0}
  ],
  events: [
    {id:"e1",customer:"Sara Khan",kind:"stamp",created_at:null},
    {id:"e2",customer:"Aarav Mehta",kind:"stamp",created_at:null},
    {id:"e3",customer:"Riya Shah",kind:"redeemed",created_at:null},
    {id:"e4",customer:"Kabir Rao",kind:"joined",created_at:null}
  ]
};
const nav = [
  ["Overview",LayoutDashboard],["Loyalty program",CreditCard],["Customers",Users],["Share & QR",QrCode],["Settings",Settings2]
];
const initial = {name:"",reward:"Buy 8 coffees, get 1 free",goal:8,color:colors[0]};
const eventText = {stamp:"Stamp added",redeemed:"Reward redeemed",joined:"Joined loyalty program",removed:"Stamp removed"};
const eventIcon = {stamp:Stamp,redeemed:Gift,joined:UserPlus};
const uid = () => globalThis.crypto.randomUUID();

async function api(action, data, key) {
  const res = await fetch("/api/loyalty", {method:"POST",headers:{"Content-Type":"application/json", ...(key ? {"x-owner-key":key} : {})},body:JSON.stringify({action,...data})});
  let json;
  try {json=await res.json();} catch {throw new Error("The server could not complete the request. Please try again.");}
  if (!res.ok) {const error=new Error(json.error || "Something went wrong.");error.duplicate=json.duplicate;throw error;}
  return json;
}
function when(date) {
  if (!date) return "Sample activity";
  const minutes = Math.floor((Date.now()-new Date(date).getTime())/60000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return minutes+" min ago";
  return new Date(date).toLocaleDateString(undefined,{month:"short",day:"numeric"});
}

export default function Studio() {
  const [data,setData] = useState(sample), [mode,setMode] = useState("sample"), [connected,setConnected] = useState(false);
  const [ownerKey,setOwnerKey] = useState(""), [tab,setTab] = useState("Overview"), [modal,setModal] = useState("");
  const [form,setForm] = useState(initial), [busy,setBusy] = useState(false);
  const [directoryQuery,setDirectoryQuery] = useState("");
  const [notice,setNotice] = useState(""), [qr,setQr] = useState(""), [mobileNav,setMobileNav] = useState(false);
  const [origin,setOrigin] = useState(""), [ready,setReady] = useState(false);
  const [workspaceLoadError,setWorkspaceLoadError] = useState("");
  const [ownerLinkPending,setOwnerLinkPending] = useState(false);

  async function loadOwner(key) {
    const r = await fetch("/api/loyalty",{headers:{"x-owner-key":key},cache:"no-store"});
    const d = await r.json();
    if (!r.ok) throw new Error(d.error || "Could not load workspace.");
    setData(d); setMode("live"); setOwnerKey(key);
    localStorage.setItem("brewstamp-owner",key);
    setWorkspaceLoadError("");
  }
  useEffect(()=>{
    setOrigin(window.location.origin);
    const fragment = new URLSearchParams(window.location.hash.slice(1)).get("owner");
    if(fragment)setOwnerLinkPending(true);
    fetch("/api/loyalty?status=1").then(r=>r.json()).then(async s=>{
      setConnected(s.connected);
      const key = fragment || localStorage.getItem("brewstamp-owner");
      if (s.connected && key) {
        try {
          await loadOwner(key);
          if(fragment)window.history.replaceState(null,"",window.location.pathname);
        } catch(e) { setWorkspaceLoadError("Could not open this café workspace. Reload the page or open the saved owner link again."); }
      }
      else if (!s.connected) {
        if(fragment)setWorkspaceLoadError("The database did not connect. Your owner link is still in the address bar. Reload and try again.");
        const saved = localStorage.getItem("brewstamp-demo");
        if (saved) { try {setData(JSON.parse(saved));setMode("demo");} catch {} }
      }
    }).catch(()=>{
      if(fragment)setWorkspaceLoadError("Could not connect to your café dashboard. Your owner link is still in the address bar. Reload and try again.");
      else setNotice("Could not check database status.");
    }).finally(()=>{setReady(true);setOwnerLinkPending(false);});
  },[]);
  useEffect(()=>{if(notice){const t=setTimeout(()=>setNotice(""),4500);return()=>clearTimeout(t)}},[notice]);
  useEffect(()=>{
    if(mode === "live" && origin && data.program.id) QRCode.toDataURL(origin+"/join/"+data.program.id,{width:300,margin:2,color:{dark:"#18382e",light:"#ffffff"}}).then(setQr);
    else setQr("");
  },[mode,origin,data.program.id]);
  const {program,cards,events} = data;
  const activeCards = cards.filter(c=>!c.archived_at);
  const totalStamps = activeCards.reduce((n,c)=>n+c.stamps,0);
  const totalRewards = activeCards.reduce((n,c)=>n+c.rewards,0);
  const joinUrl = mode === "live" ? origin+"/join/"+program.id : "";
  const saveLocal = d => {setData(d);setMode("demo");localStorage.setItem("brewstamp-demo",JSON.stringify(d));};
  const go = t => {if(t==="Customers")setDirectoryQuery("");setTab(t);setMobileNav(false);};
  const openCreate = () => {setForm(initial);setModal("create");};
  const openEdit = () => {setForm({...program});setModal("edit");};
  async function perform(fn) {
    if(busy) return;
    setBusy(true);
    try {await fn();} catch(e){setNotice(e.message || "Something went wrong.");} finally {setBusy(false);}
  }
  async function submitProgram(e) {
    e.preventDefault();
    await perform(async()=>{
      const settings = {name:form.name.trim(),reward:form.reward.trim(),goal:Number(form.goal),color:form.color,logo:form.logo||""};
      if(!settings.name || !settings.reward) throw new Error("Enter a café name and reward.");
      if(modal === "create") {
        if(connected) {const r=await api("create",settings);await loadOwner(r.ownerKey);}
        else saveLocal({program:{...settings,id:uid()},cards:[],events:[]});
      } else if(mode === "live") {await api("update",settings,ownerKey);await loadOwner(ownerKey);}
      else saveLocal({...data,program:{...program,...settings}});
      setModal("");setTab("Overview");setNotice(modal === "create" ? "Loyalty program created." : "Program updated.");
    });
  }
  async function addCustomer(customer,confirmDifferentPerson,requestId,memberLabel) {
    if(busy)return;
    setBusy(true);
    try {
      if(!customer.trim()) throw new Error("Enter a name.");
      if(mode === "live") {await api("join",{programId:program.id,customer,confirmDifferentPerson,requestId,memberLabel});await loadOwner(ownerKey);}
      else {
        const c={id:uid(),customer:customer.trim(),member_label:memberLabel||"",stamps:0,rewards:0};
        saveLocal({...data,cards:[c,...cards],events:[{id:uid(),customer:c.customer,kind:"joined",created_at:new Date().toISOString()},...events]});
      }
      setDirectoryQuery("");setModal("");setNotice("Customer added.");
    } finally {setBusy(false);}
  }
  async function changeCard(c,action,value="") {
    let success=false;
    await perform(async()=>{
      if(mode === "live") {await api(action==="label"?"label-card":action,{cardId:c.id,memberLabel:value},ownerKey);await loadOwner(ownerKey);}
      else {
        const updated={...c,
          stamps:action==="stamp"?c.stamps+1:action==="redeem"?c.stamps-program.goal:action==="remove-stamp"?Math.max(0,c.stamps-1):c.stamps,
          rewards:c.rewards+(action==="redeem"?1:0),
          archived_at:action==="archive"?new Date().toISOString():action==="restore"?null:c.archived_at,
          member_label:action==="label"?value:c.member_label};
        const kind=action==="stamp"?"stamp":action==="redeem"?"redeemed":"removed";
        saveLocal({...data,cards:cards.map(x=>x.id===c.id?updated:x),events:["archive","restore","label"].includes(action)?events:[{id:uid(),customer:c.customer,kind,created_at:new Date().toISOString()},...events].slice(0,30)});
      }
      setNotice(({stamp:"Stamp added.",redeem:"Reward redeemed.",archive:"Card archived.",restore:"Card restored.","remove-stamp":"Stamp removed.",label:"Member label updated."})[action]);
      success=true;
    });
    return success;
  }
  async function copy(text) {
    try {await navigator.clipboard.writeText(text);setNotice("Link copied.");}
    catch {setNotice("Copy unavailable. Select the link and copy it manually.");}
  }
  function share() {go("Share & QR");}
  const statItems = [
    ["Customers",activeCards.length,Users,"peach"],["Active stamps",totalStamps,Stamp,"mint"],["Rewards claimed",totalRewards,Gift,"lavender"]
  ];
  function Activity() {
    return <section className="panel activity"><div className="panel-heading"><div><div className="eyebrow">YOUR ACTIVITY</div><h2>Recent activity</h2></div><button className="text-btn" onClick={()=>go("Customers")}>View customers <ChevronRight size={16}/></button></div>
      {events.length ? <div className="event-list">{events.slice(0,5).map(ev=>{const Icon=eventIcon[ev.kind]||Stamp;return <div className="event" key={ev.id}><span className={"event-icon "+ev.kind}><Icon size={18}/></span><div className="event-main"><strong>{eventText[ev.kind]}</strong><span>{ev.customer}</span></div><time>{when(ev.created_at)}</time></div>})}</div> : <div className="empty">Activity will appear here when customers join or earn stamps.</div>}
    </section>;
  }
  return <div className="app-shell">
    <div className="mobile-bar"><Brand small/><button className="icon-btn" onClick={()=>setMobileNav(!mobileNav)} aria-label="Toggle menu" aria-expanded={mobileNav}><Menu size={22}/></button></div>
    {mobileNav&&<button className="mobile-backdrop" aria-label="Close menu" onClick={()=>setMobileNav(false)}/>}
    <aside className={"sidebar "+(mobileNav?"show":"")}>
      <Brand/>
      <div className="side-label">WORKSPACE</div>
      <nav>{nav.map(([name,Icon])=><button key={name} className={"nav-item "+(tab===name?"selected":"")} onClick={()=>go(name)}><Icon size={19}/><span>{name}</span>{tab===name&&<span className="nav-dot"/>}</button>)}</nav>
      <div className="side-bottom"><div className="side-note"><span className="side-note-icon"><Sparkles size={18}/></span><strong>Loyalty studio</strong><p>Digital rewards for your café.</p></div>
      <div className="workspace"><span className="avatar"><Store size={19}/></span><span><strong>{program.name}</strong><small>{mode==="live"?"Owner workspace":"Preview workspace"}</small></span></div></div>
    </aside>
    <main className="main">
      <header className="topbar"><div className="breadcrumb"><span className="workspace-crumb">{program.name}</span><ChevronRight size={14}/> <strong>{tab}</strong></div><div className={"status "+(mode==="live"?"live":"")}><i/>{mode==="live"?"Live workspace":"Preview mode"}</div></header>
      <div className="content">
      {ownerLinkPending&&<div className="preview-banner" role="status"><Info size={17}/><span>Opening {program.name} dashboard…</span></div>}
      {workspaceLoadError&&<div className="preview-banner" role="alert"><Info size={17}/><span>{workspaceLoadError}</span><button className="text-btn" onClick={()=>window.location.reload()}>Reload</button></div>}
      {tab==="Overview" && <>
        <div className="page-title"><div><div className="eyebrow">CAFÉ LOYALTY STUDIO</div><h1>Dashboard overview</h1><p>Manage your café’s loyalty program in one place.</p></div><button className="primary" onClick={openCreate} disabled={!ready}><Plus size={18}/> Create program</button></div>
        {mode!=="live" && <div className="preview-banner"><Info size={17}/><span>{mode==="sample"?"You’re exploring a sample café. Create your own program to get started.": "Your preview is saved on this device."} {!connected && "Connect a database to share live cards across devices."}</span></div>}
        <div className="stats">{statItems.map(([label,value,Icon,tone])=><div className="stat" key={label}><span className={"stat-icon "+tone}><Icon size={21}/></span><div><span>{label}</span><strong>{value}</strong></div></div>)}</div>
        <div className="dashboard-grid">
          <section className="panel program-panel"><div className="panel-heading"><div><div className="eyebrow">YOUR PROGRAM</div><h2>Loyalty card</h2></div><button className="subtle-btn" onClick={openEdit}>Edit <Settings2 size={15}/></button></div>
            <LoyaltyCard program={program} card={{stamps:0}} preview/>
            <div className="panel-actions"><button className="primary" onClick={share}><Share2 size={17}/> Share card</button><button className="subtle-btn" onClick={()=>go("Loyalty program")}>Program details <ArrowUpRight size={16}/></button></div>
          </section>
          <Activity/>
        </div>
      </>}
      {tab==="Loyalty program" && <>
        <div className="page-title"><div><div className="eyebrow">PROGRAM DETAILS</div><h1>Loyalty program</h1><p>Customize your café’s card and reward.</p></div><button className="primary" onClick={openEdit}><Settings2 size={17}/> Edit program</button></div>
        <section className="panel narrow"><LoyaltyCard program={program} card={{stamps:0}} preview/><div className="detail-lines"><p><strong>Reward</strong> {program.reward}</p><p><strong>Stamp goal</strong> {program.goal} stamps</p></div><button className="primary" onClick={share}><Share2 size={17}/> Share program</button></section>
      </>}
      {tab==="Customers" && <>
        <div className="page-title"><div><div className="eyebrow">MEMBER DIRECTORY</div><h1>Customers</h1><p>Add stamps and redeem completed rewards.</p></div><div className="customer-actions"><button className="subtle-btn" onClick={()=>perform(async()=>{await loadOwner(ownerKey);setModal("scan");})} disabled={mode!=="live"||busy}><QrCode size={17}/> Scan card</button><button className="primary" onClick={()=>setModal("customer")}><Plus size={18}/> Add customer</button></div></div>
        <CustomerDirectory key={directoryQuery} initialQuery={directoryQuery} cards={cards} goal={program.goal} mode={mode} origin={origin} busy={busy} onAction={changeCard} onCopy={copy}/>
      </>}
      {tab==="Share & QR" && <>
        <div className="page-title"><div><div className="eyebrow">CUSTOMER ENROLLMENT</div><h1>Share & QR</h1><p>Let customers join your loyalty program from their phones.</p></div></div>
        <section className="panel narrow">{mode==="live" ? <><div className="panel-heading"><h2>Program join link</h2><Link2 size={20}/></div>{qr&&<img className="qr-img" src={qr} alt="QR code for customer enrollment"/>}<label className="field">Customer join URL<input value={joinUrl} readOnly onFocus={e=>e.target.select()}/></label><div className="panel-actions"><button className="primary" onClick={()=>copy(joinUrl)}><Copy size={16}/> Copy link</button><a className="subtle-btn" href={`https://wa.me/?text=${encodeURIComponent("Join "+program.name+" loyalty club: "+joinUrl)}`} target="_blank" rel="noreferrer"><Share2 size={16}/> WhatsApp</a><a className="subtle-btn" href={qr} download="brewstamp-qr.png"><QrCode size={16}/> Save QR</a></div></>:<><span className="stat-icon mint"><QrCode size={22}/></span><h2>Connect your database first</h2><p>Live join links and QR codes need a connected database so customer stamps sync across devices. See the included README for setup.</p><button className="subtle-btn" onClick={openCreate}>Create a preview program</button></>}</section>
      </>}
      {tab==="Settings" && <>
        <div className="page-title"><div><div className="eyebrow">WORKSPACE SETTINGS</div><h1>Settings</h1><p>Manage your program and workspace access.</p></div></div>
        <section className="panel narrow"><h2>Program settings</h2><p>Update your café name, reward, stamp goal and card colour.</p><button className="primary" onClick={openEdit}><Settings2 size={17}/> Edit program</button>
        <div className="divider"/><h2>Workspace access</h2>{mode==="live"?<><p>Save your private owner link to reopen this dashboard on another device. Anyone with this link can manage this workspace.</p><button className="subtle-btn" onClick={()=>copy(origin+"/#owner="+ownerKey)}><Copy size={16}/> Copy owner link</button><button className="subtle-btn" onClick={()=>{localStorage.removeItem("brewstamp-owner");setOwnerKey("");setData(sample);setMode("sample");setTab("Overview");setNotice("Workspace closed on this device.");}}>Close workspace</button></>:<p>Database connection: {connected?"Connected":"Not connected"}. {connected?"Create a program to start a live workspace.":"Follow the README to connect a Neon database."}</p>}</section>
      </>}
      <footer className="footer">BrewStamp <span>·</span> Café loyalty studio</footer>
      </div>
    </main>
    {notice&&<div className="toast" role="status"><Check size={17}/>{notice}</div>}
    {modal && <div className="overlay" onMouseDown={e=>{if(e.target===e.currentTarget&&!busy)setModal("");}}><div className="dialog" role="dialog" aria-modal="true" aria-label={modal==="customer"?"Add customer":"Program settings"}>
      <div className="dialog-head"><div><div className="eyebrow">{modal==="customer"||modal==="scan"?"CUSTOMER CARD":"LOYALTY PROGRAM"}</div><h2>{modal==="create"?"Create program":modal==="edit"?"Edit program":modal==="scan"?"Scan card":"Add customer"}</h2></div><button className="icon-btn" onClick={()=>setModal("")} aria-label="Close"><X size={19}/></button></div>
      {modal==="scan"?<ScanCard program={program} cards={cards} busy={busy} onAction={changeCard} onClose={()=>setModal("")}/>:
      modal==="customer"?<CustomerPicker cards={cards} busy={busy} onCreate={addCustomer} onRefresh={async()=>{try{if(mode==="live")await loadOwner(ownerKey);setNotice("Members refreshed.");}catch(e){setNotice(e.message);}}} onOpen={c=>{setDirectoryQuery(c.id.slice(0,12).toUpperCase());setModal("");setTab("Customers");}}/>:
      <form onSubmit={submitProgram}>
        <label className="field">Café name<input required maxLength={70} value={form.name} onChange={e=>setForm({...form,name:e.target.value})} placeholder="e.g. The Daily Grind"/></label>
        <label className="field">Reward description<input required maxLength={90} value={form.reward} onChange={e=>setForm({...form,reward:e.target.value})}/></label>
        <label className="field">Stamps required<input type="number" min="2" max="20" required value={form.goal} onChange={e=>setForm({...form,goal:e.target.value})}/></label>
        <label className="field">Café logo (optional, up to 250 KB)<input type="file" accept="image/png,image/jpeg,image/webp" onChange={e=>{const f=e.target.files?.[0];if(!f)return;if(f.size>250000||!["image/png","image/jpeg","image/webp"].includes(f.type)){setNotice("Choose a PNG, JPEG or WebP under 250 KB.");e.target.value="";return;}const reader=new FileReader();reader.onload=()=>setForm(old=>({...old,logo:String(reader.result)}));reader.readAsDataURL(f);}}/></label>
        {form.logo&&<button type="button" className="subtle-btn" onClick={()=>setForm({...form,logo:""})}>Remove logo</button>}
        <div className="field">Card colour<div className="swatches">{colors.map(c=><button type="button" key={c} style={{background:c}} className={form.color===c?"chosen":""} aria-label={"Select colour "+c} onClick={()=>setForm({...form,color:c})}>{form.color===c&&<Check size={17}/>}</button>)}</div></div>
        {!connected&&modal==="create"&&<p className="form-hint">This will create a local preview. Connect a database for live sharing.</p>}
        <button className="primary" disabled={busy}>{busy?"Saving…":modal==="create"?"Create program":"Save changes"}</button>
      </form>}
    </div></div>}
  </div>;
}
