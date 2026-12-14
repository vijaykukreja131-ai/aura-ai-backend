const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const { createClient } = require("@supabase/supabase-js");

const app = express();
app.use(cors());
app.set("trust proxy", 1);
app.use(express.json({ limit: "5mb" }));

app.use("/api", rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: "Too many requests. Please try again later." }
}));

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GEMINI_API_KEY;
const OPENAI_API_KEY = process.env.OPENAI_API_KEY;
const OPENAI_MODEL = "gpt-4.1-mini";
const MODEL = "gemini-3.5-flash-lite";
const SUPABASE_URL = process.env.SUPABASE_URL;
const SUPABASE_ANON_KEY = process.env.SUPABASE_ANON_KEY;

app.get("/", (req, res) => res.json({ app: "AURA AI", status: "Backend is running" }));

app.get("/test", (req, res) => {
  res.set("Cache-Control", "no-store, no-cache, must-revalidate, proxy-revalidate");
  res.set("Pragma", "no-cache");
  res.set("Expires", "0");
  res.type("html").send(`<!doctype html>
<html lang="en"><head><meta name="viewport" content="width=device-width, initial-scale=1">
<title>AURA AI</title>

<style>
*{box-sizing:border-box}html,body{width:100%;max-width:100%;overflow-x:hidden}body{font-family:Arial,sans-serif;background:#101827;color:#fff;padding:16px;margin:0 auto;max-width:650px}h2{color:#9bbcff}input,textarea{display:block;width:100%;max-width:100%;padding:13px;border-radius:10px;font-size:16px;margin:6px 0}textarea{min-height:100px;resize:vertical}button{margin:7px 5px 7px 0;padding:12px 18px;border:0;border-radius:9px;background:#4778e8;color:white;font-size:16px}#reply{white-space:pre-wrap;overflow-wrap:anywhere;word-break:break-word;max-width:100%;background:#1d293b;padding:14px;border-radius:10px;margin-top:18px;min-height:60px}#chat{display:none}small{color:#b8c5d9}
</style></head><body>
<h2>AURA AI</h2><p>Sign in to keep your personal memory private and synced.</p>
<section id="auth">
<input id="email" type="email" placeholder="Email address" autocomplete="email">
<input id="password" type="password" placeholder="Password (at least 6 characters)" autocomplete="current-password">
<button id="signup">Create account</button><button id="login">Sign in</button>
<div id="authmsg"></div>
</section>
<section id="chat">
<p id="who"></p><button id="logout">Sign out</button>
<section id="payments" style="border:1px solid #40506a;border-radius:12px;padding:14px;margin:16px 0">
<h3>UPI Payment Assistant</h3>
<p>Prepare a payment and open your UPI app. Check the receiver and amount there before approving.</p>
<input id="payeeName" placeholder="Receiver name">
<input id="payeeVpa" placeholder="Receiver UPI ID (example@bank)">
<input id="payAmount" type="number" min="1" step="0.01" placeholder="Amount in INR">
<input id="payNote" placeholder="Payment note (optional)">
<button id="openUpi" type="button">Continue to UPI app</button>
<p id="payStatus" aria-live="polite"></p>
<hr style="border-color:#40506a">
<h3>Electricity Bill Payment</h3>
<p>Bill fetch and payment will be enabled after AURA is connected to an authorised Bharat Connect/BBPS partner. It is not active yet.</p>
</section>
<textarea id="message" placeholder="Namaste AURA, introduce yourself."></textarea>
<input id="photoInput" type="file" accept="image/*" capture="environment" style="display:none">
<button id="addPhoto" type="button">📷 Add photo</button>
<div id="photoPreview" style="display:none;margin:8px 0;padding:8px;border:1px solid #40506a;border-radius:10px">
<img id="photoThumb" alt="Selected photo" style="display:block;max-width:100%;max-height:220px;border-radius:8px">
<button id="removePhoto" type="button">Remove photo</button>
</div>
<div style="display:flex;gap:8px;flex-wrap:wrap">
<button id="mic" type="button">🎙️ Speak</button>
<button id="wakeMode" type="button">Enable wake words</button>
<button id="voiceToggle" type="button">🔊 Voice: ON</button>
<button id="stopVoice" type="button">Stop voice</button>
<button id="send">Send</button>
</div>
<p id="voiceStatus" aria-live="polite">Voice ready. Tap Speak and allow microphone access.</p>
<section style="border:1px solid #40506a;border-radius:12px;padding:12px;margin:12px 0"><h3>Far-field Mic Test</h3><p>Phone ko 1m, phir 3m, phir 5m door rakhkar test karein. Ye microphone pickup check karta hai; speech recognition ko boost nahi karta.</p><button id="micTest" type="button">Start mic test</button><button id="stopMicTest" type="button">Stop test</button><div style="height:12px;background:#334155;border-radius:8px;overflow:hidden;margin:12px 0"><div id="micLevel" style="height:100%;width:0%;background:#55c78a;transition:width .08s"></div></div><p id="micTestStatus" aria-live="polite">Mic test band hai.</p></section><div id="reply">AURA's reply will appear here.</div>
<small>Your conversation context is saved to your own account only.</small>
</section>
<script>
const SUPABASE_URL = "https://ijoexggyqgsilokrjlml.supabase.co";
const SUPABASE_KEY = "sb_publishable_GlrAnc5Cw-1cZMdqtZhOKw_7pfqYrIj";
const $ = id => document.getElementById(id);
let sb;
let pendingPhoto = null;
$("addPhoto").onclick=()=>$("photoInput").click();
$("removePhoto").onclick=()=>{pendingPhoto=null;$("photoInput").value="";$("photoPreview").style.display="none";};
$("photoInput").onchange=async()=>{
 const file=$("photoInput").files && $("photoInput").files[0]; if(!file)return;
 if(!file.type.startsWith("image/")){alert("Please choose an image.");return;}
 if(file.size>12*1024*1024){alert("Photo 12 MB se chhoti select karein.");$("photoInput").value="";return;}
 try{
  const source=await createImageBitmap(file);
  const scale=Math.min(1,1280/Math.max(source.width,source.height));
  const canvas=document.createElement("canvas");
  canvas.width=Math.max(1,Math.round(source.width*scale));canvas.height=Math.max(1,Math.round(source.height*scale));
  canvas.getContext("2d").drawImage(source,0,0,canvas.width,canvas.height);
  const blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",0.78));
  if(!blob)throw new Error("Photo process nahi ho payi.");
  const data=await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result).split(",")[1]);reader.onerror=()=>reject(new Error("Photo read nahi ho payi."));reader.readAsDataURL(blob);});
  pendingPhoto={mimeType:"image/jpeg",data};
  $("photoThumb").src=URL.createObjectURL(blob);$("photoPreview").style.display="block";
 }catch(e){alert(e.message||"Photo process nahi ho payi.");}
};
async function loadSupabase() {
 const urls = [
  "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2",
  "https://unpkg.com/@supabase/supabase-js@2"
 ];
 for (const url of urls) {
  try {
   await new Promise((resolve, reject) => {
    const script = document.createElement("script");
    script.src = url;
    script.onload = resolve;
    script.onerror = () => reject(new Error("Could not load " + url));
    document.head.appendChild(script);
   });
   if (window.supabase && typeof window.supabase.createClient === "function") return;
  } catch (e) { console.warn(e.message); }
 }
 throw new Error("Login library could not load from either source. Check internet or browser content blocking.");
}
async function showSession(){
 const {data:{session}} = await sb.auth.getSession();
 $("auth").style.display = session ? "none" : "block";
 $("chat").style.display = session ? "block" : "none";
 if(session) $("who").textContent = "Signed in as " + session.user.email;
}
async function startAURA() {
 $("authmsg").textContent = "Loading secure login...";
 $("signup").disabled = true;
 $("login").disabled = true;
 try {
  await loadSupabase();
  sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
  $("authmsg").textContent = "";
  $("signup").disabled = false;
  $("login").disabled = false;
  $("signup").onclick = async()=>{
   $("authmsg").textContent="Creating account...";
   $("signup").disabled = true;
   try {
    const {error}=await sb.auth.signUp({email:$("email").value.trim(),password:$("password").value,options:{emailRedirectTo:window.location.origin+"/test"}});
    $("authmsg").textContent=error?("Signup error: "+error.message):"Account created. If email confirmation is enabled, verify your email, then sign in.";
   } catch(e) { $("authmsg").textContent="Signup failed: "+(e.message || "Network or browser error."); }
   finally { $("signup").disabled = false; }
  };
  $("login").onclick = async()=>{
   $("authmsg").textContent="Signing in...";
   $("login").disabled = true;
   try {
    const {error}=await sb.auth.signInWithPassword({email:$("email").value.trim(),password:$("password").value});
    $("authmsg").textContent=error?("Sign-in error: "+error.message):"Signed in.";
    if (!error) await showSession();
   } catch(e) { $("authmsg").textContent="Sign-in failed: "+(e.message || "Network or browser error."); }
   finally { $("login").disabled = false; }
  };
  $("logout").onclick=async()=>{await sb.auth.signOut();await showSession();};
  let voiceEnabled = true;
  let auraAwake = false;
  let wakeRecognition = null;
  let wakeModeOn = false;
  let screenWakeLock = null;
  async function keepScreenAwake() {
   if (!("wakeLock" in navigator) || document.visibilityState !== "visible") return;
   try {
    if (!screenWakeLock) screenWakeLock = await navigator.wakeLock.request("screen");
    screenWakeLock.addEventListener("release", () => { screenWakeLock = null; });
   } catch(e) { console.log("Screen wake lock unavailable:", e.message); }
  }
  async function releaseScreenAwake() {
   if (screenWakeLock) { try { await screenWakeLock.release(); } catch(e) {} screenWakeLock = null; }
  }
  document.addEventListener("visibilitychange", () => {
   if (document.visibilityState === "visible" && wakeModeOn) {
    keepScreenAwake();
    if (!isSpeaking && wakeRecognition) { try { wakeRecognition.start(); } catch(e) {} }
   }
  });
  function sayStatus(text) { $("voiceStatus").textContent = text; }
  // Mic pickup diagnostic only; browser speech recognition uses its own audio path.
  let micTestStream = null, micTestContext = null, micTestFrame = null;
  $("micTest").onclick = async () => {
   try {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) throw new Error("Mic test supported nahi. Chrome mein HTTPS page kholein.");
    if (micTestStream) return;
    micTestStream = await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true,autoGainControl:true}});
    micTestContext = new (window.AudioContext || window.webkitAudioContext)();
    const source = micTestContext.createMediaStreamSource(micTestStream);
    const analyser = micTestContext.createAnalyser();
    analyser.fftSize = 1024;
    source.connect(analyser);
    const samples = new Uint8Array(analyser.fftSize);
    const drawLevel = () => {
     analyser.getByteTimeDomainData(samples);
     let sum = 0;
     for (let i = 0; i < samples.length; i++) { const v = (samples[i] - 128) / 128; sum += v * v; }
     const rms = Math.sqrt(sum / samples.length);
     const percent = Math.min(100, Math.round(rms * 260));
     $("micLevel").style.width = percent + "%";
     $("micTestStatus").textContent = percent > 12 ? "Awaaz detect ho rahi hai (" + percent + "%). Ab door jaakar bolkar dekhein." : "Mic sun raha hai. Bolkar dekhein; phone se door jaane par level gir sakta hai.";
     micTestFrame = requestAnimationFrame(drawLevel);
    };
    $("micTestStatus").textContent = "Mic test chalu. Ab boliye.";
    drawLevel();
   } catch(e) {
    $("micTestStatus").textContent = "Mic test error: " + (e.message || "Permission check karein.");
    stopMicTest();
   }
  };
  function stopMicTest() {
   if (micTestFrame) cancelAnimationFrame(micTestFrame);
   micTestFrame = null;
   if (micTestStream) micTestStream.getTracks().forEach(track => track.stop());
   micTestStream = null;
   if (micTestContext) micTestContext.close().catch(() => {});
   micTestContext = null;
   $("micLevel").style.width = "0%";
   $("micTestStatus").textContent = "Mic test band hai.";
  }
  $("stopMicTest").onclick = stopMicTest;
  let isSpeaking = false;
  let speechQueue = [];
  let speechIndex = 0;
  function speakNextChunk() {
   if (!voiceEnabled || !("speechSynthesis" in window)) {
    isSpeaking = false;
    return;
   }
   if (speechIndex >= speechQueue.length) {
    isSpeaking = false;
    speechQueue = [];
    if (wakeModeOn && wakeRecognition) { try { wakeRecognition.start(); } catch(e) {} }
    return;
   }
   const item = speechQueue[speechIndex++];
   const u = new SpeechSynthesisUtterance(item.text);
   u.lang = item.lang;
   u.pitch = 0.95;
   u.rate = 0.95;
   u.onend = () => speakNextChunk();
   u.onerror = () => {
    // Continue with remaining sentence chunks if Android speech engine drops one chunk.
    speakNextChunk();
   };
   window.speechSynthesis.speak(u);
  }
  function speakText(text, lang) {
   if (!voiceEnabled || !("speechSynthesis" in window) || !text) return;
   if (wakeRecognition && wakeModeOn) { try { wakeRecognition.stop(); } catch(e) {} }
   window.speechSynthesis.cancel();
   isSpeaking = true;
   const chosenLang = lang || "en-IN";
   const chunks = String(text).match(/[^.!?।]+[.!?।]*/g) || [String(text)];
   speechQueue = [];
   for (const sentence of chunks) {
    const clean = sentence.trim();
    if (!clean) continue;
    // Keep each Android TTS utterance short to prevent long replies being cut off.
    for (let i = 0; i < clean.length; i += 220) {
     speechQueue.push({ text: clean.slice(i, i + 220), lang: chosenLang });
    }
   }
   speechIndex = 0;
   speakNextChunk();
  }
  function sayAURA(text) { speakText(text, "en-IN"); }
  function startWakeMode() {
   if (!SpeechRecognition) { sayStatus("Wake words supported nahi. Chrome Android use karein."); return; }
   if (wakeRecognition) { try { wakeRecognition.stop(); } catch(e) {} }
   wakeRecognition = new SpeechRecognition();
   wakeRecognition.lang = "en-IN";
   wakeRecognition.continuous = true;
   wakeRecognition.interimResults = false;
   wakeRecognition.maxAlternatives = 3;
   wakeRecognition.onresult = event => {
    const result = event.results[event.results.length - 1];
    const phrase = (result && result[0] ? result[0].transcript : "").toLowerCase().trim();
    if (!phrase) return;
    const wakePattern = /(?:aura|ora|aur[a]?)[, ]*(?:active|activate|wake)/i;
    const sleepPattern = /(?:aura|ora|aur[a]?)[, ]*(?:rest|sleep|stop)/i;
    if (wakePattern.test(phrase)) {
     const rest = phrase.replace(wakePattern, "").trim();
     if (!auraAwake) {
      auraAwake = true;
      $("message").value = rest || "AURA active";
      sayStatus("AURA active hai. Boliye.");
      sayAURA("Yes, active. I'm listening.");
     }
     if (rest.length > 2) { $("message").value = rest; $("send").click(); }
     return;
    }
    if (sleepPattern.test(phrase)) {
     auraAwake = false; $("message").value = phrase;
     sayStatus("AURA rest mode mein hai."); sayAURA("Okay, going to rest."); return;
    }
    if (auraAwake) {
     $("message").value = phrase;
     sayStatus("Aapne kaha: " + phrase + ". AURA jawab de rahi hai...");
     $("send").click();
    }
   };
   wakeRecognition.onerror = event => sayStatus("Wake word mic: " + event.error + ". Screen khuli rakhein aur mic permission dein.");
   wakeRecognition.onend = () => {
    if (wakeModeOn && !isSpeaking) { try { wakeRecognition.start(); } catch(e) {} }
   };
   try { wakeModeOn = true; keepScreenAwake(); wakeRecognition.start(); $("wakeMode").textContent = "Disable wake words"; sayStatus("AURA active mode ready. Screen khuli rakhein; listening on."); sayAURA("AURA active. I am listening."); }
   catch(e) { sayStatus("Mic start nahi hua. Button dobara dabayein."); }
  }
  $("wakeMode").onclick=()=>{
   if (wakeModeOn) {
    wakeModeOn = false; auraAwake = false;
    if (wakeRecognition) wakeRecognition.stop();
    releaseScreenAwake();
    $("wakeMode").textContent = "Enable wake words";
    sayStatus("Wake words disabled.");
   } else startWakeMode();
  };
  const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
  let recognition = null;
  if (SpeechRecognition) {
   recognition = new SpeechRecognition();
   recognition.lang = "hi-IN";
   recognition.interimResults = false;
   recognition.maxAlternatives = 1;
   recognition.onstart = () => $("voiceStatus").textContent = "Listening... boliye.";
   recognition.onresult = event => {
    const spokenMessage = event.results[0][0].transcript.trim();
    $("message").value = spokenMessage;
    $("voiceStatus").textContent = "Aapki baat samajh li. AURA jawab de rahi hai...";
    // Voice input is sent automatically; the reply is also spoken when Voice is ON.
    $("send").click();
   };
   recognition.onerror = event => $("voiceStatus").textContent = "Microphone: " + event.error + ". Permission aur internet check karein.";
  } else {
   $("mic").disabled = true;
   $("voiceStatus").textContent = "Voice input supported nahi hai. Chrome Android use karein.";
  }
  function speakAURA(text) {
   const lang = /[\\u0900-\\u097F]/.test(text) ? "hi-IN" : "en-IN";
   speakText(text, lang);
  }
  $("mic").onclick=()=>{
   if (!recognition) return;
   try { recognition.start(); } catch(e) { $("voiceStatus").textContent = "Ek pal baad dobara tap karein."; }
  };
  $("voiceToggle").onclick=()=>{
   voiceEnabled = !voiceEnabled;
   $("voiceToggle").textContent = voiceEnabled ? "🔊 Voice: ON" : "🔇 Voice: OFF";
   if (!voiceEnabled && "speechSynthesis" in window) window.speechSynthesis.cancel();
  };
  $("stopVoice").onclick=()=>{ if ("speechSynthesis" in window) window.speechSynthesis.cancel(); };
  $("openUpi").onclick=()=>{
   const name=$("payeeName").value.trim();
   const vpa=$("payeeVpa").value.trim();
   const amount=Number($("payAmount").value);
   const note=$("payNote").value.trim();
   if(!name || !/^[A-Za-z0-9._-]{2,}@[A-Za-z0-9.-]{2,}$/.test(vpa) || !Number.isFinite(amount) || amount<=0){
    $("payStatus").textContent="Receiver name, valid UPI ID, and amount are required.";
    return;
   }
   const summary="Open your UPI app to pay ₹"+amount.toFixed(2)+" to "+name+" ("+vpa+"). Check all details in the UPI app before approving.";
   if(!window.confirm(summary)) return;
   const params=new URLSearchParams({pa:vpa,pn:name,am:amount.toFixed(2),cu:"INR"});
   if(note) params.set("tn",note);
   $("payStatus").textContent="Opening available UPI apps. Payment is not complete until you approve it in your UPI app.";
   window.location.href="upi://pay?"+params.toString();
  };
  $("send").onclick=async()=>{
   const message=$("message").value.trim() || (pendingPhoto ? "Please is photo ko dhyan se dekho aur batao ismein kya hai." : ""); if(!message)return;
   $("send").disabled=true;$("reply").textContent="AURA is thinking...";
   try{
    const {data:{session}}=await sb.auth.getSession();
    if (!session) throw new Error("Please sign in again.");
    const response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+session.access_token},body:JSON.stringify({message,image:pendingPhoto})});
    const data=await response.json();
    $("reply").textContent=response.ok?(data.reply||"No reply received."):[data.error||"Request failed.",data.providerStatus?("Provider HTTP: "+data.providerStatus):"",data.providerMessage?("Provider detail: "+data.providerMessage):""].filter(Boolean).join("\\n");
    if (response.ok && data.sources && data.sources.length) {
     const sourceBox = document.createElement("div");
     sourceBox.style.marginTop = "12px";
     const heading = document.createElement("strong"); heading.textContent = "Web sources"; sourceBox.appendChild(heading);
     data.sources.forEach(source => { const link = document.createElement("a"); link.href = source.url; link.target = "_blank"; link.rel = "noopener noreferrer"; link.textContent = source.title; link.style.display = "block"; link.style.color = "#9bbcff"; link.style.marginTop = "6px"; sourceBox.appendChild(link); });
     $("reply").appendChild(sourceBox);
    }
    if(response.ok && pendingPhoto){pendingPhoto=null;$("photoInput").value="";$("photoPreview").style.display="none";}
    if (response.ok && data.reply) speakAURA(data.reply);
    if (response.ok && data.reply && auraAwake) { /* spoken response handled by voice control */ }
   }catch(e){$("reply").textContent="Connection error: "+e.message;}
   finally{$("send").disabled=false;}
  };
  sb.auth.onAuthStateChange(()=>showSession());
  await showSession();
 } catch(e) {
  $("authmsg").textContent = e.message;
  $("signup").disabled = true;
  $("login").disabled = true;
 }
}
startAURA();
</script></body></html>`);
});

app.post("/api/chat", async (req, res) => {
  try {
    if (!OPENAI_API_KEY && !API_KEY) return res.status(500).json({ error: "No AI API key is configured." });
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      return res.status(500).json({ error: "Memory service is not configured yet." });
    }
    const message = typeof req.body.message === "string" ? req.body.message : "";
    const image = req.body.image || null;
    if ((!message.trim() && !image) || message.length > 10000) {
      return res.status(400).json({ error: "Please enter a message or attach a photo." });
    }
    if (image && (image.mimeType !== "image/jpeg" || typeof image.data !== "string" || image.data.length > 4_000_000 || !/^[A-Za-z0-9+/]+=*$/.test(image.data))) {
      return res.status(400).json({ error: "Photo invalid hai ya size zyada hai. Dobara chhoti photo select karein." });
    }
    const authHeader = req.headers.authorization || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";
    if (!token) return res.status(401).json({ error: "Please sign in to AURA first." });

    const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { autoRefreshToken: false, persistSession: false },
      global: { headers: { Authorization: "Bearer " + token } }
    });
    const { data: userData, error: authError } = await supabase.auth.getUser(token);
    if (authError || !userData.user) return res.status(401).json({ error: "Session expired. Please sign in again." });
    const userId = userData.user.id;

    const [profileResult, conversationResult] = await Promise.all([
      supabase.from("aura_user_memory").select("memory_text").eq("user_id", userId).maybeSingle(),
      supabase.from("aura_memories").select("memory_value").eq("user_id", userId).eq("memory_key", "conversation_context").maybeSingle()
    ]);
    if (profileResult.error) return res.status(500).json({ error: "Could not read your long-term memory." });
    if (conversationResult.error) {
      console.error("Memory read error:", conversationResult.error.message);
      return res.status(500).json({ error: "Could not read your private memory." });
    }
    let savedProfile = profileResult.data?.memory_text || "";
    const saved = conversationResult.data;
    const archiveResult = await supabase.from("aura_conversation_archive").select("role,content").eq("user_id", userId).order("created_at", { ascending: false }).limit(100);
    const archiveRows = archiveResult.data || [];
    const queryWords = message.toLowerCase().split(/[^a-z0-9]+/).filter(word => word.length > 3 && !["what","when","where","which","with","that","this","from","have","your","meri","mera","mere","kya","kaise","abhi","aaj","mujhe","tum","karo","karna","help"].includes(word));
    const recalledContext = queryWords.length < 2 ? "" : archiveRows
      .filter(row => row.role === "user")
      .map(row => ({ role: row.role, content: row.content, score: queryWords.filter(word => row.content.toLowerCase().includes(word)).length }))
      .filter(row => row.score >= 2)
      .sort((a,b) => b.score-a.score)
      .slice(0,2)
      .reverse()
      .map(row => "User previously said: " + row.content.slice(0,400))
      .join(String.fromCharCode(10));
    const rememberRequest = message.toLowerCase().includes('yaad rakh') || message.toLowerCase().includes('remember') || message.toLowerCase().includes('save this');
    const lowerMessage = message.toLowerCase();
    const autoMemorySignal = ['mera naam','my name is','mera business','my business','my project','our project','mujhe pasand','i prefer','i like','i dislike','decided','finalized','aage se','ab se','mera goal','my goal'].some(term => lowerMessage.includes(term));
    if (rememberRequest || autoMemorySignal) {
      const fact = message.trim().slice(0,1000);
      const facts = savedProfile.split(String.fromCharCode(10)).filter(Boolean);
      if (!facts.some(item => item.toLowerCase() === fact.toLowerCase())) {
        savedProfile = [...facts,fact].slice(-40).join(String.fromCharCode(10)).slice(-12000);
        const {error: memorySaveError} = await supabase.from('aura_user_memory').upsert({user_id:userId,memory_text:savedProfile,updated_at:new Date().toISOString()},{onConflict:'user_id'});
        if (memorySaveError) return res.status(500).json({error:'Could not save your memory.'});
      }
    }
    let history = [];
    if (saved?.memory_value) {
      try { history = JSON.parse(saved.memory_value); if (!Array.isArray(history)) history = []; }
      catch (_) { history = []; }
    }

    // Keep only the most recent turns so requests stay small and fast.
    const recentHistory = history.slice(-12);
    const userParts = [{ text: message.trim() || "Please describe this photo in detail. Identify visible objects and any readable text. Do not guess uncertain details." }];
    if (image) userParts.push({ inline_data: { mime_type: image.mimeType, data: image.data } });
    const contents = [...recentHistory, { role: "user", parts: userParts }];
    const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`;
    const needsLiveSearch = /\b(latest|current|breaking|news|live score|weather|forecast|stock price|share price|exchange rate|today(?:'s)? rate|real[- ]?time|search(?: the)? web|look up online|internet par search|online check|check online|price|rate|availability|available now|aaj|abhi|taaza|naya update|recent update|market price|product price|company details|website)\b/i.test(message);
    let externalWebResults = [];
    if (needsLiveSearch && process.env.TAVILY_API_KEY) {
      try {
        const webResponse = await fetch('https://api.tavily.com/search', { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': 'Bearer ' + process.env.TAVILY_API_KEY }, body: JSON.stringify({ query: message.trim(), search_depth: 'basic', max_results: 6, include_answer: false }), signal: AbortSignal.timeout(15000) });
        if (webResponse.ok) { const webData = await webResponse.json(); externalWebResults = (webData.results || []).map(item => ({ title: item.title || 'Web result', url: item.url, content: item.content || '' })).filter(item => item.url); }
        else console.error('Web search provider error:', webResponse.status);
      } catch (webError) { console.error('External web search failed:', webError.message); }
    }
    const geminiOptions = {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text:
            "You are AURA AI, a conversational personal assistant. Understand natural Romanized Hindi, Hinglish, Hindi speech-to-text errors, short phrases, incomplete sentences, and follow-up references such as this, that, or previous answer. Use recent conversation context to infer the intended meaning; do not treat every message as a new topic. If the meaning is reasonably clear, answer directly. If genuinely unclear, ask only one short clarification instead of guessing. When the user asks to continue or says a previous answer was incomplete, continue from the last relevant point and do not restart. By default, reply in concise, natural Romanized Hindi; follow English or another requested language. Use correct Hindi grammar and natural everyday phrasing. Carefully distinguish similar-sounding words with different meanings, especially hi (ही) versus hai (है), hain (हैं), hoon (हूँ), and ki (कि) versus kee (की); never substitute one for another. Before sending, silently proofread Hindi word choice, grammar, gender, and verb agreement. Do not translate English word-for-word into awkward Hindi. Answer in a few useful sentences unless asked for detail. Never dump raw search snippets, source titles, archive excerpts, or internal diagnostic text as the answer. If the AI quota is unavailable, show only the short quota notice returned by the server; do not substitute unverified search snippets. Treat archived context as optional background and ignore it unless directly relevant to the current question. For electricity-bill requests, never give a vague or unfinished reply: clearly say direct bill fetch/payment is not connected yet, offer step-by-step help through the electricity provider official website/app, and ask only which state and electricity provider they use. Do not ask them to post consumer number, OTP, password, or full bill details in chat. " +
            "Relevant older conversation archive excerpts: " + (recalledContext || "None found.") + ". Prefer newer explicit decisions over older conflicting ones. " +
            "Live internet search results: " + (externalWebResults.length ? JSON.stringify(externalWebResults) : "No external search results available.") + ". Use these as current evidence and cite the supplied URLs in the sources list. " +
            "Use recent conversation history and this user's saved long-term personal memory when relevant: " +
            (savedProfile ? savedProfile : "No long-term facts saved yet.") + ". Never invent personal facts. Keep each account's memory private. " +
            "Help with lawful everyday tasks, including electricity-bill payment guidance and UPI payment preparation. Never refuse merely because a task involves paying a bill or sending money. Be truthful about available integrations: AURA currently has a UPI payment form that can open a UPI app after the user enters and confirms recipient and amount; the user must verify details and approve payment inside their UPI app. AURA is NOT yet connected to a Bharat Connect/BBPS provider, so it cannot fetch or pay an electricity bill directly. For electricity bills, offer to guide the user step by step and explain that direct bill fetch/payment will work only after an authorised BBPS partner is integrated. Never claim a payment is completed unless a trusted confirmation is received. Never ask for UPI PIN, OTP, passwords, or banking secrets. Help with lawful tasks; refuse assistance that enables harm, crime, or unauthorized access."
          }] },
          contents,
          ...(needsLiveSearch ? { tools: [{ googleSearch: {} }] } : {}),
          generationConfig: { maxOutputTokens: 384 }
        }),
        signal: AbortSignal.timeout(60000)
      };

    let data;
    let response;
    if (OPENAI_API_KEY) {
      const prompt = JSON.parse(geminiOptions.body).systemInstruction.parts[0].text;
      const input = [{ role: "system", content: prompt }];
      for (const item of recentHistory) {
        const role = item.role === "model" ? "assistant" : "user";
        const content = (item.parts || []).map(part => {
          if (part.text) return { type: "input_text", text: part.text };
          if (part.inline_data && part.inline_data.data) return { type: "input_image", image_url: "data:" + (part.inline_data.mime_type || "image/jpeg") + ";base64," + part.inline_data.data };
          return null;
        }).filter(Boolean);
        if (content.length) input.push({ role, content });
      }
      const currentContent = [{ type: "input_text", text: message.trim() || "Please describe this photo in detail. Identify visible objects and any readable text. Do not guess uncertain details." }];
      if (image) currentContent.push({ type: "input_image", image_url: "data:" + image.mimeType + ";base64," + image.data });
      input.push({ role: "user", content: currentContent });
      let openAIError = null;
      try {
        response = await fetch("https://api.openai.com/v1/responses", {
          method: "POST",
          headers: { "Content-Type": "application/json", "Authorization": "Bearer " + OPENAI_API_KEY },
          body: JSON.stringify({ model: OPENAI_MODEL, input, max_output_tokens: 384 }),
          signal: AbortSignal.timeout(60000)
        });
        const openAIData = await response.json();
        if (response.ok) {
          const openAIReply = (openAIData.output || []).flatMap(item => item.content || []).filter(part => part.type === "output_text").map(part => part.text || "").join("\n") || openAIData.output_text || "";
          data = { candidates: [{ content: { parts: [{ text: openAIReply }] }, groundingMetadata: {} }] };
        } else {
          openAIError = { status: response.status, message: openAIData?.error?.message || "OpenAI provider unavailable." };
          console.error("OpenAI API error; trying Gemini fallback:", openAIData);
        }
      } catch (openAIRequestError) {
        openAIError = { status: 0, message: openAIRequestError.message || "OpenAI network request failed." };
        console.error("OpenAI request failed; trying Gemini fallback:", openAIRequestError.message);
      }
      if (openAIError) {
        let geminiResponse;
        for (let attempt = 0; attempt < 2; attempt++) {
          geminiResponse = await fetch(geminiUrl, geminiOptions);
          if (geminiResponse.status === 429 || ![500, 502, 503, 504].includes(geminiResponse.status) || attempt === 1) break;
          await new Promise(resolve => setTimeout(resolve, 1200));
        }
        data = await geminiResponse.json();
        if (!geminiResponse.ok) {
          console.error("Gemini fallback error:", data);
          const providerMessage = data?.error?.message || data?.error?.status || "Unknown provider error";
          if (geminiResponse.status === 429) return res.status(429).json({
            error: "AURA AI quota temporarily exhausted.",
            providerStatus: 429,
            providerMessage: "OpenAI credits available nahi hain aur Google AI Studio ki request limit bhi abhi khatam hai. AURA code theek hai; Google quota reset hone par dobara try karein."
          });
          return res.status(502).json({ error: "Both AI providers are currently unavailable.", providerStatus: geminiResponse.status, providerMessage });
        }
      }
    } else {
      for (let attempt = 0; attempt < 2; attempt++) {
        response = await fetch(geminiUrl, geminiOptions);
        if (response.status === 429 || ![500, 502, 503, 504].includes(response.status) || attempt === 1) break;
        await new Promise(resolve => setTimeout(resolve, 1200));
      }
      data = await response.json();
      if (!response.ok) {
        console.error("Gemini API error:", data);
        const providerMessage = data?.error?.message || data?.error?.status || "Unknown provider error";
        if (response.status === 429) return res.status(429).json({
          error: "AURA AI quota temporarily exhausted.",
          providerStatus: 429,
          providerMessage: "Google AI Studio ki request limit abhi khatam hai. AURA code theek hai; quota reset ya plan limit update hone par service phir chalegi. Koi payment apne aap nahi ki gayi."
        });
        return res.status(502).json({ error: "Gemini API request failed.", providerStatus: response.status, providerMessage });
      }
    }
    const reply = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("\n");
    if (!reply) return res.status(502).json({ error: "No response received from AI." });
    const grounding = data.candidates?.[0]?.groundingMetadata || data.candidates?.[0]?.grounding_metadata || {};
    const sources = (grounding.groundingChunks || grounding.grounding_chunks || []).map(chunk => chunk.web || chunk).filter(item => item && (item.uri || item.url)).map(item => ({ title: item.title || "Web source", url: item.uri || item.url })).slice(0, 6);
    if (!sources.length) sources.push(...externalWebResults.slice(0, 6).map(item => ({ title: item.title, url: item.url })));


    await supabase.from('aura_conversation_archive').insert([{user_id:userId,role:'user',content:message.trim()},{user_id:userId,role:'model',content:reply}]);
    const updatedHistory = [...contents, { role: "model", parts: [{ text: reply }] }].slice(-60);
    const { error: saveError } = await supabase.from("aura_memories").upsert({
      user_id: userId,
      memory_key: "conversation_context",
      memory_value: JSON.stringify(updatedHistory),
      updated_at: new Date().toISOString()
    }, { onConflict: "user_id,memory_key" });
    if (saveError) {
      console.error("Memory save error:", saveError.message);
      return res.status(500).json({ error: "Reply generated, but private memory could not be saved." });
    }
    res.json({ app: "AURA AI", reply, sources, webSearchUsed: needsLiveSearch && sources.length > 0 });
  } catch (error) {
    console.error("Server error:", error.message);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

app.listen(PORT, () => console.log(`AURA AI running on port \${PORT}`));
