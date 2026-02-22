import React, { useState, useMemo, useEffect } from "react";

// ─── Calendar Helpers ──────────────────────────────────────────────────────────
function getWeekStart(baseDate, weekOffset = 0) {
  const d = new Date(baseDate);
  d.setDate(d.getDate() - d.getDay() + weekOffset * 7);
  d.setHours(0, 0, 0, 0);
  return d;
}
function addDays(date, n) { const d = new Date(date); d.setDate(d.getDate() + n); return d; }
function formatDate(date) { return date.toLocaleDateString("he-IL", { day: "numeric", month: "numeric" }); }
function isToday(date) {
  const t = new Date();
  return date.getDate() === t.getDate() && date.getMonth() === t.getMonth() && date.getFullYear() === t.getFullYear();
}
function getHebrewDate(date) {
  try { return date.toLocaleDateString("he-IL-u-ca-hebrew", { day: "numeric", month: "long", year: "numeric" }); } catch { return ""; }
}
function getHebrewDay(date) {
  try { return date.toLocaleDateString("he-IL-u-ca-hebrew", { day: "numeric", month: "long" }); } catch { return ""; }
}
function getWeekDays(weekStart) {
  return ["ראשון","שני","שלישי","רביעי","חמישי","שישי","שבת"].map((name, i) => ({
    name, date: addDays(weekStart, i),
    dateKey: addDays(weekStart, i).toISOString().slice(0, 10),
    isShabbat: i === 6,
  }));
}

// ─── Constants ────────────────────────────────────────────────────────────────
const DEFAULT_EMPLOYEES = [
  { id: 1, name: "דנה כהן",    hourlyRate: 35, pin: "1111" },
  { id: 2, name: "יוסי לוי",   hourlyRate: 32, pin: "2222" },
  { id: 3, name: "מיכל אברהם", hourlyRate: 38, pin: "3333" },
  { id: 4, name: "רון גולדברג", hourlyRate: 30, pin: "4444" },
  { id: 5, name: "שירה פרץ",   hourlyRate: 33, pin: "5555" },
];
const MANAGER_PIN = "2498";
const SHIFTS = [
  { id: "morning", label: "בוקר", time: "08:00–15:00", hours: 7,   icon: "☀️" },
  { id: "evening", label: "ערב",  time: "15:00–22:30", hours: 7.5, icon: "🌙" },
];
const STATUS_CYCLE = ["none", "green", "orange", "red"];
const STATUS_CONFIG = {
  none:   { label: "לא סומן",   color: "#9CA3AF", bg: "#F9FAFB", border: "#E5E7EB", icon: "—"  },
  green:  { label: "יכול",      color: "#059669", bg: "#ECFDF5", border: "#6EE7B7", icon: "✓"  },
  orange: { label: "מעדיף שלא", color: "#D97706", bg: "#FFFBEB", border: "#FCD34D", icon: "~"  },
  red:    { label: "לא יכול",   color: "#DC2626", bg: "#FEF2F2", border: "#FCA5A5", icon: "✗"  },
};

// ─── Design tokens ─────────────────────────────────────────────────────────────
const C = {
  bg:       "#F5F4F0",     // warm off-white — the "corner" feel
  surface:  "#FFFFFF",
  surface2: "#F9F8F5",
  border:   "#E8E6DF",
  border2:  "#D1CFC7",
  text:     "#1C1C1E",
  text2:    "#6B6B70",
  text3:    "#9A9A9F",
  accent:   "#E8631A",     // warm orange — cafe / bistro feel
  accent2:  "#F28C4B",
  accentBg: "#FEF3EC",
  accentBorder: "#FCCFAD",
  green:    "#059669",
  greenBg:  "#ECFDF5",
  greenBorder:"#6EE7B7",
  red:      "#DC2626",
  redBg:    "#FEF2F2",
  blue:     "#2563EB",
  blueBg:   "#EFF6FF",
};

const font = "'Georgia', 'Times New Roman', serif";
const fontSans = "-apple-system, 'SF Pro Text', 'Helvetica Neue', sans-serif";

// ─── Global Styles ─────────────────────────────────────────────────────────────
const GlobalStyles = () => (
  <style>{`
    * { box-sizing: border-box; -webkit-tap-highlight-color: transparent; }
    body { margin: 0; background: ${C.bg}; font-family: ${fontSans}; }
    input, button { font-family: ${fontSans}; }
    ::-webkit-scrollbar { width: 0; }
    @keyframes slideUp { from { opacity:0; transform:translateY(16px); } to { opacity:1; transform:translateY(0); } }
    @keyframes fadeIn  { from { opacity:0; } to { opacity:1; } }
    @keyframes shake   { 0%,100%{transform:translateX(0)} 20%{transform:translateX(-8px)} 40%{transform:translateX(8px)} 60%{transform:translateX(-6px)} 80%{transform:translateX(6px)} }
    @keyframes pop     { 0%{transform:scale(0.95)} 60%{transform:scale(1.03)} 100%{transform:scale(1)} }
    .slide-up { animation: slideUp 0.3s ease both; }
    .fade-in  { animation: fadeIn  0.25s ease both; }
  `}</style>
);

// ─── Shared UI ─────────────────────────────────────────────────────────────────
function Card({ children, style={}, className="" }) {
  return (
    <div className={className} style={{ background: C.surface, borderRadius: 18, padding: 18, border: `1px solid ${C.border}`, boxShadow: "0 1px 4px rgba(0,0,0,0.06)", ...style }}>
      {children}
    </div>
  );
}

function Pill({ children, active, color = C.accent, onClick, style={} }) {
  return (
    <button onClick={onClick} style={{
      padding: "10px 18px", borderRadius: 100, border: `1.5px solid ${active ? color : C.border}`,
      background: active ? color : C.surface, color: active ? "#fff" : C.text2,
      cursor: "pointer", fontWeight: 600, fontSize: "0.95rem", fontFamily: fontSans,
      transition: "all 0.15s", ...style,
    }}>{children}</button>
  );
}

function Input({ value, onChange, placeholder, type="text", inputMode, maxLength, style={} }) {
  return (
    <input
      value={value} onChange={onChange} placeholder={placeholder}
      type={type} inputMode={inputMode} maxLength={maxLength}
      style={{
        width: "100%", padding: "14px 16px", borderRadius: 14,
        border: `1.5px solid ${C.border2}`, background: C.surface2,
        color: C.text, fontSize: "1rem", fontFamily: fontSans,
        outline: "none", transition: "border 0.15s", ...style,
      }}
      onFocus={e => e.target.style.borderColor = C.accent}
      onBlur={e => e.target.style.borderColor = C.border2}
    />
  );
}

function Btn({ children, onClick, variant="primary", disabled=false, style={} }) {
  const styles = {
    primary: { background: C.accent, color: "#fff", border: "none" },
    secondary: { background: C.surface, color: C.text2, border: `1.5px solid ${C.border2}` },
    ghost: { background: "transparent", color: C.text3, border: `1.5px solid ${C.border}` },
    danger: { background: C.redBg, color: C.red, border: `1.5px solid #FECACA` },
    green: { background: C.greenBg, color: C.green, border: `1.5px solid ${C.greenBorder}` },
  };
  return (
    <button onClick={onClick} disabled={disabled} style={{
      padding: "13px 20px", borderRadius: 14, cursor: disabled?"not-allowed":"pointer",
      fontWeight: 700, fontSize: "1rem", fontFamily: fontSans,
      opacity: disabled ? 0.45 : 1, transition: "all 0.15s",
      ...styles[variant], ...style,
    }}>{children}</button>
  );
}

function Tag({ children, color = C.accent, bg = C.accentBg }) {
  return <span style={{ padding: "4px 12px", borderRadius: 100, background: bg, color, fontSize: "0.82rem", fontWeight: 700, display: "inline-block" }}>{children}</span>;
}

function StatBox({ label, value, sub, accent = C.accent }) {
  return (
    <div style={{ background: C.surface, borderRadius: 16, padding: "16px 18px", border: `1px solid ${C.border}`, flex: 1, minWidth: 120 }}>
      <div style={{ color: C.text3, fontSize: "0.78rem", marginBottom: 4, fontWeight: 500 }}>{label}</div>
      <div style={{ color: accent, fontWeight: 800, fontSize: "1.6rem", letterSpacing: "-0.5px" }}>{value}</div>
      {sub && <div style={{ color: C.text3, fontSize: "0.75rem", marginTop: 2 }}>{sub}</div>}
    </div>
  );
}

// ─── PIN Pad ──────────────────────────────────────────────────────────────────
function PinPad({ title, subtitle, onSuccess, checkPin, onCancel }) {
  const [pin, setPin] = useState("");
  const [shake, setShake] = useState(false);
  const [error, setError] = useState(false);
  const handleDigit = (d) => {
    if (pin.length >= 4) return;
    const next = pin + d;
    setPin(next);
    if (next.length === 4) {
      setTimeout(() => {
        if (checkPin(next)) { onSuccess(next); }
        else { setShake(true); setError(true); setTimeout(() => { setShake(false); setError(false); setPin(""); }, 750); }
      }, 120);
    }
  };
  return (
    <div style={{ display: "flex", flexDirection: "column", alignItems: "center", gap: 28, width: "100%" }}>
      <div style={{ textAlign: "center" }}>
        <div style={{ color: C.text, fontWeight: 700, fontSize: "1.15rem", fontFamily: font }}>{title}</div>
        {subtitle && <div style={{ color: C.text2, fontSize: "0.9rem", marginTop: 4 }}>{subtitle}</div>}
      </div>
      {/* dots */}
      <div style={{ display: "flex", gap: 16, animation: shake ? "shake 0.5s" : "none" }}>
        {[0,1,2,3].map(i => (
          <div key={i} style={{
            width: 20, height: 20, borderRadius: "50%",
            background: i < pin.length ? (error ? C.red : C.accent) : "transparent",
            border: `2px solid ${error ? C.red : i < pin.length ? C.accent : C.border2}`,
            transition: "all 0.15s",
          }} />
        ))}
      </div>
      {error && <div style={{ color: C.red, fontSize: "0.88rem", fontWeight: 600 }}>קוד שגוי, נסה שוב</div>}
      {/* numpad */}
      <div style={{ display: "grid", gridTemplateColumns: "repeat(3,1fr)", gap: 12, direction: "ltr" }}>
        {[1,2,3,4,5,6,7,8,9].map(d => (
          <button key={d} onClick={() => handleDigit(String(d))} style={{
            width: 80, height: 80, borderRadius: 22, border: `1.5px solid ${C.border}`,
            background: C.surface, color: C.text, cursor: "pointer", fontWeight: 700,
            fontSize: "1.5rem", fontFamily: fontSans, boxShadow: "0 2px 8px rgba(0,0,0,0.07)",
            transition: "transform 0.1s, background 0.1s", active: { background: C.bg },
          }}
          onTouchStart={e => e.currentTarget.style.background=C.bg}
          onTouchEnd={e => e.currentTarget.style.background=C.surface}
          onMouseDown={e => e.currentTarget.style.transform="scale(0.94)"}
          onMouseUp={e => e.currentTarget.style.transform="scale(1)"}
          >{d}</button>
        ))}
        <button onClick={() => setPin(p=>p.slice(0,-1))} style={{ width:80,height:80,borderRadius:22,border:`1.5px solid ${C.border}`,background:C.surface,color:C.text2,cursor:"pointer",fontWeight:600,fontSize:"1.2rem",fontFamily:fontSans,boxShadow:"0 2px 8px rgba(0,0,0,0.07)" }}>⌫</button>
        <button onClick={() => handleDigit("0")} style={{ width:80,height:80,borderRadius:22,border:`1.5px solid ${C.border}`,background:C.surface,color:C.text,cursor:"pointer",fontWeight:700,fontSize:"1.5rem",fontFamily:fontSans,boxShadow:"0 2px 8px rgba(0,0,0,0.07)" }}>0</button>
        {onCancel
          ? <button onClick={onCancel} style={{ width:80,height:80,borderRadius:22,border:`1.5px solid ${C.border}`,background:"transparent",color:C.text3,cursor:"pointer",fontSize:"0.82rem",fontWeight:600,fontFamily:fontSans }}>ביטול</button>
          : <div />
        }
      </div>
    </div>
  );
}

// ─── Mini Calendar ────────────────────────────────────────────────────────────
function MiniCalendar({ selectedDate, onSelect }) {
  const [viewDate, setViewDate] = useState(new Date(selectedDate));
  const year = viewDate.getFullYear(), month = viewDate.getMonth();
  const firstDay = new Date(year,month,1).getDay();
  const daysInMonth = new Date(year,month+1,0).getDate();
  const cells = [];
  for(let i=0;i<firstDay;i++) cells.push(null);
  for(let d=1;d<=daysInMonth;d++) cells.push(new Date(year,month,d));
  return (
    <div style={{ background:C.surface, border:`1px solid ${C.border}`, borderRadius:18, padding:16, minWidth:270, boxShadow:"0 8px 30px rgba(0,0,0,0.12)" }}>
      <div style={{ display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12 }}>
        <button onClick={()=>setViewDate(new Date(year,month-1,1))} style={{background:"none",border:"none",color:C.accent,cursor:"pointer",fontSize:"1.3rem",padding:"2px 10px",fontFamily:fontSans}}>‹</button>
        <span style={{color:C.text,fontWeight:700,fontFamily:fontSans}}>{viewDate.toLocaleDateString("he-IL",{month:"long",year:"numeric"})}</span>
        <button onClick={()=>setViewDate(new Date(year,month+1,1))} style={{background:"none",border:"none",color:C.accent,cursor:"pointer",fontSize:"1.3rem",padding:"2px 10px",fontFamily:fontSans}}>›</button>
      </div>
      <div style={{display:"grid",gridTemplateColumns:"repeat(7,1fr)",gap:2,textAlign:"center"}}>
        {["א","ב","ג","ד","ה","ו","ש"].map(d=><div key={d} style={{color:C.text3,fontSize:"0.72rem",fontWeight:600,padding:"4px 0",fontFamily:fontSans}}>{d}</div>)}
        {cells.map((d,i)=>{
          if(!d) return <div key={`e${i}`}/>;
          const isSel=d.toDateString()===new Date(selectedDate).toDateString();
          const isTod=isToday(d);
          return <button key={i} onClick={()=>onSelect(d)} style={{
            padding:"7px 2px",borderRadius:9,border:"none",cursor:"pointer",fontFamily:fontSans,
            background:isSel?C.accent:isTod?C.accentBg:"transparent",
            color:isSel?"#fff":isTod?C.accent:C.text,
            fontWeight:(isSel||isTod)?700:400,fontSize:"0.88rem",
          }}>{d.getDate()}</button>;
        })}
      </div>
    </div>
  );
}

// ─── Schedule Table ────────────────────────────────────────────────────────────
function ScheduleTable({ weekDays, employees, schedule, forEmpId = null }) {
  return (
    <div style={{ overflowX:"auto" }}>
      <table style={{ borderCollapse:"collapse", width:"100%", minWidth:340, direction:"rtl" }}>
        <thead>
          <tr>
            <th style={{ padding:"10px 12px", background:C.surface2, border:`1px solid ${C.border}`, color:C.text2, textAlign:"right", fontSize:"0.85rem", minWidth:90, fontFamily:fontSans, fontWeight:600 }}>משמרת</th>
            {weekDays.map(wd=>(
              <th key={wd.dateKey} style={{ padding:"8px 8px", background:isToday(wd.date)?C.accentBg:C.surface2, border:isToday(wd.date)?`1.5px solid ${C.accent}`:  `1px solid ${C.border}`, textAlign:"center", minWidth:78 }}>
                <div style={{color:isToday(wd.date)?C.accent:wd.isShabbat?"#7C3AED":C.text2,fontWeight:700,fontSize:"0.83rem",fontFamily:fontSans}}>{wd.name}</div>
                <div style={{color:isToday(wd.date)?C.accent2:C.text3,fontSize:"0.75rem",fontFamily:fontSans}}>{formatDate(wd.date)}</div>
                {isToday(wd.date)&&<div style={{color:C.accent,fontSize:"0.65rem",fontWeight:800,fontFamily:fontSans}}>היום</div>}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {SHIFTS.map(shift=>(
            <tr key={shift.id}>
              <td style={{padding:"10px 12px",background:C.surface2,border:`1px solid ${C.border}`,whiteSpace:"nowrap"}}>
                <div style={{fontWeight:700,fontSize:"0.9rem",color:C.text,fontFamily:fontSans}}>{shift.icon} {shift.label}</div>
                <div style={{color:C.text3,fontSize:"0.7rem",fontFamily:fontSans}}>{shift.time}</div>
              </td>
              {weekDays.map(wd=>{
                const assigned=schedule[wd.dateKey]?.[shift.id]||[];
                return (
                  <td key={wd.dateKey} style={{padding:"6px 5px",border:`1px solid ${C.border}`,background:isToday(wd.date)?C.accentBg+"44":"transparent",verticalAlign:"top",minWidth:78}}>
                    {assigned.length===0
                      ? <div style={{color:C.border2,textAlign:"center",fontSize:"0.75rem"}}>—</div>
                      : <div style={{display:"flex",flexDirection:"column",gap:3}}>
                          {assigned.map(empId=>{
                            const emp=employees.find(e=>e.id===empId);
                            if(!emp) return null;
                            const isMe=forEmpId===empId;
                            return (
                              <div key={empId} style={{
                                padding:"5px 7px",borderRadius:8,fontSize:"0.8rem",fontWeight:isMe?800:500,
                                background:isMe?C.greenBg:C.surface2,color:isMe?C.green:C.text2,
                                border:`1px solid ${isMe?C.greenBorder:C.border}`,textAlign:"center",
                                fontFamily:fontSans,
                              }}>{isMe?"★ ":""}{emp.name.split(" ")[0]}</div>
                            );
                          })}
                        </div>
                    }
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ─── WhatsApp text builder ─────────────────────────────────────────────────────
function buildWhatsAppText(weekDays, employees, schedule, shiftNotes, businessName) {
  let txt=`🏡 *${businessName||"סידור עבודה"}*\n📅 ${formatDate(weekDays[0].date)} – ${formatDate(weekDays[6].date)}\n${"─".repeat(26)}\n`;
  weekDays.forEach(wd=>{
    const hasAny=SHIFTS.some(s=>(schedule[wd.dateKey]?.[s.id]||[]).length>0);
    if(!hasAny)return;
    txt+=`\n*${wd.name} ${formatDate(wd.date)}*\n`;
    SHIFTS.forEach(shift=>{
      const assigned=schedule[wd.dateKey]?.[shift.id]||[];
      if(!assigned.length)return;
      const names=assigned.map(id=>employees.find(e=>e.id===id)?.name||"").filter(Boolean).join(", ");
      txt+=`${shift.icon} ${shift.label} (${shift.time}): ${names}\n`;
      const note=shiftNotes[`${wd.dateKey}_${shift.id}`];
      if(note)txt+=`   📝 ${note}\n`;
    });
  });
  txt+="\n_נשלח מהפינה_";
  return txt;
}

// ─── Week Nav ─────────────────────────────────────────────────────────────────
function WeekNav({ weekDays, weekOffset, setWeekOffset, calAnchor, setCalAnchor, today, showCal, setShowCal }) {
  return (
    <div style={{marginBottom:18,position:"relative"}}>
      <div style={{display:"flex",alignItems:"center",gap:8}}>
        <button onClick={()=>setWeekOffset(w=>w-1)} style={{width:44,height:44,borderRadius:14,border:`1.5px solid ${C.border}`,background:C.surface,color:C.text,cursor:"pointer",fontSize:"1.2rem",fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center"}}>‹</button>
        <button onClick={()=>{setCalAnchor(today);setWeekOffset(0);}} style={{height:44,padding:"0 14px",borderRadius:14,border:`1.5px solid ${C.border}`,background:C.surface,color:C.text2,cursor:"pointer",fontWeight:600,fontSize:"0.85rem",fontFamily:fontSans}}>היום</button>
        <button onClick={()=>setWeekOffset(w=>w+1)} style={{width:44,height:44,borderRadius:14,border:`1.5px solid ${C.border}`,background:C.surface,color:C.text,cursor:"pointer",fontSize:"1.2rem",fontWeight:700,display:"flex",alignItems:"center",justifyContent:"center"}}>›</button>
        <button onClick={()=>setShowCal(v=>!v)} style={{flex:1,height:44,padding:"0 14px",borderRadius:14,border:`1.5px solid ${showCal?C.accent:C.border}`,background:showCal?C.accentBg:C.surface,color:showCal?C.accent:C.text2,cursor:"pointer",fontWeight:600,fontSize:"0.85rem",fontFamily:fontSans,textAlign:"center"}}>
          📅 {formatDate(weekDays[0].date)} – {formatDate(weekDays[6].date)}
        </button>
      </div>
      <div style={{color:C.text3,fontSize:"0.78rem",marginTop:6,fontFamily:fontSans}}>{weekDays[0].date.toLocaleDateString("he-IL",{month:"long",year:"numeric"})}</div>
      {showCal&&(
        <div style={{position:"absolute",top:"calc(100% + 6px)",right:0,zIndex:200}}>
          <MiniCalendar selectedDate={weekDays[0].date} onSelect={d=>{setCalAnchor(d);setWeekOffset(0);setShowCal(false);}}/>
        </div>
      )}
    </div>
  );
}

// ─── Schedule Builder ──────────────────────────────────────────────────────────
function ScheduleBuilder({ weekDays, employees, availability, schedule, setSchedule, shiftNotes, setShiftNotes, onPublish, businessName, setBusinessName, publishedSchedule }) {
  const [copied,setCopied]=useState(false);
  const isPublished=JSON.stringify(schedule)===JSON.stringify(publishedSchedule);

  const toggleAssign=(dateKey,shiftId,empId)=>{
    setSchedule(prev=>{
      const curr=prev[dateKey]?.[shiftId]||[];
      const next=curr.includes(empId)?curr.filter(id=>id!==empId):[...curr,empId];
      return{...prev,[dateKey]:{...(prev[dateKey]||{}),[shiftId]:next}};
    });
  };
  const autoFill=()=>{
    const s={};
    weekDays.forEach(wd=>{s[wd.dateKey]={};SHIFTS.forEach(shift=>{s[wd.dateKey][shift.id]=employees.filter(e=>availability[e.id]?.[wd.dateKey]?.[shift.id]==="green").map(e=>e.id);});});
    setSchedule(s);
  };
  const copyWA=()=>{
    const text=buildWhatsAppText(weekDays,employees,schedule,shiftNotes,businessName);
    navigator.clipboard.writeText(text).then(()=>{setCopied(true);setTimeout(()=>setCopied(false),2500);});
  };

  return (
    <div className="fade-in">
      {/* Business name */}
      <div style={{marginBottom:16}}>
        <label style={{color:C.text2,fontSize:"0.85rem",fontWeight:600,display:"block",marginBottom:6,fontFamily:fontSans}}>שם העסק</label>
        <Input value={businessName} onChange={e=>setBusinessName(e.target.value)} placeholder="לדוגמה: הפינה"/>
      </div>
      {/* Actions */}
      <div style={{display:"flex",gap:10,marginBottom:20,flexWrap:"wrap"}}>
        <Btn onClick={autoFill} variant="secondary">⚡ מלא אוטומטי</Btn>
        <Btn onClick={onPublish} variant={isPublished?"green":"primary"}>
          {isPublished?"✅ פורסם!":"📢 פרסם לעובדים"}
        </Btn>
        <button onClick={copyWA} style={{
          padding:"13px 18px",borderRadius:14,border:`1.5px solid ${copied?"#25d366":"#D1FAE5"}`,
          background:copied?"#DCFCE7":"#F0FDF4",color:"#16A34A",cursor:"pointer",fontWeight:700,fontSize:"1rem",fontFamily:fontSans,
        }}>{copied?"✓ הועתק!":"📱 העתק לוואטסאפ"}</button>
      </div>

      {weekDays.map(wd=>(
        <Card key={wd.dateKey} style={{marginBottom:14,border:isToday(wd.date)?`1.5px solid ${C.accent}`:undefined}}>
          <div style={{fontWeight:700,fontSize:"1rem",color:isToday(wd.date)?C.accent:wd.isShabbat?"#7C3AED":C.text,marginBottom:12,fontFamily:font,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <span>{wd.name} · {formatDate(wd.date)} <span style={{color:C.text3,fontSize:"0.72rem",fontFamily:fontSans,fontWeight:400}}>{getHebrewDay(wd.date)}</span></span>
            {isToday(wd.date)&&<Tag color={C.accent} bg={C.accentBg}>היום</Tag>}
          </div>
          {SHIFTS.map(shift=>{
            const assigned=schedule[wd.dateKey]?.[shift.id]||[];
            const note=shiftNotes[`${wd.dateKey}_${shift.id}`]||"";
            return(
              <div key={shift.id} style={{marginBottom:14,padding:"14px",borderRadius:14,background:C.surface2,border:`1px solid ${C.border}`}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:10}}>
                  <span style={{fontWeight:700,fontSize:"0.95rem",color:C.text,fontFamily:fontSans}}>{shift.icon} {shift.label} <span style={{color:C.text3,fontWeight:400,fontSize:"0.8rem"}}>{shift.time}</span></span>
                  {assigned.length>0&&<Tag color={C.green} bg={C.greenBg}>{assigned.length} עובדים</Tag>}
                </div>
                <div style={{display:"flex",flexWrap:"wrap",gap:8,marginBottom:10}}>
                  {employees.map(emp=>{
                    const isAssigned=assigned.includes(emp.id);
                    const avail=availability[emp.id]?.[wd.dateKey]?.[shift.id]||"none";
                    const sc=STATUS_CONFIG[avail];
                    return(
                      <button key={emp.id} onClick={()=>toggleAssign(wd.dateKey,shift.id,emp.id)} style={{
                        padding:"10px 16px",borderRadius:100,
                        border:`1.5px solid ${isAssigned?C.green:avail==="red"?"#FECACA":C.border}`,
                        background:isAssigned?C.greenBg:avail==="red"?C.redBg:C.surface,
                        color:isAssigned?C.green:avail==="red"?C.red:avail==="orange"?"#D97706":C.text2,
                        cursor:"pointer",fontWeight:600,fontSize:"0.9rem",fontFamily:fontSans,
                        transition:"all 0.12s",
                      }}>
                        {isAssigned?"✓ ":sc.icon+" "}{emp.name.split(" ")[0]}
                      </button>
                    );
                  })}
                </div>
                <input value={note} onChange={e=>setShiftNotes(prev=>({...prev,[`${wd.dateKey}_${shift.id}`]:e.target.value}))}
                  placeholder="📝 הערה למשמרת..."
                  style={{width:"100%",padding:"10px 14px",borderRadius:12,border:`1px solid ${C.border}`,background:C.surface,color:C.text,fontSize:"0.88rem",fontFamily:fontSans,outline:"none",boxSizing:"border-box"}}
                  onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border}
                />
              </div>
            );
          })}
        </Card>
      ))}

      <h3 style={{color:C.text2,marginBottom:12,fontFamily:fontSans,fontWeight:600,fontSize:"0.95rem"}}>👁️ תצוגה מקדימה</h3>
      <Card><ScheduleTable weekDays={weekDays} employees={employees} schedule={schedule}/></Card>
    </div>
  );
}

// ─── Login Screen ──────────────────────────────────────────────────────────────
// ─── Save Status Indicator ─────────────────────────────────────────────────────
function SaveBadge({ status }) {
  if (status === "idle") return null;
  const cfg = {
    saving:       { text: "שומר לענן...", color: C.text3,   bg: C.surface2, dot: "#94A3B8" },
    saved:        { text: "☁️ נשמר",      color: C.green,   bg: C.greenBg,  dot: C.green  },
    error:        { text: "⚠️ שגיאת שמירה", color: C.red,  bg: C.redBg,    dot: C.red    },
    unconfigured: { text: "🔧 Firebase לא מוגדר", color: "#D97706", bg: "#FFFBEB", dot: "#F59E0B" },
  }[status] || null;
  if (!cfg) return null;
  return (
    <div style={{ display:"flex", alignItems:"center", gap:6, padding:"5px 12px", borderRadius:100, background:cfg.bg, border:`1px solid ${cfg.dot}40` }}>
      <div style={{ width:7, height:7, borderRadius:"50%", background:cfg.dot, flexShrink:0 }} />
      <span style={{ fontSize:"0.78rem", fontWeight:600, color:cfg.color, fontFamily:fontSans, whiteSpace:"nowrap" }}>{cfg.text}</span>
    </div>
  );
}

function LoginScreen({ today, employees, onManagerLogin, onEmployeeLogin, saveStatus }) {
  const [mode,setMode]=useState("main");
  const [selectedEmp,setSelectedEmp]=useState(null);

  return (
    <div style={{minHeight:"100vh",background:C.bg,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"28px 20px",fontFamily:fontSans,direction:"rtl"}}>
      <GlobalStyles/>

      {/* Logo block — much bigger */}
      <div className="slide-up" style={{textAlign:"center",marginBottom:44}}>
        <div style={{fontSize:"5rem",marginBottom:14,lineHeight:1,filter:"drop-shadow(0 4px 12px rgba(232,99,26,0.2))"}}>🏡</div>
        <h1 style={{margin:0,fontSize:"3.8rem",fontWeight:900,color:C.text,fontFamily:font,letterSpacing:"-2px",lineHeight:1}}>הפינה</h1>
        <p style={{color:C.text3,margin:"12px 0 0",fontSize:"1.05rem",fontFamily:fontSans,letterSpacing:"0.2px"}}>
          {today.toLocaleDateString("he-IL",{weekday:"long",day:"numeric",month:"long",year:"numeric"})}
        </p>
        {saveStatus !== "idle" && (
          <div style={{display:"flex",justifyContent:"center",marginTop:10}}>
            <SaveBadge status={saveStatus}/>
          </div>
        )}
      </div>

      <div style={{width:"100%",maxWidth:400}} className="slide-up">
        {mode==="main"&&(
          <div style={{display:"flex",flexDirection:"column",gap:16}}>
            {/* Manager button — big and prominent */}
            <button onClick={()=>setMode("manager_pin")} style={{
              width:"100%",padding:"22px",borderRadius:20,border:"none",
              background:C.accent,color:"#fff",cursor:"pointer",fontWeight:900,
              fontSize:"1.25rem",fontFamily:fontSans,
              boxShadow:`0 6px 28px ${C.accent}50`,transition:"transform 0.1s",
              letterSpacing:"0.2px",
            }}
            onMouseDown={e=>e.currentTarget.style.transform="scale(0.97)"}
            onMouseUp={e=>e.currentTarget.style.transform="scale(1)"}
            onTouchStart={e=>e.currentTarget.style.transform="scale(0.97)"}
            onTouchEnd={e=>e.currentTarget.style.transform="scale(1)"}
            >🔐 כניסת מנהל</button>

            {/* Divider */}
            <div style={{display:"flex",alignItems:"center",gap:12,color:C.text3,fontSize:"0.95rem"}}>
              <div style={{flex:1,height:1,background:C.border}}/>
              <span style={{fontFamily:fontSans}}>כניסת עובד</span>
              <div style={{flex:1,height:1,background:C.border}}/>
            </div>

            {/* Employee grid — bigger buttons */}
            <Card style={{padding:18}}>
              <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:12}}>
                {employees.map(emp=>(
                  <button key={emp.id} onClick={()=>{setSelectedEmp(emp);setMode("employee_pin");}} style={{
                    padding:"20px 12px",borderRadius:16,border:`1.5px solid ${C.border}`,background:C.surface2,
                    color:C.text,cursor:"pointer",fontWeight:700,fontSize:"1.05rem",fontFamily:fontSans,
                    transition:"all 0.12s",lineHeight:1.3,
                  }}
                  onTouchStart={e=>e.currentTarget.style.background=C.bg}
                  onTouchEnd={e=>e.currentTarget.style.background=C.surface2}
                  onMouseDown={e=>e.currentTarget.style.transform="scale(0.96)"}
                  onMouseUp={e=>e.currentTarget.style.transform="scale(1)"}
                  >
                    <div style={{fontSize:"1.5rem",marginBottom:6}}>👤</div>
                    {emp.name}
                  </button>
                ))}
              </div>
            </Card>
          </div>
        )}

        {mode==="manager_pin"&&(
          <Card className="slide-up" style={{padding:32}}>
            <PinPad title="🔐 סיסמת מנהל" checkPin={p=>p===MANAGER_PIN} onSuccess={onManagerLogin} onCancel={()=>setMode("main")}/>
          </Card>
        )}
        {mode==="employee_pin"&&selectedEmp&&(
          <Card className="slide-up" style={{padding:32}}>
            <PinPad title={`👤 ${selectedEmp.name}`} subtitle="הכנס את הקוד האישי שלך" checkPin={p=>p===selectedEmp.pin} onSuccess={()=>onEmployeeLogin(selectedEmp.id)} onCancel={()=>{setMode("main");setSelectedEmp(null);}}/>
          </Card>
        )}
      </div>
    </div>
  );
}

// ─── Tab Bar (iOS style bottom tabs) ─────────────────────────────────────────
function TabBar({ tabs, active, onSelect }) {
  return (
    <div style={{
      position:"fixed",bottom:0,left:0,right:0,zIndex:100,
      background:C.surface,borderTop:`1px solid ${C.border}`,
      display:"flex",
      paddingBottom:"env(safe-area-inset-bottom,0px)",
    }}>
      {tabs.map(t=>(
        <button key={t.id} onClick={()=>onSelect(t.id)} style={{
          flex:1,padding:"10px 4px 10px",border:"none",background:"transparent",
          cursor:"pointer",display:"flex",flexDirection:"column",alignItems:"center",gap:3,
          color:active===t.id?C.accent:C.text3,transition:"color 0.15s",
        }}>
          <span style={{fontSize:"1.4rem",lineHeight:1}}>{t.icon}</span>
          <span style={{fontSize:"0.65rem",fontWeight:600,fontFamily:fontSans,letterSpacing:"0.2px"}}>{t.label}</span>
          {active===t.id&&<div style={{width:20,height:2.5,borderRadius:2,background:C.accent,marginTop:1}}/>}
        </button>
      ))}
    </div>
  );
}

// ─── Employee View ─────────────────────────────────────────────────────────────
function EmployeeView({ emp, today, weekDays, weekOffset, setWeekOffset, calAnchor, setCalAnchor, availability, cycleStatus, hours, setHours, totalHoursWeek, totalSalaryWeek, publishedSchedule, employees, saveStatus, onLogout }) {
  const [tab,setTab]=useState("seder");
  const [showCal,setShowCal]=useState(false);
  const hasSchedule=weekDays.some(wd=>SHIFTS.some(s=>(publishedSchedule[wd.dateKey]?.[s.id]||[]).includes(emp.id)));
  const myShifts=useMemo(()=>{const l=[];weekDays.forEach(wd=>{SHIFTS.forEach(shift=>{if((publishedSchedule[wd.dateKey]?.[shift.id]||[]).includes(emp.id)){l.push({day:wd.name,date:wd.date,shift});}});});return l;},[publishedSchedule,weekDays,emp.id]);

  const TABS=[{id:"seder",icon:"📋",label:"הסידור"},{id:"availability",icon:"📅",label:"זמינות"},{id:"hours",icon:"⏱️",label:"שעות"}];

  return (
    <div style={{minHeight:"100vh",background:C.bg,fontFamily:fontSans,direction:"rtl"}}>
      <GlobalStyles/>
      {showCal&&<div onClick={()=>setShowCal(false)} style={{position:"fixed",inset:0,zIndex:150}}/>}

      {/* Header */}
      <div style={{background:C.surface,borderBottom:`1px solid ${C.border}`,padding:"14px 18px 14px",paddingTop:"calc(14px + env(safe-area-inset-top,0px))",position:"sticky",top:0,zIndex:60}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div>
            <div style={{fontWeight:800,fontSize:"1.05rem",color:C.text,fontFamily:font}}>שלום, {emp.name} 👋</div>
            <div style={{color:C.text3,fontSize:"0.78rem",marginTop:2}}>{today.toLocaleDateString("he-IL",{weekday:"long",day:"numeric",month:"long"})}</div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:8}}>
            <SaveBadge status={saveStatus}/>
            <button onClick={onLogout} style={{padding:"9px 16px",borderRadius:12,border:`1.5px solid ${C.border}`,background:"transparent",color:C.text2,cursor:"pointer",fontWeight:600,fontFamily:fontSans}}>יציאה</button>
          </div>
        </div>
      </div>

      <div style={{padding:"18px 16px",paddingBottom:90}}>
        {/* Week nav */}
        <WeekNav weekDays={weekDays} weekOffset={weekOffset} setWeekOffset={setWeekOffset} calAnchor={calAnchor} setCalAnchor={setCalAnchor} today={today} showCal={showCal} setShowCal={setShowCal}/>

        {/* SEDER */}
        {tab==="seder"&&(
          <div className="fade-in">
            {hasSchedule?(
              <>
                <div style={{background:C.greenBg,border:`1px solid ${C.greenBorder}`,borderRadius:16,padding:"14px 16px",marginBottom:16,display:"flex",gap:10,alignItems:"center"}}>
                  <span style={{fontSize:"1.5rem"}}>✅</span>
                  <div><div style={{fontWeight:700,color:C.green,fontFamily:fontSans}}>הסידור שלך פורסם!</div><div style={{color:"#6B7280",fontSize:"0.82rem"}}>המשמרות שלך מסומנות בירוק</div></div>
                </div>
                <Card style={{marginBottom:14}}>
                  <h3 style={{margin:"0 0 12px",color:C.green,fontSize:"0.95rem",fontFamily:fontSans,fontWeight:700}}>★ המשמרות שלי</h3>
                  {myShifts.length===0
                    ?<div style={{color:C.text3,fontSize:"0.9rem"}}>לא שובצת למשמרות בשבוע זה</div>
                    :myShifts.map((m,i)=>(
                      <div key={i} style={{padding:"12px 14px",borderRadius:12,background:C.greenBg,border:`1px solid ${C.greenBorder}`,marginBottom:6,display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                        <span style={{fontWeight:700,color:C.green,fontFamily:fontSans}}>{m.shift.icon} {m.shift.label}</span>
                        <span style={{color:C.text2,fontSize:"0.85rem",fontFamily:fontSans}}>{m.day} {formatDate(m.date)}</span>
                      </div>
                    ))
                  }
                </Card>
                <Card><h3 style={{margin:"0 0 12px",color:C.text2,fontSize:"0.9rem",fontFamily:fontSans,fontWeight:600}}>📋 סידור כל הצוות</h3><ScheduleTable weekDays={weekDays} employees={employees} schedule={publishedSchedule} forEmpId={emp.id}/></Card>
              </>
            ):(
              <Card>
                <div style={{textAlign:"center",padding:"32px 0"}}>
                  <div style={{fontSize:"2.8rem",marginBottom:12}}>⏳</div>
                  <div style={{fontWeight:700,color:C.text,fontSize:"1rem",fontFamily:fontSans}}>הסידור טרם פורסם</div>
                  <div style={{color:C.text3,fontSize:"0.85rem",marginTop:6}}>המנהל יפרסם את הסידור בקרוב</div>
                </div>
              </Card>
            )}
          </div>
        )}

        {/* AVAILABILITY */}
        {tab==="availability"&&(
          <div className="fade-in">
            <div style={{display:"flex",gap:10,marginBottom:16,flexWrap:"wrap"}}>
              {Object.entries(STATUS_CONFIG).filter(([k])=>k!=="none").map(([k,v])=>(
                <div key={k} style={{display:"flex",alignItems:"center",gap:5}}>
                  <div style={{width:13,height:13,borderRadius:4,background:v.bg,border:`1.5px solid ${v.border}`}}/>
                  <span style={{color:v.color,fontSize:"0.85rem",fontWeight:600}}>{v.label}</span>
                </div>
              ))}
            </div>
            {weekDays.map(wd=>(
              <Card key={wd.dateKey} style={{marginBottom:12,border:isToday(wd.date)?`1.5px solid ${C.accent}`:undefined}}>
                <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
                  <div>
                    <span style={{fontWeight:700,fontSize:"1.05rem",color:isToday(wd.date)?C.accent:wd.isShabbat?"#7C3AED":C.text,fontFamily:font}}>{wd.name} </span>
                    <span style={{color:C.text3,fontSize:"0.88rem",fontFamily:fontSans}}>{formatDate(wd.date)}</span>
                  </div>
                  {isToday(wd.date)&&<Tag color={C.accent} bg={C.accentBg}>היום</Tag>}
                </div>
                <div style={{display:"flex",flexDirection:"column",gap:10}}>
                  {SHIFTS.map(shift=>{
                    const status=availability[emp.id]?.[wd.dateKey]?.[shift.id]||"none";
                    const sc=STATUS_CONFIG[status];
                    return(
                      <button key={shift.id} onClick={()=>cycleStatus(emp.id,wd.dateKey,shift.id)} style={{
                        padding:"16px 18px",borderRadius:14,width:"100%",
                        background:sc.bg,border:`1.5px solid ${sc.border}`,color:sc.color,
                        cursor:"pointer",fontWeight:700,fontSize:"1rem",fontFamily:fontSans,
                        display:"flex",justifyContent:"space-between",alignItems:"center",
                        transition:"all 0.12s",
                      }}>
                        <span>{shift.icon} {shift.label} <span style={{color:"#9CA3AF",fontSize:"0.8rem",fontWeight:400}}>{shift.time}</span></span>
                        <span style={{fontSize:"1.05rem"}}>{sc.icon} {status==="none"?"לחץ":sc.label}</span>
                      </button>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>
        )}

        {/* HOURS */}
        {tab==="hours"&&(
          <div className="fade-in">
            <div style={{display:"flex",gap:10,marginBottom:18}}>
              <StatBox label="שעות השבוע" value={(totalHoursWeek[emp.id]||0).toFixed(1)} sub="שעות" accent={C.blue}/>
              <StatBox label="שכר משוער" value={`₪${(totalSalaryWeek[emp.id]||0).toFixed(0)}`} sub={`${emp.hourlyRate}₪/שעה`} accent={C.green}/>
            </div>
            {weekDays.map(wd=>(
              <Card key={wd.dateKey} style={{marginBottom:10,border:isToday(wd.date)?`1.5px solid ${C.accent}`:undefined}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:10}}>
                  <span style={{fontWeight:700,fontSize:"1rem",color:isToday(wd.date)?C.accent:C.text,fontFamily:fontSans}}>{wd.name} <span style={{color:C.text3,fontWeight:400,fontSize:"0.85rem"}}>{formatDate(wd.date)}</span></span>
                  {isToday(wd.date)&&<Tag color={C.accent} bg={C.accentBg}>היום</Tag>}
                </div>
                <div style={{display:"flex",alignItems:"center",gap:12}}>
                  <input type="number" inputMode="decimal" min="0" max="24" step="0.5"
                    value={hours[emp.id]?.[wd.dateKey]||""}
                    onChange={e=>setHours(prev=>({...prev,[emp.id]:{...prev[emp.id],[wd.dateKey]:e.target.value}}))}
                    placeholder="0"
                    style={{width:90,padding:"14px",borderRadius:14,background:isToday(wd.date)?C.accentBg:C.surface2,border:`1.5px solid ${isToday(wd.date)?C.accent:C.border2}`,color:C.text,fontSize:"1.3rem",fontWeight:800,outline:"none",textAlign:"center",fontFamily:fontSans}}
                  />
                  <span style={{color:C.text3}}>שעות</span>
                  {hours[emp.id]?.[wd.dateKey]>0&&<span style={{color:C.green,fontWeight:700,marginRight:"auto",fontFamily:fontSans}}>₪{((parseFloat(hours[emp.id][wd.dateKey])||0)*emp.hourlyRate).toFixed(0)}</span>}
                </div>
              </Card>
            ))}
            <div style={{background:`linear-gradient(135deg,${C.accentBg},#FEF9F5)`,border:`1px solid ${C.accentBorder}`,borderRadius:18,padding:"18px 20px",display:"flex",justifyContent:"space-between",alignItems:"center"}}>
              <span style={{fontWeight:700,color:C.text2,fontFamily:fontSans}}>סה״כ שבועי</span>
              <div style={{textAlign:"left"}}>
                <div style={{color:C.blue,fontWeight:900,fontSize:"1.3rem",fontFamily:fontSans}}>{(totalHoursWeek[emp.id]||0).toFixed(1)} שעות</div>
                <div style={{color:C.green,fontWeight:700,fontFamily:fontSans}}>₪{(totalSalaryWeek[emp.id]||0).toFixed(0)}</div>
              </div>
            </div>
          </div>
        )}
      </div>

      <TabBar tabs={TABS} active={tab} onSelect={setTab}/>
    </div>
  );
}

// ─── Manager View ──────────────────────────────────────────────────────────────
function ManagerView({ today, employees, setEmployees, weekDays, weekOffset, setWeekOffset, calAnchor, setCalAnchor, availability, cycleStatus, hours, setHours, totalHoursWeek, totalSalaryWeek, grandHours, grandSalary, shortageAlerts, minStaff, setMinStaff, schedule, setSchedule, shiftNotes, setShiftNotes, publishedSchedule, setPublishedSchedule, businessName, setBusinessName, saveStatus, onLogout }) {
  const [tab,setTab]=useState("seder");
  const [selectedEmpId,setSelectedEmpId]=useState(employees[0]?.id);
  const [showCal,setShowCal]=useState(false);
  const [editingEmp,setEditingEmp]=useState(null);
  const [showAddModal,setShowAddModal]=useState(false);
  const [newEmp,setNewEmp]=useState({name:"",hourlyRate:30,pin:""});

  const activeEmp=employees.find(e=>e.id===selectedEmpId)||employees[0];

  const addEmployee=()=>{
    if(!newEmp.name.trim()||newEmp.pin.length!==4)return;
    setEmployees(prev=>[...prev,{id:Date.now(),name:newEmp.name.trim(),hourlyRate:parseFloat(newEmp.hourlyRate)||30,pin:newEmp.pin}]);
    setNewEmp({name:"",hourlyRate:30,pin:""});setShowAddModal(false);
  };
  const removeEmployee=(id)=>{setEmployees(prev=>prev.filter(e=>e.id!==id));if(selectedEmpId===id)setSelectedEmpId(employees[0]?.id);};
  const saveEmp=()=>{setEmployees(prev=>prev.map(e=>e.id===editingEmp.id?editingEmp:e));setEditingEmp(null);};

  const TABS=[{id:"seder",icon:"📋",label:"סידור"},{id:"shifts",icon:"📅",label:"זמינות"},{id:"hours",icon:"⏱️",label:"שעות"},{id:"employees",icon:"👥",label:"עובדים"},{id:"insights",icon:"🧠",label:"תובנות"},{id:"summary",icon:"📊",label:"סיכום"}];

  return (
    <div style={{minHeight:"100vh",background:C.bg,fontFamily:fontSans,direction:"rtl"}}>
      <GlobalStyles/>
      {showCal&&<div onClick={()=>setShowCal(false)} style={{position:"fixed",inset:0,zIndex:150}}/>}

      {/* Header */}
      <div style={{background:C.surface,borderBottom:`1px solid ${C.border}`,padding:"14px 18px",paddingTop:"calc(14px + env(safe-area-inset-top,0px))",position:"sticky",top:0,zIndex:60}}>
        <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <span style={{fontSize:"1.5rem"}}>🏡</span>
            <div>
              <div style={{fontWeight:800,fontSize:"1.2rem",color:C.text,fontFamily:font,lineHeight:1.1}}>הפינה</div>
              <div style={{color:C.text3,fontSize:"0.7rem",marginTop:1}}>{today.toLocaleDateString("he-IL",{day:"numeric",month:"long"})} · {getHebrewDate(today)}</div>
            </div>
          </div>
          <div style={{display:"flex",alignItems:"center",gap:10}}>
            <SaveBadge status={saveStatus}/>
            <button onClick={onLogout} style={{padding:"9px 14px",borderRadius:12,border:`1.5px solid ${C.border}`,background:"transparent",color:C.text2,cursor:"pointer",fontWeight:600,fontFamily:fontSans,fontSize:"0.9rem"}}>יציאה</button>
          </div>
        </div>
        {shortageAlerts.length>0&&(
          <div style={{marginTop:10,padding:"8px 12px",borderRadius:10,background:C.redBg,border:`1px solid #FECACA`,display:"flex",gap:6,alignItems:"center",flexWrap:"wrap"}}>
            <span style={{color:C.red,fontWeight:700,fontSize:"0.82rem"}}>⚠️</span>
            {shortageAlerts.slice(0,3).map((a,i)=><Tag key={i} color={C.red} bg={C.redBg}>{a.day} · {a.shift}</Tag>)}
          </div>
        )}
      </div>

      <div style={{padding:"18px 16px",paddingBottom:90}}>
        {/* Week nav */}
        {tab!=="employees"&&(
          <WeekNav weekDays={weekDays} weekOffset={weekOffset} setWeekOffset={setWeekOffset} calAnchor={calAnchor} setCalAnchor={setCalAnchor} today={today} showCal={showCal} setShowCal={setShowCal}/>
        )}

        {/* SEDER */}
        {tab==="seder"&&<ScheduleBuilder weekDays={weekDays} employees={employees} availability={availability} schedule={schedule} setSchedule={setSchedule} shiftNotes={shiftNotes} setShiftNotes={setShiftNotes} onPublish={()=>setPublishedSchedule({...schedule})} businessName={businessName} setBusinessName={setBusinessName} publishedSchedule={publishedSchedule}/>}

        {/* SHIFTS */}
        {tab==="shifts"&&(
          <div className="fade-in">
            <div style={{display:"flex",gap:8,marginBottom:16,flexWrap:"wrap"}}>
              {employees.map(emp=><Pill key={emp.id} active={selectedEmpId===emp.id} onClick={()=>setSelectedEmpId(emp.id)}>{emp.name}</Pill>)}
            </div>
            {activeEmp&&weekDays.map(wd=>(
              <Card key={wd.dateKey} style={{marginBottom:10,border:isToday(wd.date)?`1.5px solid ${C.accent}`:undefined}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:10}}>
                  <span style={{fontWeight:700,fontSize:"1rem",color:isToday(wd.date)?C.accent:wd.isShabbat?"#7C3AED":C.text,fontFamily:font}}>{wd.name} <span style={{color:C.text3,fontWeight:400,fontSize:"0.85rem",fontFamily:fontSans}}>{formatDate(wd.date)}</span></span>
                  {isToday(wd.date)&&<Tag color={C.accent} bg={C.accentBg}>היום</Tag>}
                </div>
                {SHIFTS.map(shift=>{
                  const status=availability[activeEmp.id]?.[wd.dateKey]?.[shift.id]||"none";
                  const sc=STATUS_CONFIG[status];
                  return <button key={shift.id} onClick={()=>cycleStatus(activeEmp.id,wd.dateKey,shift.id)} style={{padding:"14px 16px",borderRadius:12,width:"100%",background:sc.bg,border:`1.5px solid ${sc.border}`,color:sc.color,cursor:"pointer",fontWeight:700,fontSize:"0.95rem",fontFamily:fontSans,display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:8,transition:"all 0.12s"}}>
                    <span>{shift.icon} {shift.label} <span style={{color:"#9CA3AF",fontSize:"0.8rem",fontWeight:400}}>{shift.time}</span></span>
                    <span>{sc.icon} {status==="none"?"—":sc.label}</span>
                  </button>;
                })}
              </Card>
            ))}
          </div>
        )}

        {/* HOURS */}
        {tab==="hours"&&(
          <div className="fade-in">
            <div style={{display:"flex",gap:8,marginBottom:16,flexWrap:"wrap"}}>
              {employees.map(emp=><Pill key={emp.id} active={selectedEmpId===emp.id} onClick={()=>setSelectedEmpId(emp.id)}>{emp.name}</Pill>)}
            </div>
            {activeEmp&&weekDays.map(wd=>(
              <Card key={wd.dateKey} style={{marginBottom:10,border:isToday(wd.date)?`1.5px solid ${C.accent}`:undefined}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:10}}>
                  <span style={{fontWeight:700,fontSize:"1rem",color:isToday(wd.date)?C.accent:C.text,fontFamily:fontSans}}>{wd.name} <span style={{color:C.text3,fontWeight:400,fontSize:"0.85rem"}}>{formatDate(wd.date)}</span></span>
                  {isToday(wd.date)&&<Tag color={C.accent} bg={C.accentBg}>היום</Tag>}
                </div>
                <div style={{display:"flex",alignItems:"center",gap:12}}>
                  <input type="number" inputMode="decimal" min="0" max="24" step="0.5"
                    value={hours[activeEmp.id]?.[wd.dateKey]||""} onChange={e=>setHours(prev=>({...prev,[activeEmp.id]:{...prev[activeEmp.id],[wd.dateKey]:e.target.value}}))} placeholder="0"
                    style={{width:88,padding:"13px",borderRadius:12,background:C.surface2,border:`1.5px solid ${C.border2}`,color:C.text,fontSize:"1.2rem",fontWeight:800,outline:"none",textAlign:"center",fontFamily:fontSans}}
                    onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border2}
                  />
                  <span style={{color:C.text3,fontFamily:fontSans}}>שעות</span>
                  {hours[activeEmp.id]?.[wd.dateKey]>0&&<span style={{color:C.green,fontWeight:700,marginRight:"auto",fontFamily:fontSans}}>₪{((parseFloat(hours[activeEmp.id][wd.dateKey])||0)*activeEmp.hourlyRate).toFixed(0)}</span>}
                </div>
              </Card>
            ))}
            <Card style={{marginTop:4}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span style={{fontWeight:700,color:C.text2,fontFamily:fontSans}}>סה״כ — {activeEmp?.name}</span>
                <div style={{textAlign:"left"}}>
                  <div style={{color:C.blue,fontWeight:900,fontSize:"1.2rem",fontFamily:fontSans}}>{(totalHoursWeek[activeEmp?.id]||0).toFixed(1)} ש׳</div>
                  <div style={{color:C.green,fontWeight:700,fontFamily:fontSans}}>₪{(totalSalaryWeek[activeEmp?.id]||0).toFixed(0)}</div>
                </div>
              </div>
            </Card>
          </div>
        )}

        {/* EMPLOYEES */}
        {tab==="employees"&&(
          <div className="fade-in">
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:18}}>
              <h2 style={{margin:0,color:C.text,fontSize:"1.2rem",fontFamily:font,fontWeight:700}}>👥 עובדים</h2>
              <Btn onClick={()=>setShowAddModal(true)} variant="primary" style={{padding:"11px 18px"}}>+ הוסף</Btn>
            </div>

            {showAddModal&&(
              <Card style={{marginBottom:16,border:`1.5px solid ${C.accent}`}} className="slide-up">
                <h3 style={{margin:"0 0 16px",color:C.accent,fontFamily:fontSans,fontWeight:700,fontSize:"1rem"}}>הוסף עובד חדש</h3>
                <div style={{display:"flex",flexDirection:"column",gap:12}}>
                  <div><label style={{color:C.text2,fontSize:"0.85rem",fontWeight:600,display:"block",marginBottom:6}}>שם מלא</label><Input value={newEmp.name} onChange={e=>setNewEmp(p=>({...p,name:e.target.value}))} placeholder="שם העובד"/></div>
                  <div><label style={{color:C.text2,fontSize:"0.85rem",fontWeight:600,display:"block",marginBottom:6}}>שכר לשעה (₪)</label><Input type="number" value={newEmp.hourlyRate} onChange={e=>setNewEmp(p=>({...p,hourlyRate:e.target.value}))} style={{maxWidth:130}}/></div>
                  <div><label style={{color:C.text2,fontSize:"0.85rem",fontWeight:600,display:"block",marginBottom:6}}>קוד אישי (4 ספרות)</label><Input type="password" inputMode="numeric" maxLength={4} value={newEmp.pin} onChange={e=>setNewEmp(p=>({...p,pin:e.target.value.replace(/\D/g,"").slice(0,4)}))} placeholder="••••" style={{maxWidth:130,textAlign:"center",fontSize:"1.3rem",letterSpacing:8}}/></div>
                  <div style={{display:"flex",gap:10}}>
                    <Btn onClick={addEmployee} disabled={!newEmp.name.trim()||newEmp.pin.length!==4}>הוסף</Btn>
                    <Btn onClick={()=>setShowAddModal(false)} variant="secondary">ביטול</Btn>
                  </div>
                </div>
              </Card>
            )}

            {employees.map(emp=>(
              <Card key={emp.id} style={{marginBottom:12}}>
                {editingEmp?.id===emp.id?(
                  <div style={{display:"flex",flexDirection:"column",gap:12}} className="slide-up">
                    <div style={{fontWeight:700,color:C.accent,marginBottom:4,fontFamily:fontSans,fontSize:"0.9rem"}}>✏️ עריכת {emp.name}</div>
                    <div><label style={{color:C.text2,fontSize:"0.83rem",fontWeight:600,display:"block",marginBottom:5}}>שם מלא</label><Input value={editingEmp.name} onChange={e=>setEditingEmp(p=>({...p,name:e.target.value}))}/></div>
                    <div><label style={{color:C.text2,fontSize:"0.83rem",fontWeight:600,display:"block",marginBottom:5}}>שכר לשעה (₪)</label><Input type="number" value={editingEmp.hourlyRate} onChange={e=>setEditingEmp(p=>({...p,hourlyRate:parseFloat(e.target.value)||0}))} style={{maxWidth:130}}/></div>
                    <div><label style={{color:C.text2,fontSize:"0.83rem",fontWeight:600,display:"block",marginBottom:5}}>קוד אישי (4 ספרות)</label><Input type="password" inputMode="numeric" maxLength={4} value={editingEmp.pin||""} onChange={e=>setEditingEmp(p=>({...p,pin:e.target.value.replace(/\D/g,"").slice(0,4)}))} placeholder="••••" style={{maxWidth:130,textAlign:"center",fontSize:"1.3rem",letterSpacing:8}}/></div>
                    <div style={{display:"flex",gap:10}}>
                      <Btn onClick={saveEmp}>שמור</Btn>
                      <Btn onClick={()=>setEditingEmp(null)} variant="secondary">ביטול</Btn>
                    </div>
                  </div>
                ):(
                  <div>
                    <div style={{display:"flex",justifyContent:"space-between",alignItems:"flex-start",marginBottom:12}}>
                      <div>
                        <div style={{fontWeight:800,fontSize:"1.05rem",color:C.text,fontFamily:font}}>👤 {emp.name}</div>
                        <div style={{display:"flex",gap:8,marginTop:6,flexWrap:"wrap"}}>
                          <Tag color={C.accent} bg={C.accentBg}>{emp.hourlyRate}₪/שעה</Tag>
                          <Tag color={C.text3} bg={C.surface2}>{"•".repeat(4)} {emp.pin}</Tag>
                        </div>
                      </div>
                      <div style={{display:"flex",gap:8}}>
                        <Btn onClick={()=>setEditingEmp({...emp})} variant="secondary" style={{padding:"9px 14px",fontSize:"0.9rem"}}>✏️ עריכה</Btn>
                        <Btn onClick={()=>removeEmployee(emp.id)} variant="danger" style={{padding:"9px 12px",fontSize:"0.9rem"}}>🗑️</Btn>
                      </div>
                    </div>
                    <div style={{display:"flex",gap:10}}>
                      <StatBox label="שעות שבוע" value={(totalHoursWeek[emp.id]||0).toFixed(1)} accent={C.blue}/>
                      <StatBox label="שכר שבוע" value={`₪${(totalSalaryWeek[emp.id]||0).toFixed(0)}`} accent={C.green}/>
                    </div>
                  </div>
                )}
              </Card>
            ))}

            <Card style={{marginTop:4}}>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <div>
                  <div style={{fontWeight:700,color:C.text,marginBottom:2,fontFamily:fontSans}}>מינימום עובדים למשמרת</div>
                  <div style={{color:C.text3,fontSize:"0.78rem",fontFamily:fontSans}}>התראה תופיע אם חסרים עובדים</div>
                </div>
                <input type="number" min="1" max="10" value={minStaff} onChange={e=>setMinStaff(Number(e.target.value))}
                  style={{width:64,padding:"12px 0",borderRadius:14,background:C.surface2,border:`1.5px solid ${C.border2}`,color:C.text,fontSize:"1.2rem",fontWeight:800,textAlign:"center",outline:"none",fontFamily:fontSans}}
                  onFocus={e=>e.target.style.borderColor=C.accent} onBlur={e=>e.target.style.borderColor=C.border2}
                />
              </div>
            </Card>
          </div>
        )}

        {/* INSIGHTS */}
        {tab==="insights"&&<InsightsTab employees={employees} availability={availability} hours={hours}/>}

        {/* SUMMARY */}
        {tab==="summary"&&(
          <div className="fade-in">
            <h2 style={{color:C.text,marginBottom:16,fontSize:"1.2rem",fontFamily:font,fontWeight:700}}>📊 סיכום שבועי</h2>
            <div style={{color:C.text3,fontSize:"0.85rem",marginBottom:16,fontFamily:fontSans}}>{formatDate(weekDays[0].date)} – {formatDate(weekDays[6].date)} · {weekDays[0].date.toLocaleDateString("he-IL",{month:"long",year:"numeric"})}</div>
            <div style={{display:"flex",gap:10,marginBottom:20,flexWrap:"wrap"}}>
              <StatBox label="עובדים" value={employees.length} accent={C.accent}/>
              <StatBox label="שעות" value={grandHours.toFixed(1)} accent={C.blue}/>
              <StatBox label="שכר כולל" value={`₪${grandSalary.toFixed(0)}`} accent={C.green}/>
            </div>
            {employees.map(emp=>(
              <Card key={emp.id} style={{marginBottom:10}}>
                <div style={{display:"flex",justifyContent:"space-between",marginBottom:10}}>
                  <span style={{fontWeight:700,fontSize:"1rem",color:C.text,fontFamily:font}}>👤 {emp.name}</span>
                  <Tag color={C.text3} bg={C.surface2}>{emp.hourlyRate}₪/ש׳</Tag>
                </div>
                <div style={{display:"flex",gap:10,marginBottom:10}}>
                  <StatBox label="שעות" value={(totalHoursWeek[emp.id]||0).toFixed(1)} accent={C.blue}/>
                  <StatBox label="שכר" value={`₪${(totalSalaryWeek[emp.id]||0).toFixed(0)}`} accent={C.green}/>
                </div>
                <div style={{display:"flex",gap:6,flexWrap:"wrap"}}>
                  {weekDays.map(wd=>hours[emp.id]?.[wd.dateKey]?<Tag key={wd.dateKey} color={isToday(wd.date)?C.accent:C.text2} bg={C.surface2}>{wd.name}: {hours[emp.id][wd.dateKey]}ש׳</Tag>:null)}
                </div>
              </Card>
            ))}
            <div style={{background:`linear-gradient(135deg,${C.accent},${C.accent2})`,borderRadius:18,padding:"20px 22px",display:"flex",justifyContent:"space-between",alignItems:"center",boxShadow:`0 4px 20px ${C.accent}44`}}>
              <span style={{fontWeight:800,fontSize:"1.05rem",color:"#fff",fontFamily:fontSans}}>סה״כ כולל</span>
              <div style={{textAlign:"left"}}>
                <div style={{fontWeight:900,fontSize:"1.4rem",color:"#fff",fontFamily:fontSans}}>{grandHours.toFixed(1)} שעות</div>
                <div style={{fontWeight:700,color:"#fff",opacity:0.88,fontFamily:fontSans}}>₪{grandSalary.toFixed(0)}</div>
              </div>
            </div>
          </div>
        )}
      </div>

      <TabBar tabs={TABS} active={tab} onSelect={setTab}/>
    </div>
  );
}

// ─── Insights Engine ──────────────────────────────────────────────────────────
// ─── Insights Engine (focused: unavailable patterns, chronic shortage, hours balance) ──
function computeInsights(employees, availability, hours) {
  const DAY_NAMES = ["ראשון","שני","שלישי","רביעי","חמישי","שישי","שבת"];

  // Gather all dateKeys
  const allDates = [];
  employees.forEach(emp => {
    Object.keys(availability[emp.id] || {}).forEach(dk => {
      if (!allDates.includes(dk)) allDates.push(dk);
    });
  });
  allDates.sort();

  // ── SECTION 1: Unavailability Patterns ───────────────────────────────────
  const unavailablePatterns = []; // { emp, dayName, redCount, total, pct }
  employees.forEach(emp => {
    const dayRedCount = [0,0,0,0,0,0,0];
    const dayTotal    = [0,0,0,0,0,0,0];
    allDates.forEach(dk => {
      const dow = new Date(dk).getDay();
      const statuses = Object.values(availability[emp.id]?.[dk] || {});
      if (statuses.length > 0) {
        dayTotal[dow]++;
        if (statuses.every(s => s === "red")) dayRedCount[dow]++;
      }
    });
    DAY_NAMES.forEach((name, dow) => {
      if (dayTotal[dow] >= 2 && dayRedCount[dow] / dayTotal[dow] >= 0.75) {
        unavailablePatterns.push({
          emp: emp.name,
          dayName: name,
          redCount: dayRedCount[dow],
          total: dayTotal[dow],
          pct: Math.round(dayRedCount[dow] / dayTotal[dow] * 100),
        });
      }
    });
  });

  // ── SECTION 2: Chronic shortage per shift × day ───────────────────────────
  const chronicShortages = []; // { shiftLabel, dayName, shortCount, total, pct }
  SHIFTS.forEach(shift => {
    const dowCount = [0,0,0,0,0,0,0];
    const dowTotal = [0,0,0,0,0,0,0];
    allDates.forEach(dk => {
      const dow = new Date(dk).getDay();
      dowTotal[dow]++;
      const available = employees.filter(e => availability[e.id]?.[dk]?.[shift.id] === "green").length;
      if (available <= 1) dowCount[dow]++;
    });
    DAY_NAMES.forEach((name, dow) => {
      if (dowTotal[dow] >= 2 && dowCount[dow] / dowTotal[dow] >= 0.65) {
        chronicShortages.push({
          shiftLabel: shift.label,
          shiftIcon: shift.icon,
          dayName: name,
          shortCount: dowCount[dow],
          total: dowTotal[dow],
          pct: Math.round(dowCount[dow] / dowTotal[dow] * 100),
        });
      }
    });
  });

  // ── SECTION 3: Hours balance per employee ────────────────────────────────
  // Per-employee weekly avg, gap from team avg, trend
  const empWeekHours = employees.map(emp => {
    const byWeek = {};
    allDates.forEach(dk => {
      const wk = dk.slice(0,7);
      if (!byWeek[wk]) byWeek[wk] = 0;
      byWeek[wk] += parseFloat(hours[emp.id]?.[dk] || 0);
    });
    const weeks = Object.entries(byWeek).filter(([,v])=>v>0).sort(([a],[b])=>a.localeCompare(b));
    const vals = weeks.map(([,v])=>v);
    const avg = vals.length ? vals.reduce((a,b)=>a+b,0)/vals.length : 0;
    // Trend: compare last 2 weeks vs first 2 weeks
    let trend = "stable";
    if (vals.length >= 4) {
      const early = (vals[0]+vals[1])/2;
      const recent = (vals[vals.length-2]+vals[vals.length-1])/2;
      if (recent > early * 1.2) trend = "up";
      else if (recent < early * 0.8) trend = "down";
    }
    return { emp, avg, vals, trend };
  });
  const activeEmps = empWeekHours.filter(x => x.avg > 0);
  const teamAvg = activeEmps.length ? activeEmps.reduce((a,b)=>a+b.avg,0)/activeEmps.length : 0;

  // Fair distribution: who is over/under
  const hoursBalance = activeEmps.map(x => ({
    ...x,
    diff: x.avg - teamAvg,
    diffPct: teamAvg > 0 ? (x.avg - teamAvg) / teamAvg * 100 : 0,
  })).sort((a,b) => b.avg - a.avg);

  return { unavailablePatterns, chronicShortages, hoursBalance, teamAvg, hasData: allDates.length >= 7 };
}

// ─── Insights Card ─────────────────────────────────────────────────────────────
function InsightCard({ icon, title, body, type="warning", children }) {
  const styles = {
    alert:    { border:"1.5px solid #FECACA", bg:"#FEF2F2", iconBg:"#FEE2E2", titleColor:"#991B1B" },
    warning:  { border:"1.5px solid #FCD34D", bg:"#FFFBEB", iconBg:"#FEF3C7", titleColor:"#92400E" },
    tip:      { border:"1.5px solid #BFDBFE", bg:"#EFF6FF", iconBg:"#DBEAFE", titleColor:"#1E40AF" },
    positive: { border:"1.5px solid #6EE7B7", bg:"#ECFDF5", iconBg:"#D1FAE5", titleColor:"#065F46" },
    neutral:  { border:`1.5px solid ${C.border}`, bg:C.surface2, iconBg:C.bg, titleColor:C.text },
  };
  const s = styles[type] || styles.neutral;
  return (
    <div style={{ background:s.bg, border:s.border, borderRadius:18, padding:"16px 16px", marginBottom:10 }}>
      <div style={{ display:"flex", gap:12, alignItems:"flex-start" }}>
        <div style={{ width:40,height:40,borderRadius:12,background:s.iconBg,display:"flex",alignItems:"center",justifyContent:"center",fontSize:"1.2rem",flexShrink:0 }}>{icon}</div>
        <div style={{ flex:1 }}>
          <div style={{ fontWeight:800, color:s.titleColor, fontSize:"0.95rem", fontFamily:fontSans, marginBottom:4 }}>{title}</div>
          {body && <div style={{ color:C.text2, fontSize:"0.85rem", fontFamily:fontSans, lineHeight:1.55 }}>{body}</div>}
          {children}
        </div>
      </div>
    </div>
  );
}

// ─── Hours Bar Chart ──────────────────────────────────────────────────────────
function HoursBar({ name, avg, teamAvg, max }) {
  const barW = max > 0 ? (avg / max) * 100 : 0;
  const avgW = max > 0 ? (teamAvg / max) * 100 : 0;
  const over  = avg > teamAvg * 1.25;
  const under = avg > 0 && avg < teamAvg * 0.75;
  const color = over ? "#DC2626" : under ? "#D97706" : C.green;

  return (
    <div style={{ marginBottom:14 }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:5 }}>
        <span style={{ fontWeight:600, color:C.text, fontSize:"0.9rem", fontFamily:fontSans }}>{name}</span>
        <div style={{ display:"flex", alignItems:"center", gap:8 }}>
          {over  && <span style={{ fontSize:"0.72rem", color:"#DC2626", fontWeight:700, background:"#FEF2F2", padding:"2px 8px", borderRadius:6 }}>עמוס</span>}
          {under && <span style={{ fontSize:"0.72rem", color:"#D97706", fontWeight:700, background:"#FFFBEB", padding:"2px 8px", borderRadius:6 }}>מועט</span>}
          <span style={{ fontWeight:800, color, fontSize:"0.95rem", fontFamily:fontSans }}>{avg.toFixed(1)} ש׳</span>
        </div>
      </div>
      <div style={{ position:"relative", height:10, background:C.surface2, borderRadius:100, overflow:"visible" }}>
        {/* avg line */}
        <div style={{ position:"absolute", top:-3, bottom:-3, width:2, background:"#94A3B8", borderRadius:2, right:`${100-avgW}%`, zIndex:2 }} />
        {/* bar */}
        <div style={{ height:"100%", width:`${barW}%`, background:color, borderRadius:100, transition:"width 0.4s ease", position:"relative", zIndex:1 }} />
      </div>
    </div>
  );
}

// ─── Insights Tab ─────────────────────────────────────────────────────────────
function InsightsTab({ employees, availability, hours }) {
  const data = useMemo(
    () => computeInsights(employees, availability, hours),
    [employees, availability, hours]
  );

  const totalAlerts = data.unavailablePatterns.length + data.chronicShortages.length;

  if (!data.hasData) {
    return (
      <div className="fade-in">
        <Card style={{ textAlign:"center", padding:"40px 20px" }}>
          <div style={{ fontSize:"2.8rem", marginBottom:14 }}>🌱</div>
          <div style={{ fontWeight:800, color:C.text, fontSize:"1.05rem", fontFamily:fontSans, marginBottom:6 }}>עוד אין מספיק נתונים</div>
          <div style={{ color:C.text3, fontSize:"0.88rem", fontFamily:fontSans, lineHeight:1.6 }}>
            הזן זמינות ושעות לכמה שבועות<br/>ותובנות יתחילו להופיע כאן אוטומטית
          </div>
        </Card>
      </div>
    );
  }

  return (
    <div className="fade-in">
      {/* Page header */}
      <div style={{ marginBottom:22 }}>
        <h2 style={{ margin:"0 0 4px", color:C.text, fontSize:"1.3rem", fontFamily:font, fontWeight:700 }}>🧠 תובנות ודפוסים</h2>
        <p style={{ margin:0, color:C.text3, fontSize:"0.85rem", fontFamily:fontSans }}>
          מבוסס על כל הנתונים שהוזנו עד כה
        </p>
      </div>

      {/* Quick summary pills */}
      <div style={{ display:"flex", gap:8, marginBottom:22, flexWrap:"wrap" }}>
        <div style={{ padding:"10px 16px", borderRadius:14, background: totalAlerts>0?"#FEF2F2":C.greenBg, border:`1.5px solid ${totalAlerts>0?"#FECACA":C.greenBorder}`, display:"flex", alignItems:"center", gap:6 }}>
          <span style={{ fontSize:"1rem" }}>{totalAlerts>0?"⚠️":"✅"}</span>
          <span style={{ fontWeight:700, color:totalAlerts>0?"#DC2626":C.green, fontSize:"0.88rem", fontFamily:fontSans }}>
            {totalAlerts>0 ? `${totalAlerts} התראות` : "הכל תקין"}
          </span>
        </div>
        <div style={{ padding:"10px 16px", borderRadius:14, background:C.surface2, border:`1.5px solid ${C.border}`, display:"flex", alignItems:"center", gap:6 }}>
          <span style={{ fontSize:"1rem" }}>⏱️</span>
          <span style={{ fontWeight:700, color:C.text2, fontSize:"0.88rem", fontFamily:fontSans }}>
            ממוצע {data.teamAvg.toFixed(1)} ש׳/שבוע
          </span>
        </div>
      </div>

      {/* ── SECTION 1: Unavailability patterns ─────────────────────────── */}
      <div style={{ marginBottom:26 }}>
        <SectionHeader icon="🔴" label="דפוסי אי-זמינות" color="#B91C1C"
          sub={data.unavailablePatterns.length===0 ? "לא נמצאו דפוסים קבועים" : `${data.unavailablePatterns.length} דפוסים זוהו`}
        />
        {data.unavailablePatterns.length === 0 ? (
          <InsightCard type="positive" icon="✅" title="לא נמצאו חסימות קבועות"
            body="אף עובד לא מסמן 'לא יכול' בצורה קבועה באותו יום. הצוות גמיש!"
          />
        ) : (
          data.unavailablePatterns.map((p,i) => (
            <InsightCard key={i} type="alert" icon="🔴"
              title={`${p.emp} — לא זמין ב${p.dayName}`}
              body={`סימן "לא יכול" ב-${p.redCount} מתוך ${p.total} שבועות (${p.pct}%). מומלץ לא לשבצו ב${p.dayName}.`}
            />
          ))
        )}
      </div>

      {/* ── SECTION 2: Chronic shortages ────────────────────────────────── */}
      <div style={{ marginBottom:26 }}>
        <SectionHeader icon="⚠️" label="משמרות עם חוסר קבוע" color="#D97706"
          sub={data.chronicShortages.length===0 ? "לא נמצאו חוסרים קבועים" : `${data.chronicShortages.length} צירופי יום–משמרת בעייתיים`}
        />
        {data.chronicShortages.length === 0 ? (
          <InsightCard type="positive" icon="✅" title="כיסוי טוב בכל המשמרות"
            body="לא נמצאו משמרות שחוזרות וחסרות עובדים. כל הכבוד!"
          />
        ) : (
          data.chronicShortages.map((s,i) => (
            <InsightCard key={i} type="warning" icon={s.shiftIcon}
              title={`${s.shiftLabel} ב${s.dayName} — חסר עובדים ${s.pct}% מהזמן`}
              body={`ב-${s.shortCount} מתוך ${s.total} שבועות הייתה משמרת זו עם 0–1 עובדים זמינים. שקול לגייס עובד נוסף שיהיה זמין ב${s.dayName}.`}
            />
          ))
        )}
      </div>

      {/* ── SECTION 3: Hours balance ─────────────────────────────────────── */}
      <div style={{ marginBottom:26 }}>
        <SectionHeader icon="⚖️" label="פיזור שעות בין עובדים" color="#1D4ED8"
          sub={`ממוצע צוות: ${data.teamAvg.toFixed(1)} שעות לשבוע`}
        />
        {data.hoursBalance.length === 0 ? (
          <InsightCard type="neutral" icon="📊" title="אין נתוני שעות עדיין"
            body="הזן שעות עבודה בלשונית ⏱️ כדי לראות ניתוח פיזור."
          />
        ) : (
          <Card>
            {/* Legend */}
            <div style={{ display:"flex", gap:14, marginBottom:16, flexWrap:"wrap" }}>
              <div style={{ display:"flex", alignItems:"center", gap:5 }}>
                <div style={{ width:24, height:3, background:"#94A3B8", borderRadius:2 }}/>
                <span style={{ color:C.text3, fontSize:"0.78rem", fontFamily:fontSans }}>ממוצע צוות</span>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:5 }}>
                <div style={{ width:14, height:10, background:C.green, borderRadius:4 }}/>
                <span style={{ color:C.text3, fontSize:"0.78rem", fontFamily:fontSans }}>מאוזן</span>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:5 }}>
                <div style={{ width:14, height:10, background:"#DC2626", borderRadius:4 }}/>
                <span style={{ color:C.text3, fontSize:"0.78rem", fontFamily:fontSans }}>עמוס (25%+ מהממוצע)</span>
              </div>
              <div style={{ display:"flex", alignItems:"center", gap:5 }}>
                <div style={{ width:14, height:10, background:"#D97706", borderRadius:4 }}/>
                <span style={{ color:C.text3, fontSize:"0.78rem", fontFamily:fontSans }}>מועט (25%- מהממוצע)</span>
              </div>
            </div>

            {data.hoursBalance.map((x,i) => (
              <HoursBar key={i}
                name={x.emp.name}
                avg={x.avg}
                teamAvg={data.teamAvg}
                max={Math.max(...data.hoursBalance.map(b=>b.avg)) * 1.1}
              />
            ))}

            {/* Recommendation */}
            {data.hoursBalance.some(x => Math.abs(x.diffPct) > 25) && (
              <div style={{ marginTop:16, padding:"12px 14px", borderRadius:12, background:C.accentBg, border:`1px solid ${C.accentBorder}` }}>
                <div style={{ fontWeight:700, color:C.accent, marginBottom:4, fontFamily:fontSans, fontSize:"0.88rem" }}>💡 המלצה לאיזון</div>
                <div style={{ color:C.text2, fontSize:"0.83rem", fontFamily:fontSans, lineHeight:1.6 }}>
                  {data.hoursBalance.filter(x=>x.diffPct>25).map(x=>x.emp.name).join(", ")} {data.hoursBalance.filter(x=>x.diffPct>25).length>1?"עמוסים":"עמוס"} יחסית.
                  {" "}העבר חלק ממשמרותיהם ל{data.hoursBalance.filter(x=>x.diffPct<-25).map(x=>x.emp.name).join(", ")||"עובדים עם פחות שעות"}.
                </div>
              </div>
            )}
          </Card>
        )}
      </div>
    </div>
  );
}

function SectionHeader({ icon, label, sub, color }) {
  return (
    <div style={{ display:"flex", justifyContent:"space-between", alignItems:"flex-end", marginBottom:10 }}>
      <div style={{ fontWeight:800, color, fontSize:"0.92rem", fontFamily:fontSans }}>{icon} {label}</div>
      <div style={{ color:C.text3, fontSize:"0.78rem", fontFamily:fontSans }}>{sub}</div>
    </div>
  );
}

// ─── Firebase Config ────────────────────────────────────────────────────────────
// 🔧 הדבק כאן את ה-DATABASE URL שלך מ-Firebase Console
// דוגמה: "https://hapina-12345-default-rtdb.firebaseio.com"
const FIREBASE_URL = "https://hapina-ffcbf-default-rtdb.europe-west1.firebasedatabase.app";
const DB_PATH = "/hapina";

// REST API helpers — no SDK needed, works in any browser
async function fbRead(path) {
  const res = await fetch(`${FIREBASE_URL}${path}.json`);
  if (!res.ok) throw new Error(`Firebase read failed: ${res.status}`);
  return res.json();
}
async function fbWrite(path, data) {
  const res = await fetch(`${FIREBASE_URL}${path}.json`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Firebase write failed: ${res.status}`);
  return res.json();
}
async function fbPatch(path, data) {
  const res = await fetch(`${FIREBASE_URL}${path}.json`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data),
  });
  if (!res.ok) throw new Error(`Firebase patch failed: ${res.status}`);
  return res.json();
}

// ─── Root App ──────────────────────────────────────────────────────────────────
function getOrInit(prev,empId,dateKey){if(prev[empId]?.[dateKey])return prev;const u={...prev};if(!u[empId])u[empId]={};u[empId][dateKey]={};SHIFTS.forEach(s=>{u[empId][dateKey][s.id]="none";});return u;}

// Check if Firebase is configured
const FB_CONFIGURED = !FIREBASE_URL.includes("YOUR_PROJECT");

export default function App() {
  const today = new Date();
  const [view,setView]             = useState("login");
  const [currentUser,setCurrentUser] = useState(null);
  const [employees,setEmployees]   = useState(DEFAULT_EMPLOYEES);
  const [availability,setAvailability] = useState({});
  const [hours,setHours]           = useState({});
  const [minStaff,setMinStaff]     = useState(2);
  const [weekOffset,setWeekOffset] = useState(0);
  const [calAnchor,setCalAnchor]   = useState(today);
  const [schedule,setSchedule]     = useState({});
  const [publishedSchedule,setPublishedSchedule] = useState({});
  const [shiftNotes,setShiftNotes] = useState({});
  const [businessName,setBusinessName] = useState("הפינה");
  const [loaded,setLoaded]         = useState(false);
  const [saveStatus,setSaveStatus] = useState("idle"); // idle | saving | saved | error | unconfigured
  const saveTimer = React.useRef(null);
  const isFirstLoad = React.useRef(true);

  // ── Load from Firebase on mount ───────────────────────────────────────────
  useEffect(() => {
    if (!FB_CONFIGURED) {
      setSaveStatus("unconfigured");
      setLoaded(true);
      return;
    }
    (async () => {
      try {
        const data = await fbRead(DB_PATH);
        if (data) {
          if (data.employees)         setEmployees(data.employees);
          if (data.availability)      setAvailability(data.availability);
          if (data.hours)             setHours(data.hours);
          if (data.minStaff != null)  setMinStaff(data.minStaff);
          if (data.schedule)          setSchedule(data.schedule);
          if (data.publishedSchedule) setPublishedSchedule(data.publishedSchedule);
          if (data.shiftNotes)        setShiftNotes(data.shiftNotes);
          if (data.businessName)      setBusinessName(data.businessName);
        }
      } catch(e) {
        console.warn("Firebase load failed, starting fresh:", e);
        setSaveStatus("error");
      } finally {
        setLoaded(true);
      }
    })();
  }, []);

  // ── Auto-save to Firebase (debounced 1.5s) ────────────────────────────────
  useEffect(() => {
    if (!loaded) return;
    if (!FB_CONFIGURED) return;
    // Skip the very first trigger right after loading
    if (isFirstLoad.current) { isFirstLoad.current = false; return; }

    setSaveStatus("saving");
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      try {
        await fbWrite(DB_PATH, {
          employees, availability, hours, minStaff,
          schedule, publishedSchedule, shiftNotes, businessName,
        });
        setSaveStatus("saved");
        setTimeout(() => setSaveStatus("idle"), 2500);
      } catch(e) {
        console.error("Firebase save failed:", e);
        setSaveStatus("error");
        setTimeout(() => setSaveStatus("idle"), 4000);
      }
    }, 1500);
    return () => clearTimeout(saveTimer.current);
  }, [employees, availability, hours, minStaff, schedule, publishedSchedule, shiftNotes, businessName, loaded]);

  const weekStart = useMemo(()=>{ const b=getWeekStart(calAnchor); return addDays(b,weekOffset*7); },[calAnchor,weekOffset]);
  const weekDays  = useMemo(()=>getWeekDays(weekStart),[weekStart]);

  useEffect(()=>{
    if (!loaded) return;
    setAvailability(prev=>{let next={...prev};employees.forEach(emp=>{if(!next[emp.id])next[emp.id]={};weekDays.forEach(wd=>{if(!next[emp.id][wd.dateKey]){next[emp.id][wd.dateKey]={};SHIFTS.forEach(s=>{next[emp.id][wd.dateKey][s.id]="none";});}});});return next;});
    setHours(prev=>{let next={...prev};employees.forEach(emp=>{if(!next[emp.id])next[emp.id]={};weekDays.forEach(wd=>{if(next[emp.id][wd.dateKey]===undefined)next[emp.id][wd.dateKey]="";});});return next;});
  },[employees,weekDays,loaded]);

  const cycleStatus=(empId,dateKey,shiftId)=>{setAvailability(prev=>{let next=getOrInit(prev,empId,dateKey);const cur=next[empId][dateKey][shiftId]||"none";const nxt=STATUS_CYCLE[(STATUS_CYCLE.indexOf(cur)+1)%STATUS_CYCLE.length];return{...next,[empId]:{...next[empId],[dateKey]:{...next[empId][dateKey],[shiftId]:nxt}}};});};

  const totalHoursWeek  = useMemo(()=>{const t={};employees.forEach(emp=>{t[emp.id]=weekDays.reduce((s,wd)=>s+(parseFloat(hours[emp.id]?.[wd.dateKey])||0),0);});return t;},[hours,employees,weekDays]);
  const totalSalaryWeek = useMemo(()=>{const t={};employees.forEach(emp=>{t[emp.id]=(totalHoursWeek[emp.id]||0)*emp.hourlyRate;});return t;},[totalHoursWeek,employees]);
  const grandHours  = useMemo(()=>Object.values(totalHoursWeek).reduce((a,b)=>a+b,0),[totalHoursWeek]);
  const grandSalary = useMemo(()=>Object.values(totalSalaryWeek).reduce((a,b)=>a+b,0),[totalSalaryWeek]);
  const shortageAlerts = useMemo(()=>{const a=[];weekDays.forEach(wd=>{SHIFTS.forEach(shift=>{const av=employees.filter(e=>availability[e.id]?.[wd.dateKey]?.[shift.id]==="green").length;if(av<minStaff)a.push({day:wd.name,date:wd.date,shift:shift.label,shiftTime:shift.time,available:av,needed:minStaff});});});return a;},[availability,employees,minStaff,weekDays]);

  const shared={today,weekDays,weekOffset,setWeekOffset,calAnchor,setCalAnchor,availability,cycleStatus,hours,setHours,totalHoursWeek,totalSalaryWeek};

  // ── Loading screen ────────────────────────────────────────────────────────
  if (!loaded) return (
    <div style={{minHeight:"100vh",background:C.bg,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:20,fontFamily:fontSans,direction:"rtl"}}>
      <GlobalStyles/>
      <div style={{fontSize:"4rem"}}>🏡</div>
      <div style={{fontSize:"2.2rem",fontFamily:font,fontWeight:900,color:C.text,letterSpacing:"-1px"}}>הפינה</div>
      <div style={{display:"flex",alignItems:"center",gap:10,color:C.text3}}>
        <div style={{width:22,height:22,borderRadius:"50%",border:`3px solid ${C.border}`,borderTopColor:C.accent,animation:"spin 0.8s linear infinite"}}/>
        <span style={{fontSize:"1rem"}}>מתחבר ל-Firebase...</span>
      </div>
      <style>{`@keyframes spin{to{transform:rotate(360deg)}}`}</style>
    </div>
  );

  // ── Setup screen — shown when FIREBASE_URL not yet filled in ─────────────
  if (!FB_CONFIGURED) return (
    <div style={{minHeight:"100vh",background:C.bg,display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:"28px 20px",fontFamily:fontSans,direction:"rtl"}}>
      <GlobalStyles/>
      <div style={{width:"100%",maxWidth:440}}>
        <div style={{textAlign:"center",marginBottom:32}}>
          <div style={{fontSize:"4rem",marginBottom:10}}>🔧</div>
          <h1 style={{margin:0,fontSize:"2rem",fontFamily:font,color:C.text,fontWeight:900}}>הגדרת Firebase</h1>
          <p style={{color:C.text3,marginTop:8,fontSize:"1rem",lineHeight:1.6}}>כדי לשמור נתונים בין מכשירים, צריך לחבר Firebase.</p>
        </div>
        <Card style={{padding:24}}>
          <div style={{display:"flex",flexDirection:"column",gap:18}}>
            {[
              { num:"1", title:"צור פרויקט Firebase", body:"כנס ל-firebase.google.com → Add project → תן שם (למשל: hapina)" },
              { num:"2", title:"צור Realtime Database", body:'בתפריט השמאלי: Build → Realtime Database → Create Database → בחר "Start in test mode"' },
              { num:"3", title:"העתק את ה-URL", body:'תראה כתובת כמו: https://hapina-xxxxx-default-rtdb.firebaseio.com — העתק אותה' },
              { num:"4", title:'הדבק בקוד', body:'פתח את הקובץ ב-Claude, מצא את השורה FIREBASE_URL = "https://YOUR_PROJECT..." והחלף בכתובת שלך' },
            ].map((s,i)=>(
              <div key={i} style={{display:"flex",gap:14,alignItems:"flex-start"}}>
                <div style={{width:34,height:34,borderRadius:12,background:C.accent,color:"#fff",display:"flex",alignItems:"center",justifyContent:"center",fontWeight:900,fontSize:"1rem",flexShrink:0}}>{s.num}</div>
                <div>
                  <div style={{fontWeight:800,color:C.text,fontSize:"1rem",marginBottom:3}}>{s.title}</div>
                  <div style={{color:C.text2,fontSize:"0.88rem",lineHeight:1.5}}>{s.body}</div>
                </div>
              </div>
            ))}
            <div style={{background:C.accentBg,border:`1.5px solid ${C.accentBorder}`,borderRadius:14,padding:"14px 16px",marginTop:4}}>
              <div style={{fontWeight:800,color:C.accent,marginBottom:4,fontSize:"0.9rem"}}>💡 לאחר ההגדרה</div>
              <div style={{color:C.text2,fontSize:"0.85rem",lineHeight:1.6}}>הנתונים יסונכרנו אוטומטית בין כל המכשירים. גם אתה כמנהל וגם העובדים יראו תמיד את הנתונים העדכניים ביותר.</div>
            </div>
          </div>
        </Card>
        {/* Let manager work without Firebase in the meantime */}
        <button onClick={()=>{ setSaveStatus("idle"); setView("manager"); setCurrentUser({role:"manager"}); }}
          style={{width:"100%",marginTop:16,padding:"16px",borderRadius:16,border:`1.5px solid ${C.border}`,background:C.surface,color:C.text2,cursor:"pointer",fontWeight:700,fontSize:"1rem",fontFamily:fontSans}}>
          המשך בינתיים ללא שמירה בענן
        </button>
      </div>
    </div>
  );

  if(view==="login") return <LoginScreen today={today} employees={employees} saveStatus={saveStatus} onManagerLogin={()=>{setCurrentUser({role:"manager"});setView("manager");}} onEmployeeLogin={empId=>{setCurrentUser({role:"employee",empId});setView("employee");}}/>;
  if(view==="employee"){const emp=employees.find(e=>e.id===currentUser?.empId);if(!emp){setView("login");return null;}return <EmployeeView {...shared} emp={emp} employees={employees} publishedSchedule={publishedSchedule} saveStatus={saveStatus} onLogout={()=>setView("login")}/>;}
  return <ManagerView {...shared} employees={employees} setEmployees={setEmployees} grandHours={grandHours} grandSalary={grandSalary} shortageAlerts={shortageAlerts} minStaff={minStaff} setMinStaff={setMinStaff} schedule={schedule} setSchedule={setSchedule} shiftNotes={shiftNotes} setShiftNotes={setShiftNotes} publishedSchedule={publishedSchedule} setPublishedSchedule={setPublishedSchedule} businessName={businessName} setBusinessName={setBusinessName} saveStatus={saveStatus} onLogout={()=>setView("login")}/>;
}
