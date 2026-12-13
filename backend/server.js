/** BioMate backend: OpenAI + Khaya + YouTube proxy + lightweight live classroom sync. */
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const KHAYA_API_KEY = process.env.KHAYA_API_KEY;
const YOUTUBE_API_KEY = process.env.YOUTUBE_API_KEY;
const APP_TOKEN = process.env.BIOMATE_APP_TOKEN || "dev-biomate-token";
const PORT = process.env.PORT || 3000;
if (!OPENAI_API_KEY) throw new Error("Missing OPENAI_API_KEY");

const app = express();
app.use(cors());
app.use(express.json({ limit: "10mb" }));
const classrooms = new Map();
const auth = (req,res,next)=>{ if(req.get("X-BioMate-App-Token") !== APP_TOKEN) return res.status(401).json({error:"unauthorized"}); next(); };
const getClass = code => { if(!classrooms.has(code)) classrooms.set(code,{learners:new Map(),assignments:[]}); return classrooms.get(code); };
const live = code => { const c=getClass(code); return {code, learners:[...c.learners.values()], assignments:c.assignments}; };

app.get("/health", (req,res)=>res.json({status:"ok", service:"biomate-api"}));

app.post("/v1/chat/completions", auth, async (req,res)=>{
  if(!req.body || !Array.isArray(req.body.messages) || !req.body.messages.length) return res.status(400).json({error:"invalid_request"});
  try { const r=await fetch("https://api.openai.com/v1/chat/completions",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${OPENAI_API_KEY}`},body:JSON.stringify(req.body)}); res.status(r.status).json(await r.json()); }
  catch(e){res.status(502).json({error:"proxy_failed",message:e.message});}
});
app.post("/v1/images/generations", auth, async (req,res)=>{
  if(!req.body?.prompt?.trim()) return res.status(400).json({error:"invalid_request"});
  try { const r=await fetch("https://api.openai.com/v1/images/generations",{method:"POST",headers:{"Content-Type":"application/json",Authorization:`Bearer ${OPENAI_API_KEY}`},body:JSON.stringify(req.body)}); res.status(r.status).json(await r.json()); }
  catch(e){res.status(502).json({error:"proxy_failed",message:e.message});}
});

app.post("/v1/khaya/translate", auth, async (req,res)=>{
  if(!KHAYA_API_KEY) return res.status(503).json({error:"khaya_not_configured"});
  if(!req.body?.input?.trim() || !req.body?.language) return res.status(400).json({error:"invalid_request"});
  try { const r=await fetch("https://translation-api.ghananlp.org/v1/translate",{method:"POST",headers:{"Content-Type":"application/json","Ocp-Apim-Subscription-Key":KHAYA_API_KEY},body:JSON.stringify({in:req.body.input,lang:req.body.language})}); const d=await r.json(); res.status(r.status).json(d); }
  catch(e){res.status(502).json({error:"khaya_proxy_failed",message:e.message});}
});

app.get("/v1/youtube/search", auth, async (req,res)=>{
  if(!YOUTUBE_API_KEY) return res.status(503).json({error:"youtube_not_configured"});
  const q=String(req.query.q||"").trim(); if(!q) return res.status(400).json({error:"missing_query"});
  const url=new URL("https://www.googleapis.com/youtube/v3/search");
  url.searchParams.set("key",YOUTUBE_API_KEY); url.searchParams.set("q",q); url.searchParams.set("part","snippet"); url.searchParams.set("type","video"); url.searchParams.set("maxResults",String(Math.min(Number(req.query.maxResults||6),10))); url.searchParams.set("safeSearch","strict"); url.searchParams.set("relevanceLanguage","en");
  try { const r=await fetch(url); res.status(r.status).json(await r.json()); } catch(e){res.status(502).json({error:"youtube_proxy_failed",message:e.message});}
});

app.post("/classrooms/:code/join", auth, (req,res)=>{ const code=req.params.code.toUpperCase(); const c=getClass(code); const x=req.body; if(!x?.learnerId||!x?.learnerName) return res.status(400).json({error:"learnerId and learnerName required"}); c.learners.set(x.learnerId,{learnerId:x.learnerId,learnerName:x.learnerName,activity:x.activity||"Online",topic:x.topic||"",progress:Number(x.progress||0),lastSeen:Date.now()}); res.json(live(code)); });
app.post("/classrooms/:code/activity", auth, (req,res)=>{ const code=req.params.code.toUpperCase(); const c=getClass(code); const x=req.body; if(!x?.learnerId) return res.status(400).json({error:"learnerId required"}); c.learners.set(x.learnerId,{learnerId:x.learnerId,learnerName:x.learnerName||x.learnerId,activity:x.activity||"Active",topic:x.topic||"",progress:Number(x.progress||0),lastSeen:Date.now()}); res.json(live(code)); });
app.get("/classrooms/:code/live", auth, (req,res)=>res.json(live(req.params.code.toUpperCase())));
app.post("/classrooms/:code/assignments", auth, (req,res)=>{ const code=req.params.code.toUpperCase(); const c=getClass(code); const x=req.body; if(!x?.title||!x?.topic) return res.status(400).json({error:"title and topic required"}); c.assignments.push({id:`a_${Date.now()}`,title:x.title,topic:x.topic,dueAt:Number(x.dueAt||Date.now())}); res.json(live(code)); });

app.use((req,res)=>res.status(404).json({error:"not_found",path:req.path}));
app.listen(PORT,()=>console.log(`BioMate backend listening on :${PORT}`));
