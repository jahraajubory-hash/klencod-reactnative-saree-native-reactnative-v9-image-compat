const BASE=CONFIG.url.replace(/\/$/,''), ready=()=>BASE&&CONFIG.key;
let session=null; try{session=JSON.parse(localStorage.getItem(SESSION_KEY))}catch(e){}
const keep=s=>{session=s;try{localStorage.setItem(SESSION_KEY,JSON.stringify(s))}catch(e){}};
async function http(path,method,body,headers){
  const r=await fetch(BASE+path,{method,headers:{apikey:CONFIG.key,'Content-Type':'application/json',...headers},body:body===undefined?undefined:JSON.stringify(body)});
  const t=await r.text(),j=t?JSON.parse(t):null;
  if(!r.ok)throw Error((j&&[j.error_code,j.msg,j.message,j.error_description].filter(Boolean).join(' '))||r.status);
  return j;
}
function store(j){if(!j.access_token)throw Error('CONFIRM');keep({uid:j.user.id,token:j.access_token,refresh:j.refresh_token,until:Date.now()+(j.expires_in-60)*1000})}
const mail=p=>'964'+p.slice(1)+'@saree.app';
const signUp=async(email,password)=>store(await http('/auth/v1/signup','POST',{email,password}));
const signIn=async(email,password)=>store(await http('/auth/v1/token?grant_type=password','POST',{email,password}));
async function api(path,method='GET',body,prefer,anon){
  const h=prefer?{Prefer:prefer}:{};
  if(!anon){
    if(!session)throw Error('LOGIN');
    if(Date.now()>session.until)store(await http('/auth/v1/token?grant_type=refresh_token','POST',{refresh_token:session.refresh}));
    h.Authorization='Bearer '+session.token;
  }
  return http('/rest/v1/'+path,method,body,h);
}
