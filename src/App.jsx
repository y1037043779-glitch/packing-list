import { useState, useEffect, useMemo, useRef } from "react";

// ─── DATA ────────────────────────────────────────────────────────────────────
const DEFAULT_ITEMS = [
  { id: 1, name: "身份证", category: "证件", tags: ["必带"], scenes: ["出差","旅游国内","旅游国外","追星"], order: 0 },
  { id: 2, name: "护照", category: "证件", tags: [], scenes: ["旅游国外"], order: 1 },
  { id: 3, name: "通行证", category: "证件", tags: [], scenes: ["旅游国外"], order: 2 },
  { id: 4, name: "钱包", category: "证件", tags: ["必带"], scenes: ["出差","旅游国内","旅游国外","追星"], order: 3 },
  { id: 5, name: "现金", category: "证件", tags: [], scenes: ["旅游国内","旅游国外","追星"], order: 4 },
  { id: 6, name: "零钱", category: "证件", tags: [], scenes: ["旅游国内","旅游国外","追星"], order: 5 },
  { id: 7, name: "公务卡 U盘", category: "证件", tags: [], scenes: ["出差"], order: 6 },
  { id: 10, name: "手机充电器", category: "电子", tags: ["必带"], scenes: ["出差","旅游国内","旅游国外","追星"], order: 0 },
  { id: 11, name: "充电宝", category: "电子", tags: ["必带"], scenes: ["出差","旅游国内","旅游国外","追星"], order: 1 },
  { id: 12, name: "iPad", category: "电子", tags: [], scenes: ["出差","旅游国内","旅游国外"], order: 2 },
  { id: 13, name: "电脑 充电线 鼠标", category: "电子", tags: [], scenes: ["出差"], order: 3 },
  { id: 14, name: "耳机 AirPods", category: "电子", tags: [], scenes: ["出差","旅游国内","旅游国外","追星"], order: 4 },
  { id: 15, name: "转换插头", category: "电子", tags: [], scenes: ["旅游国外"], order: 5 },
  { id: 16, name: "电话卡", category: "电子", tags: [], scenes: ["旅游国外"], order: 6 },
  { id: 17, name: "Switch", category: "电子", tags: [], scenes: ["旅游国内","旅游国外"], order: 7 },
  { id: 18, name: "Pocket3", category: "电子", tags: ["拍照设备"], scenes: ["旅游国内","旅游国外","追星"], order: 8 },
  { id: 19, name: "拍立得", category: "电子", tags: ["拍照设备"], scenes: ["旅游国内","旅游国外","追星"], order: 9 },
  { id: 20, name: "手机支架", category: "电子", tags: [], scenes: ["追星"], order: 10 },
  { id: 21, name: "手机壳", category: "电子", tags: [], scenes: ["追星"], order: 11 },
  { id: 22, name: "Meta 眼镜", category: "电子", tags: [], scenes: ["旅游国外"], order: 12 },
  { id: 23, name: "三星手机", category: "电子", tags: [], scenes: ["追星"], order: 13 },
  { id: 30, name: "衣服", category: "衣物", tags: ["必带"], scenes: ["出差","旅游国内","旅游国外","追星"], order: 0 },
  { id: 31, name: "鞋", category: "衣物", tags: ["必带"], scenes: ["出差","旅游国内","旅游国外","追星"], order: 1 },
  { id: 32, name: "睡衣", category: "衣物", tags: [], scenes: ["出差","旅游国内","旅游国外"], order: 2 },
  { id: 33, name: "袜子", category: "衣物", tags: ["必带"], scenes: ["出差","旅游国内","旅游国外","追星"], order: 3 },
  { id: 34, name: "内衣 胸贴", category: "衣物", tags: ["必带"], scenes: ["出差","旅游国内","旅游国外","追星"], order: 4 },
  { id: 35, name: "一次性内裤", category: "衣物", tags: [], scenes: ["出差","旅游国内","旅游国外"], order: 5 },
  { id: 36, name: "拖鞋（飞机上穿）", category: "衣物", tags: [], scenes: ["旅游国外","旅游国内"], order: 6 },
  { id: 37, name: "泳衣", category: "衣物", tags: [], scenes: ["旅游国内","旅游国外"], order: 7 },
  { id: 38, name: "沙滩鞋", category: "衣物", tags: [], scenes: ["旅游国内","旅游国外"], order: 8 },
  { id: 39, name: "三件套", category: "衣物", tags: [], scenes: ["旅游国内","旅游国外"], order: 9 },
  { id: 40, name: "穿戴甲", category: "衣物", tags: ["饰品"], scenes: ["追星","旅游国内","旅游国外"], order: 10 },
  { id: 50, name: "粉底 口红 眼影 香水 防晒", category: "化妆", tags: ["化妆品"], scenes: ["出差","旅游国内","旅游国外","追星"], order: 0 },
  { id: 51, name: "卸妆油", category: "化妆", tags: ["化妆品"], scenes: ["出差","旅游国内","旅游国外","追星"], order: 1 },
  { id: 52, name: "水乳", category: "化妆", tags: ["化妆品"], scenes: ["出差","旅游国内","旅游国外","追星"], order: 2 },
  { id: 53, name: "化妆包", category: "化妆", tags: ["化妆品"], scenes: ["出差","旅游国内","旅游国外","追星"], order: 3 },
  { id: 60, name: "沐浴露 洗发水 护发素 身体乳", category: "洗漱", tags: [], scenes: ["出差","旅游国内","旅游国外"], order: 0 },
  { id: 61, name: "洗面奶 牙刷", category: "洗漱", tags: ["必带"], scenes: ["出差","旅游国内","旅游国外"], order: 1 },
  { id: 62, name: "洗脸巾", category: "洗漱", tags: [], scenes: ["出差","旅游国内","旅游国外"], order: 2 },
  { id: 63, name: "纸巾", category: "洗漱", tags: ["必带"], scenes: ["出差","旅游国内","旅游国外","追星"], order: 3 },
  { id: 64, name: "浴巾", category: "洗漱", tags: [], scenes: ["旅游国内","旅游国外"], order: 4 },
  { id: 65, name: "梳子 吹风机", category: "洗漱", tags: [], scenes: ["出差","旅游国内","旅游国外"], order: 5 },
  { id: 66, name: "卷发棒", category: "洗漱", tags: [], scenes: ["追星","旅游国内","旅游国外"], order: 6 },
  { id: 70, name: "眼镜", category: "眼镜", tags: ["必带"], scenes: ["出差","旅游国内","旅游国外","追星"], order: 0 },
  { id: 71, name: "隐形眼镜、护理液", category: "眼镜", tags: [], scenes: ["出差","旅游国内","旅游国外","追星"], order: 1 },
  { id: 72, name: "墨镜", category: "眼镜", tags: [], scenes: ["旅游国内","旅游国外"], order: 2 },
  { id: 73, name: "眼镜布", category: "眼镜", tags: [], scenes: ["出差","旅游国内","旅游国外","追星"], order: 3 },
  { id: 80, name: "颈枕", category: "出行", tags: [], scenes: ["旅游国外","旅游国内"], order: 0 },
  { id: 81, name: "口罩", category: "出行", tags: ["必带"], scenes: ["出差","旅游国内","旅游国外","追星"], order: 1 },
  { id: 82, name: "伞", category: "出行", tags: [], scenes: ["出差","旅游国内","旅游国外"], order: 2 },
  { id: 83, name: "包包", category: "出行", tags: ["必带"], scenes: ["出差","旅游国内","旅游国外","追星"], order: 3 },
  { id: 90, name: "安心裤、卫生巾、垫子", category: "女性用品", tags: [], scenes: ["出差","旅游国内","旅游国外","追星"], order: 0 },
  { id: 100, name: "头绳和发卡", category: "饰品", tags: ["饰品"], scenes: ["出差","旅游国内","旅游国外","追星"], order: 0 },
  { id: 101, name: "耳钉", category: "饰品", tags: ["饰品"], scenes: ["出差","旅游国内","旅游国外","追星"], order: 1 },
  { id: 102, name: "指甲刀", category: "饰品", tags: [], scenes: ["旅游国内","旅游国外"], order: 2 },
  { id: 110, name: "布洛芬、肠胃药、奥司他韦", category: "药品", tags: [], scenes: ["出差","旅游国内","旅游国外"], order: 0 },
  { id: 120, name: "OA差旅申请、工作群消息", category: "工作", tags: [], scenes: ["出差"], order: 0 },
  { id: 130, name: "talk小抄", category: "追星装备", tags: [], scenes: ["追星"], order: 0 },
  { id: 131, name: "礼物+信", category: "追星装备", tags: [], scenes: ["追星"], order: 1 },
  { id: 132, name: "饭撒本", category: "追星装备", tags: [], scenes: ["追星"], order: 2 },
  { id: 133, name: "海报筒", category: "追星装备", tags: [], scenes: ["追星"], order: 3 },
  { id: 134, name: "应援扇", category: "追星装备", tags: [], scenes: ["追星"], order: 4 },
  { id: 140, name: "体重秤", category: "其他", tags: [], scenes: ["旅游国外"], order: 0 },
];

const ALL_CATEGORIES = ["证件","电子","衣物","化妆","洗漱","眼镜","出行","女性用品","饰品","药品","工作","追星装备","其他"];
const CAT_COLORS = {
  "证件":"#E8A87C","电子":"#85C1E9","衣物":"#A9DFBF","化妆":"#F1948A",
  "洗漱":"#BB8FCE","眼镜":"#F7DC6F","出行":"#82E0AA","女性用品":"#FAD7A0",
  "饰品":"#F0B27A","药品":"#EC7063","工作":"#5DADE2","追星装备":"#FF8EC8",
  "其他":"#AEB6BF","临时":"#FFD700",
};
const SCENES = [
  { id:"出差", label:"出差", emoji:"💼" },
  { id:"旅游国内", label:"国内旅游", emoji:"🏔️" },
  { id:"旅游国外", label:"出境旅游", emoji:"✈️" },
  { id:"追星", label:"追星", emoji:"⭐" },
];
const ALL_TAGS = ["必带","化妆品","饰品","拍照设备"];

// ─── STORAGE ─────────────────────────────────────────────────────────────────
function loadItems() {
  try { const r = localStorage.getItem("packing_items"); if(r) return JSON.parse(r); } catch{}
  return DEFAULT_ITEMS.map(i=>({...i}));
}
function saveItemsLS(items) { localStorage.setItem("packing_items", JSON.stringify(items)); }
function loadHistory() {
  try { const r = localStorage.getItem("packing_history"); if(r) return JSON.parse(r); } catch{}
  return [];
}
function saveHistoryLS(h) { localStorage.setItem("packing_history", JSON.stringify(h)); }

// ─── ITEM EDIT MODAL ─────────────────────────────────────────────────────────
function ItemEditModal({ item, onSave, onDelete, onClose }) {
  const [name, setName] = useState(item?.name || "");
  const [category, setCategory] = useState(item?.category || "其他");
  const [tags, setTags] = useState(item?.tags || []);
  const [scenes, setScenes] = useState(item?.scenes || []);
  const isNew = !item?.id;

  const toggleArr = (setter, val) => setter(p => p.includes(val) ? p.filter(x=>x!==val) : [...p, val]);

  return (
    <div onClick={e=>e.target===e.currentTarget&&onClose()} style={{
      position:"fixed",inset:0,zIndex:200,
      background:"rgba(0,0,0,0.75)",backdropFilter:"blur(10px)",
      display:"flex",alignItems:"flex-end",justifyContent:"center",
    }}>
      <div style={{
        width:"100%",maxWidth:600,
        background:"linear-gradient(180deg,#1e2538 0%,#161d2e 100%)",
        borderRadius:"24px 24px 0 0",padding:"0 0 44px",
        border:"1px solid rgba(255,255,255,0.09)",
        boxShadow:"0 -24px 60px rgba(0,0,0,0.55)",
        maxHeight:"88vh",overflowY:"auto",
      }}>
        <div style={{display:"flex",justifyContent:"center",padding:"12px 0 2px"}}>
          <div style={{width:40,height:4,borderRadius:2,background:"rgba(255,255,255,0.13)"}}/>
        </div>
        <div style={{padding:"14px 24px 0"}}>
          <h3 style={{margin:"0 0 20px",fontSize:18,fontWeight:800,color:"#e8e8f0"}}>
            {isNew ? "✦ 新增物品" : "编辑物品"}
          </h3>

          <div style={LS}>物品名称</div>
          <input value={name} onChange={e=>setName(e.target.value)} placeholder="输入物品名称"
            style={IS} autoFocus onKeyDown={e=>e.key==="Enter"&&name.trim()&&onSave({...item,name:name.trim(),category,tags,scenes})}/>

          <div style={LS}>所属分类</div>
          <div style={{display:"flex",flexWrap:"wrap",gap:7,marginBottom:20}}>
            {ALL_CATEGORIES.map(cat=>(
              <button key={cat} onClick={()=>setCategory(cat)} style={{
                padding:"5px 11px",borderRadius:18,border:"none",cursor:"pointer",fontSize:12,
                background:category===cat?`${CAT_COLORS[cat]}28`:"rgba(255,255,255,0.06)",
                color:category===cat?CAT_COLORS[cat]:"rgba(255,255,255,0.45)",
                outline:category===cat?`1.5px solid ${CAT_COLORS[cat]}`:"1.5px solid transparent",
                transition:"all 0.12s",
              }}>{cat}</button>
            ))}
          </div>

          <div style={LS}>属性标签</div>
          <div style={{display:"flex",flexWrap:"wrap",gap:7,marginBottom:20}}>
            {ALL_TAGS.map(tag=>(
              <button key={tag} onClick={()=>toggleArr(setTags,tag)} style={{
                padding:"5px 12px",borderRadius:18,border:"none",cursor:"pointer",fontSize:12,
                background:tags.includes(tag)?"rgba(255,107,107,0.18)":"rgba(255,255,255,0.06)",
                color:tags.includes(tag)?"#ff6b6b":"rgba(255,255,255,0.45)",
                outline:tags.includes(tag)?"1.5px solid #ff6b6b":"1.5px solid transparent",
                transition:"all 0.12s",
              }}>{tag}</button>
            ))}
          </div>

          <div style={LS}>适用场景</div>
          <div style={{display:"flex",flexWrap:"wrap",gap:7,marginBottom:28}}>
            {SCENES.map(s=>(
              <button key={s.id} onClick={()=>toggleArr(setScenes,s.id)} style={{
                padding:"5px 14px",borderRadius:18,border:"none",cursor:"pointer",fontSize:12,
                background:scenes.includes(s.id)?"rgba(79,195,247,0.18)":"rgba(255,255,255,0.06)",
                color:scenes.includes(s.id)?"#4fc3f7":"rgba(255,255,255,0.45)",
                outline:scenes.includes(s.id)?"1.5px solid #4fc3f7":"1.5px solid transparent",
                transition:"all 0.12s",
              }}>{s.emoji} {s.label}</button>
            ))}
          </div>

          <div style={{display:"flex",gap:10}}>
            {!isNew&&(
              <button onClick={()=>onDelete(item.id)} style={{
                padding:"12px 14px",borderRadius:12,border:"1px solid rgba(255,100,100,0.3)",
                background:"rgba(255,100,100,0.07)",color:"#ff6b6b",cursor:"pointer",fontSize:13,
              }}>删除</button>
            )}
            <button onClick={onClose} style={{
              flex:1,padding:"12px",borderRadius:12,border:"1px solid rgba(255,255,255,0.1)",
              background:"transparent",color:"rgba(255,255,255,0.4)",cursor:"pointer",fontSize:13,
            }}>取消</button>
            <button onClick={()=>name.trim()&&onSave({...item,name:name.trim(),category,tags,scenes})} style={{
              flex:2,padding:"12px",borderRadius:12,border:"none",
              background:"linear-gradient(135deg,#4fc3f7,#0288d1)",
              color:"#fff",cursor:"pointer",fontSize:14,fontWeight:700,
            }}>保存</button>
          </div>
        </div>
      </div>
    </div>
  );
}
const LS = {display:"block",fontSize:11,fontWeight:700,color:"rgba(255,255,255,0.35)",
  letterSpacing:1.2,marginBottom:8,textTransform:"uppercase"};
const IS = {width:"100%",padding:"11px 14px",borderRadius:12,
  border:"1px solid rgba(255,255,255,0.11)",background:"rgba(255,255,255,0.06)",
  color:"#e8e8f0",fontSize:14,outline:"none",marginBottom:20,boxSizing:"border-box"};

// ─── MANAGE PAGE ─────────────────────────────────────────────────────────────
function ManagePage({ items, setItems }) {
  const [editingItem, setEditingItem] = useState(null);
  const [isNew, setIsNew] = useState(false);
  const [dragState, setDragState] = useState(null);
  const dragRef = useRef(null);

  const grouped = useMemo(()=>{
    const g = {};
    ALL_CATEGORIES.forEach(cat=>{
      const its = items.filter(i=>i.category===cat).sort((a,b)=>(a.order??0)-(b.order??0));
      if(its.length>0) g[cat]=its;
    });
    const extra=[...new Set(items.map(i=>i.category))].filter(c=>!ALL_CATEGORIES.includes(c));
    extra.forEach(cat=>{ g[cat]=items.filter(i=>i.category===cat); });
    return g;
  },[items]);

  const handleSave = (updated) => {
    if(!updated.id){
      const newItem={...updated,id:Date.now(),order:items.filter(i=>i.category===updated.category).length};
      setItems(p=>[...p,newItem]);
    } else {
      setItems(p=>p.map(i=>i.id===updated.id?updated:i));
    }
    setEditingItem(null); setIsNew(false);
  };
  const handleDelete = (id) => { setItems(p=>p.filter(i=>i.id!==id)); setEditingItem(null); setIsNew(false); };

  const onDragStart = (e,item) => { dragRef.current=item; setDragState({itemId:item.id}); e.dataTransfer.effectAllowed="move"; };
  const onDragOver = (e,overItem,cat) => { e.preventDefault(); setDragState(p=>({...p,overItemId:overItem?.id,overCat:cat})); };
  const onDrop = (e,overItem,dropCat) => {
    e.preventDefault();
    if(!dragRef.current) return;
    const dragged=dragRef.current;
    if(dragged.id===overItem?.id){dragRef.current=null;setDragState(null);return;}
    setItems(prev=>{
      let upd=[...prev];
      const di=upd.findIndex(i=>i.id===dragged.id);
      upd[di]={...upd[di],category:dropCat};
      const catItems=upd.filter(i=>i.category===dropCat&&i.id!==dragged.id);
      const oi=overItem?catItems.findIndex(i=>i.id===overItem.id):catItems.length;
      catItems.splice(oi===-1?catItems.length:oi,0,{...upd[di]});
      catItems.forEach((item,idx)=>{
        const ri=upd.findIndex(i=>i.id===item.id);
        if(ri!==-1) upd[ri]={...upd[ri],order:idx};
      });
      return upd;
    });
    dragRef.current=null; setDragState(null);
  };
  const onDragEnd = () => { dragRef.current=null; setDragState(null); };

  return (
    <div style={{paddingBottom:40}}>
      <div style={{padding:"14px 16px 8px",display:"flex",justifyContent:"flex-end"}}>
        <button onClick={()=>{setIsNew(true);setEditingItem({});}} style={{
          padding:"9px 18px",borderRadius:20,border:"none",
          background:"linear-gradient(135deg,#4fc3f7,#0288d1)",
          color:"#fff",fontSize:13,fontWeight:700,cursor:"pointer",
        }}>＋ 新增物品</button>
      </div>

      <div style={{padding:"0 16px"}}>
        {Object.entries(grouped).map(([cat,catItems])=>(
          <div key={cat} style={{marginBottom:18}}>
            <div onDragOver={e=>onDragOver(e,null,cat)} onDrop={e=>onDrop(e,null,cat)}
              style={{
                display:"flex",alignItems:"center",gap:8,marginBottom:7,
                padding:"5px 10px",borderRadius:10,
                background:dragState?.overCat===cat&&!dragState?.overItemId?`${CAT_COLORS[cat]}18`:"transparent",
                transition:"background 0.12s",
              }}>
              <div style={{width:9,height:9,borderRadius:2,background:CAT_COLORS[cat]||"#888"}}/>
              <span style={{fontSize:12,fontWeight:800,color:CAT_COLORS[cat]||"#aaa",letterSpacing:0.5}}>{cat}</span>
              <span style={{fontSize:11,opacity:0.3}}>{catItems.length}件</span>
            </div>
            <div style={{display:"flex",flexDirection:"column",gap:3}}>
              {catItems.map(item=>(
                <div key={item.id} draggable
                  onDragStart={e=>onDragStart(e,item)}
                  onDragOver={e=>onDragOver(e,item,cat)}
                  onDrop={e=>onDrop(e,item,cat)}
                  onDragEnd={onDragEnd}
                  style={{
                    display:"flex",alignItems:"center",gap:10,
                    padding:"10px 12px",borderRadius:10,
                    background:dragState?.itemId===item.id?"rgba(79,195,247,0.06)":
                      dragState?.overItemId===item.id?`${CAT_COLORS[cat]}14`:"rgba(255,255,255,0.04)",
                    border:dragState?.overItemId===item.id?`1.5px solid ${CAT_COLORS[cat]}55`:"1.5px solid transparent",
                    opacity:dragState?.itemId===item.id?0.35:1,
                    cursor:"grab",transition:"all 0.1s",
                  }}>
                  <span style={{color:"rgba(255,255,255,0.18)",fontSize:16,userSelect:"none"}}>⠿</span>
                  <span style={{flex:1,fontSize:14,color:"#e0e0f0"}}>{item.name}</span>
                  <div style={{display:"flex",gap:4}}>
                    {item.tags?.includes("必带")&&<span style={{fontSize:10,padding:"2px 6px",borderRadius:8,background:"rgba(255,107,107,0.18)",color:"#ff6b6b"}}>必带</span>}
                    {item.scenes?.length>0&&<span style={{fontSize:10,padding:"2px 6px",borderRadius:8,background:"rgba(255,255,255,0.07)",color:"rgba(255,255,255,0.35)"}}>{item.scenes.length}场景</span>}
                  </div>
                  <button onClick={()=>{setEditingItem(item);setIsNew(false);}} style={{
                    background:"none",border:"none",cursor:"pointer",color:"rgba(255,255,255,0.28)",fontSize:15,padding:"2px 6px",
                  }}>✎</button>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {editingItem!==null&&(
        <ItemEditModal item={isNew?null:editingItem} onSave={handleSave} onDelete={handleDelete}
          onClose={()=>{setEditingItem(null);setIsNew(false);}}/>
      )}
    </div>
  );
}

// ─── HISTORY PAGE ─────────────────────────────────────────────────────────────
function HistoryPage({ items }) {
  const [history, setHistory] = useState(()=>loadHistory());

  const del = (id) => { const u=history.filter(h=>h.id!==id); setHistory(u); saveHistoryLS(u); };
  const clearAll = () => { setHistory([]); saveHistoryLS([]); };

  const fmt = (iso) => {
    const d=new Date(iso);
    return `${d.getFullYear()}/${d.getMonth()+1}/${d.getDate()} ${String(d.getHours()).padStart(2,"0")}:${String(d.getMinutes()).padStart(2,"0")}`;
  };

  if(history.length===0) return (
    <div style={{padding:48,textAlign:"center"}}>
      <div style={{fontSize:52,marginBottom:14}}>📭</div>
      <p style={{color:"rgba(255,255,255,0.28)",fontSize:15}}>暂无出行记录</p>
      <p style={{color:"rgba(255,255,255,0.18)",fontSize:13}}>完成打包并保存后记录会出现在这里</p>
    </div>
  );

  return (
    <div style={{padding:"14px 16px 60px"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:14}}>
        <span style={{fontSize:12,color:"rgba(255,255,255,0.28)"}}>共 {history.length} 条记录</span>
        <button onClick={clearAll} style={{background:"none",border:"1px solid rgba(255,100,100,0.28)",color:"rgba(255,100,100,0.55)",padding:"5px 12px",borderRadius:9,cursor:"pointer",fontSize:12}}>清空</button>
      </div>
      <div style={{display:"flex",flexDirection:"column",gap:10}}>
        {history.map(entry=>{
          const sceneLabels=(entry.scenes||[]).map(sid=>{const s=SCENES.find(s=>s.id===sid);return s?`${s.emoji}${s.label}`:sid;});
          const names=(entry.checkedIds||[]).map(id=>items.find(i=>i.id===id)?.name).filter(Boolean);
          const oneTimeNames=(entry.oneTimeItems||[]).map(i=>i.name);
          return (
            <div key={entry.id} style={{borderRadius:14,border:"1px solid rgba(255,255,255,0.07)",background:"rgba(255,255,255,0.03)"}}>
              <div style={{padding:"12px 16px 8px",borderBottom:"1px solid rgba(255,255,255,0.05)",display:"flex",justifyContent:"space-between",alignItems:"flex-start"}}>
                <div>
                  <div style={{fontWeight:700,fontSize:15,marginBottom:3}}>{entry.label||"出行记录"}</div>
                  <div style={{fontSize:11,color:"rgba(255,255,255,0.3)"}}>{fmt(entry.date)}</div>
                </div>
                <button onClick={()=>del(entry.id)} style={{background:"none",border:"none",cursor:"pointer",color:"rgba(255,255,255,0.2)",fontSize:16}}>✕</button>
              </div>
              <div style={{padding:"9px 16px 5px",display:"flex",gap:6,flexWrap:"wrap"}}>
                {sceneLabels.map(s=><span key={s} style={{fontSize:11,padding:"3px 9px",borderRadius:11,background:"rgba(79,195,247,0.13)",color:"#4fc3f7"}}>{s}</span>)}
                <span style={{fontSize:11,padding:"3px 9px",borderRadius:11,background:"rgba(105,240,174,0.13)",color:"#69f0ae"}}>✓ {entry.totalItems||names.length}件</span>
                {(entry.excludedIds?.length>0)&&<span style={{fontSize:11,padding:"3px 9px",borderRadius:11,background:"rgba(255,255,255,0.06)",color:"rgba(255,255,255,0.3)"}}>跳过{entry.excludedIds.length}件</span>}
              </div>
              {names.length>0&&(
                <div style={{padding:"5px 16px 12px"}}>
                  <div style={{fontSize:12,color:"rgba(255,255,255,0.5)",lineHeight:1.9}}>
                    {names.slice(0,14).join("、")}
                    {names.length>14&&<span style={{color:"rgba(255,255,255,0.22)"}}> 等{names.length}件</span>}
                  </div>
                  {oneTimeNames.length>0&&<div style={{marginTop:5,fontSize:11,color:"rgba(255,200,50,0.55)"}}>+ 临时：{oneTimeNames.join("、")}</div>}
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
function PackingPage({ items, setItems }) {
  const [selectedScenes, setSelectedScenes] = useState([]);
  const [checked, setChecked] = useState({});
  const [excluded, setExcluded] = useState({});
  const [oneTimeItems, setOneTimeItems] = useState([]);
  const [newItemName, setNewItemName] = useState("");
  const [filterTag, setFilterTag] = useState("全部");
  const [editingItem, setEditingItem] = useState(null);
  const [showSaveDlg, setShowSaveDlg] = useState(false);
  const [saveLabel, setSaveLabel] = useState("");
  const [justSaved, setJustSaved] = useState(false);

  const toggleScene = (sid) => setSelectedScenes(p=>p.includes(sid)?p.filter(s=>s!==sid):[...p,sid]);

  const filteredItems = useMemo(()=>{
    let its=selectedScenes.length>0?items.filter(i=>i.scenes?.some(s=>selectedScenes.includes(s))):items;
    if(filterTag==="必带") its=its.filter(i=>i.tags?.includes("必带"));
    else if(filterTag!=="全部") its=its.filter(i=>i.tags?.includes(filterTag));
    return its;
  },[items,selectedScenes,filterTag]);

  const allItems = useMemo(()=>[
    ...filteredItems.filter(i=>!excluded[i.id]),
    ...oneTimeItems.filter(i=>!excluded[i.id]),
  ],[filteredItems,excluded,oneTimeItems]);

  const groupedItems = useMemo(()=>{
    const g={};
    allItems.forEach(item=>{
      const cat=item.category||"临时";
      if(!g[cat]) g[cat]={unc:[],chk:[]};
      if(checked[item.id]) g[cat].chk.push(item); else g[cat].unc.push(item);
    });
    return g;
  },[allItems,checked]);

  const progress = useMemo(()=>{
    const total=allItems.length, done=allItems.filter(i=>checked[i.id]).length;
    return {total,done,pct:total?Math.round(done/total*100):0};
  },[allItems,checked]);

  const toggleCheck = (id) => setChecked(p=>({...p,[id]:!p[id]}));
  const toggleExclude = (id) => {
    setExcluded(p=>({...p,[id]:!p[id]}));
    if(checked[id]) setChecked(p=>{const n={...p};delete n[id];return n;});
  };

  const addOneTime = () => {
    if(!newItemName.trim()) return;
    setOneTimeItems(p=>[...p,{id:`tmp-${Date.now()}`,name:newItemName.trim(),category:"临时",tags:["仅限此次"],scenes:[]}]);
    setNewItemName("");
  };

  const handleSaveHistory = () => {
    const label=saveLabel.trim()||`出行记录 ${new Date().toLocaleDateString("zh-CN")}`;
    const history=loadHistory();
    const entry={
      id:Date.now(),date:new Date().toISOString(),label,scenes:selectedScenes,
      checkedIds:Object.keys(checked).filter(k=>checked[k]).map(k=>isNaN(k)?k:Number(k)),
      excludedIds:Object.keys(excluded).filter(k=>excluded[k]).map(k=>isNaN(k)?k:Number(k)),
      oneTimeItems,totalItems:Object.keys(checked).filter(k=>checked[k]).length,
    };
    saveHistoryLS([entry,...history].slice(0,30));
    setShowSaveDlg(false); setSaveLabel("");
    setJustSaved(true); setTimeout(()=>setJustSaved(false),2200);
  };

  const excCount=Object.keys(excluded).filter(k=>excluded[k]).length;

  return (
    <div>
      {/* Scenes */}
      <div style={{padding:"16px 16px 0"}}>
        <div style={{fontSize:10,color:"rgba(255,255,255,0.28)",marginBottom:9,letterSpacing:1.5,fontWeight:700,textTransform:"uppercase"}}>选择场景（可多选）</div>
        <div style={{display:"flex",gap:8,flexWrap:"wrap"}}>
          {SCENES.map(s=>{
            const active=selectedScenes.includes(s.id);
            return (
              <button key={s.id} onClick={()=>toggleScene(s.id)} style={{
                padding:"8px 16px",borderRadius:22,border:"none",cursor:"pointer",
                fontSize:13,fontWeight:700,
                background:active?"linear-gradient(135deg,#4fc3f7,#0288d1)":"rgba(255,255,255,0.08)",
                color:active?"#fff":"rgba(255,255,255,0.5)",
                boxShadow:active?"0 4px 14px rgba(79,195,247,0.28)":"none",
                transform:active?"scale(1.03)":"scale(1)",transition:"all 0.18s",
              }}>{s.emoji} {s.label}</button>
            );
          })}
          {selectedScenes.length>0&&(
            <button onClick={()=>setSelectedScenes([])} style={{
              padding:"8px 14px",borderRadius:22,border:"1px solid rgba(255,255,255,0.1)",
              background:"transparent",color:"rgba(255,255,255,0.28)",cursor:"pointer",fontSize:12,
            }}>全部</button>
          )}
        </div>
      </div>

      {/* Filter tags */}
      <div style={{padding:"11px 16px 0"}}>
        <div style={{display:"flex",gap:6,overflowX:"auto",paddingBottom:2}}>
          {["全部","必带","化妆品","饰品","拍照设备"].map(tag=>(
            <button key={tag} onClick={()=>setFilterTag(tag)} style={{
              padding:"5px 12px",borderRadius:13,border:"none",cursor:"pointer",
              fontSize:12,whiteSpace:"nowrap",
              background:filterTag===tag?"rgba(79,195,247,0.18)":"rgba(255,255,255,0.06)",
              color:filterTag===tag?"#4fc3f7":"rgba(255,255,255,0.4)",
              borderBottom:filterTag===tag?"2px solid #4fc3f7":"2px solid transparent",
            }}>{tag}</button>
          ))}
        </div>
      </div>

      {/* Add one-time */}
      <div style={{padding:"10px 16px 0",display:"flex",gap:8}}>
        <input value={newItemName} onChange={e=>setNewItemName(e.target.value)}
          onKeyDown={e=>e.key==="Enter"&&addOneTime()}
          placeholder="＋ 添加此次专属物品…"
          style={{flex:1,padding:"9px 14px",borderRadius:20,border:"1px solid rgba(255,255,255,0.1)",background:"rgba(255,255,255,0.06)",color:"#e8e8f0",fontSize:13,outline:"none"}}/>
        <button onClick={addOneTime} style={{padding:"9px 16px",borderRadius:20,border:"none",background:"rgba(79,195,247,0.14)",color:"#4fc3f7",cursor:"pointer",fontSize:14,fontWeight:700}}>添加</button>
      </div>

      {/* Progress */}
      {allItems.length>0&&(
        <div style={{padding:"13px 16px 4px"}}>
          <div style={{display:"flex",justifyContent:"space-between",marginBottom:5}}>
            <span style={{fontSize:12,color:"rgba(255,255,255,0.38)"}}>
              {progress.done}/{progress.total} 已打包
              {excCount>0&&<span style={{marginLeft:6,color:"rgba(255,255,255,0.22)"}}>· 跳过{excCount}</span>}
            </span>
            <span style={{fontSize:12,color:progress.pct===100?"#69f0ae":"#4fc3f7",fontWeight:700}}>{progress.pct}%</span>
          </div>
          <div style={{height:4,borderRadius:4,background:"rgba(255,255,255,0.08)"}}>
            <div style={{height:"100%",borderRadius:4,width:`${progress.pct}%`,transition:"width 0.4s ease",background:progress.pct===100?"linear-gradient(90deg,#69f0ae,#00c853)":"linear-gradient(90deg,#4fc3f7,#0288d1)"}}/>
          </div>
          {progress.pct===100&&<div style={{marginTop:8,fontSize:14,fontWeight:800,color:"#69f0ae",textAlign:"center"}}>🎉 全部搞定！出发吧！</div>}
        </div>
      )}

      {/* Items */}
      <div style={{padding:"8px 16px 130px"}}>
        {Object.entries(groupedItems).map(([cat,{unc,chk}])=>{
          const all=[...unc,...chk];
          return (
            <div key={cat} style={{marginTop:18}}>
              <div style={{display:"flex",alignItems:"center",gap:7,marginBottom:8}}>
                <div style={{width:8,height:8,borderRadius:2,background:CAT_COLORS[cat]||"#888"}}/>
                <span style={{fontSize:12,fontWeight:800,color:CAT_COLORS[cat]||"#aaa",letterSpacing:0.5}}>{cat}</span>
                <span style={{fontSize:11,opacity:0.28}}>{chk.length}/{all.length}</span>
              </div>
              <div style={{display:"flex",flexDirection:"column",gap:3}}>
                {all.map(item=>(
                  <div key={item.id} style={{
                    display:"flex",alignItems:"center",gap:10,padding:"10px 12px",borderRadius:11,
                    background:checked[item.id]?"rgba(79,195,247,0.05)":"rgba(255,255,255,0.04)",
                    border:`1px solid ${checked[item.id]?"rgba(79,195,247,0.14)":"rgba(255,255,255,0.05)"}`,
                    transition:"all 0.15s",
                  }}>
                    <div onClick={()=>toggleCheck(item.id)} style={{
                      width:22,height:22,borderRadius:6,flexShrink:0,cursor:"pointer",
                      border:`2px solid ${checked[item.id]?"#4fc3f7":"rgba(255,255,255,0.2)"}`,
                      background:checked[item.id]?"#4fc3f7":"transparent",
                      display:"flex",alignItems:"center",justifyContent:"center",transition:"all 0.15s",
                    }}>
                      {checked[item.id]&&<span style={{color:"#1a1a2e",fontSize:12,fontWeight:900,lineHeight:1}}>✓</span>}
                    </div>
                    <span
                      onClick={()=>!String(item.id).startsWith("tmp-")&&setEditingItem(item)}
                      style={{
                        flex:1,fontSize:14,
                        textDecoration:checked[item.id]?"line-through":"none",
                        opacity:checked[item.id]?0.38:1,
                        cursor:String(item.id).startsWith("tmp-")?"default":"pointer",
                        transition:"all 0.15s",
                      }}>{item.name}</span>
                    <div style={{display:"flex",gap:4}}>
                      {item.tags?.includes("必带")&&<span style={{fontSize:10,padding:"2px 6px",borderRadius:8,background:"rgba(255,107,107,0.17)",color:"#ff6b6b"}}>必带</span>}
                      {item.tags?.includes("仅限此次")&&<span style={{fontSize:10,padding:"2px 6px",borderRadius:8,background:"rgba(255,200,50,0.17)",color:"#ffc832"}}>此次</span>}
                    </div>
                    <button onClick={()=>toggleExclude(item.id)} title="此次不带" style={{background:"none",border:"none",cursor:"pointer",color:"rgba(255,255,255,0.16)",fontSize:14,padding:"2px 4px"}}>✕</button>
                  </div>
                ))}
              </div>
            </div>
          );
        })}

        {/* Excluded */}
        {excCount>0&&(
          <div style={{marginTop:22}}>
            <div style={{fontSize:12,color:"rgba(255,255,255,0.2)",marginBottom:8}}>此次不带（{excCount}）</div>
            {[...items,...oneTimeItems].filter(i=>excluded[i.id]).map(item=>(
              <div key={item.id} style={{display:"flex",alignItems:"center",gap:10,padding:"8px 12px",borderRadius:10,marginBottom:3,background:"rgba(255,255,255,0.02)",opacity:0.4}}>
                <span style={{flex:1,fontSize:13,textDecoration:"line-through",color:"rgba(255,255,255,0.38)"}}>{item.name}</span>
                <button onClick={()=>toggleExclude(item.id)} style={{background:"none",border:"none",cursor:"pointer",color:"#4fc3f7",fontSize:12}}>恢复</button>
              </div>
            ))}
          </div>
        )}

        {allItems.length===0&&(
          <div style={{textAlign:"center",padding:"44px 0"}}>
            <div style={{fontSize:44,marginBottom:12}}>🧳</div>
            <p style={{color:"rgba(255,255,255,0.28)",fontSize:14}}>
              {selectedScenes.length===0?"选择出行场景开始打包":"该场景下没有物品"}
            </p>
          </div>
        )}
      </div>

      {/* Bottom actions */}
      {allItems.length>0&&(
        <div style={{
          position:"fixed",bottom:68,left:"50%",transform:"translateX(-50%)",
          width:"100%",maxWidth:600,display:"flex",gap:10,padding:"10px 16px",
          background:"linear-gradient(0deg,rgba(13,21,32,0.98) 55%,transparent)",
          boxSizing:"border-box",
        }}>
          <button onClick={()=>{setChecked({});setExcluded({});setOneTimeItems([]);setSelectedScenes([]);}} style={{
            flex:1,padding:"11px",borderRadius:12,border:"1px solid rgba(255,255,255,0.1)",
            background:"transparent",color:"rgba(255,255,255,0.3)",cursor:"pointer",fontSize:13,
          }}>重置</button>
          <button onClick={()=>setShowSaveDlg(true)} style={{
            flex:2,padding:"11px",borderRadius:12,border:"none",
            background:justSaved?"linear-gradient(135deg,#69f0ae,#00c853)":"linear-gradient(135deg,#4fc3f7,#0288d1)",
            color:"#fff",cursor:"pointer",fontSize:14,fontWeight:700,transition:"background 0.3s",
          }}>{justSaved?"✓ 已保存":"保存记录"}</button>
        </div>
      )}

      {/* Save dialog */}
      {showSaveDlg&&(
        <div onClick={e=>e.target===e.currentTarget&&setShowSaveDlg(false)} style={{position:"fixed",inset:0,zIndex:200,background:"rgba(0,0,0,0.72)",backdropFilter:"blur(10px)",display:"flex",alignItems:"center",justifyContent:"center",padding:24}}>
          <div style={{width:"100%",maxWidth:370,background:"#1e2538",borderRadius:20,padding:24,border:"1px solid rgba(255,255,255,0.1)"}}>
            <h3 style={{margin:"0 0 16px",fontSize:17,fontWeight:700}}>保存出行记录</h3>
            <input value={saveLabel} onChange={e=>setSaveLabel(e.target.value)}
              placeholder={`出行记录 ${new Date().toLocaleDateString("zh-CN")}`}
              style={{width:"100%",padding:"11px 14px",borderRadius:12,border:"1px solid rgba(255,255,255,0.12)",background:"rgba(255,255,255,0.06)",color:"#e8e8f0",fontSize:14,outline:"none",marginBottom:16,boxSizing:"border-box"}}/>
            <div style={{display:"flex",gap:10}}>
              <button onClick={()=>setShowSaveDlg(false)} style={{flex:1,padding:"11px",borderRadius:12,border:"1px solid rgba(255,255,255,0.1)",background:"transparent",color:"rgba(255,255,255,0.4)",cursor:"pointer",fontSize:13}}>取消</button>
              <button onClick={handleSaveHistory} style={{flex:2,padding:"11px",borderRadius:12,border:"none",background:"linear-gradient(135deg,#4fc3f7,#0288d1)",color:"#fff",cursor:"pointer",fontSize:14,fontWeight:700}}>保存</button>
            </div>
          </div>
        </div>
      )}

      {editingItem&&(
        <ItemEditModal item={editingItem}
          onSave={updated=>{setItems(p=>p.map(i=>i.id===updated.id?updated:i));setEditingItem(null);}}
          onDelete={id=>{setItems(p=>p.filter(i=>i.id!==id));setEditingItem(null);}}
          onClose={()=>setEditingItem(null)}/>
      )}
    </div>
  );
}

// ─── APP ──────────────────────────────────────────────────────────────────────
const NAV = [
  {id:"pack",label:"打包",emoji:"🧳"},
  {id:"manage",label:"物品库",emoji:"📦"},
  {id:"history",label:"历史",emoji:"📋"},
];

export default function App() {
  const [page, setPage] = useState("pack");
  const [items, setItems] = useState(()=>loadItems());

  useEffect(()=>{ saveItemsLS(items); },[items]);

  return (
    <div style={{
      minHeight:"100vh",
      background:"linear-gradient(160deg,#0e1626 0%,#141c2f 45%,#0c1420 100%)",
      fontFamily:"'Noto Sans SC','PingFang SC','Microsoft YaHei',sans-serif",
      color:"#e8e8f0",maxWidth:600,margin:"0 auto",position:"relative",
    }}>
      {/* ambient */}
      <div style={{position:"fixed",top:-80,right:-80,width:280,height:280,borderRadius:"50%",background:"radial-gradient(circle,rgba(79,195,247,0.055) 0%,transparent 70%)",pointerEvents:"none"}}/>
      <div style={{position:"fixed",bottom:100,left:-60,width:200,height:200,borderRadius:"50%",background:"radial-gradient(circle,rgba(255,140,200,0.04) 0%,transparent 70%)",pointerEvents:"none"}}/>

      {/* Header */}
      <div style={{
        padding:"18px 20px 13px",borderBottom:"1px solid rgba(255,255,255,0.06)",
        background:"rgba(12,18,30,0.85)",backdropFilter:"blur(14px)",
        position:"sticky",top:0,zIndex:20,
      }}>
        <div style={{display:"flex",alignItems:"center",gap:11}}>
          <div style={{width:38,height:38,borderRadius:11,background:"linear-gradient(135deg,#4fc3f7,#0277bd)",display:"flex",alignItems:"center",justifyContent:"center",fontSize:19,flexShrink:0}}>🧳</div>
          <div>
            <h1 style={{margin:0,fontSize:18,fontWeight:900,letterSpacing:0.3}}>行李清单</h1>
            <p style={{margin:0,fontSize:10,opacity:0.3,letterSpacing:1.5,textTransform:"uppercase"}}>Packing List</p>
          </div>
        </div>
      </div>

      {/* Page content */}
      <div style={{paddingBottom:72}}>
        {page==="pack"&&<PackingPage items={items} setItems={setItems}/>}
        {page==="manage"&&<ManagePage items={items} setItems={setItems}/>}
        {page==="history"&&<HistoryPage items={items}/>}
      </div>

      {/* Bottom nav */}
      <div style={{
        position:"fixed",bottom:0,left:"50%",transform:"translateX(-50%)",
        width:"100%",maxWidth:600,background:"rgba(10,16,27,0.97)",
        backdropFilter:"blur(18px)",borderTop:"1px solid rgba(255,255,255,0.07)",
        display:"flex",zIndex:30,
      }}>
        {NAV.map(n=>(
          <button key={n.id} onClick={()=>setPage(n.id)} style={{
            flex:1,padding:"11px 0 15px",border:"none",cursor:"pointer",
            background:"transparent",display:"flex",flexDirection:"column",alignItems:"center",gap:4,
            borderTop:page===n.id?"2.5px solid #4fc3f7":"2.5px solid transparent",
            transition:"all 0.14s",
          }}>
            <span style={{fontSize:19}}>{n.emoji}</span>
            <span style={{fontSize:11,fontWeight:700,color:page===n.id?"#4fc3f7":"rgba(255,255,255,0.32)",letterSpacing:0.5}}>{n.label}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
