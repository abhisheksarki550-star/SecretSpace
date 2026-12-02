const SUPABASE_URL = "https://jwodfvqrfawgtdzamsha.supabase.co";
const SUPABASE_KEY = "sb_publishable_ajNCy4irpIWpOgXR0McCiA_v5tmI6ne";
const ADMIN_EMAIL = "abhisheksarki550@gmail.com";
const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
const $ = id => document.getElementById(id);
const loginBox = $("loginBox"), dashboard = $("dashboard");

$("loginForm").addEventListener("submit", async event => {
  event.preventDefault();
  const email = $("email").value.trim().toLowerCase();
  if (email !== ADMIN_EMAIL) { $("loginMessage").textContent = "This email is not authorized."; return; }
  const button = event.currentTarget.querySelector("button");
  button.disabled = true;
  $("loginMessage").textContent = "Sending secure sign-in link…";
  const { error } = await client.auth.signInWithOtp({
    email,
    options: { emailRedirectTo: location.href.split("#")[0], shouldCreateUser: true }
  });
  button.disabled = false;
  $("loginMessage").textContent = error ? error.message : "Check your inbox for the sign-in link. Open it on this device.";
});

$("signOut").addEventListener("click", async () => { await client.auth.signOut(); showSignedOut(); });
$("refresh").addEventListener("click", loadPending);

function showSignedOut() { dashboard.classList.add("admin-hidden"); loginBox.classList.remove("admin-hidden"); }
async function showSignedIn(user) {
  if (!user || (user.email || "").toLowerCase() !== ADMIN_EMAIL) {
    if (user) await client.auth.signOut();
    showSignedOut();
    $("loginMessage").textContent = "Access denied. Use the authorized admin email.";
    return;
  }
  loginBox.classList.add("admin-hidden"); dashboard.classList.remove("admin-hidden");
  $("signedInAs").textContent = "Signed in as " + user.email;
  await loadPending();
}

async function callAdmin(method = "GET", payload) {
  const { data: { session } } = await client.auth.getSession();
  if (!session) throw new Error("Your session expired. Sign in again.");
  const response = await fetch(SUPABASE_URL + "/functions/v1/admin-moderate", {
    method,
    headers: { "apikey": SUPABASE_KEY, "Authorization": "Bearer " + session.access_token, "Content-Type": "application/json" },
    ...(payload ? { body: JSON.stringify(payload) } : {})
  });
  const result = await response.json().catch(() => ({}));
  if (!response.ok) throw new Error(result.error || "Request failed (" + response.status + ")");
  return result;
}
function makeCard(item, type) {
  const card = document.createElement("article"); card.className = "admin-card";
  const text = document.createElement("p"); text.textContent = item.body; card.append(text);
  const meta = document.createElement("p"); meta.className = "admin-muted";
  meta.textContent = new Date(item.created_at).toLocaleString() + (type === "comment" ? " · On confession " + item.confession_id.slice(0,8) : " · " + item.language);
  card.append(meta);
  const actions = document.createElement("div"); actions.className = "admin-actions";
  for (const decision of ["approved","rejected"]) {
    const button = document.createElement("button"); button.className = decision === "approved" ? "approve" : "reject";
    button.textContent = decision === "approved" ? "Approve" : "Reject";
    button.addEventListener("click", async () => {
      button.disabled = true;
      try { await callAdmin("POST", { type, id: item.id, decision }); await loadPending(); }
      catch (error) { $("panelMessage").textContent = error.message; button.disabled = false; }
    });
    actions.append(button);
  }
  card.append(actions); return card;
}
async function loadPending() {
  $("panelMessage").textContent = "Loading pending submissions…";
  $("confessions").replaceChildren(); $("comments").replaceChildren();
  try {
    const data = await callAdmin();
    data.confessions.forEach(item => $("confessions").append(makeCard(item, "confession")));
    data.comments.forEach(item => $("comments").append(makeCard(item, "comment")));
    if (!data.confessions.length) $("confessions").textContent = "No pending confessions.";
    if (!data.comments.length) $("comments").textContent = "No pending comments.";
    $("panelMessage").textContent = "Loaded " + data.confessions.length + " confessions and " + data.comments.length + " comments.";
  } catch (error) { $("panelMessage").textContent = error.message; }
}
client.auth.onAuthStateChange((_event, session) => { if (session?.user) showSignedIn(session.user); else showSignedOut(); });
client.auth.getSession().then(({ data }) => data.session ? showSignedIn(data.session.user) : showSignedOut());
