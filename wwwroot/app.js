const $=id=>document.getElementById(id),set=(id,s)=>$(id).textContent=s
const lessons={...ops,...projects},keys=Object.keys(lessons)
let key,steps,at,input,original,frames=[],ticket=0,timer,raw=false,done=[],custom,loading=0
try{done=JSON.parse(localStorage.cvDone||'[]')}catch{}
function step(str){
 const [id,p,q]=str.split(':')
 return {id,p:Number(p??ops[id][10]?.[3]??0),q:Number(q??ops[id][11]?.[3]??0)}
}
$('sample').innerHTML=Object.entries(samples).map(([id,s])=>'<option value="'+id+'">'+s+'</option>').join('')
$('add').innerHTML='<option value="">＋ 添加算子</option>'+Object.keys(ops).map(id=>'<option value="'+id+'">'+ops[id][1]+'</option>').join('')
function nav(){
 $('nav').innerHTML=group.map((title,i)=>'<h3>'+title+'</h3>'+keys.filter(k=>lessons[k][0]===i).map(k=>'<button data-id="'+k+'" class="'+(key===k?'active':'')+'">'+lessons[k][1]+(done.includes(k)?'<i>✓</i>':'')+'</button>').join('')).join('')
 set('score',done.length+' / '+keys.length);$('bar').value=done.length
 try{localStorage.cvDone=JSON.stringify(done);localStorage.cvKey=key}catch{}
}
$('nav').onclick=e=>{let k=e.target.closest('button')?.dataset.id;if(k)go(k)}
function jump(d){go(keys[(keys.indexOf(key)+d+keys.length)%keys.length])}
function go(k){
 key=k;const l=lessons[k],i=keys.indexOf(k)
 $('side').classList.remove('show');nav();window.scrollTo(0,0)
 document.querySelector('nav .active').scrollIntoView({block:'nearest'})
 set('tag','LESSON '+String(i+1).padStart(2,'0')+' / 24　·　'+(projects[k]?'组合案例':l[2]))
 for(const [id,j] of [['name',1],['desc',4],['try',5],['question',7]])set(id,l[j])
 set('use','应用提示　'+l[6]);$('prev').disabled=!i;set('next',i===23?'回到第一课':'下一课 →')
 $('quiz').replaceChildren();set('feedback',done.includes(k)?'这节课已通过，可以再试一次。':'')
 for(const j of ([1,2,5,7,9,10,13,15,18,20,21,23].includes(i)?[9,8]:[8,9])){
  let b=document.createElement('button');b.textContent=l[j];b.onclick=()=>{
   set('feedback',j===8?'答对了！'+l[6]:'再试一次。'+l[4])
   if(j===8&&!done.includes(key)){done.push(key);nav()}
  };$('quiz').append(b)
 }
 raw=false;steps=(projects[k]?l[10]:k).split(' ').map(step);at=steps.length-1
 $('sample').value=l[3];controls();loadPic()
}
$('sample').onchange=loadPic
$('file').onchange=e=>{
 let f=e.target.files[0];if(!f)return
 custom=f;if(!$('user')){let opt=new Option('我的图片','user');opt.id='user';$('sample').add(opt)}
 $('sample').value='user';e.target.value='';loadPic()
}
function blob(c){return new Promise(resolve=>c.toBlob(resolve,'image/png'))}
async function loadPic(){
 let id=++loading;ticket++;input=null;frames=[];clearTimeout(timer);set('message','正在读取图片…');clearView()
 try{
 let file=$('sample').value==='user'?custom:await fetch('samples/'+$('sample').value+'.png').then(r=>r.blob())
 let pic=await createImageBitmap(file),scale=Math.min(960/Math.max(pic.width,pic.height),1)
 let c=document.createElement('canvas');c.width=Math.max(1,Math.round(pic.width*scale));c.height=Math.max(1,Math.round(pic.height*scale))
 let ctx=c.getContext('2d');ctx.fillStyle='white';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(pic,0,0,c.width,c.height);pic.close()
 let data=await blob(c);if(id!==loading)return
 input=data;original={pic:c,channels:3,w:c.width,h:c.height};compute()
 }catch{if(id===loading)set('message','图片无法读取。请用启动脚本打开网站，选择 PNG 或 JPG 图片。')}
}
function clearView(){for(let i of [0,1]){$('c'+i).width=1;for(let s of ['cap','size','val'])set(s+i,'')}set('result','');set('code','')}
function compute(){
 if(!input)return
 const id=++ticket;clearTimeout(timer);frames=[];set('code','');set('message','计算中…');set('result','')
 timer=setTimeout(async()=>{
 try{
 for(let s of steps)if(['hsv','canny'].includes(s.id)&&s.p>s.q)throw Error('请把下限调到不超过上限。')
 let r=await fetch('/run?s='+encodeURIComponent(JSON.stringify(steps)),{method:'POST',body:input})
 if(!r.ok)throw Error((await r.text()).slice(0,130)||'请调整参数')
 let data=await r.json()
 await Promise.all(data.results.map(async f=>{let im=new Image();im.src='data:image/png;base64,'+f.img;await im.decode();f.pic=im;delete f.img}))
 if(id!==ticket)return
 frames=data.results;set('code',data.code);show()
 }catch(e){if(id===ticket){clearView();set('message',e.message+'　可前移、删除步骤或恢复本课示例。')}}
 },95)
}
function show(){
 if(!frames.length)return
 let i=raw?0:at,arr=[i?frames[i-1]:original,frames[at]]
 arr.forEach((f,j)=>{
  let c=$('c'+j);c.width=f.w;c.height=f.h;c.dataset.ch=f.channels;c.getContext('2d',{willReadFrequently:true}).drawImage(f.pic,0,0)
  set('size'+j,f.w+' × '+f.h+' · '+f.channels+' 通道')
 })
 set('cap0',i?'输入 · '+ops[steps[i-1].id][1]:'原图');set('cap1','输出 · '+ops[steps[at].id][1])
 set('message','移动鼠标或轻触图片查看像素');set('result',frames[at].note);inspect(.5,.5)
}
function inspect(u,v){
 for(let i of [0,1]){
 let c=$('c'+i),x=Math.min(c.width-1,Math.max(0,Math.floor(u*c.width))),y=Math.min(c.height-1,Math.max(0,Math.floor(v*c.height)))
 let [r,g,b]=c.getContext('2d').getImageData(x,y,1,1).data
 set('val'+i,'('+x+','+y+') '+(c.dataset.ch==='1'?'灰度 '+r:'BGR '+[b,g,r].join(' ')))
 }}
for(let c of document.querySelectorAll('canvas'))c.onpointermove=c.onpointerdown=e=>{if(!frames.length)return;let r=c.getBoundingClientRect();inspect((e.clientX-r.x)/r.width,(e.clientY-r.y)/r.height)}
function compare(){raw=!raw;controls();show()}
function controls(){
 let s=steps[at],l=ops[s.id]
 $('flow').innerHTML=steps.map((a,i)=>'<button class="'+(i===at?'active':'')+'" onclick="at='+i+';controls();show()">'+(i+1)+' · '+ops[a.id][1]+'</button>').join('<span>→</span>')
 $('left').disabled=!at;$('right').disabled=at===steps.length-1;$('del').disabled=steps.length<2;$('add').disabled=steps.length>=10
 $('compare').disabled=!at;set('compare',raw?'对照上一步':'对照原图')
 set('api',l[2]);set('parTitle',l[1]+' · 参数');set('detail',s.id===key?'':l[4])
 $('params').replaceChildren()
 if(!l[10])set('params','这一步无需调参。请更换样图，或添加下一步观察变化。')
 l.slice(10).forEach(([title,min,max,v,d],i)=>{
 let k=i?'q':'p',label=document.createElement('label');label.className='param';label.textContent=title
 let o=document.createElement('output'),r=document.createElement('input');o.value=s[k]
 Object.assign(r,{type:'range',min,max,step:d||1,value:s[k]})
 r.oninput=()=>{s[k]=+r.value;o.value=s[k];compute()}
 label.append(o,r);$('params').append(label)
 })
}
$('add').onchange=e=>{if(!e.target.value)return;steps.push(step(e.target.value));at=steps.length-1;e.target.value='';controls();compute()}
function move(d){let dest=at+d;[steps[at],steps[dest]]=[steps[dest],steps[at]];at=dest;controls();compute()}
function removeStep(){steps.splice(at,1);at=Math.min(steps.length-1,at);controls();compute()}
function resetStep(){steps[at]=step(steps[at].id);controls();compute()}
function saveFile(data,name){if(!data)return;let a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}
async function downloadImage(){if(frames.length)saveFile(await blob($('c1')),'result.png')}
function saveCode(){if(frames.length)saveFile(new Blob([$('code').textContent]),'Program.cs')}
async function copyCode(){if(!frames.length)return;try{await navigator.clipboard.writeText($('code').textContent);set('copy','已复制')}catch{set('copy','请手动复制')}setTimeout(()=>set('copy','复制代码'),1800)}
fetch('/ready').then(r=>r.text()).then(v=>set('version','● OpenCV '+v.split(' ')[1]))
let first='gray';try{if(keys.includes(localStorage.cvKey))first=localStorage.cvKey}catch{}
go(first)
