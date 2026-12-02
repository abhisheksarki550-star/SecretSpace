const SUPABASE_URL = "https://jwodfvqrfawgtdzamsha.supabase.co";
const SUPABASE_KEY = "sb_publishable_ajNCy4irpIWpOgXR0McCiA_v5tmI6ne";
const API = SUPABASE_URL + "/rest/v1";
const headers = {"apikey": SUPABASE_KEY, "Authorization": "Bearer " + SUPABASE_KEY, "Content-Type": "application/json"};
const translations = {
 en:{eyebrow:"A LITTLE SPACE TO LET IT OUT",headline:'Your thoughts.<br><span>Your space.</span>',intro:"Share what’s on your mind. No name needed.",shareLink:"Share anonymously ↓",privateCorner:"YOUR PRIVATE CORNER",writeTitle:"Let it out.",writeHelp:"The things you can’t say out loud can live here.",yourConfession:"Your confession",placeholder:"Type your confession here...",postButton:"Post confession",notice:"Your confession is anonymous and will appear after moderation.",communityLabel:"YOU ARE NOT ALONE",communityTitle:"Community confessions",empty:"No approved confessions yet. Be the first to share.",footer:"Speak freely. Treat each other kindly.",comment:"Comments",commentPlaceholder:"Write a kind comment...",send:"Send",posts:"posts",submitted:"Your confession was submitted anonymously for review.",failed:"Could not submit right now. Please try again.",commentSubmitted:"Comment submitted for review.",loadError:"Could not load confessions. Please refresh.",pending:"Awaiting approval"},
 hi:{eyebrow:"DIL KI BAAT KEHNE KI EK CHHOTI SI JAGAH",headline:'Tumhari baatein.<br><span>Tumhari jagah.</span>',intro:"Jo dil mein hai, share karo. Naam batane ki zaroorat nahi.",shareLink:"Gumnaam hokar share karein ↓",privateCorner:"TUMHARI APNI JAGAH",writeTitle:"Dil ki baat likho.",writeHelp:"Jo baat keh nahi paate, use yahan likh sakte ho.",yourConfession:"Tumhara confession",placeholder:"Apna confession yahan likho...",postButton:"Confession post karo",notice:"Tumhara confession anonymous rahega aur review ke baad dikhega.",communityLabel:"TUM AKELAY NAHI HO",communityTitle:"Logon ke confessions",empty:"Abhi koi approved confession nahi hai. Sabse pehle share karo.",footer:"Khulkar bolo. Ek doosre ki izzat karo.",comment:"Comments",commentPlaceholder:"Pyaar se comment likho...",send:"Bhejo",posts:"posts",submitted:"Tumhara confession anonymous tareeke se review ke liye bhej diya gaya.",failed:"Abhi submit nahi ho paya. Dobara koshish karo.",commentSubmitted:"Comment review ke liye bhej diya gaya.",loadError:"Confessions load nahi hue. Page refresh karo.",pending:"Approval ka intezar"}};
let language="en";
const $=id=>document.getElementById(id);
const t=k=>translations[language][k]||translations.en[k]||k;
async function api(path, options={}) {
 const response=await fetch(API+path,{...options,headers:{...headers,...options.headers}});
 if(!response.ok){const detail=await response.text();throw new Error(detail||"Request failed");}
 if(response.status===204)return null;
 return response.json();
}
function applyLanguage(){
 document.documentElement.lang=language==="hi"?"hi":"en";
 document.querySelectorAll("[data-i18n]").forEach(el=>{const key=el.dataset.i18n;if(translations[language][key])el.innerHTML=translations[language][key]});
 document.querySelectorAll("[data-i18n-placeholder]").forEach(el=>el.placeholder=t(el.dataset.i18nPlaceholder));
 $("languageButton").textContent=language==="en"?"हिन्दी":"English";
 $("statusMessage").textContent=t("notice");
 loadPosts();
}
$("languageButton").addEventListener("click",()=>{language=language==="en"?"hi":"en";applyLanguage()});
$("confession").addEventListener("input",()=>{$("counter").textContent=$("confession").value.length+" / 1500"});
$("confessionForm").addEventListener("submit",async event=>{
 event.preventDefault();
 const body=$("confession").value.trim();
 if(body.length<3)return;
 const button=$("confessionForm").querySelector("button[type=submit]");
 button.disabled=true;
 try{
  await api("/confessions",{method:"POST",headers:{"Prefer":"return=minimal"},body:JSON.stringify({body,language,status:"pending"})});
  $("confession").value="";$("counter").textContent="0 / 1500";$("statusMessage").textContent=t("submitted");
 }catch(error){console.error(error);$("statusMessage").textContent=t("failed");}
 finally{button.disabled=false;}
});
async function loadPosts(){
 try{
  const posts=await api("/confessions?select=id,body,created_at&status=eq.approved&order=created_at.desc&limit=100");
  $("postCount").textContent=posts.length+" "+t("posts");
  $("emptyState").hidden=posts.length>0;
  $("posts").replaceChildren();
  for(const post of posts) await renderPost(post);
 }catch(error){console.error(error);$("statusMessage").textContent=t("loadError");}
}
async function renderPost(post){
 const article=document.createElement("article");article.className="post";
 const body=document.createElement("p");body.className="post-text";body.textContent=post.body;
 const meta=document.createElement("div");meta.className="post-meta";
 const anon=document.createElement("span");anon.textContent="✦ "+(language==="hi"?"Gumnaam":"Anonymous");
 const date=document.createElement("time");date.textContent=new Date(post.created_at).toLocaleDateString(language==="hi"?"hi-IN":"en-IN",{day:"numeric",month:"short",year:"numeric"});
 meta.append(anon,date);
 const comments=document.createElement("div");comments.className="comments";
 const heading=document.createElement("h3");heading.textContent=t("comment");comments.append(heading);
 try{
  const items=await api("/comments?select=id,body,created_at&confession_id=eq."+encodeURIComponent(post.id)+"&status=eq.approved&order=created_at.asc");
  heading.textContent=t("comment")+" ("+items.length+")";
  items.forEach(item=>{const p=document.createElement("p");p.className="comment";p.textContent="↳ "+item.body;comments.append(p)});
 }catch(error){console.warn("Comments unavailable",error);}
 const form=document.createElement("form");form.className="comment-form";
 const input=document.createElement("input");input.maxLength=1000;input.required=true;input.placeholder=t("commentPlaceholder");input.setAttribute("aria-label",t("commentPlaceholder"));
 const button=document.createElement("button");button.type="submit";button.textContent=t("send");
 form.append(input,button);
 form.addEventListener("submit",async e=>{
  e.preventDefault();const value=input.value.trim();if(!value)return;button.disabled=true;
  try{await api("/comments",{method:"POST",headers:{"Prefer":"return=minimal"},body:JSON.stringify({confession_id:post.id,body:value,status:"pending"})});input.value="";button.textContent=t("pending");}
  catch(error){console.error(error);button.disabled=false;button.textContent=t("failed");}
 });
 comments.append(form);article.append(body,meta,comments);$("posts").append(article);
}
applyLanguage();
