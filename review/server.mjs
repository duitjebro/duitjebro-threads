#!/usr/bin/env node
// Local screen for recording the Meta App Review screencasts.
// Run on your own PC (uses the token in .env):  node review/server.mjs
// Then open http://127.0.0.1:5178 . Only listens on this computer.
import { createServer } from "node:http";
import * as T from "../src/threads.mjs";

const PORT = Number(process.env.PORT || 5178);
const ACCOUNT = "duit.jebro";
// The real Threads permission screen for this app. The app ID is public; no secret is used here.
const LOGIN = "https://threads.com/oauth/authorize?" + new URLSearchParams({
  client_id: process.env.THREADS_APP_ID || "",
  redirect_uri: "https://duitjebro.netlify.app/",
  scope: "threads_basic,threads_content_publish,threads_manage_replies,threads_read_replies,threads_manage_mentions,threads_keyword_search,threads_manage_insights",
  response_type: "code",
});

const page = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Duit Je Bro Threads Tool</title>
<style>
  body{margin:0;background:#f6f5fb;color:#1d1b26;font:15px/1.5 "Helvetica Neue",Helvetica,Arial,sans-serif}
  header{background:#2d1f73;color:#fff;padding:14px 20px;display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap}
  header b{font-size:17px} #acct{font-size:14px;opacity:.9}
  nav{display:flex;gap:8px;padding:12px 20px 0}
  nav button{border:0;background:#e3def7;color:#2d1f73;padding:8px 14px;border-radius:8px 8px 0 0;font-weight:600;cursor:pointer}
  nav button.on{background:#fff}
  section{background:#fff;margin:0 20px 20px;padding:18px;border-radius:0 10px 10px 10px;display:none} section.on{display:block}
  .row{display:flex;gap:8px;flex-wrap:wrap} input,textarea{font:inherit;padding:8px 10px;border:1px solid #c9c4dc;border-radius:8px}
  input{flex:1;min-width:200px} textarea{width:100%;box-sizing:border-box;min-height:70px;margin-top:8px}
  .btn{background:#5b3fd1;color:#fff;border:0;border-radius:8px;padding:8px 14px;font-weight:600;cursor:pointer}
  .card{border:1px solid #e3def7;border-radius:10px;padding:12px;margin-top:12px}
  .meta{color:#5d5a6b;font-size:13px} .ok{color:#137a3a;font-weight:600} .err{color:#b3261e;font-weight:600}
  .tree{margin:10px 0 0 14px;padding-left:12px;border-left:3px solid #e3def7} .tree div{margin-bottom:8px}
  #home h2{margin:0 0 8px} #prof{display:flex;gap:12px;align-items:center;margin-top:16px} #prof img{width:56px;height:56px;border-radius:50%}
  a.btn{display:inline-block;text-decoration:none}
  p.note{color:#5d5a6b;font-size:13px;margin:6px 0 0}
</style></head><body>
<header><b>Duit Je Bro Threads Tool</b><span id="acct">Not connected</span></header>
<nav><button data-t="home" class="on">Account</button><button data-t="search">Keyword search</button><button data-t="mentions">Mentions</button></nav>
<section id="home" class="on">
  <h2>Connect the Threads account</h2>
  <p>Step 1. Log in with Threads. This tool asks for these permissions:</p>
  <ul>
    <li><b>threads_basic</b>: show our own profile and posts</li>
    <li><b>threads_keyword_search</b>: find public posts by keyword</li>
    <li><b>threads_manage_mentions</b>: find posts that mention our account</li>
    <li><b>threads_read_replies</b>: read the replies in a conversation</li>
    <li><b>threads_manage_insights</b>: see how our own posts perform</li>
    <li><b>threads_manage_replies</b> and <b>threads_content_publish</b>: publish our replies</li>
  </ul>
  <a class="btn" id="login" href="/login">Log in with Threads</a>
  <p style="margin-top:18px">Step 2. After you press Allow, come back here and load the account.</p>
  <button class="btn" id="load">Load my account</button>
  <p class="note">Uses threads_basic to show our own profile and our own posts. The access token is kept on our own server.</p>
  <div id="pres"></div>
</section>
<section id="search">
  <div class="row"><input id="q" value="takaful" aria-label="Keyword"><button class="btn" id="go">Search public posts</button></div>
  <p class="note">Uses threads_keyword_search to find public posts that contain this keyword, so we can answer people who ask for help.</p>
  <div id="sres"></div>
</section>
<section id="mentions">
  <button class="btn" id="loadm">Load mentions of @duit.jebro</button>
  <p class="note">Uses threads_manage_mentions to read posts that mention our account, so we can reply.</p>
  <div id="mres"></div>
</section>
<script>
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
document.querySelectorAll("nav button").forEach(b=>b.onclick=()=>{
  document.querySelectorAll("nav button,section").forEach(e=>e.classList.remove("on"));
  b.classList.add("on");$("#"+b.dataset.t).classList.add("on");});
async function api(p,opt){const r=await fetch(p,opt);const j=await r.json();if(j.error)throw new Error(j.error);return j;}
$("#load").onclick=async()=>{const box=$("#pres");box.innerHTML='<p class="meta">Loading…</p>';
  try{const m=await api("/api/me");const list=(await api("/api/posts")).data||[];
    $("#acct").textContent="Signed in as @"+m.username;
    box.innerHTML='<div id="prof"><img alt="" src="'+esc(m.threads_profile_picture_url)+'"><div><b>'+esc(m.name)+'</b><div class="meta">@'+esc(m.username)+'</div></div></div><h3>Our latest posts</h3>'+
      list.map(p=>'<div class="card"><div class="meta">'+esc((p.timestamp||"").replace("T"," ").slice(0,16))+' · <a href="'+esc(p.permalink)+'" target="_blank" rel="noopener">open on Threads</a></div><div>'+esc(p.text)+'</div></div>').join("");
  }catch(e){box.innerHTML='<p class="err">'+esc(e.message)+'</p>';}};
function render(list,box){
  box.innerHTML=list.length?"":'<p class="meta">No posts found.</p>';
  for(const p of list){
    const d=document.createElement("div");d.className="card";
    d.innerHTML='<div class="meta">@'+esc(p.username)+' · '+esc((p.timestamp||"").replace("T"," ").slice(0,16))+
      (p.permalink?' · <a href="'+esc(p.permalink)+'" target="_blank" rel="noopener">open on Threads</a>':"")+'</div>'+
      '<div>'+esc(p.text)+'</div><textarea placeholder="Write a reply from @duit.jebro"></textarea>'+
      '<div class="row" style="margin-top:8px"><button class="btn pub">Publish reply</button><button class="btn conv">View conversation</button><span class="st"></span></div><div class="tree" hidden></div>';
    const st=d.querySelector(".st");
    d.querySelector(".conv").onclick=async()=>{const t=d.querySelector(".tree");t.hidden=false;t.textContent="Loading…";
      try{const r=(await api("/api/conversation?id="+encodeURIComponent(p.id))).data||[];
        t.innerHTML=r.length?r.map(c=>'<div><div class="meta">@'+esc(c.username)+' · '+esc((c.timestamp||"").replace("T"," ").slice(0,16))+'</div>'+esc(c.text)+'</div>').join(""):'<span class="meta">No replies yet.</span>';}
      catch(e){t.textContent=e.message;}};
    d.querySelector(".pub").onclick=async()=>{
      const text=d.querySelector("textarea").value.trim();if(!text){st.textContent="Write a reply first.";return;}
      st.textContent="Publishing… (about 30 seconds)";st.className="st meta";
      try{const r=await api("/api/reply",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({id:p.id,text})});
        st.innerHTML='Reply published. <a href="'+esc(r.permalink)+'" target="_blank" rel="noopener">View</a>';st.className="st ok";}
      catch(e){st.textContent=e.message;st.className="st err";}};
    box.appendChild(d);}
}
$("#go").onclick=async()=>{const box=$("#sres");box.innerHTML='<p class="meta">Searching…</p>';
  try{render((await api("/api/search?q="+encodeURIComponent($("#q").value))).data||[],box);}catch(e){box.innerHTML='<p class="err">'+esc(e.message)+'</p>';}};
$("#loadm").onclick=async()=>{const box=$("#mres");box.innerHTML='<p class="meta">Loading…</p>';
  try{render((await api("/api/mentions")).data||[],box);}catch(e){box.innerHTML='<p class="err">'+esc(e.message)+'</p>';}};
</script></body></html>`;

const send = (res, code, body, type = "application/json") => {
  res.writeHead(code, { "content-type": type + "; charset=utf-8" });
  res.end(type === "application/json" ? JSON.stringify(body) : body);
};

createServer(async (req, res) => {
  const url = new URL(req.url, `http://127.0.0.1:${PORT}`);
  try {
    if (url.pathname === "/") return send(res, 200, page, "text/html");
    if (url.pathname === "/login") {
      if (!process.env.THREADS_APP_ID) return send(res, 500, "THREADS_APP_ID is missing from .env", "text/plain");
      res.writeHead(302, { location: LOGIN }); return res.end();
    }
    if (url.pathname === "/api/posts") {
      const r = await T.myPosts({ limit: 25 });
      return send(res, 200, { data: (r.data || []).filter((p) => !p.is_reply).slice(0, 5) });
    }
    if (url.pathname === "/api/conversation") return send(res, 200, await T.conversation(url.searchParams.get("id")));
    if (url.pathname === "/api/me") return send(res, 200, await T.me());
    if (url.pathname === "/api/search") return send(res, 200, await T.keywordSearch(url.searchParams.get("q") || "takaful", { limit: 25 }));
    if (url.pathname === "/api/mentions") return send(res, 200, await T.mentions({ limit: 25 }));
    if (url.pathname === "/api/reply" && req.method === "POST") {
      // JSON only, so no other website open in the browser can trigger a reply.
      if (!/^application\/json/.test(req.headers["content-type"] || "")) return send(res, 415, { error: "JSON only" });
      let raw = ""; for await (const c of req) raw += c;
      const { id, text } = JSON.parse(raw || "{}");
      if (!id || !text) return send(res, 400, { error: "id and text are required" });
      // Before Meta approves the app, the demo reply goes under our own post only.
      if ((await T.getPost(id)).username !== ACCOUNT) return send(res, 200, { error: "For this demo, reply under our own post only." });
      return send(res, 200, await T.reply(id, text));
    }
    send(res, 404, { error: "not found" });
  } catch (e) {
    send(res, 200, { error: e.message });
  }
}).listen(PORT, "127.0.0.1", () => console.log(`Review screen: http://127.0.0.1:${PORT}`));
