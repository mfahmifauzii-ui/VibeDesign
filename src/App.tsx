import React, { useEffect, useMemo, useRef, useState } from "react";
import { Md, Steps, Step } from "./Chat";
import Home from "./Home";
import AskQuestion, { AskQuestionSpec, AskAnswer, extractAsk, summarize } from "./AskQuestion";
import SettingsPanel, { BrainView, CLAUDE_MODELS, JALUR_HINT } from "./SettingsPanel";
import { FolderOpen, Search, Settings, Send, Monitor, Smartphone, ExternalLink, Download, Check, X, FileText, Folder, ChevronDown, Eye, Globe, Zap, BookOpen, Terminal, CircleDot, Lock, Copy, Sparkles, Code2, Palette, Type, LayoutTemplate, ShieldCheck, Layers, Sun, Moon, Plus, Mic, Square, Play, Trash2, RotateCcw, History, Volume2 } from "lucide-react";
type Skill = { id:string; name:string; version:string; source:string; on:boolean; core:boolean; description:string; removable:boolean; stats:{file:string; rows:number}[] };
type Msg = { id:string; role:"user"|"ai"; text:string; tools?:string[]; steps?:Step[]; ask?:{questions:AskQuestionSpec[]; answered?:string; done?:boolean}; time:string; revisionNote?: string; refs?: string[] };
type LearningEntry = { id:string; time:string; source:"Uploaded Skill"|"Keputusan Diskusi"|"Desain Disetujui"; skill:string; summary:string; before:string; after:string; beforeVersion:string; afterVersion:string };
type ChatMode = "auto"|"grill";
// Fitur voice (mic, balasan audio, setelan) disembunyikan sementara. Ubah ke true untuk menyalakan lagi.
const VOICE_ENABLED = false;
type VoiceState = "idle"|"listening"|"transcribing"|"speaking";
type SlashItem = { key:string; title:string; desc:string; active?:boolean; run:()=>void };
const EFFORT_HINT: Record<string,string> = { low:"Cepat dan hemat", medium:"Seimbang (default)", high:"Lebih teliti", xhigh:"Sangat teliti", max:"Maksimal, paling lambat" };
const SLASH_COMMANDS = [
  { name:"model", desc:"Ganti model Claude" },
  { name:"effort", desc:"Ganti tingkat effort/berpikir" },
  { name:"jalur", desc:"Jalur build: penuh atau menengah (riset ringan)" },
  { name:"new", desc:"Mulai sesi baru (lupakan konteks chat)" },
  { name:"usage", desc:"Pemakaian token & biaya (hari ini, 7 hari, 30 hari)" },
  { name:"help", desc:"Daftar perintah" },
];
type FileNode = { name:string; type:"dir"|"file"; size?:number; children?:FileNode[] };


let currentProject = ""; // project yang sedang dibuka; ikut dikirim di setiap aksi (aksi global mengabaikannya)
async function api(action:string, args:any){
  const res = await fetch("/api/actions", {method:"POST", headers:{"content-type":"application/json"}, body: JSON.stringify({action, args:{project:currentProject, ...args}})}).catch(()=>{ throw new Error("Server lokal tidak terjangkau. Jalankan npm run dev di folder proyek lalu muat ulang halaman."); });
  const json = await res.json().catch(()=>({}));
  if(!res.ok || json.error) throw new Error(json.error || `Gagal (${res.status})`);
  return json.data;
}
function nowTime(){ return new Date().toLocaleTimeString("id-ID",{hour:"2-digit",minute:"2-digit"}); }
function bumpVersion(v:string){
  const clean = v.replace(/^v/,"");
  const parts = clean.split(".").map(n=>parseInt(n,10)||0);
  if(parts.length===2){ return `v${parts[0]}.${parts[1]+1}`; }
  if(parts.length>=3){ parts[parts.length-1]+=1; return `v${parts.join(".")}`; }
  return `${v}.1`;
}
function fmtVoice(s:number){ const m=Math.floor(s/60); const sec=s%60; return `${String(m).padStart(2,"0")}:${String(sec).padStart(2,"0")}`; }

function Workspace({projectId, onHome}:{projectId:string; onHome:()=>void}){
  currentProject = projectId;
  const [projectName, setProjectName] = useState("Project");
  useEffect(()=>{ api("projects.get",{id:projectId}).then(r=>setProjectName(r.name)).catch(()=>onHome()); },[projectId]);
  const [tab, setTab] = useState<"files"|"skills">("files");
  const [theme, setTheme] = useState<"dark"|"light">("dark");
  const [themeRecordId, setThemeRecordId] = useState<string|null>(null);
  const [skills, setSkills] = useState<Skill[]>([]);
  const [githubUrl, setGithubUrl] = useState("");
  const [skillNotice, setSkillNotice] = useState("");
  const [installing, setInstalling] = useState(false);
  const [device, setDevice] = useState<"desktop"|"mobile">("desktop");
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState<"brain"|"api"|"umum">("brain");
  const [codeOpen, setCodeOpen] = useState(false);
  const [copyMsg, setCopyMsg] = useState("");
  const [downloadMsg, setDownloadMsg] = useState("");
  const [input, setInput] = useState("");
  const [previewHtml, setPreviewHtml] = useState("");
  const [previewUrl, setPreviewUrl] = useState(""); // aplikasi React: app/dist lewat /preview/<project>/
  const [designInfo, setDesignInfo] = useState<{colors:string[]; heading:string; body:string; project:string; pattern:string; style:string}|null>(null);
  const [brainBusy, setBrainBusy] = useState(false);
  const [streamingId, setStreamingId] = useState<string|null>(null);
  const [openSteps, setOpenSteps] = useState<Record<string,boolean>>({});
  const [claude, setClaude] = useState<{loggedIn:boolean; method?:string; email?:string; error?:string}|null>(null);
  const [connectOpen, setConnectOpen] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [loginUrl, setLoginUrl] = useState("");
  const [connectErr, setConnectErr] = useState("");
  const [brain, setBrain] = useState<BrainView|null>(null);
  const [slashIdx, setSlashIdx] = useState(0);
  const resetNext = useRef(false);
  const brainAbort = useRef<AbortController|null>(null);
  async function loadBrain(){ try{ setBrain(await api("brain.get",{})); }catch{} }
  async function applyBrain(patch:{model?:string; effort?:string; jalur?:string}, okMsg?:string){
    try{ const v:BrainView = await api("brain.set",patch); setBrain(v); showToast(okMsg || `Brain: ${modelLabel(v.model)} • effort ${v.effort} • jalur ${v.jalur||"penuh"}`); return true; }
    catch(e:any){ showToast(e.message); return false; }
  }
  function modelLabel(id:string){ return CLAUDE_MODELS.find(m=>m.id===id)?.label || id || "—"; }
  useEffect(()=>{ loadBrain(); },[]);

  function slashItems(): SlashItem[] | null {
    const m = input.match(/^\/(\S*)(?:\s+([^\n]*))?$/); if(!m) return null;
    const cmd = m[1].toLowerCase(); const hasArg = m[2]!==undefined; const arg = (m[2]||"").trim().toLowerCase();
    const done = ()=>{ setInput(""); setSlashIdx(0); };
    if(hasArg && cmd==="model"){
      const all = [
        ...CLAUDE_MODELS.map(x=>({id:x.id, label:x.label})),
      ].filter(x=> !arg || (x.id+" "+x.label).toLowerCase().includes(arg));
      const items:SlashItem[] = all.map(x=>({ key:x.id, title:x.label, desc:`Claude • ${x.id}`, active: !!brain && brain.model===x.id, run:()=>{ done(); applyBrain({model:x.id}); } }));
      if(arg && /^[\w.:-]{1,80}$/.test(arg) && !all.some(x=>x.id.toLowerCase()===arg)) items.push({ key:"custom", title:`Pakai "${arg}"`, desc:"ID model Claude kustom", run:()=>{ done(); applyBrain({model:arg}); } });
      return items;
    }
    if(hasArg && cmd==="effort"){
      return (brain?.efforts||["low","medium","high","xhigh","max"]).filter(e=>!arg||e.startsWith(arg)).map(e=>({ key:e, title:e, desc:EFFORT_HINT[e]||"", active: brain?.effort===e, run:()=>{ done(); applyBrain({effort:e}); } }));
    }
    if(hasArg && cmd==="jalur"){
      return (brain?.jalurs||["penuh","menengah"]).filter(j=>!arg||j.startsWith(arg)).map(j=>({ key:j, title:j, desc:JALUR_HINT[j]||"", active: (brain?.jalur||"penuh")===j, run:()=>{ done(); applyBrain({jalur:j}); } }));
    }
    if(hasArg) return [];
    return SLASH_COMMANDS.filter(c=>c.name.startsWith(cmd)).map(c=>({ key:c.name, title:`/${c.name}`, desc:c.desc, run:()=>{
      if(c.name==="model"){ setInput("/model "); setSlashIdx(0); }
      else if(c.name==="effort"){ setInput("/effort "); setSlashIdx(0); }
      else if(c.name==="jalur"){ setInput("/jalur "); setSlashIdx(0); }
      else { done(); runSlash(`/${c.name}`); }
    } }));
  }
  async function runSlash(text:string){
    const [cmd, ...rest] = text.slice(1).trim().split(/\s+/); const arg = rest.join(" ");
    if(cmd==="new"){ resetNext.current = true; showToast("Sesi baru. Prompt berikutnya mulai tanpa konteks lama."); return; }
    if(cmd==="help"){ const now=nowTime(); setMessages(prev=>[...prev,{id:`h-${Date.now()}`, role:"ai", time:now, text:"Perintah: /model [nama], /effort [low|medium|high|xhigh|max], /jalur [penuh|menengah], /new, /usage, /help. Ketik / untuk daftar pilihan."}]); return; }
    if(cmd==="usage"){
      let text:string;
      try{
        type U = {runs:number;input:number;output:number;cost:number};
        const all:Record<string,Record<string,U>> = await api("usage.get",{});
        const days = Object.keys(all).sort(); const today = new Date().toISOString().slice(0,10);
        const sum = (n:number)=>{ const from = new Date(Date.now()-(n-1)*864e5).toISOString().slice(0,10); const t:Record<string,U> = {}; for(const d of days) if(d>=from) for(const [k,v] of Object.entries(all[d])){ const e = (t[k] ||= {runs:0,input:0,output:0,cost:0}); e.runs+=v.runs; e.input+=v.input; e.output+=v.output; e.cost+=v.cost; } return t; };
        const fmt = (n:number)=> n>=1e6 ? `${(n/1e6).toFixed(2)}M` : n>=1e3 ? `${(n/1e3).toFixed(1)}k` : String(n);
        const block = (label:string, t:Record<string,U>)=>{ const rows = Object.entries(t); if(!rows.length) return ""; return `${label}\n`+rows.map(([k,v])=>`- ${k.replace(":"," • ")}: ${v.runs} run, ${fmt(v.input)} masuk, ${fmt(v.output)} keluar${v.cost?`, ≈ $${v.cost.toFixed(2)}`:""}`).join("\n"); };
        let quota = "";
        try{
          const q:any = await api("usage.quota",{});
          const when = (iso:string|null)=> iso ? new Date(iso).toLocaleString("id-ID",{weekday:"short",hour:"2-digit",minute:"2-digit"}) : "-";
          const row = (l:string, x:any)=> x ? `- ${l}: ${Math.round(x.used)}% terpakai, reset ${when(x.resets)}` : "";
          quota = q.error ? `Kuota paket Claude: tidak tersedia (${q.error}).` : ["Kuota paket Claude", row("Sesi 5 jam",q.fiveHour), row("Mingguan",q.sevenDay), row("Mingguan Opus",q.sevenDayOpus), row("Mingguan Sonnet",q.sevenDaySonnet)].filter(Boolean).join("\n");
        }catch{ quota = "Kuota paket Claude: tidak tersedia."; }
        text = [quota, block("Hari ini ("+today+")",sum(1)), block("7 hari",sum(7)), block("30 hari",sum(30))].filter(Boolean).join("\n\n");
        if(!days.length) text += "\n\nBelum ada pemakaian token tercatat. Pencatatan mulai dari run berikutnya.";
      }catch(e:any){ text = `Gagal membaca usage: ${e.message}`; }
      const now=nowTime(); setMessages(prev=>[...prev,{id:`u-${Date.now()}`, role:"ai", time:now, text}]); return;
    }
    if(cmd==="model" && arg){ await applyBrain({model:arg}); return; }
    if(cmd==="effort" && arg){ await applyBrain({effort:arg.toLowerCase()}); return; }
    if(cmd==="jalur" && arg){ await applyBrain({jalur:arg.toLowerCase()}); return; }
    if(cmd==="model" || cmd==="effort" || cmd==="jalur"){ setInput(`/${cmd} `); return; }
    showToast(`Perintah /${cmd} tidak dikenal. Ketik /help.`);
  }
  async function checkClaude(){ try{ const r = await api("claude.status",{}); setClaude(r); return r; }catch{ setClaude({loggedIn:false, error:"Server tidak merespons"}); return null; } }
  async function startConnect(){
    setConnecting(true); setConnectErr(""); setLoginUrl("");
    try{ const r = await api("claude.login",{}); if(!r.started) throw new Error(r.error||"Gagal memulai login"); setLoginUrl(r.url||""); }
    catch(e:any){ setConnectErr(e.message); setConnecting(false); }
  }
  function cancelConnect(){ api("claude.cancelLogin",{}).catch(()=>{}); setConnecting(false); setLoginUrl(""); }
  useEffect(()=>{ checkClaude().then(r=>{ if(r && !r.loggedIn) setConnectOpen(true); }); },[]);
  useEffect(()=>{
    if(!connecting) return;
    const t=setInterval(async()=>{ const r = await checkClaude(); if(r?.loggedIn){ setConnecting(false); setConnectOpen(false); showToast("Claude terhubung."); } },2000);
    return ()=>clearInterval(t);
  },[connecting]);
  const [loadNote, setLoadNote] = useState("");
  const [openFolderMsg, setOpenFolderMsg] = useState("");
  const [fileTree, setFileTree] = useState<FileNode[]>([]);
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const toggleNode = (key:string)=>setCollapsed(prev=>{ const n=new Set(prev); if(n.has(key)) n.delete(key); else n.add(key); return n; });
  const isPhone = typeof navigator!=="undefined" && /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
  const fmtSize = (b?:number)=> b==null ? "" : b<1024 ? `${b} B` : `${(b/1024).toFixed(1)} KB`;
  const folderInput = useRef<HTMLInputElement>(null);
  // Upload folder dari komputer ke project ini (disimpan di bawah nama foldernya, tidak menimpa file lain).
  async function uploadFolder(files:FileList|null){
    const all = Array.from(files||[]); if(!all.length) return;
    const skip = /(^|\/)(node_modules|\.git|\.next|dist|build|\.DS_Store)(\/|$)/;
    const list = all.filter(f=>!skip.test((f as any).webkitRelativePath||f.name));
    const MAX_FILES = 300, MAX_BYTES = 3.5*1024*1024;
    const ok = list.filter(f=>f.size<=MAX_BYTES).slice(0,MAX_FILES); let sent = 0, failed = 0;
    const tooBig = list.filter(f=>f.size>MAX_BYTES).length, over = Math.max(0, list.filter(f=>f.size<=MAX_BYTES).length-MAX_FILES);
    try{
      for(const f of ok){
        setOpenFolderMsg(`Mengunggah ${sent+failed+1}/${ok.length}…`);
        const bytes = new Uint8Array(await f.arrayBuffer()); let bin = ""; for(let i=0;i<bytes.length;i+=0x8000) bin += String.fromCharCode(...bytes.subarray(i,i+0x8000));
        try{ await api("files.write",{ path:(f as any).webkitRelativePath||f.name, content:btoa(bin), encoding:"base64" }); sent++; }catch{ failed++; }
      }
    } finally { if(folderInput.current) folderInput.current.value = ""; }
    const notes = [failed&&`${failed} gagal`, tooBig&&`${tooBig} dilewati (>3,5 MB)`, over&&`${over} dilewati (batas ${MAX_FILES} file)`].filter(Boolean).join(", ");
    setOpenFolderMsg(`${sent} file diunggah ke project${notes?` (${notes})`:""}.`); loadTree();
  }
  async function openOrSaveFolder(){
    try{
      if(isPhone){
        const r = await api("workspace.zip",{});
        const bin = atob(r.base64); const bytes = new Uint8Array(bin.length); for(let i=0;i<bin.length;i++) bytes[i]=bin.charCodeAt(i);
        const url = URL.createObjectURL(new Blob([bytes],{type:"application/zip"})); const a = document.createElement("a"); a.href=url; a.download=r.name; a.click(); URL.revokeObjectURL(url);
        setOpenFolderMsg(`${r.count} file disimpan sebagai ${r.name} (cek folder Download di HP).`);
      } else { folderInput.current?.click(); }
    }catch(e:any){ setOpenFolderMsg(e.message); }
  }
  async function loadTree(){ try{ const r = await api("files.list",{}); setFileTree(r.tree||[]); }catch{ setFileTree([]); } }
  async function loadPreview(){
    try{
      const r = await api("files.preview",{});
      if(r.kind==="app"){ setPreviewUrl(r.url||""); setPreviewHtml(""); }
      else { setPreviewUrl(""); setPreviewHtml(r.content||""); }
    }catch{ setPreviewHtml(""); setPreviewUrl(""); }
  }
  async function loadDesignInfo(){ try{ const r = await api("design.current",{}); setDesignInfo(r.design||null); }catch{ setDesignInfo(null); } }
  useEffect(()=>{ loadTree(); loadPreview(); loadDesignInfo(); },[]);
  const chatRef = useRef<HTMLDivElement>(null);
  const codeRef = useRef<HTMLTextAreaElement>(null);
  const [messages, setMessages] = useState<Msg[]>([
    {id:"m1", role:"ai", text:"Siap. Skill dibaca dari .claude/skills (lihat tab Skills). Ceritain landing yang lo mau — gue baca industry rule dulu, lalu generate design system dan landing.html.", time:"09:41"},
  ]);
  // --- Chat mode / Grill / Voice / Learning ---
  const [chatMode, setChatMode] = useState<ChatMode>("auto");
  const [modeOpen, setModeOpen] = useState(false);
  const [plusOpen, setPlusOpen] = useState(false);
  const [voiceState, setVoiceState] = useState<VoiceState>("idle");
  const [voiceSeconds, setVoiceSeconds] = useState(0);
  const [voiceReply, setVoiceReply] = useState(false);
  const [speakingId, setSpeakingId] = useState<string|null>(null);
  const [toast, setToast] = useState("");
  const toastTimer = useRef<any>(null);
  const [learningLog, setLearningLog] = useState<LearningEntry[]>([]);
  const [learningRecordIds, setLearningRecordIds] = useState<Record<string,string>>({});
  const [skillVersions, setSkillVersions] = useState<Record<string,string>>({});
  const [skillVersionIds, setSkillVersionIds] = useState<Record<string,string>>({});
  const [rolledBack, setRolledBack] = useState<Set<string>>(new Set());
  const [autoLearn, setAutoLearn] = useState(true);
  const [learnUpload, setLearnUpload] = useState(true);
  const [learnDiscussion, setLearnDiscussion] = useState(true);
  const [learnApproved, setLearnApproved] = useState(true);
  const [learningSettingsId, setLearningSettingsId] = useState<string|null>(null);
  const [diffEntry, setDiffEntry] = useState<LearningEntry|null>(null);
  const [approveOpen, setApproveOpen] = useState(false);
  const [approveChecks, setApproveChecks] = useState({style:true, components:true, copy:true});
  const [skillModalOpen, setSkillModalOpen] = useState(false);

  function showToast(msg:string){
    setToast(msg);
    if(toastTimer.current) clearTimeout(toastTimer.current);
    toastTimer.current = setTimeout(()=>setToast(""), 3600);
  }

  useEffect(()=>{
    (async()=>{
      try{
        const [s,m,settings,learning,versions] = await Promise.all([api("records.list",{collection:"designharness-skills"}), api("records.list",{collection:"designharness-messages"}), api("records.list",{collection:"designharness-settings"}), api("records.list",{collection:"designharness-learning"}), api("records.list",{collection:"designharness-skill-versions"})]);
        try{ const sk = await api("skills.list",{}); setSkills(sk.skills||[]); }catch{}
        const loadedMsgs=(m?.records||[]).map((r:any)=>r.value).filter(Boolean) as Msg[];
        if(loadedMsgs.length) setMessages(prev=>[...prev,...loadedMsgs.filter(lm=>!prev.some(p=>p.id===lm.id))]);
        const savedTheme = (settings?.records||[]).find((r:any)=>r.value?.key==="theme");
        if(savedTheme?.value?.theme==="light" || savedTheme?.value?.theme==="dark"){ setTheme(savedTheme.value.theme); setThemeRecordId(savedTheme.id); }
        const learnSettings = (settings?.records||[]).find((r:any)=>r.value?.key==="learning");
        if(learnSettings?.value){ setAutoLearn(learnSettings.value.autoLearn!==false); setLearnUpload(learnSettings.value.learnUpload!==false); setLearnDiscussion(learnSettings.value.learnDiscussion!==false); setLearnApproved(learnSettings.value.learnApproved!==false); setVoiceReply(!!learnSettings.value.voiceReply); setLearningSettingsId(learnSettings.id); }
        const loadedLearning = (learning?.records||[]).map((r:any)=>({entry:r.value as LearningEntry, rid:r.id}));
        if(loadedLearning.length){ setLearningLog(loadedLearning.map((x:any)=>x.entry).filter(Boolean)); const map:Record<string,string>={}; loadedLearning.forEach((x:any)=>{ if(x.entry?.id) map[x.entry.id]=x.rid; }); setLearningRecordIds(map); }
        const loadedVersions = (versions?.records||[]).map((r:any)=>({v:r.value, rid:r.id}));
        if(loadedVersions.length){ const vm:Record<string,string>={}; const im:Record<string,string>={}; loadedVersions.forEach((x:any)=>{ if(x.v?.skillId && x.v?.version){ vm[x.v.skillId]=x.v.version; im[x.v.skillId]=x.rid; } }); setSkillVersions(vm); setSkillVersionIds(im); }
      }catch{ setLoadNote("Backend belum tersedia — perubahan ditampilkan lokal."); }
    })();
  },[]);
  useEffect(()=>{ document.documentElement.dataset.theme = theme; },[theme]);
  useEffect(()=>{ chatRef.current?.scrollTo({top: chatRef.current.scrollHeight, behavior:"smooth"}); },[messages]);

  useEffect(()=>{
    if(voiceState!=="listening") return;
    const t=setInterval(()=>setVoiceSeconds(s=>s+1),1000);
    return ()=>clearInterval(t);
  },[voiceState]);

  async function persistMsg(msg:Msg){ try{ await api("records.create",{collection:"designharness-messages", value:msg, idempotency_key:`msg-${msg.id}`}); }catch{} }
  async function persistTheme(next:"dark"|"light", recordId:string|null){
    try{
      if(recordId){ await api("records.replace",{collection:"designharness-settings", id:recordId, value:{key:"theme", theme:next}}); }
      else { const rec:any = await api("records.create",{collection:"designharness-settings", value:{key:"theme", theme:next}, idempotency_key:"designharness-theme"}); if(rec?.id) setThemeRecordId(rec.id); }
    }catch{}
  }
  async function persistLearningSettings(next:{autoLearn:boolean;learnUpload:boolean;learnDiscussion:boolean;learnApproved:boolean;voiceReply:boolean}){
    try{
      if(learningSettingsId){ await api("records.replace",{collection:"designharness-settings", id:learningSettingsId, value:{key:"learning", ...next}}); }
      else { const rec:any = await api("records.create",{collection:"designharness-settings", value:{key:"learning", ...next}, idempotency_key:"designharness-learning-settings"}); if(rec?.id) setLearningSettingsId(rec.id); }
    }catch{}
  }
  function updateLearningSettings(patch:Partial<{autoLearn:boolean;learnUpload:boolean;learnDiscussion:boolean;learnApproved:boolean;voiceReply:boolean}>){
    const next={autoLearn,learnUpload,learnDiscussion,learnApproved,voiceReply,...patch};
    setAutoLearn(next.autoLearn); setLearnUpload(next.learnUpload); setLearnDiscussion(next.learnDiscussion); setLearnApproved(next.learnApproved); setVoiceReply(next.voiceReply);
    persistLearningSettings(next);
  }
  function toggleTheme(){
    const next = theme==="dark" ? "light" : "dark";
    setTheme(next);
    persistTheme(next, themeRecordId);
  }

  async function persistSkillVersion(skillId:string, version:string){
    try{
      const existingId = skillVersionIds[skillId];
      if(existingId){ await api("records.replace",{collection:"designharness-skill-versions", id:existingId, value:{skillId, version}}); }
      else { const rec:any = await api("records.create",{collection:"designharness-skill-versions", value:{skillId, version}, idempotency_key:`skill-version-${skillId}`}); if(rec?.id) setSkillVersionIds(prev=>({...prev,[skillId]:rec.id})); }
    }catch{}
  }

  async function addLearning(entry:Omit<LearningEntry,"id"|"time">){
    if(!autoLearn) return;
    const full:LearningEntry={...entry, id:`learn-${Date.now()}`, time:nowTime()};
    setLearningLog(prev=>[full,...prev]);
    setRolledBack(prev=>{ const n=new Set(prev); n.delete(entry.skill); return n; });
    try{
      const rec:any = await api("records.create",{collection:"designharness-learning", value:full, idempotency_key:`learning-${full.id}`});
      if(rec?.id) setLearningRecordIds(prev=>({...prev,[full.id]:rec.id}));
    }catch{}
    setSkillVersions(prev=>({...prev,[entry.skill]:entry.afterVersion}));
    persistSkillVersion(entry.skill, entry.afterVersion);
  }

  function skillDisplayVersion(s:Skill){ return skillVersions[s.id] || s.version; }
  function hasUpdate(s:Skill){ return learningLog.some(e=>e.skill===s.id) && !rolledBack.has(s.id); }

  async function handleRollback(s:Skill){
    const latest = learningLog.find(e=>e.skill===s.id);
    if(!latest){ showToast("Belum ada learning untuk skill ini."); return; }
    const prevVersion = latest.beforeVersion || s.version;
    setSkillVersions(prev=>({...prev,[s.id]:prevVersion}));
    persistSkillVersion(s.id, prevVersion);
    setRolledBack(prev=>new Set(prev).add(s.id));
    showToast(`Versi ${s.name} dikembalikan ke ${prevVersion}.`);
  }

  async function resetLearning(){
    const ids = Object.values(learningRecordIds);
    for(const id of ids){ try{ await api("records.delete",{collection:"designharness-learning", id}); }catch{} }
    setLearningLog([]); setLearningRecordIds({}); setSkillVersions({}); setRolledBack(new Set());
    showToast("Learning direset. Skill kembali ke versi awal.");
  }

  const refreshTimer = useRef<any>(null);
  // Saat brain bekerja: muat ulang tree, preview, dan spec strip (maks. sekali per 1,5 detik).
  function refreshSoon(){ if(refreshTimer.current) return; refreshTimer.current = setTimeout(()=>{ refreshTimer.current=null; loadTree(); loadPreview(); loadDesignInfo(); }, 1500); }
  // Grill berjalan per ronde (sistem pohon keputusan): jawaban satu ronde dikirim ke sesi yang sama dan brain menghitung ulang
  // pohonnya, lalu bertanya ronde berikutnya. Mode baru kembali ke Auto setelah pengguna mengonfirmasi pemahaman bersama.
  function submitAsk(msgId:string, questions:AskQuestionSpec[], ans:Record<string,AskAnswer>, done?:boolean){
    const summary = summarize(questions, ans);
    setMessages(prev=>prev.map(m=>{ if(m.id!==msgId || !m.ask) return m; const next={...m, ask:{...m.ask, answered:summary}}; persistMsg(next); return next; }));
    const confirmed = done && /^1\.[^:]*:\s*Ya/i.test(summary);
    if(confirmed){
      setChatMode("auto");
      runBrain("Pemahaman bersama sudah saya konfirmasi. Kerjakan sekarang lewat Jalur Penuh: ikuti semua skill, riset kompetitor, motion wajib, dan semua gerbang audit.", "Ya, mulai bangun");
      return;
    }
    setChatMode("grill");
    runBrain(done
      ? `Jawaban konfirmasi: ${summary}\n\nAda yang belum sesuai. Telusuri bagian yang saya ubah, hitung ulang pohon keputusan, dan tanya ronde berikutnya sampai frontier kosong.`
      : `Jawaban ronde Grill:\n${summary}\n\nHitung ulang pohon keputusan: cabang yang sudah beres membuka pertanyaan turunan. Cari sendiri fakta yang kamu butuhkan. Tanyakan SELURUH frontier berikutnya dalam satu ronde, atau jika frontier sudah kosong tulis ringkasan pemahaman bersama dan minta konfirmasi.`,
      `Jawaban:\n${summary}`, true);
  }
  async function runBrain(text:string, shown?:string, grill?:boolean){
    if(brainBusy){ showToast("Brain masih bekerja, tunggu sebentar."); return; }
    if(claude && !claude.loggedIn){ setConnectOpen(true); return; }
    const now = nowTime(); const stamp = Date.now();
    const user:Msg = {id:`u-${stamp}`, role:"user", text: shown||text, time:now};
    const aiId = `a-${stamp+1}`;
    setMessages(prev=>[...prev,user,{id:aiId, role:"ai", text:"", steps:[], time:now}]); setBrainBusy(true); setStreamingId(aiId); setCopyMsg(""); setDownloadMsg("");
    persistMsg(user);
    const patch = (fn:(m:Msg)=>Msg)=>setMessages(prev=>prev.map(m=>m.id===aiId?fn(m):m));
    let finalText = ""; let failed = false; let stopped = false;
    const ctl = new AbortController(); brainAbort.current = ctl;
    try{
      const res = await fetch("/api/chat",{method:"POST", signal: ctl.signal, headers:{"content-type":"application/json"}, body:JSON.stringify({prompt:text, reset:resetNext.current, project:projectId, mode: grill ? "grill" : "auto"})}); resetNext.current = false;
      if(!res.ok || !res.body) throw new Error(res.status===409 ? "Brain masih bekerja." : `Server menolak (${res.status})`);
      const reader = res.body.getReader(); const dec = new TextDecoder(); let buf = "";
      const onLine = (l:string)=>{
        if(!l.trim()) return; const ev = JSON.parse(l);
        if(ev.t==="tool"){ patch(m=>({...m, steps:[...(m.steps||[]), {k:"tool",v:ev.label}]})); refreshSoon(); }
        else if(ev.t==="think") patch(m=>({...m, steps:[...(m.steps||[]), {k:"think",v:ev.text}]}));
        else if(ev.t==="text") patch(m=>({...m, steps:[...(m.steps||[]), {k:"text",v:ev.text}]}));
        else if(ev.t==="done"){ finalText = ev.text; failed = ev.isError; }
      };
      for(;;){ const {value,done} = await reader.read(); if(done) break; buf += dec.decode(value,{stream:true}); let k; while((k=buf.indexOf("\n"))>=0){ onLine(buf.slice(0,k)); buf = buf.slice(k+1); } }
      onLine(buf);
    }catch(e:any){ if(e?.name==="AbortError") stopped = true; else { failed = true; finalText = e.message; } }
    brainAbort.current = null;
    patch(m=>{ // jawaban akhir = hasil akhir; narasi antar-langkah tetap di bagian proses
      const steps = [...(m.steps||[])]; const lastText = [...steps].reverse().find(s=>s.k==="text");
      const answer = stopped ? "⏹ Claude dihentikan. Kirim pesan baru untuk melanjutkan." : failed ? `Gagal: ${finalText}` : (finalText || lastText?.v || "");
      if(lastText && lastText.v.trim()===answer.trim()) steps.splice(steps.lastIndexOf(lastText),1);
      const ex = failed || stopped ? {text: answer, questions: []} : extractAsk(answer);
      return {...m, steps, text: ex.text, ask: ex.questions.length ? {questions: ex.questions, done: ex.done} : undefined};
    });
    setBrainBusy(false); setStreamingId(null);
    await Promise.all([loadPreview(), loadDesignInfo(), loadTree()]);
    setMessages(prev=>{ const ai = prev.find(m=>m.id===aiId); if(ai) persistMsg(ai); return prev; });
  }

  function stopBrain(){ brainAbort.current?.abort(); }
  function sendText(rawText?: string){
    const text = (rawText ?? input).trim(); if(!text) return;
    if(text.startsWith("/")){ setInput(""); runSlash(text); return; }
    setInput(""); runBrain(text, undefined, chatMode==="grill");
  }

  async function reloadSkills(){ try{ const sk = await api("skills.list",{}); setSkills(sk.skills||[]); }catch{} }
  async function toggleSkill(id:string, on:boolean){
    setSkills(prev=>prev.map(x=>x.id===id?{...x,on}:x));
    try{ await api("skills.toggle",{id,on}); }catch(e:any){ showToast(e.message); reloadSkills(); }
  }
  async function removeSkill(id:string){
    try{ await api("skills.remove",{id}); showToast(`Skill ${id} dihapus.`); reloadSkills(); }catch(e:any){ showToast(e.message); }
  }
  async function installSkill(){
    const url=githubUrl.trim(); if(!url){ setSkillNotice("Masukkan URL GitHub dulu."); return; }
    setInstalling(true); setSkillNotice("");
    try{
      const r = await api("skills.install",{url});
      const ok = r.installed.length ? `Terinstall: ${r.installed.join(", ")}.` : "Tidak ada skill baru terinstall.";
      const no = r.skipped.length ? ` Dilewati: ${r.skipped.map((x:any)=>`${x.id} (${x.reason})`).join(", ")}.` : "";
      setSkillNotice(ok+no); setGithubUrl(""); reloadSkills();
    }catch(e:any){ setSkillNotice(`Gagal: ${e.message}`); }
    setInstalling(false);
  }

  function startVoice(){
    setVoiceState("listening"); setVoiceSeconds(0);
  }
  function stopVoice(){
    if(voiceState!=="listening") return;
    setVoiceState("transcribing");
    setTimeout(()=>{
      const transcript = "Buatin landing page yang hangat dan tenang, hero-nya besar dan ada pricing yang jelas.";
      setInput(transcript);
      setVoiceState("idle");
    }, 900);
  }
  function cancelVoice(){ setVoiceState("idle"); setVoiceSeconds(0); }
  function playVoice(msgId:string){
    if(speakingId===msgId){ setSpeakingId(null); setVoiceState("idle"); return; }
    setSpeakingId(msgId); setVoiceState("speaking");
    setTimeout(()=>{ setSpeakingId(null); setVoiceState("idle"); }, 2600);
  }

  async function confirmApprove(){
    if(!previewHtml) return;
    setApproveOpen(false);
    const areas = Object.entries(approveChecks).filter(([,v])=>v).map(([k])=>k).join(", ");
    const current = skillVersions["dk-core"] || skills.find(s=>s.id==="dk-core")?.version || "v15";
    const after = bumpVersion(current);
    if(learnApproved){
      await addLearning({source:"Desain Disetujui", skill:"dk-core", summary:`Dari desain disetujui: Landing v3 disetujui -> components/hero.md +1 pola yang disukai (${areas})`, before:`components/hero.md: pola hero lama tanpa konfirmasi ${areas}.`, after:`components/hero.md: +1 pola yang disukai dari desain yang disetujui (${areas}). Dipakai sebagai default berikutnya.`, beforeVersion:current, afterVersion:after});
    }
    showToast("Skill diperbarui • VibeDesign belajar dari desain ini");
  }

  function confirmSkillModal(choice:string){
    setSkillModalOpen(false);
    if(choice==="merge"){
      const current = skillVersions["dk-core"] || "v15";
      const after = bumpVersion(current);
      addLearning({source:"Uploaded Skill", skill:"dk-core", summary:"Dari upload: skill baru ui-ux-pro-max.md digabung ke skill utama", before:"ui-ux-pro-max.md: versi lama tanpa tambahan terbaru.", after:"ui-ux-pro-max.md: tambahan dari skill yang diunggah digabung, tanpa duplikasi aturan lama.", beforeVersion:current, afterVersion:after});
    }
    showToast("Skill diperbarui");
  }

  function copyCode(){
    if(codeRef.current){ codeRef.current.select(); document.execCommand("copy"); setCopyMsg("Kode tersalin. Tempel di editor atau file HTML."); }
  }
  function downloadHtml(){
    if(!previewHtml){ setDownloadMsg("Unduh HTML hanya untuk landing.html."); return; }
    const blob=new Blob([previewHtml],{type:"text/html"}); const url=URL.createObjectURL(blob); const a=document.createElement("a"); a.href=url; a.download="landing.html"; a.click(); URL.revokeObjectURL(url); setDownloadMsg("landing.html diunduh.");
  }
  function openInBrowser(){ if(previewUrl){ window.open(previewUrl,"_blank","noopener"); setDownloadMsg("Preview dibuka di tab baru."); return; } const url=URL.createObjectURL(new Blob([previewHtml],{type:"text/html"})); window.open(url,"_blank"); setDownloadMsg("Preview dibuka di tab baru."); }

  const coreSkills = skills.filter(x=>x.core);
  const coreVersion = coreSkills.find(x=>x.id==="dk-core")?.version || "";
  const coreStats = coreSkills.flatMap(x=>x.stats);
  const approvedCount = learningLog.filter(e=>e.source==="Desain Disetujui").length;

  return (
    <div data-safe-area-inset-root data-theme={theme} style={{boxSizing:"border-box", paddingTop:"var(--safe-area-inset-top)"}} className="theme-shell min-h-[100dvh] lg:h-[100dvh] lg:overflow-hidden bg-[var(--bg)] text-[var(--text)] overflow-x-clip flex flex-col">
      <header data-safe-area-sticky-top style={{top:"var(--safe-area-inset-top)"}} className="sticky z-30 border-b border-[var(--border)] glass-strong !rounded-none">
        <div className="px-3 sm:px-4 h-[56px] flex items-center gap-2 sm:gap-3">
          <button onClick={onHome} aria-label="Kembali ke Home" title="Kembali ke Home" className="brand-mark shrink-0">V/</button>
          <div className="min-w-0"><div className="font-semibold leading-none tracking-[-0.02em] text-[15px] truncate">{projectName}</div><div className="mono text-[10px] text-[var(--muted)] mt-1 truncate">{projectName}/landing.html</div></div>
          <div className="hidden lg:block ml-3 mono text-[11px] text-[var(--muted)]">{"Brain: Claude Code CLI"}</div>
          <div className="ml-auto flex items-center gap-2">
            <button onClick={()=>setConnectOpen(true)} className="btn btn-ghost btn-sm" aria-label="Status koneksi Claude"><span aria-hidden="true" className="inline-block w-2 h-2 rounded-full" style={{background: claude?.loggedIn ? "var(--accent)" : "var(--muted2)"}}/> <span className="hidden sm:inline">{claude?.loggedIn ? "Claude terhubung" : "Hubungkan Claude"}</span></button>
            <button onClick={toggleTheme} aria-label={theme==="dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap"} title={theme==="dark" ? "Ganti ke mode terang" : "Ganti ke mode gelap"} className="btn btn-ghost btn-sm">{theme==="dark" ? <Moon size={15}/> : <Sun size={15}/>} {theme==="dark" ? "Dark" : "Light"}</button>
            <button onClick={()=>setSettingsOpen(true)} className="btn btn-ghost btn-sm"><Settings size={15}/> <span className="hidden sm:inline">Settings</span></button>
          </div>
        </div>
      </header>

      <main className="flex-1 flex flex-col lg:flex-row lg:min-h-0 lg:overflow-hidden gap-3 p-3">
        <aside className="w-full lg:w-[300px] shrink-0 glass flex flex-col overflow-hidden lg:min-h-0">
          <div className="flex p-2 gap-2 border-b border-[var(--border)]">
            {(["files","skills"] as const).map(t=>(<button key={t} onClick={()=>setTab(t)} className={`btn btn-sm btn-flex ${tab===t?"btn-active":"btn-ghost"}`}>{t==="files"?"Files":"Skills"}</button>))}
          </div>
          {tab==="files" && (<div className="p-3 overflow-y-auto flex-1 min-h-0">
            <div role="tree" aria-label="File proyek" className="text-[13px]">
              <button role="treeitem" aria-expanded={!collapsed.has("")} onClick={()=>toggleNode("")} className="w-full flex items-center gap-1.5 px-2 py-2 rounded-[8px] hover:bg-[var(--glass-strong)] text-left"><ChevronDown size={14} className={`shrink-0 transition-transform ${collapsed.has("")?"-rotate-90":""}`}/><Folder size={15} className="text-[var(--accent)] shrink-0"/><b className="truncate">{projectName}</b></button>
              {!collapsed.has("") && (fileTree.length===0
                ? <p className="text-[12px] text-[var(--muted)] px-2 py-1 ml-6">Belum ada file. Kirim prompt di chat, hasil dari Claude muncul di sini.</p>
                : (function renderNodes(nodes:FileNode[], depth:number, base:string):React.ReactNode{ return nodes.map(n=>{ const key = base+"/"+n.name; const open = !collapsed.has(key); return (
                  <div key={key}>{n.type==="dir"
                    ? <button role="treeitem" aria-expanded={open} onClick={()=>toggleNode(key)} className="w-full flex items-center gap-1.5 py-1.5 pr-2 rounded-[8px] hover:bg-[var(--glass-strong)] text-left" style={{paddingLeft:8+depth*16}}><ChevronDown size={14} className={`shrink-0 transition-transform ${open?"":"-rotate-90"}`}/><Folder size={15} className="text-[var(--muted)] shrink-0"/><span className="truncate">{n.name}</span></button>
                    : <div role="treeitem" className="flex items-center gap-1.5 py-1.5 pr-2" style={{paddingLeft:8+depth*16+20}}><FileText size={15} className="text-[var(--muted)] shrink-0"/><span className="truncate mono text-[12px]">{n.name}</span><span className="ml-auto mono text-[10px] text-[var(--muted2)] shrink-0">{fmtSize(n.size)}</span></div>}
                    {n.type==="dir" && open && n.children && n.children.length>0 && <div role="group">{renderNodes(n.children, depth+1, key)}</div>}
                  </div>); }); })(fileTree, 1, ""))}
            </div>
            <div className="mt-4 glass p-3"><p className="mono text-[11px] text-[var(--accent)]">MASTER.md</p><p className="text-[13px] leading-relaxed mt-1">{designInfo ? `${designInfo.project || "Design system"} • ${designInfo.style || "—"} • ${designInfo.heading}` : "Belum digenerate. Kirim prompt di chat untuk membuat MASTER.md."}</p></div>
            <button onClick={openOrSaveFolder} className="btn btn-main btn-ghost w-full mt-4">{isPhone ? <><Download size={16}/> Simpan ke HP</> : <><FolderOpen size={16}/> Upload Folder</>}</button>
            <input ref={folderInput} type="file" multiple {...({webkitdirectory:"", directory:""} as any)} hidden aria-hidden="true" tabIndex={-1} onChange={e=>uploadFolder(e.target.files)} />
            {openFolderMsg && <p className="mt-2 text-[12px] text-[var(--accent)]">{openFolderMsg}</p>}
          </div>)}
          {tab==="skills" && (<div className="p-3 overflow-y-auto flex-1 min-h-0">
            <label className="text-[12px] font-semibold">Install skill dari GitHub</label>
            <div className="mt-2 flex gap-2"><input value={githubUrl} onChange={e=>setGithubUrl(e.target.value)} onKeyDown={e=>e.key==="Enter"&&installSkill()} placeholder="https://github.com/user/skill-baru" className="min-w-0 flex-1 glass-input px-3 py-2 mono text-[12px] placeholder:text-[var(--muted2)]" style={{height:36}} /><button onClick={installSkill} disabled={installing} className="btn btn-primary btn-sm">{installing?"…":"Install"}</button></div>
            {skillNotice && <p className="mt-2 text-[12px] text-[var(--accent)]">{skillNotice}</p>}{loadNote && <p className="mt-2 text-[11px] text-[var(--muted)]">{loadNote}</p>}
            {coreSkills.length>0 && (<div className="glass p-3 mt-3"><div className="flex items-center gap-2"><span className="font-semibold text-[13px]">VibeDesign</span>{coreVersion && <span className="mono text-[10px] text-[var(--muted)]">{coreVersion}</span>}<span className="ml-auto mono text-[10px] px-2 py-0.5 rounded-full border border-[var(--border2)] text-[var(--muted)]">Selalu aktif</span></div>
              <p className="text-[12px] text-[var(--muted)] leading-relaxed mt-1.5">Otak desain bawaan: industri, style, palet, tipografi, UX, motion, dan audit anti-slop. Tidak bisa dimatikan.</p>
              <div className="flex flex-wrap gap-1.5 mt-2">{coreStats.map(st=>(<span key={st.file} className="mono text-[10px] px-1.5 py-0.5 rounded border border-[var(--border)]">{st.file} <b>{st.rows}</b></span>))}</div>
              <div className="mono text-[11px] text-[var(--muted)] mt-2 flex items-center gap-1"><Globe size={11}/>bawaan • {coreSkills.length} modul</div></div>)}
            {skills.length===0 && <p className="mt-4 text-[12px] text-[var(--muted)]">Belum ada skill di .claude/skills.</p>}
            <div className="mt-3 space-y-2">{skills.filter(s=>!s.core).map(s=>(<div key={s.id} className="glass p-3"><div className="flex items-center gap-2"><span className="font-semibold text-[13px] [overflow-wrap:anywhere]">{s.name}</span>{skillDisplayVersion(s) && <span className="mono text-[10px] text-[var(--muted)]">{skillDisplayVersion(s)}</span>}{hasUpdate(s) && <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[var(--accent)] text-[var(--accent-ink)]">Updated</span>}<button onClick={()=>toggleSkill(s.id,!s.on)} role="switch" aria-checked={s.on} aria-label={`Aktifkan ${s.name}`} className={`ml-auto w-10 h-6 rounded-full relative shrink-0 ${s.on?"bg-[var(--accent)]":"bg-[var(--border2)]"}`}><span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow ${s.on?"left-[18px]":"left-0.5"}`} /></button></div>
              <p className="text-[12px] text-[var(--muted)] leading-relaxed mt-1.5 line-clamp-3">{s.description}</p>
              {s.stats.length>0 && <div className="flex flex-wrap gap-1.5 mt-2">{s.stats.map(st=>(<span key={st.file} className="mono text-[10px] px-1.5 py-0.5 rounded border border-[var(--border)]">{st.file} <b>{st.rows}</b></span>))}</div>}
              <div className="mono text-[11px] text-[var(--muted)] mt-2 flex items-center gap-1 [overflow-wrap:anywhere]"><Globe size={11}/>{s.source}</div>
              {s.removable && <button onClick={()=>removeSkill(s.id)} className="btn btn-ghost btn-sm w-full mt-2"><Trash2 size={13}/> Hapus skill</button>}</div>))}</div>

            <div className="mt-4 glass p-3">
              <div className="flex items-center gap-2"><History size={15} className="text-[var(--accent)]"/><p className="font-bold text-[13px]">Skill Learning / Self-Update</p></div>
              <div className="flex items-center justify-between mt-3"><span className="text-[12px] font-medium">Auto-learn dari chat ini</span><button onClick={()=>updateLearningSettings({autoLearn:!autoLearn})} aria-label="Toggle auto-learn" className={`w-10 h-6 rounded-full relative shrink-0 ${autoLearn?"bg-[var(--accent)]":"bg-[var(--border2)]"}`}><span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow ${autoLearn?"left-[18px]":"left-0.5"}`} /></button></div>
              <p className="text-[11px] text-[var(--muted)] mt-1">Default ON. Makin sering dipakai, skill makin tepat sasaran.</p>
              <button onClick={()=>setSkillModalOpen(true)} className="btn btn-ghost btn-sm w-full mt-3">Simulasi upload skill .md</button>
              <p className="text-[11px] text-[var(--muted)] mt-2 leading-relaxed">Upload file belum tersedia — tombol ini membuka simulasi merge skill tanpa mengunggah file.</p>
              <div className="mt-3 border-t border-[var(--border)] pt-3"><p className="mono text-[10px] text-[var(--muted)] tracking-widest">LEARNING LOG</p>
                {learningLog.length===0 && <p className="text-[12px] text-[var(--muted)] mt-2">Belum ada learning. Setujui desain atau selesaikan Grill.</p>}
                <div className="space-y-2 mt-2">{learningLog.map(e=>(<div key={e.id} className="glass p-2.5"><div className="flex items-center gap-2"><span className="mono text-[10px] text-[var(--muted)]">{e.time}</span><span className="text-[10px] font-bold px-1.5 py-0.5 rounded-full bg-[var(--glass-strong)] border border-[var(--border)]">{e.source}</span></div><p className="text-[12px] leading-relaxed mt-1.5 [overflow-wrap:anywhere]">{e.summary}</p><p className="mono text-[10px] text-[var(--muted)] mt-1 [overflow-wrap:anywhere]">{e.skill} • {e.beforeVersion} → {e.afterVersion}</p><button onClick={()=>setDiffEntry(e)} className="text-[11px] font-semibold text-[var(--accent)] mt-1">Lihat perubahan</button></div>))}</div>
              </div>
            </div>
          </div>)}
        </aside>

        <section className="flex-1 flex flex-col min-w-0 glass overflow-hidden lg:min-h-0">
          <div className="border-b border-[var(--border)] px-3 sm:px-4 py-3 flex flex-wrap items-center gap-x-3 gap-y-1.5"><h1 className="text-[15px] sm:text-[16px] font-bold">Chat • landing.html</h1></div>
          <div className="px-3 sm:px-4 pt-3">
            <div className="spec-strip" data-signature="design-spec-strip">
              <div className="spec-strip-head"><span>SPEC AKTIF</span><span className="ml-auto text-[var(--text)]">{designInfo ? (designInfo.project||"").toUpperCase() : "BELUM ADA"}</span></div>
              {designInfo ? (<>
                <div className="spec-swatches" aria-label={`Palet: ${designInfo.colors.join(", ")}`}>{designInfo.colors.map(c=><i key={c} style={{background:c}} title={c}/>)}</div>
                <div className="spec-cells"><div className="spec-cell"><b>TIPOGRAFI</b><span>{designInfo.heading}{designInfo.body && designInfo.body!==designInfo.heading ? ` + ${designInfo.body}` : ""}</span></div><div className="spec-cell"><b>POLA</b><span>{designInfo.pattern||"—"}</span></div><div className="spec-cell"><b>DISETUJUI</b><span className="mono">{approvedCount} desain</span></div></div>
              </>) : (<div className="spec-cells"><div className="spec-cell"><b>STATUS</b><span>Design system dibuat saat prompt pertama dikirim.</span></div><div className="spec-cell"><b>DISETUJUI</b><span className="mono">{approvedCount} desain</span></div></div>)}
            </div>
          </div>
          <div ref={chatRef} className="flex-1 min-h-0 overflow-y-auto px-3 sm:px-4 py-4 space-y-4 max-h-[520px] lg:max-h-none">
            {messages.map(m=>(
              <div key={m.id} className={`flex ${m.role==="user"?"justify-end":"justify-start"}`}>
                <div className={`max-w-[94%] sm:max-w-[86%] rounded-xl px-3.5 py-3 ${m.role==="user"?"bg-[var(--accent)] text-[var(--accent-ink)] rounded-br-sm":"glass rounded-bl-sm"}`}>
                  <div className="flex items-center gap-2 mb-1"><span className="mono text-[10px] opacity-70">{m.role==="user"?"LO":"AI • CLAUDE"}</span><span className="mono text-[10px] opacity-60">{m.time}</span></div>
                  {m.role==="ai" && <Steps steps={m.steps ?? (m.tools||[]).map(v=>({k:"tool" as const, v}))} running={m.id===streamingId} open={openSteps[m.id] ?? (m.id===streamingId)} onToggle={()=>setOpenSteps(prev=>({...prev,[m.id]: !(prev[m.id] ?? (m.id===streamingId))}))}/>}
                  {m.role==="ai" ? (m.text && <Md text={m.text}/>) : <p className="text-[13.5px] leading-[1.65] whitespace-pre-wrap [overflow-wrap:anywhere]">{m.text}</p>}
                  {m.ask && <AskQuestion questions={m.ask.questions} answeredText={m.ask.answered} onSubmit={(ans)=>submitAsk(m.id, m.ask!.questions, ans, m.ask!.done)}/>}
                  {VOICE_ENABLED && m.role==="ai" && voiceReply && (<button onClick={()=>playVoice(m.id)} className="btn btn-ghost btn-sm mt-2"><Volume2 size={13}/> {speakingId===m.id ? "Memutar…" : "Play audio"}</button>)}
                </div>
              </div>
            ))}

          </div>

          <div className="sticky bottom-0 border-t border-[var(--border)] p-3 sm:p-4 bg-[var(--glass)]" style={{backdropFilter:"blur(20px)"}}>
            {(voiceState==="listening" || voiceState==="transcribing") && (
              <div className="glass p-3 mb-2 flex items-center gap-3">
                <div className="flex items-end gap-1 h-6" aria-hidden="true">{[10,18,8,20,12,22,10,16].map((h,i)=>(<span key={i} className="w-1 rounded-full bg-[var(--accent)] voice-bar" style={{height:h, animationDelay:`${i*0.09}s`}} />))}</div>
                <div className="min-w-0 flex-1"><p className="font-semibold text-[13px]">{voiceState==="listening" ? "Listening... tap untuk berhenti" : "Transcribing…"}</p><p className="mono text-[11px] text-[var(--muted)]">{fmtVoice(voiceSeconds)}</p></div>
                {voiceState==="listening" && <><button onClick={stopVoice} className="btn btn-primary btn-sm"><Square size={13}/> Stop</button><button onClick={cancelVoice} className="btn btn-ghost btn-sm">Cancel</button></>}
              </div>
            )}
            <div className="relative">
              <div className="glass-input p-2">
                <div className="flex items-center gap-2 px-1 pt-0.5">
                  <div className="relative">
                    <button onClick={()=>{setPlusOpen(v=>!v); setModeOpen(false);}} aria-label="Reference" title="Upload reference belum tersedia" className="btn btn-ghost btn-icon-sm !rounded-full"><Plus size={16}/></button>
                    {plusOpen && <div className="absolute bottom-[calc(100%+8px)] left-0 w-[280px] glass-strong p-3 z-20"><p className="font-bold text-[13px]">Upload reference</p><p className="text-[12px] text-[var(--muted)] leading-relaxed mt-1">Upload file, image, dan video belum tersedia. Reference yang tersimpan tetap bisa dipakai lewat skill yang sudah terinstall.</p><button onClick={()=>setPlusOpen(false)} className="btn btn-ghost btn-sm mt-3">Tutup</button></div>}
                  </div>
                  <div className="relative">
                    <button onClick={()=>{setModeOpen(v=>!v); setPlusOpen(false);}} aria-label={`Mode chat ${chatMode}`} className="h-9 px-3 rounded-full bg-[var(--glass-strong)] border border-[var(--border)] flex items-center gap-1.5 text-[13px] font-semibold">{chatMode==="auto" ? "Auto" : "Grill"}<ChevronDown size={14}/></button>
                    {modeOpen && <div className="absolute bottom-[calc(100%+8px)] left-0 w-[300px] max-w-[82vw] glass-strong p-2 z-20">
                      <button onClick={()=>{setChatMode("auto"); setModeOpen(false);}} className="w-full text-left p-3 rounded-xl flex items-start gap-2 hover:bg-[var(--glass)]"><span className="flex-1 min-w-0"><span className="block font-bold text-[13px]">Auto</span><span className="block text-[12px] text-[var(--muted)] leading-relaxed mt-0.5">AI mikir sendiri dari pesan lo, tanya konteks kalau kurang jelas</span></span>{chatMode==="auto" && <Check size={16} className="text-[var(--accent)] shrink-0 mt-0.5"/>}</button>
                      <button onClick={()=>{setChatMode("grill"); setModeOpen(false);}} className="w-full text-left p-3 rounded-xl flex items-start gap-2 hover:bg-[var(--glass)]"><span className="flex-1 min-w-0"><span className="block font-bold text-[13px]">Grill</span><span className="block text-[12px] text-[var(--muted)] leading-relaxed mt-0.5">Wawancara per ronde sampai semua keputusan beres, tiap pertanyaan ada rekomendasi. Baru membangun setelah kamu konfirmasi</span></span>{chatMode==="grill" && <Check size={16} className="text-[var(--accent)] shrink-0 mt-0.5"/>}</button>
                    </div>}
                  </div>
                  <div className="ml-auto flex items-center gap-2">
                    {VOICE_ENABLED && <button onClick={startVoice} aria-label="Voice chat" title="Voice chat" className={`btn btn-ghost btn-icon-sm !rounded-full ${voiceState==="listening"?"!border-[var(--accent)]":""}`}><Mic size={16}/></button>}
                    {brainBusy
                      ? <button onClick={stopBrain} aria-label="Hentikan Claude" title="Hentikan Claude" className="btn btn-primary btn-icon-sm !rounded-full"><Square size={14} fill="currentColor"/></button>
                      : <button onClick={()=>sendText()} aria-label="Kirim" className="btn btn-primary btn-icon-sm !rounded-full"><Send size={16}/></button>}
                  </div>
                </div>
                {(()=>{ const items = slashItems(); if(!items || items.length===0) return null; return (<div role="listbox" aria-label="Perintah" className="absolute bottom-[calc(100%+8px)] left-0 right-0 glass-strong p-1.5 z-30 max-h-[260px] overflow-y-auto">{items.map((it,i)=>(<button key={it.key} role="option" aria-selected={i===slashIdx} onMouseEnter={()=>setSlashIdx(i)} onClick={it.run} className={`w-full text-left px-3 py-2 rounded-[8px] flex items-center gap-2 ${i===slashIdx?"bg-[var(--glass)]":""}`}><span className="mono text-[13px] font-semibold shrink-0">{it.title}</span><span className="text-[12px] text-[var(--muted)] truncate">{it.desc}</span>{it.active && <Check size={14} className="ml-auto shrink-0 text-[var(--accent)]"/>}</button>))}</div>); })()}
                <textarea value={input} onChange={e=>{setInput(e.target.value); setSlashIdx(0);}} onKeyDown={e=>{
                  const items = slashItems();
                  if(items && items.length){
                    if(e.key==="ArrowDown"){ e.preventDefault(); setSlashIdx(i=>(i+1)%items.length); return; }
                    if(e.key==="ArrowUp"){ e.preventDefault(); setSlashIdx(i=>(i-1+items.length)%items.length); return; }
                    if(e.key==="Tab" || (e.key==="Enter"&&!e.shiftKey)){ e.preventDefault(); items[Math.min(slashIdx,items.length-1)].run(); return; }
                    if(e.key==="Escape"){ e.preventDefault(); setInput(""); return; }
                  }
                  if(e.key==="Enter"&&!e.shiftKey){e.preventDefault();sendText();}}} rows={2} placeholder={chatMode==="grill" ? "Mode Grill: gue tanya dulu sampai konteks tajem…" : "Ceritain desain yang lo mau… coba: tambah pricing, ganti warna hijau, hero lebih besar"} className="w-full bg-transparent resize-none px-3 py-2 text-[14px] placeholder:text-[var(--muted2)]" />
              </div>
            </div>
            <p className="mono text-[10px] text-[var(--muted)] mt-2">{brain ? `Claude • ${modelLabel(brain.model)} • effort ${brain.effort} • jalur ${brain.jalur||"penuh"}` : "…"} • ketik / untuk perintah</p>
          </div>
        </section>

        <aside className="w-full lg:w-[440px] shrink-0 glass flex flex-col overflow-hidden lg:min-h-0">
          <div className="px-3 py-3 border-b border-[var(--border)] flex items-center gap-2"><Eye size={15} className="text-[var(--accent)]"/><h2 className="text-[13px] font-bold">Preview • landing.html</h2><div className="ml-auto flex gap-1"><button onClick={()=>setDevice("desktop")} className={`btn btn-sm ${device==="desktop"?"btn-active":"btn-ghost"}`}><Monitor size={13}/>Desktop</button><button onClick={()=>setDevice("mobile")} className={`btn btn-sm ${device==="mobile"?"btn-active":"btn-ghost"}`}><Smartphone size={13}/>Mobile</button></div></div>
          <div className="p-3 flex-1 min-h-0 overflow-y-auto">
            <div className={`preview-frame ${device==="mobile"?"max-w-[300px] mx-auto":""}`}>
              {!previewHtml && !previewUrl && <div className="p-6"><h3 className="text-[22px] font-bold">Belum ada preview</h3><p className="text-[13px] mt-2 text-[var(--muted)]">Kirim prompt di chat. Brain membuat landing.html lewat skill dk-*, atau aplikasi React di app/.</p></div>}
              {previewHtml && <iframe title="Preview landing.html" sandbox="" srcDoc={previewHtml} className="block w-full bg-white" style={{height:520, border:0}} />}
              {previewUrl && <iframe title="Preview aplikasi" src={previewUrl} className="block w-full bg-white" style={{height:520, border:0}} />}
            </div>
            <button onClick={()=>{ if(!previewHtml && !previewUrl){ showToast("Generate dulu desainnya di chat."); return; } setApproveOpen(true); }} className="btn btn-main btn-primary w-full mt-3"><Check size={15}/> Setujui Desain</button>
            <div className="mt-3 glass p-3"><p className="mono text-[11px] text-[var(--muted)] flex gap-1.5"><CircleDot size={13} className="text-[var(--accent)] shrink-0"/> File tersimpan di landing.html</p><p className="mono text-[11px] text-[var(--muted)] mt-1.5">Preview: {designInfo?.project || "—"} • {device} • {previewUrl ? "Dari app/dist (React)" : previewHtml ? "Dari landing.html" : "Belum digenerate"}</p>
              <div className="flex gap-2 mt-3"><button onClick={()=>setCodeOpen(true)} className="btn btn-ghost btn-flex"><Code2 size={14}/> Lihat Code</button><button onClick={downloadHtml} className="btn btn-ghost btn-flex"><Download size={14}/> Download HTML</button><button onClick={openInBrowser} className="btn btn-ghost btn-flex"><ExternalLink size={14}/> Buka di Browser</button></div>
              {(downloadMsg||copyMsg) && <p className="mt-2 text-[12px] text-[var(--accent)]">{downloadMsg || copyMsg}</p>}
            </div>
            <div className="mt-3 glass p-3"><p className="mono text-[10px] text-[var(--muted)] tracking-widest flex gap-1 items-center"><Layers size={12}/> LOG • HARNESS</p><div className="mono text-[11px] space-y-1.5 mt-2 text-[var(--muted)]"><p><span className="text-[var(--accent)]">✓</span> {"Brain: Claude Code CLI"}</p><p><span className="text-[var(--accent)]">✓</span> {skills.filter(x=>x.on && !x.core).length + (coreSkills.length?1:0)} skill aktif ({skills.filter(x=>!x.core).length + (coreSkills.length?1:0)} terpasang)</p><p><span className="text-[var(--accent)]">✓</span> {brainBusy ? "Brain bekerja…" : previewHtml ? "landing.html siap" : "Menunggu prompt"}</p><p><span className="text-[var(--accent)]">●</span> Watching project/</p></div></div>
          </div>
        </aside>
      </main>

      {connectOpen && (<div role="dialog" aria-modal="true" aria-labelledby="connect-title" className="fixed inset-0 z-[60] overflow-y-auto bg-black/60 px-3 py-6"><div className="min-h-full flex items-center justify-center"><div className="w-full max-w-[460px] glass-strong p-5">
        <div className="flex items-start"><div><h2 id="connect-title" className="text-[18px] font-semibold tracking-[-0.02em]">{claude?.loggedIn ? "Claude terhubung" : "Hubungkan Claude"}</h2><p className="text-[13px] text-[var(--muted)] mt-1 leading-relaxed">Brain VibeDesign memakai Claude Code CLI dengan login akun Claude kamu. Login lewat halaman resmi Claude di browser. Aplikasi ini tidak pernah melihat password atau token kamu.</p></div><button onClick={()=>{ cancelConnect(); setConnectOpen(false); }} aria-label="Tutup" className="btn btn-ghost btn-icon-sm ml-auto shrink-0"><X size={16}/></button></div>
        <div className="mono text-[11px] mt-4 text-[var(--muted)]">Status: {claude==null ? "memeriksa…" : claude.loggedIn ? `terhubung${claude.method?` (${claude.method})`:""}${claude.email?` • ${claude.email}`:""}` : "belum terhubung"}</div>
        {claude?.error && <p className="text-[12px] mt-2 text-[var(--muted)]">{claude.error}</p>}
        {connecting && <div className="glass p-3 mt-3"><p className="text-[13px]">Menunggu kamu menyelesaikan login di browser…</p>{loginUrl ? <p className="text-[12px] mt-2 text-[var(--muted)]">Browser tidak terbuka? <a href={loginUrl} target="_blank" rel="noopener noreferrer" className="underline text-[var(--text)]">Buka halaman login Claude</a></p> : null}</div>}
        {connectErr && <p className="text-[12px] mt-2 text-[var(--text)]">Gagal: {connectErr}</p>}
        <div className="flex gap-2 mt-4">{claude?.loggedIn ? <button onClick={()=>setConnectOpen(false)} className="btn btn-main btn-primary btn-flex">Selesai</button> : connecting ? <button onClick={cancelConnect} className="btn btn-main btn-ghost btn-flex">Batal</button> : <button onClick={startConnect} className="btn btn-main btn-primary btn-flex">Hubungkan dengan Claude</button>}</div>
      </div></div></div>)}

      {toast && <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-[70] glass-strong px-4 py-2.5 text-[13px] font-medium max-w-[92vw] [overflow-wrap:anywhere]">{toast}</div>}

      {codeOpen && (<div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 pt-[max(1rem,var(--safe-area-inset-top))] pb-6 px-3"><div className="min-h-full flex items-center justify-center"><div className="w-full max-w-[720px] glass-strong p-5 shadow-2xl"><div className="flex items-start"><div><h2 className="text-[18px] font-bold">landing.html</h2><p className="text-[13px] text-[var(--muted)] mt-1">Kode yang digenerate dari chat terakhir.</p></div><button onClick={()=>setCodeOpen(false)} aria-label="Tutup code" className="btn btn-ghost btn-icon-sm ml-auto"><X size={16}/></button></div><textarea ref={codeRef} readOnly value={previewHtml} rows={16} className="w-full mt-4 glass-input p-3 mono text-[11px] leading-relaxed resize-y [overflow-wrap:anywhere]" /><div className="flex gap-2 mt-3"><button onClick={copyCode} className="btn btn-main btn-primary btn-flex"><Copy size={15}/> Copy Code</button><button onClick={downloadHtml} className="btn btn-main btn-ghost btn-flex"><Download size={15}/> Download HTML</button></div>{copyMsg && <p className="mt-2 text-[12px] text-[var(--accent)]">{copyMsg}</p>}</div></div></div>)}

      {settingsOpen && (<div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 pt-[max(1rem,var(--safe-area-inset-top))] pb-6 px-3"><div className="min-h-full flex items-center justify-center"><div className="w-full max-w-[480px] glass-strong p-5 shadow-2xl flex flex-col max-h-[min(680px,88vh)]"><div className="flex items-start"><div><h2 className="text-[18px] font-bold">Settings</h2><p className="text-[13px] text-[var(--muted)] mt-1">Brain, koneksi API, dan preferensi.</p></div><button onClick={()=>setSettingsOpen(false)} aria-label="Tutup settings" className="btn btn-ghost btn-icon-sm ml-auto"><X size={16}/></button></div>
        <div role="tablist" aria-label="Bagian settings" className="grid grid-cols-3 gap-1.5 mt-4 shrink-0">{([["brain","Brain"],["api","Koneksi"],["umum","Umum"]] as const).map(([k,l])=>(<button key={k} role="tab" aria-selected={settingsTab===k} onClick={()=>setSettingsTab(k)} className={`btn btn-sm ${settingsTab===k?"btn-active":"btn-ghost"}`}>{l}</button>))}</div>
        <div className="mt-4 flex-1 min-h-0 overflow-y-auto pr-1">
        {settingsTab==="brain" && <SettingsPanel api={api} onBrain={setBrain} parts={["brain"]}/>}
        {settingsTab==="api" && <SettingsPanel api={api} onBrain={setBrain} parts={["claude"]}/>}
        {settingsTab==="umum" && <>
        <div className="flex items-center gap-2"><span className="text-[12px] font-semibold">Tampilan</span><button onClick={toggleTheme} className="btn btn-ghost btn-sm ml-auto">{theme==="dark" ? <Moon size={15}/> : <Sun size={15}/>} {theme==="dark" ? "Dark" : "Light"}</button></div>
        {VOICE_ENABLED && <div className="mt-5 glass p-3">
          <p className="font-bold text-[14px]">Voice</p>
          <div className="flex items-center justify-between mt-3"><span className="text-[12.5px]">Voice Reply — AI balas dengan tombol Play audio</span><button onClick={()=>updateLearningSettings({voiceReply:!voiceReply})} aria-label="Toggle voice reply" className={`w-10 h-6 rounded-full relative shrink-0 ${voiceReply?"bg-[var(--accent)]":"bg-[var(--border2)]"}`}><span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow ${voiceReply?"left-[18px]":"left-0.5"}`} /></button></div>
          <p className="text-[11.5px] text-[var(--muted)] mt-1">State voice: idle • listening • transcribing • speaking.</p>
        </div>}
        <div className="mt-4 glass p-3">
          <p className="font-bold text-[14px]">Memory / Learning</p>
          <div className="space-y-3 mt-3">
            <div className="flex items-center justify-between gap-2"><span className="text-[12.5px]">Auto-learn dari chat ini</span><button onClick={()=>updateLearningSettings({autoLearn:!autoLearn})} aria-label="Toggle auto-learn settings" className={`w-10 h-6 rounded-full relative shrink-0 ${autoLearn?"bg-[var(--accent)]":"bg-[var(--border2)]"}`}><span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow ${autoLearn?"left-[18px]":"left-0.5"}`} /></button></div>
            <div className="flex items-center justify-between gap-2"><span className="text-[12.5px]">Belajar dari upload skill</span><button onClick={()=>updateLearningSettings({learnUpload:!learnUpload})} aria-label="Toggle belajar upload" className={`w-10 h-6 rounded-full relative shrink-0 ${learnUpload?"bg-[var(--accent)]":"bg-[var(--border2)]"}`}><span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow ${learnUpload?"left-[18px]":"left-0.5"}`} /></button></div>
            <div className="flex items-center justify-between gap-2"><span className="text-[12.5px]">Belajar dari keputusan diskusi</span><button onClick={()=>updateLearningSettings({learnDiscussion:!learnDiscussion})} aria-label="Toggle belajar diskusi" className={`w-10 h-6 rounded-full relative shrink-0 ${learnDiscussion?"bg-[var(--accent)]":"bg-[var(--border2)]"}`}><span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow ${learnDiscussion?"left-[18px]":"left-0.5"}`} /></button></div>
            <div className="flex items-center justify-between gap-2"><span className="text-[12.5px]">Belajar dari desain yang disetujui</span><button onClick={()=>updateLearningSettings({learnApproved:!learnApproved})} aria-label="Toggle belajar desain" className={`w-10 h-6 rounded-full relative shrink-0 ${learnApproved?"bg-[var(--accent)]":"bg-[var(--border2)]"}`}><span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow ${learnApproved?"left-[18px]":"left-0.5"}`} /></button></div>
          </div>
          <button onClick={resetLearning} className="btn btn-ghost btn-sm w-full mt-4"><Trash2 size={14}/> Reset learning</button>
        </div>
        
        </>}</div>
        <button onClick={()=>setSettingsOpen(false)} className="btn btn-main btn-ghost w-full mt-4 shrink-0">Selesai</button></div></div></div>)}

      {approveOpen && (<div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 pt-[max(1rem,var(--safe-area-inset-top))] pb-6 px-3"><div className="min-h-full flex items-center justify-center"><div className="w-full max-w-[480px] glass-strong p-5 shadow-2xl"><div className="flex items-start"><div><h2 className="text-[18px] font-bold">Simpan sebagai Learning?</h2><p className="text-[13px] text-[var(--muted)] mt-1">Pola dari desain ini bisa dipakai lagi oleh skill.</p></div><button onClick={()=>setApproveOpen(false)} aria-label="Tutup approve" className="btn btn-ghost btn-icon-sm ml-auto"><X size={16}/></button></div>
        <label className="block mt-4"><span className="text-[13px] font-semibold">Ya, simpan pola ini ke skill</span></label>
        <div className="space-y-2 mt-3">{([["style","Simpan ke style"],["components","Simpan ke components"],["copy","Simpan ke copy"]] as const).map(([key,label])=>(<label key={key} className="flex items-center gap-2.5 glass p-3 cursor-pointer"><input type="checkbox" checked={approveChecks[key]} onChange={e=>setApproveChecks(prev=>({...prev,[key]:e.target.checked}))} className="accent-[var(--accent)]" /><span className="text-[13px]">{label}</span></label>))}</div>
        <div className="flex gap-2 mt-4"><button onClick={()=>setApproveOpen(false)} className="btn btn-ghost btn-flex">Nanti aja</button><button onClick={confirmApprove} className="btn btn-primary btn-flex"><Check size={15}/> Simpan Learning</button></div></div></div></div>)}

      {skillModalOpen && (<div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 pt-[max(1rem,var(--safe-area-inset-top))] pb-6 px-3"><div className="min-h-full flex items-center justify-center"><div className="w-full max-w-[480px] glass-strong p-5 shadow-2xl"><div className="flex items-start"><div><h2 className="text-[18px] font-bold">Skill baru terdeteksi</h2><p className="text-[13px] text-[var(--muted)] mt-1">Simulasi parsing skill .md — tanpa mengunggah file.</p></div><button onClick={()=>setSkillModalOpen(false)} aria-label="Tutup skill modal" className="btn btn-ghost btn-icon-sm ml-auto"><X size={16}/></button></div>
        <div className="glass p-3 mt-4"><p className="text-[12.5px] leading-relaxed">Yang akan ditambah: aturan tone hangat + preferensi layout split. Duplikasi dengan aturan lama akan dibuang.</p></div>
        <div className="space-y-2 mt-3"><button onClick={()=>confirmSkillModal("merge")} className="btn btn-primary w-full">Gabung ke skill yang ada</button><button onClick={()=>confirmSkillModal("new")} className="btn btn-ghost w-full">Buat skill baru</button><button onClick={()=>confirmSkillModal("learning")} className="btn btn-ghost w-full">Jadikan learning</button></div></div></div></div>)}

      {diffEntry && (<div className="fixed inset-0 z-50 overflow-y-auto bg-black/60 pt-[max(1rem,var(--safe-area-inset-top))] pb-6 px-3"><div className="min-h-full flex items-center justify-center"><div className="w-full max-w-[560px] glass-strong p-5 shadow-2xl"><div className="flex items-start"><div><h2 className="text-[18px] font-bold">Perubahan skill</h2><p className="text-[13px] text-[var(--muted)] mt-1">{diffEntry.skill} • {diffEntry.beforeVersion} → {diffEntry.afterVersion}</p></div><button onClick={()=>setDiffEntry(null)} aria-label="Tutup diff" className="btn btn-ghost btn-icon-sm ml-auto"><X size={16}/></button></div>
        <div className="grid sm:grid-cols-2 gap-3 mt-4"><div className="glass p-3"><p className="mono text-[10px] text-[var(--muted)]">BEFORE</p><p className="text-[12.5px] leading-relaxed mt-1.5 [overflow-wrap:anywhere]">{diffEntry.before}</p></div><div className="glass p-3"><p className="mono text-[10px] text-[var(--accent)]">AFTER</p><p className="text-[12.5px] leading-relaxed mt-1.5 [overflow-wrap:anywhere]">{diffEntry.after}</p></div></div>
        <button onClick={()=>setDiffEntry(null)} className="btn btn-ghost w-full mt-4">Tutup</button></div></div></div>)}
    </div>
  );
}

// Router sederhana berbasis hash: "#/" = Home (daftar project), "#/p/<id>" = workspace project.
export default function App(){
  const parse = ()=>location.hash.match(/^#\/p\/([a-z0-9-]+)$/)?.[1] ?? null;
  const [pid, setPid] = useState<string|null>(parse());
  useEffect(()=>{ const on=()=>setPid(parse()); window.addEventListener("hashchange",on); return ()=>window.removeEventListener("hashchange",on); },[]);
  useEffect(()=>{ // tema tersimpan berlaku juga di Home
    api("records.list",{collection:"designharness-settings"}).then(r=>{ const t=(r.records||[]).find((x:any)=>x.value?.key==="theme")?.value?.theme; if(t==="light"||t==="dark") document.documentElement.dataset.theme=t; }).catch(()=>{});
  },[]);
  if(!pid){ currentProject = ""; return <Home api={api} />; }
  return <Workspace key={pid} projectId={pid} onHome={()=>{ location.hash = "#/"; }} />;
}
