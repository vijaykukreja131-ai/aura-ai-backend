const express = require("express");
const cors = require("cors");
const rateLimit = require("express-rate-limit");
const { createClient } = require("@supabase/supabase-js");

const app = express();
app.use(cors());
app.set("trust proxy", 1);
app.use(express.json({ limit: "1mb" }));

app.use("/api", rateLimit({
  windowMs: 60 * 1000,
  max: 20,
  message: { error: "Too many requests. Please try again later." }
}));

const PORT = process.env.PORT || 3000;
const API_KEY = process.env.GEMINI_API_KEY;
const MODEL = "gemini-3.8-flash";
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
<textarea id="message" placeholder="Namaste AURA, introduce yourself."></textarea>
<button id="send">Send</button><div id="reply">AURA's reply will appear here.</div>
<small>Your conversation context is saved to your own account only.</small>
</section>
<script>
const SUPABASE_URL = "https://ijoexggyqgsilokrjlml.supabase.co";
const SUPABASE_KEY = "sb_publishable_GlrAnc5Cw-1cZMdqtZhOKw_7pfqYrIj";
const $ = id => document.getElementById(id);
let sb;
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
  $("send").onclick=async()=>{
   const message=$("message").value.trim(); if(!message)return;
   $("send").disabled=true;$("reply").textContent="AURA is thinking...";
   try{
    const {data:{session}}=await sb.auth.getSession();
    if (!session) throw new Error("Please sign in again.");
    const response=await fetch("/api/chat",{method:"POST",headers:{"Content-Type":"application/json","Authorization":"Bearer "+session.access_token},body:JSON.stringify({message})});
    const data=await response.json();
    $("reply").textContent=response.ok?(data.reply||"No reply received."):[data.error||"Request failed.",data.providerStatus?("Provider HTTP: "+data.providerStatus):"",data.providerMessage?("Provider detail: "+data.providerMessage):""].filter(Boolean).join("\\n");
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
    if (!API_KEY) return res.status(500).json({ error: "AI API key is not configured." });
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      return res.status(500).json({ error: "Memory service is not configured yet." });
    }
    const message = req.body.message;
    if (typeof message !== "string" || !message.trim() || message.length > 10000) {
      return res.status(400).json({ error: "Please enter a valid message." });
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

    const { data: profileMemory, error: profileReadError } = await supabase
      .from("aura_user_memory").select("memory_text")
      .eq("user_id", userId).maybeSingle();
    if (profileReadError) return res.status(500).json({ error: "Could not read your long-term memory." });
    const savedProfile = profileMemory?.memory_text || "";

    const { data: saved, error: readError } = await supabase
      .from("aura_memories").select("memory_value")
      .eq("memory_key", "conversation_context").maybeSingle();
    if (readError) {
      console.error("Memory read error:", readError.message);
      return res.status(500).json({ error: "Could not read your private memory." });
    }
    let history = [];
    if (saved?.memory_value) {
      try { history = JSON.parse(saved.memory_value); if (!Array.isArray(history)) history = []; }
      catch (_) { history = []; }
    }

    // Keep only the most recent turns so requests stay small and fast.
    const recentHistory = history.slice(-10);
    const contents = [...recentHistory, { role: "user", parts: [{ text: message.trim() }] }];
    const response = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${MODEL}:generateContent`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text:
            "You are AURA AI, a fast, concise Hindi and English assistant. By default, reply in Romanized Hindi (Hindi written using English letters). If the user writes in English or explicitly requests another language, follow their language choice. Answer directly in a few sentences unless the user asks for detail. " +
            "Use recent conversation history and this user's saved long-term personal memory when relevant: " +
            (savedProfile ? savedProfile : "No long-term facts saved yet.") + ". Never invent personal facts. Keep each account's memory private. " +
            "Help with lawful tasks; refuse assistance that enables harm, crime, or unauthorized access."
          }] },
          contents,
          generationConfig: { maxOutputTokens: 512 }
        }),
        signal: AbortSignal.timeout(60000)
      }
    );
    const data = await response.json();
    if (!response.ok) {
      console.error("Gemini API error:", data);
      const providerMessage = data?.error?.message || data?.error?.status || "Unknown provider error";
      return res.status(502).json({
        error: "Gemini API request failed.",
        providerStatus: response.status,
        providerMessage
      });
    }
    const reply = (data.candidates?.[0]?.content?.parts || []).map(p => p.text || "").join("\n");
    if (!reply) return res.status(502).json({ error: "No response received from AI." });

    const updatedHistory = [...contents, { role: "model", parts: [{ text: reply }] }].slice(-10);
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
    const memoryPrompt = [
      "Maintain concise long-term personal memory for this AURA user.",
      "Keep stable useful facts, preferences, ongoing projects, and explicit decisions.",
      "Never store passwords, API keys, OTPs, financial account numbers, or highly sensitive personal data.",
      "Do not infer facts. Preserve prior facts unless clearly corrected.",
      "Return only the complete updated memory as plain text, maximum 1800 characters.",
      "Existing memory:", savedProfile || "(none)",
      "Latest user message:", message.trim(),
      "AURA reply:", reply
    ].join("\\n");
    try {
      const memoryResponse = await fetch("https://generativelanguage.googleapis.com/v1beta/models/" + MODEL + ":generateContent", {
        method: "POST", headers: { "Content-Type": "application/json", "x-goog-api-key": API_KEY },
        body: JSON.stringify({ contents: [{ role: "user", parts: [{ text: memoryPrompt }] }], generationConfig: { maxOutputTokens: 700, temperature: 0.2 } }),
        signal: AbortSignal.timeout(20000)
      });
      if (!memoryResponse.ok) throw new Error("Memory model request failed: " + memoryResponse.status);
      const memoryData = await memoryResponse.json();
      const nextMemory = (memoryData.candidates?.[0]?.content?.parts || []).map(part => part.text || "").join("\\n").trim().slice(0, 6000);
      if (nextMemory) {
        const { error } = await supabase.from("aura_user_memory").upsert({ user_id: userId, memory_text: nextMemory, updated_at: new Date().toISOString() }, { onConflict: "user_id" });
        if (error) throw error;
      }
    } catch (memoryError) { console.error("Long-term memory update failed:", memoryError.message); }
    res.json({ app: "AURA AI", reply });
  } catch (error) {
    console.error("Server error:", error.message);
    res.status(500).json({ error: "Something went wrong. Please try again." });
  }
});

app.listen(PORT, () => console.log(`AURA AI running on port \${PORT}`));
