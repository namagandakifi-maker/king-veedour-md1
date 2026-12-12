const $ = (id) => document.getElementById(id);
async function api(url, options={}) {
  const res = await fetch(url, { credentials:"same-origin", ...options, headers: options.body instanceof FormData ? options.headers : { "Content-Type":"application/json", ...(options.headers||{}) } });
  const data = await res.json().catch(()=>({}));
  if (!res.ok) throw new Error(data.error || "Request failed");
  return data;
}
function showDashboard(auth) { $("loginCard").hidden = auth; $("dashboard").hidden = !auth; if(auth) refresh(); }
async function refresh() {
  try {
    const data = await api("/api/status");
    $("status").textContent = String(data.state || "offline").toUpperCase();
    $("connectionText").textContent = data.connected ? `Connected as ${data.phone || "WhatsApp account"}` : `Status: ${data.state || "offline"}`;
    $("mode").value = data.mode || "private";
    $("logs").textContent = (data.logs || []).map(x => `[${new Date(x.time).toLocaleTimeString()}] ${x.message}`).join("\\n") || "No activity yet.";
    const pic = await api("/api/picture"); if (pic.url) $("botPicture").src = pic.url;
  } catch(e) { $("connectionText").textContent = e.message; }
}
$("loginForm").addEventListener("submit", async e => {
  e.preventDefault(); $("loginError").textContent="";
  try { await api("/api/login",{method:"POST",body:JSON.stringify({password:$("password").value})}); $("password").value=""; showDashboard(true); }
  catch(err){ $("loginError").textContent=err.message; }
});
$("pairBtn").onclick = async () => {
  $("pairCode").textContent="Requesting…";
  try { const data=await api("/api/pair",{method:"POST",body:JSON.stringify({phone:$("phone").value})}); $("pairCode").textContent=data.code; }
  catch(e){ $("pairCode").textContent=e.message; }
};
$("refreshBtn").onclick = refresh; $("refreshLogs").onclick = refresh;
$("uploadBtn").onclick = async () => {
  const file=$("pictureInput").files[0]; if(!file){$("uploadMessage").textContent="Choose an image first.";return;}
  const form=new FormData();form.append("picture",file);
  try{const data=await api("/api/upload-picture",{method:"POST",body:form});$("botPicture").src=data.url;$("uploadMessage").textContent="Picture uploaded.";}
  catch(e){$("uploadMessage").textContent=e.message;}
};
$("modeBtn").onclick = async () => { try{const data=await api("/api/mode",{method:"POST",body:JSON.stringify({mode:$("mode").value})});$("uploadMessage").textContent=`Mode saved: ${data.mode}`;}catch(e){$("uploadMessage").textContent=e.message;} };
$("logoutBtn").onclick = async()=>{await api("/api/logout",{method:"POST"});showDashboard(false);};
api("/api/me").then(data=>showDashboard(data.authenticated)).catch(()=>showDashboard(false));