const say=t=>{const m=$('tm');if(m){m.textContent=t;m.hidden=!t}};
const wa=p=>'964'+p.slice(1);
// صورة الدراجة تتصغر قبل الرفع حتى تكون خفيفة
function shrink(file){return new Promise((ok,no)=>{const im=new Image(),u=URL.createObjectURL(file);im.onload=()=>{const k=Math.min(1,600/Math.max(im.width,im.height)),c=document.createElement('canvas');c.width=im.width*k;c.height=im.height*k;c.getContext('2d').drawImage(im,0,0,c.width,c.height);URL.revokeObjectURL(u);ok(c.toDataURL('image/jpeg',.6))};im.onerror=no;im.src=u})}

const back='<button class="main alt" data-go="home">رجوع</button>';
const msgBox='<p class="msg" id="tm" hidden></p>';
const input=(id,label,type='text')=>`<input class="field" id="${id}" type="${type}" placeholder="${label}" aria-label="${label}">`;
const needSetup='<p class="msg">قاعدة البيانات بعدها ما مربوطة. عبّي ملف config.js.</p>';
const TEAM={
  join:()=>`<h2>انضم لفريق سريع</h2>${ready()?input('jn','الاسم الكامل')+input('jp','رقم الواتساب 07','tel')+input('jw','كلمة سر (6 أحرف أو أكثر)','password')+'<label>صورة الدراجة<input class="field" id="jf" type="file" accept="image/*"></label>'+msgBox+'<button class="main" data-t="join">أرسل الطلب</button>':needSetup}${back}`,
  admin:()=>{if(!ready())return`<h2>الإدارة</h2>${needSetup}${back}`;
    setTimeout(loadApps,0);return`<h2>طلبات الانضمام</h2>${msgBox}<div id="list">${input('ae','إيميل المدير','email')}${input('aw','كلمة سر المدير','password')}<button class="main" data-t="admin">دخول</button></div>${back}`}
};
async function loadApps(){
  if(view!=='admin'||!session)return;
  try{
    if(!await api('rpc/is_admin','POST',{}))return say('هذا الحساب مو مدير.');
    const apps=await api('applications?select=*&order=created_at.desc'); const box=$('list'); if(view!=='admin'||!box)return;
    box.innerHTML=apps.map(a=>`<div class="item"><b>${esc(a.name)}</b><br>${esc(a.phone)}${/^data:image\/jpeg;base64,[\w+\/=]+$/.test(a.photo)?`<img src="${a.photo}" alt="دراجة" style="width:100%;border-radius:12px">`:''}${a.approved?'<p>✅ متوافق عليه</p>':`<button class="main" data-t="approve" data-id="${esc(a.id)}">موافقة</button>`}<a class="main alt" target="_blank" rel="noopener" href="https://wa.me/${esc(wa(a.phone))}?text=${encodeURIComponent('هلا '+a.name+'، تمت الموافقة على انضمامك لفريق سريع. رابط التطبيق: '+CONFIG.appLink)}">إرسال الرابط بالواتساب</a></div>`).join('')||'<p class="msg">ماكو طلبات انضمام.</p>';
    say('');
  }catch(e){say('ما كدرنا نحمل البيانات.')}
}
const actions={
  async join(){
    const name=$('jn').value.trim(),phone=$('jp').value.trim(),pw=$('jw').value,file=$('jf').files[0];
    if(name.split(/\s+/).length<2||!/^07\d{9}$/.test(phone)||pw.length<6||!file)return say('اكتب الاسم الكامل ورقم صحيح وكلمة سر، واختار صورة الدراجة.');
    say('جاري الإرسال…');
    const photo=await shrink(file);
    try{await signUp(mail(phone),pw)}catch(e){if(!/already/i.test(e.message))throw e;await signIn(mail(phone),pw)}
    await api('applications','POST',{id:session.uid,name,phone,photo},'resolution=merge-duplicates');
    say('وصل طلبك ✓ من تتم الموافقة يوصلك الرابط بالواتساب.');
  },
  async admin(){await signIn($('ae').value.trim(),$('aw').value);await loadApps()},
  async approve(id){await api('applications?id=eq.'+id,'PATCH',{approved:true});await loadApps()},
};
document.addEventListener('click',async e=>{
  const b=e.target.closest('[data-t]');if(!b)return;b.disabled=true;
  try{await actions[b.dataset.t](b.dataset.id)}catch(x){say(/invalid|credentials|password/i.test(x.message)?'المعلومات غلط.':'صار خطأ، جرب مرة ثانية.')}
  b.disabled=false;
});
// الرمز 4564 بالبحث يفتح الإدارة (والحماية الحقيقية بكلمة سر المدير)
$('q').addEventListener('input',e=>{if(e.target.value.trim()==='4564'){e.target.value='';keep(null);go('admin')}});
async function send(){
  if(!/^07\d{9}$/.test(form.phone)||!(form.addr||form.gps)){note='اكتب رقم هاتف صحيح والعنوان.';return render()}
  if(!ready()){note='الطلب ما اندز: قاعدة البيانات ما مربوطة.';return render()}
  const s=SHOPS[cart.shop],text=['المحل: '+s.name,...cart.items.map(x=>`${x.q} × ${x.name}`+(x.price?` (${money(x.price*x.q)})`:'')),'الزبون: '+form.name,'الهاتف: '+form.phone,'العنوان: '+form.addr,form.gps,form.notes].filter(Boolean).join('\n');
  try{await api('orders','POST',{body:text,phone:form.phone},undefined,true);cart={shop:null,items:[]};save();note='';view='sent';render()}
  catch(e){note='ما اندز الطلب. تأكد من النت وجرب مرة ثانية.';render()}
}
TEAM.sent=()=>'<p class="msg">وصل طلبك للسواق ✓</p>'+back;
