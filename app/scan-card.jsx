"use client";
import { useEffect, useRef, useState } from "react";
import jsQR from "jsqr";
import { Camera, Stamp, Gift } from "lucide-react";

export default function ScanCard({program,cards,busy,onAction,onClose}) {
  const video=useRef(null), canvas=useRef(null), stream=useRef(null), frame=useRef(0), active=useRef(false);
  const [running,setRunning]=useState(false), [selected,setSelected]=useState(null), [error,setError]=useState(""), [manual,setManual]=useState("");
  function stop() {
    active.current=false;
    cancelAnimationFrame(frame.current);
    stream.current?.getTracks().forEach(t=>t.stop());
    stream.current=null;
  }
  useEffect(()=>()=>stop(),[]);
  function identify(value) {
    let cardId="";
    const parts=value.trim().split(":");
    if(parts[0]==="BREWSTAMP"&&parts.length===3&&parts[1]===program.id)cardId=parts[2];
    else if(value.includes("/card/")){try{cardId=new URL(value).pathname.split("/card/")[1].split("/")[0];}catch{}}
    else if(/^[a-f0-9]{12,36}$/i.test(value.trim()))cardId=value.trim().toLowerCase();
    const c=cards.find(x=>!x.archived_at&&(x.id===cardId||x.id.slice(0,12)===cardId.toLowerCase()));
    if(!c){setError("Card not found in this café. Try the customer's personal card QR.");return false;}
    stop();setRunning(false);setError("");setSelected(c);return true;
  }
  async function start() {
    setError("");
    try {
      if(!navigator.mediaDevices?.getUserMedia)throw new Error("Camera is unavailable. Open this page over HTTPS or paste the card link.");
      const media=await navigator.mediaDevices.getUserMedia({video:{facingMode:{ideal:"environment"}},audio:false});
      stream.current=media;active.current=true;setRunning(true);
      const el=video.current;
      if(!el){stop();return;}
      el.srcObject=media;await el.play();
      let last=0;
      const tick=(time)=>{
        if(!active.current)return;
        const v=video.current,c=canvas.current;
        if(v&&c&&v.readyState>=2&&time-last>150){
          last=time;c.width=v.videoWidth;c.height=v.videoHeight;
          const ctx=c.getContext("2d",{willReadFrequently:true});
          if(c.width&&c.height&&ctx){
            ctx.drawImage(v,0,0,c.width,c.height);
            const pixels=ctx.getImageData(0,0,c.width,c.height);
            const result=jsQR(pixels.data,pixels.width,pixels.height,{inversionAttempts:"dontInvert"});
            if(result?.data&&identify(result.data))return;
          }
        }
        frame.current=requestAnimationFrame(tick);
      };
      frame.current=requestAnimationFrame(tick);
    } catch(e){stop();setRunning(false);setError(e.name==="NotAllowedError"?"Camera permission was declined. You can paste the card link instead.":e.message||"Could not open camera.");}
  }
  async function apply() {
    if(!selected)return;
    const ok=await onAction(selected,selected.stamps>=program.goal?"redeem":"stamp");
    if(ok)onClose();
  }
  return <div className="scan-card">
    {selected?<><p className="form-hint">Confirm the customer before updating their card.</p>
      <div className="picker-result"><strong>{selected.customer}{selected.member_label?" · "+selected.member_label:""}</strong><span>{selected.stamps}/{program.goal} stamps · ID {selected.id.slice(0,12).toUpperCase()}</span></div>
      <div className="panel-actions"><button className="primary" disabled={busy} onClick={apply}>{selected.stamps>=program.goal?<><Gift size={16}/> Redeem reward</>:<><Stamp size={16}/> Add stamp</>}</button>
      <button className="subtle-btn" onClick={()=>setSelected(null)}>Scan another</button></div></>:
      <><p className="form-hint">Ask the customer to open their personal loyalty card QR. Scan it to find the exact card.</p>
      <video ref={video} playsInline muted className={running?"scan-video":"scan-hidden"}/><canvas ref={canvas} hidden/>
      {!running?<button className="primary" onClick={start}><Camera size={17}/> Start camera</button>:<button className="subtle-btn" onClick={()=>{stop();setRunning(false);}}>Stop camera</button>}
      <form className="scan-fallback" onSubmit={e=>{e.preventDefault();identify(manual);}}>
        <label className="field">Or paste a card link / member ID<input value={manual} onChange={e=>setManual(e.target.value)} required/></label>
        <button className="subtle-btn">Open card</button>
      </form></>}
    {error&&<p className="error">{error}</p>}
  </div>;
}
