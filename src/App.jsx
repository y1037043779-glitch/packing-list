import { useState, useEffect, useMemo, useRef, useCallback } from "react";

// ─── ⚠️  填入你的 Supabase 配置 ──────────────────────────────────────────────
const SUPABASE_URL  = "https://hrybtzabistlfmrskved.supabase.co";
const SUPABASE_ANON = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImhyeWJ0emFiaXN0bGZtcnNrdmVkIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzMyMjU1NTQsImV4cCI6MjA4ODgwMTU1NH0.MmjO3DNktVJSb08ljgyAEpmCtDFp2P_7eJIcVqXxQSo";
// ─────────────────────────────────────────────────────────────────────────────

// ─── 极简 Supabase 客户端（无需 npm 包）─────────────────────────────────────
const sb = {
  _headers() {
    const token = localStorage.getItem("sb_access_token");
    return {
      "Content-Type": "application/json",
      "apikey": SUPABASE_ANON,
      ...(token ? { "Authorization": `Bearer ${token}` } : {}),
    };
  },
  async _req(method, path, body) {
    const r = await fetch(`${SUPABASE_URL}${path}`, {
      method, headers: this._headers(),
      ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
    });
    const text = await r.text();
    const json = text ? JSON.parse(text) : null;
    if (!r.ok) throw new Error(json?.message || json?.error_description || r.statusText);
    return json;
  },

  // Auth
  async signUp(email, password)  { return this._req("POST", "/auth/v1/signup",    { email, password }); },
  async signIn(email, password)  { return this._req("POST", "/auth/v1/token?grant_type=password", { email, password }); },
  async signOut() {
    try { await this._req("POST", "/auth/v1/logout"); } catch {}
    localStorage.removeItem("sb_access_token");
    localStorage.removeItem("sb_refresh_token");
    localStorage.removeItem("sb_user");
  },
  async refreshSession() {
    const rt = localStorage.getItem("sb_refresh_token");
    if (!rt) return null;
    try {
      const d = await this._req("POST", "/auth/v1/token?grant_type=refresh_token", { refresh_token: rt });
      localStorage.setItem("sb_access_token",  d.access_token);
      localStorage.setItem("sb_refresh_token", d.refresh_token);
      return d;
    } catch { return null; }
  },

  // DB helpers
  async select(table, filter = "") {
    return this._req("GET", `/rest/v1/${table}?${filter}&order=created_at.asc`, undefined);
  },
  async upsert(table, rows) {
    return this._req("POST", `/rest/v1/${table}?on_conflict=user_id`, rows);
  },
  async upsertItems(rows) {
    return this._req("POST", `/rest/v1/items?on_conflict=user_id,item_id`, rows);
  },
  async deleteRow(table, col, val) {
    return this._req("DELETE", `/rest/v1/${table}?${col}=eq.${val}`, undefined);
  },
};

// ─── DATA ────────────────────────────────────────────────────────────────────
const DEFAULT_ITEMS = [
  // 证件
  { id:1,  name:"身份证",       category:"证件", mustBring:true,  scenes:["出差","旅游国内","旅游国外","追星"], order:0 },
  { id:2,  name:"护照",         category:"证件", mustBring:false, scenes:["旅游国外"],                        order:1 },
  { id:3,  name:"银行卡",       category:"证件", mustBring:true,  scenes:["出差","旅游国内","旅游国外","追星"], order:2 },
  { id:4,  name:"现金",         category:"证件", mustBring:false, scenes:["旅游国内","旅游国外"],              order:3 },
  // 电子
  { id:10, name:"手机充电器",   category:"电子", mustBring:true,  scenes:["出差","旅游国内","旅游国外","追星"], order:0 },
  { id:11, name:"充电宝",       category:"电子", mustBring:true,  scenes:["出差","旅游国内","旅游国外","追星"], order:1 },
  { id:12, name:"耳机",         category:"电子", mustBring:false, scenes:["出差","旅游国内","旅游国外","追星"], order:2 },
  { id:13, name:"电脑及充电线", category:"电子", mustBring:false, scenes:["出差"],                            order:3 },
  { id:14, name:"转换插头",     category:"电子", mustBring:false, scenes:["旅游国外"],                        order:4 },
  { id:15, name:"相机",         category:"电子", mustBring:false, scenes:["旅游国内","旅游国外"],              order:5 },
  // 衣物
  { id:20, name:"上衣",         category:"衣物", mustBring:true,  scenes:["出差","旅游国内","旅游国外","追星"], order:0 },
  { id:21, name:"裤子/裙子",    category:"衣物", mustBring:true,  scenes:["出差","旅游国内","旅游国外","追星"], order:1 },
  { id:22, name:"内衣",         category:"衣物", mustBring:true,  scenes:["出差","旅游国内","旅游国外","追星"], order:2 },
  { id:23, name:"袜子",         category:"衣物", mustBring:true,  scenes:["出差","旅游国内","旅游国外","追星"], order:3 },
  { id:24, name:"睡衣",         category:"衣物", mustBring:false, scenes:["出差","旅游国内","旅游国外"],        order:4 },
  { id:25, name:"外套",         category:"衣物", mustBring:false, scenes:["出差","旅游国内","旅游国外"],        order:5 },
  { id:26, name:"换洗鞋",       category:"衣物", mustBring:false, scenes:["旅游国内","旅游国外"],              order:6 },
  { id:27, name:"泳衣",         category:"衣物", mustBring:false, scenes:["旅游国内","旅游国外"],              order:7 },
  // 洗漱
  { id:30, name:"牙刷牙膏",     category:"洗漱", mustBring:true,  scenes:["出差","旅游国内","旅游国外"],        order:0 },
  { id:31, name:"洗发水/沐浴露",category:"洗漱", mustBring:false, scenes:["出差","旅游国内","旅游国外"],        order:1 },
  { id:32, name:"护肤品",       category:"洗漱", mustBring:false, scenes:["出差","旅游国内","旅游国外"],        order:2 },
  { id:33, name:"洗脸巾",       category:"洗漱", mustBring:false, scenes:["出差","旅游国内","旅游国外"],        order:3 },
  { id:34, name:"纸巾",         category:"洗漱", mustBring:true,  scenes:["出差","旅游国内","旅游国外","追星"], order:4 },
  // 出行
  { id:40, name:"口罩",         category:"出行", mustBring:false, scenes:["出差","旅游国内","旅游国外","追星"], order:0 },
  { id:41, name:"雨伞",         category:"出行", mustBring:false, scenes:["出差","旅游国内","旅游国外"],        order:1 },
  { id:42, name:"颈枕",         category:"出行", mustBring:false, scenes:["旅游国内","旅游国外"],              order:2 },
  { id:43, name:"行李锁",       category:"出行", mustBring:false, scenes:["旅游国外"],                        order:3 },
  // 药品
  { id:50, name:"常用药",       category:"药品", mustBring:false, scenes:["出差","旅游国内","旅游国外"],        order:0 },
];

const DEFAULT_CATEGORIES = ["证件","电子","衣物","洗漱","出行","药品"];
const DEFAULT_SCENES = [
  { id:"出差",     label:"出差",   color:"#6B9FD4", dimColor:"#c5d8ee" },
  { id:"旅游国内", label:"国内游", color:"#5BBD8A", dimColor:"#b5ddc9" },
  { id:"旅游国外", label:"出境游", color:"#6AAEC8", dimColor:"#b8d8e8" },
  { id:"追星",     label:"追星",   color:"#C8728A", dimColor:"#e8b8c5" },
];
const CAT_COLORS = {
  "证件":"#E8A87C","电子":"#7EC8E3","衣物":"#95D5B2","化妆":"#F4A5A0",
  "洗漱":"#C3A0D8","眼镜":"#E8C840","出行":"#80CFA9","女性用品":"#F7C59F",
  "饰品":"#F4B183","药品":"#E87070","工作":"#6AB0D4","追星装备":"#E890BB",
  "其他":"#A8B4C0","临时":"#F4D06A",
};
const SCENE_PALETTE = ["#6B9FD4","#5BBD8A","#6AAEC8","#C8728A","#D4A06B","#9070C8","#6BC4C4","#C4C46B"];

// ─── LOCAL STORAGE ───────────────────────────────────────────────────────────
function lsGet(key, fallback) {
  try { const r = localStorage.getItem(key); if (r) return JSON.parse(r); } catch {}
  return fallback;
}
function lsSet(key, val) {
  try { localStorage.setItem(key, JSON.stringify(val)); } catch {}
}

// ─── CLOUD SYNC HELPERS ──────────────────────────────────────────────────────
function itemToRow(item, userId) {
  return {
    user_id:    userId,
    item_id:    item.id,
    name:       item.name,
    category:   item.category,
    must_bring: item.mustBring,
    scenes:     item.scenes || [],
    order:      item.order  || 0,
    updated_at: new Date().toISOString(),
  };
}
function rowToItem(row) {
  return {
    id:        row.item_id,
    name:      row.name,
    category:  row.category,
    mustBring: row.must_bring,
    scenes:    row.scenes || [],
    order:     row.order  || 0,
  };
}

// ─── SPLASH ──────────────────────────────────────────────────────────────────
function SplashScreen({ onDone }) {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    const t1 = setTimeout(() => setPhase(1), 1200);
    const t2 = setTimeout(() => setPhase(2), 2600);
    const t3 = setTimeout(() => onDone(),    3200);
    return () => { clearTimeout(t1); clearTimeout(t2); clearTimeout(t3); };
  }, []);
  return (
    <div style={{ position:"fixed", inset:0, zIndex:1000, background:"#f5f0e8", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", opacity: phase===2 ? 0 : 1, transition: phase===2 ? "opacity 0.6s ease" : "none" }}>
      {[...Array(18)].map((_,i) => <div key={i} style={{ position:"absolute", left:0, right:0, top:`${(i+1)*5.5}%`, height:1, background:"rgba(180,165,140,0.13)" }} />)}
      <div style={{ opacity: phase>=0?1:0, transform: phase>=0?"translateY(0)":"translateY(20px)", transition:"all 0.7s ease", marginBottom:32 }}><GirlsSVG /></div>
      <div style={{ opacity: phase>=1?1:0, transform: phase>=1?"translateY(0)":"translateY(12px)", transition:"all 0.6s ease", textAlign:"center" }}>
        <div style={{ fontFamily:"'Noto Serif SC','STSong',serif", fontSize:36, fontWeight:900, color:"#2a2018", letterSpacing:4 }}>理行李</div>
        <div style={{ fontFamily:"Georgia,serif", fontSize:12, color:"#8a7a6a", letterSpacing:3, marginTop:6, textTransform:"uppercase" }}>packing list</div>
      </div>
    </div>
  );
}

function GirlsSVG() {
  return (
    <svg width="280" height="160" viewBox="0 0 280 160" fill="none">
      <style>{`
        @keyframes walk{0%,100%{transform:rotate(-2deg) translateY(0)}50%{transform:rotate(2deg) translateY(-3px)}}
        @keyframes lug{0%,100%{transform:translateX(0) rotate(-1deg)}50%{transform:translateX(2px) rotate(1deg)}}
        @keyframes fan{0%,100%{transform:rotate(-8deg)}50%{transform:rotate(8deg)}}
        @keyframes wi1{from{transform:translateX(-60px);opacity:0}to{transform:translateX(0);opacity:1}}
        @keyframes wi2{from{transform:translateX(-40px);opacity:0}to{transform:translateX(0);opacity:1}}
        @keyframes wi3{from{transform:translateX(-20px);opacity:0}to{transform:translateX(0);opacity:1}}
        .g1{animation:wi1 0.6s 0.1s both ease-out,walk 0.9s 0.7s infinite ease-in-out;transform-origin:50px 140px}
        .g2{animation:wi2 0.6s 0.25s both ease-out,walk 0.85s 0.95s infinite ease-in-out;transform-origin:140px 140px}
        .g3{animation:wi3 0.6s 0.4s both ease-out,walk 0.95s 0.85s infinite ease-in-out;transform-origin:230px 140px}
        .l1{animation:lug 0.9s 0.7s infinite ease-in-out;transform-origin:75px 138px}
        .l2{animation:lug 0.85s 0.95s infinite ease-in-out;transform-origin:165px 136px}
        .l3{animation:lug 0.95s 0.85s infinite ease-in-out;transform-origin:255px 136px}
        .fn{animation:fan 0.7s 1s infinite ease-in-out;transform-origin:243px 115px}
      `}</style>
      <ellipse cx="140" cy="152" rx="110" ry="6" fill="rgba(0,0,0,0.06)"/>
      <g className="g1">
        <rect x="38" y="88" width="24" height="34" rx="4" fill="#4a6fa5"/><rect x="40" y="120" width="8" height="24" rx="3" fill="#2d2d2d"/>
        <rect x="52" y="120" width="8" height="24" rx="3" fill="#2d2d2d"/><rect x="38" y="140" width="12" height="5" rx="2" fill="#1a1a1a"/>
        <rect x="50" y="140" width="12" height="5" rx="2" fill="#1a1a1a"/><circle cx="50" cy="76" r="16" fill="#f5c5a3"/>
        <path d="M34 70 Q50 52 66 70 L66 82 Q58 88 50 88 Q42 88 34 82 Z" fill="#2a1a0a"/>
        <rect x="34" y="68" width="32" height="6" rx="1" fill="#2a1a0a"/>
        <rect x="40" y="73" width="9" height="6" rx="2" fill="none" stroke="#1a1a1a" strokeWidth="1.5"/>
        <rect x="51" y="73" width="9" height="6" rx="2" fill="none" stroke="#1a1a1a" strokeWidth="1.5"/>
        <line x1="49" y1="76" x2="51" y2="76" stroke="#1a1a1a" strokeWidth="1.5"/>
        <rect x="58" y="90" width="14" height="20" rx="3" fill="#7a8fa0"/>
      </g>
      <g className="l1">
        <rect x="65" y="118" width="18" height="24" rx="3" fill="#4a6fa5" stroke="#3a5f95" strokeWidth="1"/>
        <line x1="74" y1="122" x2="74" y2="140" stroke="#3a5f95" strokeWidth="1"/>
        <rect x="70" y="116" width="8" height="4" rx="1" fill="#3a5f95"/>
        <circle cx="68" cy="143" r="2" fill="#2a2a2a"/><circle cx="81" cy="143" r="2" fill="#2a2a2a"/>
        <line x1="74" y1="116" x2="74" y2="110" stroke="#2a2a2a" strokeWidth="1.5"/>
        <rect x="68" y="108" width="12" height="4" rx="1" fill="#2a2a2a"/>
      </g>
      <g className="g2">
        <path d="M128 88 L152 88 L156 122 L124 122 Z" fill="#e8a0b0"/>
        <circle cx="138" cy="99" r="2" fill="#c06080"/><circle cx="145" cy="95" r="2" fill="#c06080"/>
        <rect x="130" y="120" width="8" height="24" rx="3" fill="#f4c5b0"/><rect x="142" y="120" width="8" height="24" rx="3" fill="#f4c5b0"/>
        <rect x="128" y="140" width="12" height="4" rx="2" fill="#c8956c"/><rect x="140" y="140" width="12" height="4" rx="2" fill="#c8956c"/>
        <circle cx="140" cy="74" r="16" fill="#f4c090"/>
        <path d="M124 68 Q140 50 156 68 Q158 80 154 86 Q148 92 140 92 Q132 92 126 86 Q122 80 124 68Z" fill="#3d1a0a"/>
        <circle cx="133" cy="78" r="4" fill="rgba(255,150,150,0.3)"/><circle cx="147" cy="78" r="4" fill="rgba(255,150,150,0.3)"/>
        <ellipse cx="140" cy="63" rx="22" ry="5" fill="#d4a843"/>
        <rect x="128" y="52" width="24" height="14" rx="7" fill="#e0b850"/>
        <rect x="127" y="60" width="26" height="3" rx="1" fill="#e87080"/>
      </g>
      <g className="l2">
        <rect x="154" y="116" width="20" height="26" rx="3" fill="#e8a0b0" stroke="#d08090" strokeWidth="1"/>
        <circle cx="163" cy="122" r="2" fill="#c06080"/>
        <rect x="158" y="114" width="10" height="4" rx="1" fill="#d08090"/>
        <circle cx="156" cy="143" r="2" fill="#2a2a2a"/><circle cx="172" cy="143" r="2" fill="#2a2a2a"/>
        <line x1="163" y1="114" x2="163" y2="108" stroke="#2a2a2a" strokeWidth="1.5"/>
        <rect x="157" y="106" width="12" height="4" rx="1" fill="#2a2a2a"/>
      </g>
      <g className="g3">
        <rect x="218" y="88" width="24" height="18" rx="4" fill="#c8a0e0"/>
        <path d="M216 104 L220 122 L240 122 L244 104 Z" fill="#9070c0"/>
        <rect x="220" y="120" width="8" height="24" rx="3" fill="#f4c5b0"/><rect x="232" y="120" width="8" height="24" rx="3" fill="#f4c5b0"/>
        <rect x="218" y="140" width="12" height="5" rx="2" fill="#9070c0"/><rect x="230" y="140" width="12" height="5" rx="2" fill="#9070c0"/>
        <circle cx="230" cy="74" r="16" fill="#f5c5a3"/>
        <path d="M214 68 Q230 50 246 68 L244 82 Q238 90 230 90 Q222 90 216 82 Z" fill="#1a0a0a"/>
        <ellipse cx="215" cy="76" rx="5" ry="8" fill="#1a0a0a"/><ellipse cx="245" cy="76" rx="5" ry="8" fill="#1a0a0a"/>
        <circle cx="222" cy="78" r="4" fill="rgba(255,150,150,0.28)"/><circle cx="238" cy="78" r="4" fill="rgba(255,150,150,0.28)"/>
        <rect x="212" y="96" width="16" height="18" rx="2" fill="#f0d0f0" stroke="#c8a0e0" strokeWidth="1"/>
        <path d="M214 96 Q220 90 226 96" stroke="#c8a0e0" strokeWidth="1.5" fill="none"/>
        <circle cx="220" cy="110" r="4" fill="#ff9ecc"/>
        <text x="215" y="103" fontSize="7" fill="#ff9ecc">★</text>
      </g>
      <g className="fn">
        <path d="M243 124 Q248 108 258 104 Q262 110 258 118 Z" fill="#ffb3d1"/>
        <path d="M243 124 Q252 110 264 110 Q265 118 258 122 Z" fill="#ff9ecc"/>
        <path d="M243 124 Q254 114 266 118 Q264 126 256 128 Z" fill="#ffb3d1"/>
        <line x1="243" y1="124" x2="258" y2="104" stroke="#e870a0" strokeWidth="1"/>
        <line x1="243" y1="124" x2="264" y2="110" stroke="#e870a0" strokeWidth="1"/>
        <line x1="243" y1="124" x2="266" y2="118" stroke="#e870a0" strokeWidth="1"/>
      </g>
      <g className="l3">
        <rect x="244" y="118" width="18" height="24" rx="3" fill="#c8a0e0" stroke="#9870c0" strokeWidth="1"/>
        <text x="248" y="132" fontSize="10" fill="#ff9ecc">★</text>
        <rect x="248" y="116" width="10" height="4" rx="1" fill="#9870c0"/>
        <circle cx="246" cy="143" r="2" fill="#2a2a2a"/><circle cx="260" cy="143" r="2" fill="#2a2a2a"/>
        <line x1="253" y1="116" x2="253" y2="110" stroke="#2a2a2a" strokeWidth="1.5"/>
        <rect x="247" y="108" width="12" height="4" rx="1" fill="#2a2a2a"/>
      </g>
    </svg>
  );
}

// ─── AUTH PAGE ───────────────────────────────────────────────────────────────
function AuthPage({ onAuth }) {
  const [mode, setMode]       = useState("login"); // "login" | "signup"
  const [email, setEmail]     = useState("");
  const [password, setPass]   = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError]     = useState("");
  const [success, setSuccess] = useState("");

  const submit = async () => {
    setError(""); setSuccess("");
    if (!email.trim() || !password.trim()) { setError("请填写邮箱和密码"); return; }
    if (password.length < 6) { setError("密码至少 6 位"); return; }
    setLoading(true);
    try {
      if (mode === "signup") {
        await sb.signUp(email.trim(), password);
        setSuccess("注册成功！请查收确认邮件，验证后即可登录。");
        setMode("login");
      } else {
        const d = await sb.signIn(email.trim(), password);
        localStorage.setItem("sb_access_token",  d.access_token);
        localStorage.setItem("sb_refresh_token", d.refresh_token);
        localStorage.setItem("sb_user", JSON.stringify(d.user));
        onAuth(d.user);
      }
    } catch (e) {
      const msg = e.message || "";
      if (msg.includes("Invalid login"))         setError("邮箱或密码不正确");
      else if (msg.includes("Email not confirmed")) setError("邮箱尚未验证，请查收确认邮件");
      else if (msg.includes("already registered")) setError("该邮箱已注册，请直接登录");
      else setError(msg || "操作失败，请重试");
    } finally { setLoading(false); }
  };

  return (
    <div style={{ flex:1, display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:"0 28px 60px", background:"#faf7f2" }}>
      <div style={{ marginBottom:32, textAlign:"center" }}>
        <GirlsSVG />
        <div style={{ fontFamily:"'Noto Serif SC',serif", fontSize:28, fontWeight:900, color:"#2a2018", letterSpacing:4, marginTop:16 }}>理行李</div>
        <div style={{ fontSize:11, color:"#b0a090", letterSpacing:3, fontFamily:"Georgia,serif", textTransform:"uppercase", marginTop:4 }}>packing list</div>
      </div>

      <div style={{ width:"100%", maxWidth:360 }}>
        {/* Tab */}
        <div style={{ display:"flex", borderRadius:12, background:"rgba(0,0,0,0.05)", padding:3, marginBottom:22 }}>
          {[["login","登录"],["signup","注册"]].map(([m,l]) => (
            <button key={m} onClick={() => { setMode(m); setError(""); setSuccess(""); }} style={{
              flex:1, padding:"8px 0", borderRadius:10, border:"none", cursor:"pointer", fontSize:14, fontWeight:700,
              background: mode===m ? "#fff" : "transparent",
              color: mode===m ? "#2a2018" : "#9a8a7a",
              boxShadow: mode===m ? "0 1px 4px rgba(0,0,0,0.1)" : "none",
              transition:"all 0.15s",
            }}>{l}</button>
          ))}
        </div>

        <div style={{ fontSize:11, fontWeight:700, color:"#9a8a7a", letterSpacing:1.5, marginBottom:6, textTransform:"uppercase" }}>邮箱</div>
        <input
          type="email" value={email} onChange={e => setEmail(e.target.value)}
          placeholder="your@email.com" autoComplete="email"
          onKeyDown={e => e.key === "Enter" && submit()}
          style={{ width:"100%", padding:"11px 14px", borderRadius:12, border:"1.5px solid rgba(0,0,0,0.1)", background:"#fff", fontSize:15, color:"#2a2018", outline:"none", marginBottom:14, boxSizing:"border-box", fontFamily:"inherit" }}
        />
        <div style={{ fontSize:11, fontWeight:700, color:"#9a8a7a", letterSpacing:1.5, marginBottom:6, textTransform:"uppercase" }}>密码</div>
        <input
          type="password" value={password} onChange={e => setPass(e.target.value)}
          placeholder="至少 6 位" autoComplete={mode==="signup" ? "new-password" : "current-password"}
          onKeyDown={e => e.key === "Enter" && submit()}
          style={{ width:"100%", padding:"11px 14px", borderRadius:12, border:"1.5px solid rgba(0,0,0,0.1)", background:"#fff", fontSize:15, color:"#2a2018", outline:"none", marginBottom:18, boxSizing:"border-box", fontFamily:"inherit" }}
        />

        {error   && <div style={{ color:"#d05050", fontSize:13, marginBottom:12, padding:"8px 12px", background:"#fff0f0", borderRadius:8 }}>{error}</div>}
        {success && <div style={{ color:"#4a9a60", fontSize:13, marginBottom:12, padding:"8px 12px", background:"#f0fff4", borderRadius:8 }}>{success}</div>}

        <button onClick={submit} disabled={loading} style={{
          width:"100%", padding:"13px", borderRadius:13, border:"none", cursor: loading ? "default" : "pointer",
          background: loading ? "#c0b8b0" : "#2a2018", color:"#f5f0e8", fontSize:16, fontWeight:700, fontFamily:"inherit",
          transition:"background 0.2s",
        }}>
          {loading ? "请稍候…" : mode==="login" ? "登录" : "注册账号"}
        </button>
      </div>
    </div>
  );
}

// ─── SYNC STATUS INDICATOR ───────────────────────────────────────────────────
function SyncDot({ status }) {
  // status: "idle" | "syncing" | "ok" | "error"
  const colors = { idle:"#ccc", syncing:"#f0a030", ok:"#4caf50", error:"#e05050" };
  const labels = { idle:"", syncing:"同步中", ok:"已同步", error:"同步失败" };
  return (
    <div style={{ display:"flex", alignItems:"center", gap:4 }}>
      <div style={{ width:7, height:7, borderRadius:"50%", background:colors[status], transition:"background 0.3s",
        animation: status==="syncing" ? "pulse 1s infinite" : "none" }} />
      {status !== "idle" && <span style={{ fontSize:10, color:colors[status] }}>{labels[status]}</span>}
      <style>{`@keyframes pulse{0%,100%{opacity:1}50%{opacity:0.3}}`}</style>
    </div>
  );
}

// ─── ITEM EDIT MODAL ─────────────────────────────────────────────────────────
function ItemEditModal({ item, categories, scenes, onSave, onDelete, onClose }) {
  const [name, setName]           = useState(item ? item.name : "");
  const [category, setCategory]   = useState(item ? item.category : (categories[0] || "其他"));
  const [mustBring, setMustBring] = useState(item ? item.mustBring : false);
  const [selScenes, setSelScenes] = useState(item ? (item.scenes || []) : []);
  const isNew = !item || !item.id;

  const toggleScene = s => setSelScenes(p => p.includes(s) ? p.filter(x => x !== s) : [...p, s]);
  const handleSave  = () => { if (!name.trim()) return; onSave({ ...item, name: name.trim(), category, mustBring, scenes: selScenes }); };

  return (
    <div onClick={e => e.target===e.currentTarget && onClose()} style={{ position:"fixed", inset:0, zIndex:300, background:"rgba(0,0,0,0.5)", backdropFilter:"blur(6px)", display:"flex", alignItems:"flex-end", justifyContent:"center" }}>
      <div style={{ width:"100%", maxWidth:600, background:"#faf7f2", borderRadius:"20px 20px 0 0", padding:"0 0 40px", boxShadow:"0 -12px 40px rgba(0,0,0,0.15)", maxHeight:"88vh", overflowY:"auto" }}>
        <div style={{ display:"flex", justifyContent:"center", padding:"12px 0 4px" }}>
          <div style={{ width:36, height:4, borderRadius:2, background:"rgba(0,0,0,0.1)" }} />
        </div>
        <div style={{ padding:"10px 22px 0" }}>
          <h3 style={{ margin:"0 0 18px", fontSize:17, fontWeight:800, fontFamily:"'Noto Serif SC',serif", color:"#2a2018" }}>{isNew ? "✦ 新增物品" : "编辑物品"}</h3>
          <div style={LBL}>物品名称</div>
          <input value={name} onChange={e => setName(e.target.value)} placeholder="输入物品名称" autoFocus
            onKeyDown={e => e.key==="Enter" && handleSave()} style={INP} />
          <div style={LBL}>所属分类</div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:18 }}>
            {categories.map(cat => (
              <button key={cat} onClick={() => setCategory(cat)} style={{ padding:"5px 11px", borderRadius:14, border:"none", cursor:"pointer", fontSize:12,
                background: category===cat ? (CAT_COLORS[cat]||"#aaa") : "rgba(0,0,0,0.06)",
                color: category===cat ? "#fff" : "#5a4a3a", fontWeight: category===cat ? 700 : 400 }}>{cat}</button>
            ))}
          </div>
          <div style={LBL}>属性</div>
          <div style={{ marginBottom:18 }}>
            <button onClick={() => setMustBring(p => !p)} style={{ padding:"6px 16px", borderRadius:14, border:"none", cursor:"pointer", fontSize:13,
              background: mustBring ? "#ffe0e0" : "rgba(0,0,0,0.06)", color: mustBring ? "#c03030" : "#5a4a3a",
              fontWeight: mustBring ? 700 : 400, outline: mustBring ? "1.5px solid #e87070" : "1.5px solid transparent" }}>必带</button>
          </div>
          <div style={LBL}>适用场景</div>
          <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:26 }}>
            {scenes.map(s => (
              <button key={s.id} onClick={() => toggleScene(s.id)} style={{ padding:"5px 13px", borderRadius:14, border:"none", cursor:"pointer", fontSize:13,
                background: selScenes.includes(s.id) ? s.color : "rgba(0,0,0,0.06)",
                color: selScenes.includes(s.id) ? "#fff" : "#5a4a3a", fontWeight: selScenes.includes(s.id) ? 700 : 400 }}>{s.label}</button>
            ))}
          </div>
          <div style={{ display:"flex", gap:10 }}>
            {!isNew && <button onClick={() => onDelete(item.id)} style={{ padding:"11px 14px", borderRadius:12, border:"1px solid #f0a0a0", background:"#fff5f5", color:"#e05050", cursor:"pointer", fontSize:13 }}>删除</button>}
            <button onClick={onClose} style={{ flex:1, padding:"11px", borderRadius:12, border:"1px solid rgba(0,0,0,0.1)", background:"transparent", color:"#8a7a6a", cursor:"pointer", fontSize:13 }}>取消</button>
            <button onClick={handleSave} style={{ flex:2, padding:"11px", borderRadius:12, border:"none", background:"#2a2018", color:"#f5f0e8", cursor:"pointer", fontSize:14, fontWeight:700 }}>保存</button>
          </div>
        </div>
      </div>
    </div>
  );
}
const LBL = { display:"block", fontSize:10, fontWeight:700, color:"#9a8a7a", letterSpacing:1.5, marginBottom:7, textTransform:"uppercase" };
const INP = { width:"100%", padding:"10px 13px", borderRadius:11, border:"1.5px solid rgba(0,0,0,0.1)", background:"#fff", color:"#2a2018", fontSize:14, outline:"none", marginBottom:18, boxSizing:"border-box", fontFamily:"inherit" };

// ─── MANAGE PAGE ─────────────────────────────────────────────────────────────
function ManagePage({ items, setItems, categories, setCategories, scenes, setScenes }) {
  const [editingItem, setEditingItem] = useState(null);
  const [isNew, setIsNew]             = useState(false);
  const [activeFilter, setFilter]     = useState("全部");
  const [collapsedCats, setCollapsed] = useState({});
  const [showCatMenu, setShowCatMenu] = useState(false);
  const [editingTag, setEditingTag]   = useState(null);
  const [newCatName, setNewCatName]   = useState("");
  const [newSceneName, setNewScene]   = useState("");
  const dragRef  = useRef(null);
  const [dragState, setDragState]     = useState(null);

  const grouped = useMemo(() => {
    const g = {};
    categories.forEach(cat => {
      let its = items.filter(i => i.category===cat).sort((a,b) => (a.order||0)-(b.order||0));
      if (activeFilter==="必带") its = [...its.filter(i=>i.mustBring), ...its.filter(i=>!i.mustBring)];
      else if (activeFilter!=="全部") its = [...its.filter(i=>i.scenes?.includes(activeFilter)), ...its.filter(i=>!i.scenes?.includes(activeFilter))];
      if (its.length>0) g[cat] = its;
    });
    return g;
  }, [items, categories, activeFilter]);

  const handleSave = item => {
    if (!item.id) setItems(p => [...p, { ...item, id: Date.now(), order: p.filter(i=>i.category===item.category).length }]);
    else           setItems(p => p.map(i => i.id===item.id ? item : i));
    setEditingItem(null); setIsNew(false);
  };
  const handleDelete = id => { setItems(p => p.filter(i => i.id!==id)); setEditingItem(null); setIsNew(false); };

  const onDragStart = (e, item) => { dragRef.current=item; setDragState({ itemId:item.id }); e.dataTransfer.effectAllowed="move"; };
  const onDragOver  = (e, over, cat) => { e.preventDefault(); setDragState(p => ({ ...p, overItemId:over?.id, overCat:cat })); };
  const onDrop      = (e, over, dropCat) => {
    e.preventDefault();
    if (!dragRef.current||dragRef.current.id===over?.id) { dragRef.current=null; setDragState(null); return; }
    const dragged = dragRef.current;
    setItems(prev => {
      let upd = prev.map(i => i.id===dragged.id ? { ...i, category:dropCat } : i);
      const catItems = upd.filter(i => i.category===dropCat && i.id!==dragged.id);
      const oi = over ? catItems.findIndex(i => i.id===over.id) : catItems.length;
      catItems.splice(oi===-1 ? catItems.length : oi, 0, upd.find(i => i.id===dragged.id));
      catItems.forEach((item,idx) => { const ri=upd.findIndex(i=>i.id===item.id); if(ri!==-1) upd[ri]={...upd[ri],order:idx}; });
      return upd;
    });
    dragRef.current=null; setDragState(null);
  };

  const deleteCategory = cat => {
    if (categories.length<=1) return;
    const fallback = categories.find(c=>c!==cat)||"其他";
    setCategories(p => p.filter(c=>c!==cat));
    setItems(p => p.map(i => i.category===cat ? { ...i, category:fallback } : i));
  };
  const renameCategory = (old, nw) => {
    if (!nw.trim()||nw===old) { setEditingTag(null); return; }
    setCategories(p => p.map(c => c===old ? nw.trim() : c));
    setItems(p => p.map(i => i.category===old ? { ...i, category:nw.trim() } : i));
    setEditingTag(null);
  };
  const deleteScene = sid => {
    setScenes(p => p.filter(s=>s.id!==sid));
    setItems(p => p.map(i => ({ ...i, scenes:(i.scenes||[]).filter(s=>s!==sid) })));
  };
  const renameScene = (oldId, newLabel) => {
    if (!newLabel.trim()) { setEditingTag(null); return; }
    const nl = newLabel.trim();
    setScenes(p => p.map(s => s.id===oldId ? { ...s, label:nl, id:nl } : s));
    setItems(p => p.map(i => ({ ...i, scenes:(i.scenes||[]).map(s=>s===oldId?nl:s) })));
    setEditingTag(null);
  };

  return (
    <div style={{ display:"flex", flexDirection:"column", background:"#faf7f2" }}>
      {/* Sticky top bar */}
      <div style={{ background:"#fff", borderBottom:"1.5px solid rgba(0,0,0,0.07)", position:"sticky", top:0, zIndex:10 }}>
        <div style={{ padding:"10px 14px 4px" }}>
          <div style={{ display:"flex", gap:6, alignItems:"center", marginBottom:6 }}>
            <span style={{ fontSize:11, color:"#b0a090", flexShrink:0, width:28 }}>属性</span>
            {["全部","必带"].map(f => (
              <button key={f} onClick={() => setFilter(f)} style={{ padding:"4px 14px", borderRadius:20, border:"none", cursor:"pointer", fontSize:13,
                background: activeFilter===f ? "#2a2018" : "rgba(0,0,0,0.06)",
                color: activeFilter===f ? "#f5f0e8" : "#5a4a3a", fontWeight: activeFilter===f ? 700 : 400 }}>
                {f==="全部"?"所有":"必带"}
              </button>
            ))}
          </div>
          <div style={{ display:"flex", gap:6, alignItems:"center", overflowX:"auto", paddingBottom:2 }}>
            <span style={{ fontSize:11, color:"#b0a090", flexShrink:0, width:28 }}>场景</span>
            {scenes.map(s => (
              <button key={s.id} onClick={() => setFilter(s.id)} style={{ padding:"4px 14px", borderRadius:20, border:"none", cursor:"pointer", fontSize:13, whiteSpace:"nowrap", flexShrink:0,
                background: activeFilter===s.id ? s.color : `${s.color}20`,
                color: activeFilter===s.id ? "#fff" : s.color, fontWeight: activeFilter===s.id ? 700 : 500 }}>{s.label}</button>
            ))}
          </div>
        </div>
        <div style={{ padding:"4px 14px 10px", display:"flex", gap:6, alignItems:"center" }}>
          <span style={{ fontSize:11, color:"#b0a090", flexShrink:0, marginRight:2 }}>管理</span>
          <button onClick={() => setShowCatMenu(p => !p)} style={{ padding:"4px 12px", borderRadius:20, border:"1.5px solid rgba(0,0,0,0.1)",
            background: showCatMenu ? "#2a2018" : "transparent", color: showCatMenu ? "#f5f0e8" : "#5a4a3a", cursor:"pointer", fontSize:12, flexShrink:0 }}>分类 ▾</button>
        </div>
        {showCatMenu && (
          <div style={{ padding:"0 14px 14px", borderTop:"1px solid rgba(0,0,0,0.06)" }}>
            <div style={{ fontSize:10, fontWeight:700, color:"#9a8a7a", letterSpacing:1, marginBottom:8, marginTop:10, textTransform:"uppercase" }}>分类</div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6, marginBottom:12 }}>
              {categories.map(cat => (
                <div key={cat} style={{ display:"flex", alignItems:"center", gap:3, background:"#f0ece4", borderRadius:16, padding:"3px 3px 3px 10px" }}>
                  {editingTag?.type==="cat"&&editingTag.id===cat
                    ? <input autoFocus defaultValue={cat} onBlur={e=>renameCategory(cat,e.target.value)} onKeyDown={e=>{if(e.key==="Enter")renameCategory(cat,e.target.value);if(e.key==="Escape")setEditingTag(null);}} style={{ fontSize:12, border:"none", outline:"none", background:"transparent", width:60, color:"#2a2018" }} />
                    : <span onClick={()=>setEditingTag({type:"cat",id:cat})} style={{ fontSize:12, color:"#2a2018", cursor:"pointer" }}>{cat}</span>
                  }
                  <button onClick={()=>deleteCategory(cat)} style={{ background:"none", border:"none", cursor:"pointer", color:"#c0a090", fontSize:13, padding:"0 4px" }}>×</button>
                </div>
              ))}
              <input value={newCatName} onChange={e=>setNewCatName(e.target.value)}
                onKeyDown={e=>{if(e.key==="Enter"&&newCatName.trim()){setCategories(p=>[...p,newCatName.trim()]);setNewCatName("");}}}
                placeholder="+ 新分类"
                style={{ fontSize:12, padding:"3px 10px", borderRadius:16, border:"1.5px dashed rgba(0,0,0,0.15)", background:"transparent", outline:"none", width:70, color:"#2a2018" }} />
            </div>
            <div style={{ fontSize:10, fontWeight:700, color:"#9a8a7a", letterSpacing:1, marginBottom:8, textTransform:"uppercase" }}>场景</div>
            <div style={{ display:"flex", flexWrap:"wrap", gap:6 }}>
              {scenes.map(s => (
                <div key={s.id} style={{ display:"flex", alignItems:"center", gap:3, background:`${s.color}22`, borderRadius:16, padding:"3px 3px 3px 10px", border:`1px solid ${s.color}44` }}>
                  {editingTag?.type==="scene"&&editingTag.id===s.id
                    ? <input autoFocus defaultValue={s.label} onBlur={e=>renameScene(s.id,e.target.value)} onKeyDown={e=>{if(e.key==="Enter")renameScene(s.id,e.target.value);if(e.key==="Escape")setEditingTag(null);}} style={{ fontSize:12, border:"none", outline:"none", background:"transparent", width:60, color:"#2a2018" }} />
                    : <span onClick={()=>setEditingTag({type:"scene",id:s.id})} style={{ fontSize:12, color:s.color, fontWeight:600, cursor:"pointer" }}>{s.label}</span>
                  }
                  <button onClick={()=>deleteScene(s.id)} style={{ background:"none", border:"none", cursor:"pointer", color:`${s.color}88`, fontSize:13, padding:"0 4px" }}>×</button>
                </div>
              ))}
              <input value={newSceneName} onChange={e=>setNewScene(e.target.value)}
                onKeyDown={e=>{if(e.key==="Enter"&&newSceneName.trim()){const col=SCENE_PALETTE[scenes.length%SCENE_PALETTE.length];setScenes(p=>[...p,{id:newSceneName.trim(),label:newSceneName.trim(),color:col,dimColor:col+"88"}]);setNewScene("");}}}
                placeholder="+ 新场景"
                style={{ fontSize:12, padding:"3px 10px", borderRadius:16, border:"1.5px dashed rgba(0,0,0,0.15)", background:"transparent", outline:"none", width:70, color:"#2a2018" }} />
            </div>
          </div>
        )}
      </div>

      <div style={{ padding:"12px 14px 6px", display:"flex", justifyContent:"flex-end" }}>
        <button onClick={() => { setIsNew(true); setEditingItem({}); }} style={{ padding:"8px 16px", borderRadius:18, border:"none", background:"#2a2018", color:"#f5f0e8", fontSize:13, fontWeight:700, cursor:"pointer" }}>＋ 新增物品</button>
      </div>

      <div style={{ padding:"0 14px 40px" }}>
        {Object.entries(grouped).map(([cat, catItems]) => {
          const isCollapsed = collapsedCats[cat];
          const catColor    = CAT_COLORS[cat]||"#aaa";
          return (
            <div key={cat} style={{ marginBottom:16 }}>
              <div style={{ display:"flex", alignItems:"center", gap:7, marginBottom:6, padding:"4px 6px" }}
                onDragOver={e=>onDragOver(e,null,cat)} onDrop={e=>onDrop(e,null,cat)}>
                <div style={{ width:9, height:9, borderRadius:2, background:catColor }} />
                <span onClick={()=>setCollapsed(p=>({...p,[cat]:!p[cat]}))} style={{ fontSize:14, fontWeight:800, color:catColor, flex:1, letterSpacing:0.3, cursor:"pointer" }}>
                  {cat} <span style={{ fontWeight:400, color:"#ccc", fontSize:12 }}>{catItems.length}件</span>
                </span>
                <span onClick={()=>setCollapsed(p=>({...p,[cat]:!p[cat]}))} style={{ fontSize:13, color:"#ccc", display:"inline-block", transform:isCollapsed?"rotate(-90deg)":"rotate(0)", transition:"transform 0.2s", cursor:"pointer" }}>▾</span>
              </div>
              {!isCollapsed && (
                <div style={{ display:"flex", flexDirection:"column", gap:3 }}>
                  {catItems.map(item => {
                    const dimmed = activeFilter==="必带" ? !item.mustBring : activeFilter!=="全部" ? !item.scenes?.includes(activeFilter) : false;
                    return (
                      <div key={item.id} draggable
                        onDragStart={e=>onDragStart(e,item)} onDragOver={e=>onDragOver(e,item,cat)}
                        onDrop={e=>onDrop(e,item,cat)} onDragEnd={()=>{dragRef.current=null;setDragState(null);}}
                        style={{ display:"flex", alignItems:"center", gap:9, padding:"9px 11px", borderRadius:10,
                          background: dragState?.overItemId===item.id ? `${catColor}14` : "#fff",
                          border: dragState?.overItemId===item.id ? `1.5px solid ${catColor}55` : "1.5px solid rgba(0,0,0,0.05)",
                          opacity: dragState?.itemId===item.id ? 0.35 : dimmed ? 0.4 : 1,
                          cursor:"grab", boxShadow:"0 1px 3px rgba(0,0,0,0.04)" }}>
                        <span style={{ color:"rgba(0,0,0,0.18)", fontSize:15, userSelect:"none" }}>⠿</span>
                        <span style={{ flex:1, fontSize:15, color:"#2a2018" }}>{item.name}</span>
                        {item.mustBring && <span style={{ fontSize:10, padding:"2px 6px", borderRadius:7, background:"#ffe8e8", color:"#d05050", fontWeight:700 }}>必带</span>}
                        <span style={{ fontSize:10, color:"#ccc" }}>{item.scenes?.length||0}场景</span>
                        <button onClick={()=>{setEditingItem(item);setIsNew(false);}} style={{ background:"none", border:"none", cursor:"pointer", color:"#c0b0a0", fontSize:14, padding:"2px 5px" }}>✎</button>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {editingItem!==null && (
        <ItemEditModal item={isNew?null:editingItem} categories={categories} scenes={scenes}
          onSave={handleSave} onDelete={handleDelete} onClose={()=>{setEditingItem(null);setIsNew(false);}} />
      )}
    </div>
  );
}

// ─── HISTORY PAGE ─────────────────────────────────────────────────────────────
function HistoryPage({ items, scenes, history, setHistory, userId }) {
  const [openId, setOpenId] = useState(null);

  const del = async (id, e) => {
    e.stopPropagation();
    const u = history.filter(h => h.id !== id);
    setHistory(u);
    lsSet("pli4_hist", u);
    if (userId) { try { await sb.deleteRow("history","local_id",id); } catch {} }
    if (openId===id) setOpenId(null);
  };
  const clearAll = async () => {
    setHistory([]); lsSet("pli4_hist",[]);
    if (userId) { try { await sb._req("DELETE",`/rest/v1/history?user_id=eq.${userId}`,undefined); } catch {} }
    setOpenId(null);
  };
  const fmt = iso => {
    const d = new Date(iso);
    return `${d.getFullYear()}/${String(d.getMonth()+1).padStart(2,"0")}/${String(d.getDate()).padStart(2,"0")}  ${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
  };

  if (!history.length) {
    return (
      <div style={{ background:"#faf7f2", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", padding:40, minHeight:300 }}>
        <div style={{ fontSize:48, marginBottom:14 }}>📭</div>
        <p style={{ color:"#8a7a6a", fontSize:15, fontFamily:"'Noto Serif SC',serif" }}>暂无出行记录</p>
        <p style={{ color:"#b0a090", fontSize:13, marginTop:6 }}>完成打包并保存后会出现在这里</p>
      </div>
    );
  }

  return (
    <div style={{ background:"#faf7f2", padding:"14px 14px 40px" }}>
      <div style={{ display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:12 }}>
        <span style={{ fontSize:12, color:"#b0a090" }}>共 {history.length} 条记录</span>
        <button onClick={clearAll} style={{ background:"none", border:"1px solid #f0c0c0", color:"#e07070", padding:"4px 12px", borderRadius:9, cursor:"pointer", fontSize:12 }}>清空</button>
      </div>
      <div style={{ display:"flex", flexDirection:"column", gap:9 }}>
        {history.map(entry => {
          const isOpen = openId===entry.id;
          const sceneObjs = (entry.scenes||[]).map(sid=>scenes.find(s=>s.id===sid)).filter(Boolean);
          const checkedItems = (entry.checkedIds||[]).map(id=>items.find(i=>i.id===id)).filter(Boolean);
          const byCategory = {};
          checkedItems.forEach(item => { if(!byCategory[item.category])byCategory[item.category]=[]; byCategory[item.category].push(item); });
          const mustItems = checkedItems.filter(i=>i.mustBring);
          const oneTimeNames = (entry.oneTimeItems||[]).map(i=>i.name);
          const excludedNames = (entry.excludedIds||[]).map(id=>items.find(i=>i.id===id)?.name).filter(Boolean);
          return (
            <div key={entry.id} style={{ borderRadius:14, border:"1.5px solid rgba(0,0,0,0.07)", background:"#fff", overflow:"hidden", boxShadow:"0 2px 8px rgba(0,0,0,0.04)" }}>
              <div onClick={()=>setOpenId(isOpen?null:entry.id)} style={{ padding:"12px 14px", cursor:"pointer", display:"flex", justifyContent:"space-between", alignItems:"flex-start", borderBottom:isOpen?"1px solid rgba(0,0,0,0.06)":"none", background:isOpen?"#f9f6f0":"#fff" }}>
                <div style={{ flex:1 }}>
                  <div style={{ fontWeight:700, fontSize:14, color:"#2a2018", marginBottom:3, fontFamily:"'Noto Serif SC',serif" }}>{entry.label||"出行记录"}</div>
                  <div style={{ fontSize:11, color:"#b0a090", marginBottom:7 }}>{fmt(entry.date)}</div>
                  <div style={{ display:"flex", gap:5, flexWrap:"wrap" }}>
                    {sceneObjs.map(s=><span key={s.id} style={{ fontSize:11, padding:"2px 8px", borderRadius:9, background:`${s.color}20`, color:s.color, fontWeight:600 }}>{s.label}</span>)}
                    <span style={{ fontSize:11, padding:"2px 8px", borderRadius:9, background:"#e8f5ee", color:"#4caf50", fontWeight:600 }}>✓ {entry.totalItems||checkedItems.length}件</span>
                    {entry.excludedIds?.length>0&&<span style={{ fontSize:11, padding:"2px 8px", borderRadius:9, background:"#f5f5f5", color:"#bbb" }}>跳过{entry.excludedIds.length}件</span>}
                  </div>
                </div>
                <div style={{ display:"flex", alignItems:"center", gap:7, marginLeft:8 }}>
                  <button onClick={e=>del(entry.id,e)} style={{ background:"none", border:"none", cursor:"pointer", color:"#ddd", fontSize:15 }}>✕</button>
                  <span style={{ color:"#ccc", fontSize:13, display:"inline-block", transform:isOpen?"rotate(180deg)":"rotate(0deg)", transition:"transform 0.2s" }}>▼</span>
                </div>
              </div>
              {isOpen && (
                <div style={{ padding:"12px 14px 14px", background:"#fdfaf6" }}>
                  {mustItems.length>0&&<div style={{ marginBottom:12 }}><div style={{ fontSize:10, fontWeight:700, color:"#d05050", letterSpacing:1.2, marginBottom:6, textTransform:"uppercase" }}>必带</div><div style={{ display:"flex", flexWrap:"wrap", gap:4 }}>{mustItems.map(i=><span key={i.id} style={{ fontSize:12, padding:"2px 9px", borderRadius:7, background:"#fff0f0", color:"#d05050", border:"1px solid #ffd0d0" }}>{i.name}</span>)}</div></div>}
                  {Object.entries(byCategory).map(([cat,its])=>(
                    <div key={cat} style={{ marginBottom:9 }}>
                      <div style={{ display:"flex", alignItems:"center", gap:5, marginBottom:4 }}>
                        <div style={{ width:7, height:7, borderRadius:2, background:CAT_COLORS[cat]||"#aaa" }} />
                        <span style={{ fontSize:10, fontWeight:700, color:CAT_COLORS[cat]||"#888", letterSpacing:0.5 }}>{cat}</span>
                      </div>
                      <div style={{ display:"flex", flexWrap:"wrap", gap:4, paddingLeft:12 }}>{its.map(i=><span key={i.id} style={{ fontSize:12, padding:"2px 9px", borderRadius:7, background:"#f0f0f0", color:"#5a5a5a" }}>{i.name}</span>)}</div>
                    </div>
                  ))}
                  {oneTimeNames.length>0&&<div style={{ marginBottom:9 }}><div style={{ fontSize:10, fontWeight:700, color:"#b08030", letterSpacing:1.2, marginBottom:5, textTransform:"uppercase" }}>临时添加</div><div style={{ display:"flex", flexWrap:"wrap", gap:4 }}>{oneTimeNames.map(n=><span key={n} style={{ fontSize:12, padding:"2px 9px", borderRadius:7, background:"#fff8e8", color:"#b08030", border:"1px solid #ffe0a0" }}>{n}</span>)}</div></div>}
                  {excludedNames.length>0&&<div style={{ paddingTop:8, borderTop:"1px solid rgba(0,0,0,0.06)" }}><div style={{ fontSize:10, color:"#ccc", marginBottom:4 }}>此次未带</div><div style={{ fontSize:12, color:"#ccc" }}>{excludedNames.join("、")}</div></div>}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}

// ─── PACKING PAGE ─────────────────────────────────────────────────────────────
function PackingPage({ items, setItems, categories, scenes, history, setHistory, userId }) {
  const [selectedScenes, setSelectedScenes] = useState([]);
  const [checked,        setChecked]        = useState({});
  const [excluded,       setExcluded]       = useState({});
  const [oneTimeItems,   setOneTime]        = useState([]);
  const [newItemName,    setNewName]        = useState("");
  const [onlyMust,       setOnlyMust]       = useState(false);
  const [collapsedCats,  setCollapsed]      = useState({});
  const [editingItem,    setEditingItem]    = useState(null);
  const [showSaveDlg,    setShowSave]       = useState(false);
  const [saveLabel,      setSaveLabel]      = useState("");
  const [justSaved,      setJustSaved]      = useState(false);

  const toggleScene = sid => setSelectedScenes(p => p.includes(sid) ? p.filter(s=>s!==sid) : [...p,sid]);

  const filteredItems = useMemo(() => {
    let its = selectedScenes.length>0 ? items.filter(i=>i.scenes?.some(s=>selectedScenes.includes(s))) : items;
    if (onlyMust) its = its.filter(i=>i.mustBring);
    return its;
  }, [items, selectedScenes, onlyMust]);

  const allItems = useMemo(() => [
    ...filteredItems.filter(i=>!excluded[i.id]),
    ...oneTimeItems.filter(i=>!excluded[i.id]),
  ], [filteredItems, excluded, oneTimeItems]);

  const groupedItems = useMemo(() => {
    const g = {};
    [...categories,"临时"].forEach(cat => {
      const its = allItems.filter(i=>i.category===cat);
      if (its.length>0) g[cat] = { unc:its.filter(i=>!checked[i.id]), chk:its.filter(i=>checked[i.id]) };
    });
    return g;
  }, [allItems, checked, categories]);

  const progress = useMemo(() => {
    const total=allItems.length, done=allItems.filter(i=>checked[i.id]).length;
    return { total, done, pct: total ? Math.round(done/total*100) : 0 };
  }, [allItems, checked]);

  const toggleCheck   = id => setChecked(p => ({ ...p, [id]:!p[id] }));
  const toggleExclude = id => {
    setExcluded(p => ({ ...p, [id]:!p[id] }));
    if (checked[id]) setChecked(p => { const n={...p}; delete n[id]; return n; });
  };
  const selectAll = cat => {
    const g = groupedItems[cat]; if (!g) return;
    const all = [...g.unc,...g.chk];
    if (g.unc.length===0) setChecked(p => { const n={...p}; all.forEach(i=>delete n[i.id]); return n; });
    else                  setChecked(p => { const n={...p}; g.unc.forEach(i=>{n[i.id]=true;}); return n; });
  };
  const addOneTime = () => {
    if (!newItemName.trim()) return;
    setOneTime(p => [...p, { id:`tmp-${Date.now()}`, name:newItemName.trim(), category:"临时", mustBring:false, scenes:[] }]);
    setNewName("");
  };

  const handleSaveHistory = async () => {
    const label = saveLabel.trim() || `出行记录 ${new Date().toLocaleDateString("zh-CN")}`;
    const entry = {
      id: Date.now(), date: new Date().toISOString(), label, scenes: selectedScenes,
      checkedIds:  Object.keys(checked).filter(k=>checked[k]).map(k=>isNaN(k)?k:Number(k)),
      excludedIds: Object.keys(excluded).filter(k=>excluded[k]).map(k=>isNaN(k)?k:Number(k)),
      oneTimeItems, totalItems: Object.keys(checked).filter(k=>checked[k]).length,
    };
    const newHistory = [entry, ...history].slice(0,30);
    setHistory(newHistory);
    lsSet("pli4_hist", newHistory);

    if (userId) {
      try {
        await sb._req("POST", "/rest/v1/history", {
          user_id: userId, local_id: entry.id, label: entry.label,
          date: entry.date, scenes: entry.scenes,
          checked_ids: entry.checkedIds, excluded_ids: entry.excludedIds,
          one_time_items: entry.oneTimeItems, total_items: entry.totalItems,
        });
      } catch {}
    }

    setShowSave(false); setSaveLabel("");
    setJustSaved(true); setTimeout(() => setJustSaved(false), 2200);
  };

  const excCount = Object.keys(excluded).filter(k=>excluded[k]).length;

  return (
    <div style={{ display:"flex", flex:1, minHeight:0, background:"#faf7f2", overflow:"hidden" }}>
      {/* Left spine */}
      <div style={{ width:62, flexShrink:0, background:"#ede8de", borderRight:"2px solid rgba(0,0,0,0.08)", display:"flex", flexDirection:"column", boxShadow:"inset -3px 0 8px rgba(0,0,0,0.06)", position:"relative", zIndex:2 }}>
        {[0.1,0.25,0.42,0.58,0.74,0.88].map(y=>(
          <div key={y} style={{ position:"absolute", left:"50%", top:`${y*100}%`, transform:"translate(-50%,-50%)", width:6, height:6, borderRadius:"50%", background:"rgba(0,0,0,0.12)", zIndex:3 }} />
        ))}
        <div style={{ paddingTop:16, display:"flex", flexDirection:"column", gap:2 }}>
          {scenes.map(s => {
            const active = selectedScenes.includes(s.id);
            return (
              <div key={s.id} onClick={()=>toggleScene(s.id)} style={{ position:"relative", cursor:"pointer", margin:"2px 0" }}>
                <div style={{ marginLeft:active?0:4, padding:"12px 0 12px 6px", background:active?s.color:s.dimColor+"55", borderRadius:active?"6px 0 0 6px":"4px 0 0 4px", display:"flex", flexDirection:"column", alignItems:"center", transition:"all 0.2s", boxShadow:active?"2px 0 8px rgba(0,0,0,0.15)":"none", ...(active?{marginRight:-2,zIndex:5}:{}) }}>
                  <span style={{ fontSize:12, fontWeight:700, lineHeight:1.4, color:active?"#fff":s.color, writingMode:"vertical-rl", textOrientation:"mixed", letterSpacing:1.5 }}>{s.label}</span>
                </div>
              </div>
            );
          })}
        </div>
        <div style={{ marginTop:"auto", paddingBottom:20, display:"flex", flexDirection:"column", gap:2, alignItems:"center" }}>
          <div style={{ width:"80%", height:1, background:"rgba(0,0,0,0.1)", marginBottom:8 }} />
          <button onClick={()=>setOnlyMust(false)} style={{ width:48, padding:"7px 0", border:"none", cursor:"pointer", borderRadius:6, background:!onlyMust?"rgba(0,0,0,0.08)":"transparent", color:!onlyMust?"#2a2018":"#9a8a7a", fontSize:12, fontWeight:700 }}>所有</button>
          <button onClick={()=>setOnlyMust(true)}  style={{ width:48, padding:"7px 0", border:"none", cursor:"pointer", borderRadius:6, background:onlyMust?"#ffe0e0":"transparent",  color:onlyMust?"#d05050":"#9a8a7a", fontSize:12, fontWeight:700 }}>必带</button>
        </div>
      </div>

      {/* Right page */}
      <div style={{ flex:1, overflowY:"auto", position:"relative", background:"#faf7f2" }}>
        <div style={{ position:"absolute", left:38, top:0, bottom:0, width:1, background:"rgba(220,100,100,0.15)", pointerEvents:"none", zIndex:1 }} />

        {/* Sticky progress + add */}
        <div style={{ position:"sticky", top:0, zIndex:10, background:"rgba(250,247,242,0.96)", backdropFilter:"blur(4px)", borderBottom:"1px solid rgba(0,0,0,0.07)", padding:"8px 12px 8px 48px" }}>
          {allItems.length>0&&(
            <div style={{ marginBottom:7 }}>
              <div style={{ display:"flex", justifyContent:"space-between", marginBottom:4 }}>
                <span style={{ fontSize:11, color:"#9a8a7a" }}>{progress.done}/{progress.total} 已打包{excCount>0&&<span style={{ color:"#ccc" }}> · 跳过{excCount}</span>}</span>
                <span style={{ fontSize:11, fontWeight:700, color:progress.pct===100?"#4caf50":"#9a8a7a" }}>{progress.pct}%</span>
              </div>
              <div style={{ height:3, borderRadius:3, background:"rgba(0,0,0,0.07)" }}>
                <div style={{ height:"100%", borderRadius:3, width:`${progress.pct}%`, transition:"width 0.4s ease", background:progress.pct===100?"#4caf50":"#8a7a6a" }} />
              </div>
              {progress.pct===100&&<div style={{ marginTop:5, fontSize:12, fontWeight:700, color:"#4caf50", textAlign:"center" }}>🎉 搞定！出发吧！</div>}
            </div>
          )}
          <div style={{ display:"flex", gap:7 }}>
            <input value={newItemName} onChange={e=>setNewName(e.target.value)} onKeyDown={e=>e.key==="Enter"&&addOneTime()}
              placeholder="+ 添加此次专属物品…"
              style={{ flex:1, padding:"7px 11px", borderRadius:14, border:"1px solid rgba(0,0,0,0.1)", background:"#fff", color:"#2a2018", fontSize:13, outline:"none", fontFamily:"inherit" }} />
            <button onClick={addOneTime} style={{ padding:"7px 14px", borderRadius:14, border:"none", background:"#2a2018", color:"#f5f0e8", cursor:"pointer", fontSize:13, fontWeight:700 }}>添加</button>
          </div>
        </div>

        {/* Items */}
        <div style={{ padding:"6px 12px 140px 48px" }}>
          {Object.entries(groupedItems).map(([cat,{unc,chk}]) => {
            const all = [...unc,...chk];
            const isCollapsed = collapsedCats[cat];
            const catColor    = CAT_COLORS[cat]||"#888";
            const allChecked  = unc.length===0&&chk.length>0;
            return (
              <div key={cat} style={{ marginTop:14 }}>
                <div style={{ display:"flex", alignItems:"center", gap:6, marginBottom:4, paddingBottom:2, borderBottom:`1.5px solid ${catColor}33` }}>
                  <div style={{ width:8, height:8, borderRadius:2, background:catColor, flexShrink:0 }} />
                  <span onClick={()=>setCollapsed(p=>({...p,[cat]:!p[cat]}))} style={{ fontSize:14, fontWeight:800, color:catColor, flex:1, cursor:"pointer", letterSpacing:0.3, userSelect:"none" }}>{cat}</span>
                  <span style={{ fontSize:12, color:"#ccc" }}>{chk.length}/{all.length}</span>
                  <button onClick={()=>selectAll(cat)} style={{ fontSize:10, padding:"2px 8px", borderRadius:8, border:"none", cursor:"pointer", background:allChecked?"#e8f5ee":"rgba(0,0,0,0.05)", color:allChecked?"#4caf50":"#9a8a7a", fontWeight:600 }}>{allChecked?"取消全选":"全选"}</button>
                  <span onClick={()=>setCollapsed(p=>({...p,[cat]:!p[cat]}))} style={{ fontSize:12, color:"#ccc", cursor:"pointer", display:"inline-block", transform:isCollapsed?"rotate(-90deg)":"rotate(0)", transition:"transform 0.18s" }}>▾</span>
                </div>
                {!isCollapsed&&(
                  <div style={{ display:"flex", flexDirection:"column" }}>
                    {all.map(item=>(
                      <div key={item.id} style={{ display:"flex", alignItems:"center", gap:9, padding:"5px 4px", borderBottom:"1px solid rgba(180,165,140,0.15)", minHeight:28 }}>
                        <div onClick={()=>toggleCheck(item.id)} style={{ width:17, height:17, borderRadius:4, flexShrink:0, cursor:"pointer", border:`1.5px solid ${checked[item.id]?catColor:"rgba(0,0,0,0.18)"}`, background:checked[item.id]?catColor:"transparent", display:"flex", alignItems:"center", justifyContent:"center", transition:"all 0.12s" }}>
                          {checked[item.id]&&<span style={{ color:"#fff", fontSize:10, fontWeight:900, lineHeight:1 }}>✓</span>}
                        </div>
                        <span onClick={()=>!String(item.id).startsWith("tmp-")&&setEditingItem(item)}
                          style={{ flex:1, fontSize:15, color:"#2a2018", textDecoration:checked[item.id]?"line-through":"none", opacity:checked[item.id]?0.38:1, cursor:String(item.id).startsWith("tmp-")?"default":"pointer", transition:"all 0.12s" }}>
                          {item.name}
                        </span>
                        {item.mustBring&&!checked[item.id]&&<span style={{ fontSize:9, padding:"1px 5px", borderRadius:6, background:"#ffe8e8", color:"#d05050", fontWeight:700, flexShrink:0 }}>必带</span>}
                        <button onClick={()=>toggleExclude(item.id)} style={{ background:"none", border:"none", cursor:"pointer", color:"rgba(0,0,0,0.12)", fontSize:12, padding:"1px 3px", flexShrink:0 }}>✕</button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            );
          })}

          {excCount>0&&(
            <div style={{ marginTop:20, paddingTop:10, borderTop:"1px dashed rgba(0,0,0,0.1)" }}>
              <div style={{ fontSize:11, color:"#ccc", marginBottom:6 }}>此次不带（{excCount}件）</div>
              {[...items,...oneTimeItems].filter(i=>excluded[i.id]).map(item=>(
                <div key={item.id} style={{ display:"flex", alignItems:"center", gap:8, padding:"4px 0", opacity:0.45 }}>
                  <span style={{ flex:1, fontSize:13, color:"#8a7a6a", textDecoration:"line-through" }}>{item.name}</span>
                  <button onClick={()=>toggleExclude(item.id)} style={{ background:"none", border:"none", cursor:"pointer", color:"#8a7a6a", fontSize:12 }}>恢复</button>
                </div>
              ))}
            </div>
          )}

          {allItems.length===0&&(
            <div style={{ textAlign:"center", padding:"44px 0 20px" }}>
              <div style={{ fontSize:36, marginBottom:10 }}>🧳</div>
              <p style={{ color:"#9a8a7a", fontSize:14, fontFamily:"'Noto Serif SC',serif" }}>
                {selectedScenes.length===0 ? "← 点击左侧选择出行场景" : "该场景下暂无物品"}
              </p>
            </div>
          )}
        </div>

        {/* Bottom actions */}
        {allItems.length>0&&(
          <div style={{ position:"sticky", bottom:0, display:"flex", gap:10, padding:"10px 12px", background:"linear-gradient(0deg,rgba(250,247,242,0.98) 55%,transparent)", zIndex:10 }}>
            <button onClick={()=>{setChecked({});setExcluded({});setOneTime([]);setSelectedScenes([]);}} style={{ flex:1, padding:"10px", borderRadius:11, border:"1.5px solid rgba(0,0,0,0.1)", background:"transparent", color:"#8a7a6a", cursor:"pointer", fontSize:13 }}>重置</button>
            <button onClick={()=>setShowSave(true)} style={{ flex:2, padding:"10px", borderRadius:11, border:"none", background:justSaved?"#4caf50":"#2a2018", color:"#f5f0e8", cursor:"pointer", fontSize:14, fontWeight:700, transition:"background 0.3s" }}>
              {justSaved?"✓ 已保存！":"保存记录"}
            </button>
          </div>
        )}

        {/* Save dialog */}
        {showSaveDlg&&(
          <div onClick={e=>e.target===e.currentTarget&&setShowSave(false)} style={{ position:"fixed", inset:0, zIndex:200, background:"rgba(0,0,0,0.45)", backdropFilter:"blur(5px)", display:"flex", alignItems:"center", justifyContent:"center", padding:24 }}>
            <div style={{ width:"100%", maxWidth:350, background:"#faf7f2", borderRadius:18, padding:22, boxShadow:"0 16px 48px rgba(0,0,0,0.18)" }}>
              <h3 style={{ margin:"0 0 14px", fontSize:16, fontWeight:700, fontFamily:"'Noto Serif SC',serif", color:"#2a2018" }}>保存出行记录</h3>
              <input value={saveLabel} onChange={e=>setSaveLabel(e.target.value)}
                placeholder={`出行记录 ${new Date().toLocaleDateString("zh-CN")}`}
                style={{ width:"100%", padding:"10px 13px", borderRadius:11, border:"1.5px solid rgba(0,0,0,0.1)", background:"#fff", color:"#2a2018", fontSize:13, outline:"none", marginBottom:14, boxSizing:"border-box", fontFamily:"inherit" }} />
              <div style={{ display:"flex", gap:9 }}>
                <button onClick={()=>setShowSave(false)} style={{ flex:1, padding:"10px", borderRadius:11, border:"1.5px solid rgba(0,0,0,0.1)", background:"transparent", color:"#8a7a6a", cursor:"pointer", fontSize:13 }}>取消</button>
                <button onClick={handleSaveHistory} style={{ flex:2, padding:"10px", borderRadius:11, border:"none", background:"#2a2018", color:"#f5f0e8", cursor:"pointer", fontSize:13, fontWeight:700 }}>保存</button>
              </div>
            </div>
          </div>
        )}
      </div>

      {editingItem&&(
        <ItemEditModal item={editingItem} categories={categories} scenes={scenes}
          onSave={updated=>{setItems(p=>p.map(i=>i.id===updated.id?updated:i));setEditingItem(null);}}
          onDelete={id=>{setItems(p=>p.filter(i=>i.id!==id));setEditingItem(null);}}
          onClose={()=>setEditingItem(null)} />
      )}
    </div>
  );
}

// ─── APP ─────────────────────────────────────────────────────────────────────
const NAV = [
  { id:"pack",    label:"打包",   emoji:"🧳" },
  { id:"manage",  label:"物品库", emoji:"📦" },
  { id:"history", label:"历史",   emoji:"📋" },
];

export default function App() {
  const [showSplash,  setShowSplash]  = useState(true);
  const [page,        setPage]        = useState("pack");
  const [user,        setUser]        = useState(() => {
    try { const u = localStorage.getItem("sb_user"); return u ? JSON.parse(u) : null; } catch { return null; }
  });
  const [syncStatus,  setSyncStatus]  = useState("idle");
  const [loadingCloud, setLoadingCloud] = useState(false);

  // Data state – always starts from localStorage, then gets overwritten by cloud on login
  const [items,      setItemsRaw]      = useState(() => lsGet("pli4_items",  DEFAULT_ITEMS.map(i=>({...i}))));
  const [categories, setCategoriesRaw] = useState(() => lsGet("pli4_cats",   [...DEFAULT_CATEGORIES]));
  const [scenes,     setScenesRaw]     = useState(() => lsGet("pli4_scenes", [...DEFAULT_SCENES]));
  const [history,    setHistoryRaw]    = useState(() => lsGet("pli4_hist",   []));

  // ── Cloud sync wrappers ───────────────────────────────────────────────────
  const syncTimer = useRef(null);

  const pushConfig = useCallback(async (cats, scns, uid) => {
    if (!uid) return;
    setSyncStatus("syncing");
    try {
      await sb._req("POST", "/rest/v1/user_config?on_conflict=user_id", {
        user_id: uid, categories: cats, scenes: scns, updated_at: new Date().toISOString(),
      });
      setSyncStatus("ok");
    } catch { setSyncStatus("error"); }
  }, []);

  const pushItems = useCallback(async (its, uid) => {
    if (!uid) return;
    setSyncStatus("syncing");
    try {
      const rows = its.map(i => itemToRow(i, uid));
      if (rows.length > 0) await sb.upsertItems(rows);
      setSyncStatus("ok");
    } catch { setSyncStatus("error"); }
  }, []);

  // Debounced setters that also sync to cloud
  const setItems = useCallback((updater) => {
    setItemsRaw(prev => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      lsSet("pli4_items", next);
      if (user) {
        clearTimeout(syncTimer.current);
        syncTimer.current = setTimeout(() => pushItems(next, user.id), 800);
      }
      return next;
    });
  }, [user, pushItems]);

  const setCategories = useCallback((updater) => {
    setItemsRaw(prevItems => {  // need current items to push combined config
      setCategoriesRaw(prevCats => {
        const next = typeof updater === "function" ? updater(prevCats) : updater;
        lsSet("pli4_cats", next);
        setScenesRaw(prevScenes => {
          if (user) pushConfig(next, prevScenes, user.id);
          return prevScenes;
        });
        return next;
      });
      return prevItems;
    });
  }, [user, pushConfig]);

  const setScenes = useCallback((updater) => {
    setScenesRaw(prev => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      lsSet("pli4_scenes", next);
      setCategoriesRaw(prevCats => {
        if (user) pushConfig(prevCats, next, user.id);
        return prevCats;
      });
      return next;
    });
  }, [user, pushConfig]);

  const setHistory = useCallback((updater) => {
    setHistoryRaw(prev => {
      const next = typeof updater === "function" ? updater(prev) : updater;
      lsSet("pli4_hist", next);
      return next;
    });
  }, []);

  // ── Load cloud data after login ───────────────────────────────────────────
  const loadCloudData = useCallback(async (uid) => {
    setLoadingCloud(true);
    try {
      // Items
      const rows = await sb.select("items", `user_id=eq.${uid}`);
      if (rows && rows.length > 0) {
        const its = rows.map(rowToItem);
        setItemsRaw(its); lsSet("pli4_items", its);
      } else {
        // First login: push defaults to cloud
        await pushItems(items, uid);
      }
      // Config
      const cfgs = await sb.select("user_config", `user_id=eq.${uid}`);
      if (cfgs && cfgs.length > 0) {
        const cfg = cfgs[0];
        setCategoriesRaw(cfg.categories); lsSet("pli4_cats",   cfg.categories);
        setScenesRaw(cfg.scenes);         lsSet("pli4_scenes", cfg.scenes);
      } else {
        await pushConfig(categories, scenes, uid);
      }
      // History
      const hist = await sb.select("history", `user_id=eq.${uid}&order=date.desc`);
      if (hist && hist.length > 0) {
        const h = hist.map(r => ({
          id: r.local_id, date: r.date, label: r.label, scenes: r.scenes,
          checkedIds: r.checked_ids, excludedIds: r.excluded_ids,
          oneTimeItems: r.one_time_items, totalItems: r.total_items,
        }));
        setHistoryRaw(h); lsSet("pli4_hist", h);
      }
    } catch (e) {
      console.warn("Cloud load failed, using local data", e);
    } finally { setLoadingCloud(false); }
  }, []); // eslint-disable-line

  // ── Auth handlers ─────────────────────────────────────────────────────────
  const handleAuth = useCallback(async (u) => {
    setUser(u);
    await loadCloudData(u.id);
  }, [loadCloudData]);

  const handleSignOut = useCallback(async () => {
    await sb.signOut();
    setUser(null);
    // Reset to local data (already in localStorage)
    setItemsRaw(lsGet("pli4_items",  DEFAULT_ITEMS.map(i=>({...i}))));
    setCategoriesRaw(lsGet("pli4_cats",   [...DEFAULT_CATEGORIES]));
    setScenesRaw(lsGet("pli4_scenes", [...DEFAULT_SCENES]));
    setHistoryRaw(lsGet("pli4_hist",  []));
  }, []);

  // ── Try refresh token on mount ────────────────────────────────────────────
  useEffect(() => {
    if (!user) {
      sb.refreshSession().then(d => {
        if (d) {
          const u = d.user || JSON.parse(localStorage.getItem("sb_user") || "null");
          if (u) { localStorage.setItem("sb_user", JSON.stringify(u)); setUser(u); loadCloudData(u.id); }
        }
      });
    }
  }, []); // eslint-disable-line

  const configured = SUPABASE_URL !== "YOUR_SUPABASE_URL";

  return (
    <div style={{ height:"100vh", fontFamily:"'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif", color:"#2a2018", maxWidth:600, margin:"0 auto", background:"#faf7f2", display:"flex", flexDirection:"column", overflow:"hidden" }}>
      {showSplash && <SplashScreen onDone={() => setShowSplash(false)} />}

      {/* Loading overlay */}
      {loadingCloud && (
        <div style={{ position:"fixed", inset:0, zIndex:500, background:"rgba(250,247,242,0.92)", display:"flex", flexDirection:"column", alignItems:"center", justifyContent:"center", gap:14 }}>
          <div style={{ fontSize:32 }}>☁️</div>
          <div style={{ fontSize:14, color:"#8a7a6a", fontFamily:"'Noto Serif SC',serif" }}>正在从云端加载数据…</div>
        </div>
      )}

      {/* Show auth page if not configured or not logged in */}
      {configured && !user ? (
        <>
          {/* Header */}
          <div style={{ padding:"12px 16px 10px", borderBottom:"1.5px solid rgba(0,0,0,0.07)", background:"#faf7f2", flexShrink:0, display:"flex", alignItems:"center", gap:9 }}>
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
              <rect x="8" y="10" width="12" height="14" rx="2" fill="#2a2018"/>
              <rect x="10" y="7" width="8" height="5" rx="1.5" fill="none" stroke="#2a2018" strokeWidth="1.5"/>
              <rect x="11" y="14" width="6" height="6" rx="1" fill="#faf7f2"/>
              <line x1="14" y1="14" x2="14" y2="20" stroke="#2a2018" strokeWidth="1"/>
              <circle cx="9" cy="24" r="1.5" fill="#8a7a6a"/><circle cx="19" cy="24" r="1.5" fill="#8a7a6a"/>
            </svg>
            <span style={{ fontSize:19, fontWeight:900, fontFamily:"'Noto Serif SC','STSong',serif", letterSpacing:2, color:"#2a2018" }}>理行李</span>
            <span style={{ fontSize:10, color:"#b0a090", marginLeft:4, letterSpacing:2, fontFamily:"Georgia,serif", textTransform:"uppercase" }}>packing list</span>
          </div>
          <AuthPage onAuth={handleAuth} />
        </>
      ) : (
        <>
          {/* Header */}
          <div style={{ padding:"10px 16px 8px", borderBottom:"1.5px solid rgba(0,0,0,0.07)", background:"#faf7f2", flexShrink:0, display:"flex", alignItems:"center", gap:9 }}>
            <svg width="26" height="26" viewBox="0 0 28 28" fill="none">
              <rect x="8" y="10" width="12" height="14" rx="2" fill="#2a2018"/>
              <rect x="10" y="7" width="8" height="5" rx="1.5" fill="none" stroke="#2a2018" strokeWidth="1.5"/>
              <rect x="11" y="14" width="6" height="6" rx="1" fill="#faf7f2"/>
              <line x1="14" y1="14" x2="14" y2="20" stroke="#2a2018" strokeWidth="1"/>
              <circle cx="9" cy="24" r="1.5" fill="#8a7a6a"/><circle cx="19" cy="24" r="1.5" fill="#8a7a6a"/>
            </svg>
            <span style={{ fontSize:19, fontWeight:900, fontFamily:"'Noto Serif SC','STSong',serif", letterSpacing:2, color:"#2a2018" }}>理行李</span>
            <span style={{ fontSize:10, color:"#b0a090", marginLeft:4, letterSpacing:2, fontFamily:"Georgia,serif", textTransform:"uppercase" }}>packing list</span>
            <div style={{ flex:1 }} />
            {user && <SyncDot status={syncStatus} />}
            {user && (
              <button onClick={handleSignOut} style={{ fontSize:11, color:"#b0a090", background:"none", border:"1px solid rgba(0,0,0,0.1)", borderRadius:8, padding:"3px 8px", cursor:"pointer" }}>
                退出
              </button>
            )}
          </div>

          {/* Page content */}
          <div style={{ flex:1, minHeight:0, display:"flex", flexDirection:"column", overflow:"hidden" }}>
            {page==="pack"    && <PackingPage items={items} setItems={setItems} categories={categories} scenes={scenes} history={history} setHistory={setHistory} userId={user?.id} />}
            {page==="manage"  && <div style={{ flex:1, overflowY:"auto" }}><ManagePage items={items} setItems={setItems} categories={categories} setCategories={setCategories} scenes={scenes} setScenes={setScenes} /></div>}
            {page==="history" && <div style={{ flex:1, overflowY:"auto" }}><HistoryPage items={items} scenes={scenes} history={history} setHistory={setHistory} userId={user?.id} /></div>}
          </div>

          {/* Bottom nav */}
          <div style={{ borderTop:"1.5px solid rgba(0,0,0,0.07)", background:"#faf7f2", display:"flex", flexShrink:0 }}>
            {NAV.map(n => (
              <button key={n.id} onClick={()=>setPage(n.id)} style={{ flex:1, padding:"9px 0 13px", border:"none", cursor:"pointer", background:"transparent", display:"flex", flexDirection:"column", alignItems:"center", gap:3, borderTop:page===n.id?"2.5px solid #2a2018":"2.5px solid transparent", transition:"all 0.14s" }}>
                <span style={{ fontSize:17 }}>{n.emoji}</span>
                <span style={{ fontSize:11, fontWeight:700, color:page===n.id?"#2a2018":"#b0a090", letterSpacing:0.5 }}>{n.label}</span>
              </button>
            ))}
          </div>
        </>
      )}
    </div>
  );
}
