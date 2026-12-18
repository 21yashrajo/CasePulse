const $=id=>document.getElementById(id), {rows,topics,weights}=DATA
const sum=(a,k)=>a.reduce((s,r)=>s+r[k],0), pct=n=>(100*n).toFixed(1)+'%'
const date=d=>new Date(Date.UTC(2026,8,7+d)).toLocaleDateString('en-GB',{day:'numeric',month:'short',timeZone:'UTC'})
let tab='Overview',base,shown,start,offset=0
function classify(text){
 const scores=topics.map(()=>0),hits=new Set()
 for(const word of text.toLowerCase().match(/[a-z0-9]{2,}/g)||[]){
  if(!Object.hasOwn(weights,word))continue
  hits.add(word)
  weights[word].forEach((v,i)=>scores[i]+=v)
 }
 const exp=scores.map(v=>Math.exp(v-Math.max(...scores)))
 const rank=exp.map((v,i)=>({i,p:v/exp.reduce((a,b)=>a+b)})).sort((a,b)=>b.p-a.p)
 return {rank,hits:[...hits],review:rank[0].p<.7||hits.size<2}
}
function render(next){
 tab=next
 document.querySelectorAll('nav button').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab))
 start=84-7*Number($('period').value)
 base=rows.filter(r=>r.day>=start&&(!$('market').value||r.market===$('market').value))
 shown=base
 $('csv').disabled=false
 $('title').textContent={Overview:'Escalation overview',Cases:'Case explorer',Classifier:'AI issue classifier',Methods:'How it works'}[tab]
 $('filters').hidden=['Classifier','Methods'].includes(tab)
 $('dates').textContent=$('filters').hidden?'Python  /  SQLite  /  scikit-learn':date(start)+' – '+date(83)+' 2026  ·  Closed cases'
 ;({Overview:overview,Cases:cases,Classifier:classifier,Methods:methods})[tab]()
}
function spark(a,color){
 let vals=a.map(v=>31-27*(v-Math.min(...a))/(Math.max(...a)-Math.min(...a)||1))
 return '<svg aria-hidden="true" class="spark" viewBox="0 0 100 36"><polyline fill="none" stroke="'+color+'" stroke-width="2.5" points="'+vals.map((y,i)=>[i*99/(a.length-1),y].join(',')).join(' ')+'"/></svg>'
}
function overview(){
 const weeks=Array.from({length:(84-start)/7},(_,i)=>base.filter(r=>Math.floor((r.day-start)/7)===i))
 const groups=topics.map(k=>({k,a:base.filter(r=>r.topic===k)})).sort((a,b)=>sum(b.a,'repeat')-sum(a.a,'repeat'))
 const cards=[['Total cases',a=>a.length,base.length.toLocaleString('en-US'),new Set(base.map(r=>r.seller)).size+' unique sellers','#4474c0'],
 ['Repeat rate',a=>sum(a,'repeat')/a.length,pct(sum(base,'repeat')/base.length),sum(base,'repeat')+' repeat cases','#08786d'],
 ['Over 24 hours',a=>sum(a,'late'),sum(base,'late'),pct(sum(base,'late')/base.length)+' of all cases','#c96a29'],
 ['Avg. resolution',a=>sum(a,'hours')/a.length,(sum(base,'hours')/base.length).toFixed(1)+' h','From open to close','#8066bf']]
 const peak=Math.max(...weeks.map(a=>a.length)),top=groups[0], mostLate=groups.slice().sort((a,b)=>sum(b.a,'late')-sum(a.a,'late'))[0]
 $('page').innerHTML=`<div class="cards">${cards.map(([name,f,val,sub,color])=>`<article><b>${name}</b><div class="flex"><div class="metric">${val}</div>${spark(weeks.map(f),color)}</div><div class="muted">${sub}</div></article>`).join('')}</div>
 <div class="grid"><article><h2>Weekly case volume</h2><div class="legend"><i style="background:#b4e8df"></i>Other cases &nbsp; &nbsp;<i style="background:#078575"></i>Repeat cases</div><div class="chart ${weeks.length>6?'dense':''}">${weeks.map((a,i)=>{
 let n=sum(a,'repeat'),d=date(start+i*7),hint='Week of '+d+' · '+a.length+' cases, '+n+' repeats'
 return `<button class="bar" aria-label="${hint}" title="${hint}" data-week="${i}"><b>${a.length}</b><span style="height:${82*(a.length-n)/peak}%"></span><i style="height:${82*n/peak}%"></i><em>${d}</em></button>`}).join('')}</div><div class="muted">Select a week to explore its cases.</div></article>
 <article><h2>Repeat cases by issue</h2><p class="muted">Same seller and issue within 14 days</p>${groups.map(({k,a})=>`<button class="rank" data-issue="${k}"><span class="flex">${k}<b>${sum(a,'repeat')}</b></span><span class="track"><i style="width:${100*sum(a,'repeat')/Math.max(1,sum(top.a,'repeat'))}%"></i></span></button>`).join('')}</article></div>
 <div class="callout"><strong>Where to investigate</strong><p>${top.k} had the most repeat contacts (${sum(top.a,'repeat')} of ${top.a.length} cases). ${mostLate.k} had the most cases over 24 hours (${sum(mostLate.a,'late')}). Review the repeat contacts for recurring causes before changing the workflow.</p><button id="inspect">Review repeat cases</button></div>`
 document.querySelectorAll('[data-week]').forEach(b=>b.onclick=()=>drill('','',b.dataset.week))
 document.querySelectorAll('[data-issue]').forEach(b=>b.onclick=()=>drill(b.dataset.issue,'repeat',''))
 $('inspect').onclick=()=>drill(top.k,'repeat','')
}
function drill(k,f,w){
 render('Cases')
 $('issue').value=k;$('flag').value=f;$('week').value=w
 filterCases();window.scrollTo(0,0)
}
function cases(){
 $('page').innerHTML=`<article><div class="tools"><input type="search" id="query" placeholder="Search seller, case ID or subject" aria-label="Search cases"><select id="issue" aria-label="Issue"><option value="">All issues</option>${topics.map(k=>'<option>'+k+'</option>').join('')}</select><select id="flag" aria-label="Flag"><option value="">All cases</option><option value="repeat">Repeat</option><option value="late">Over 24 h</option></select><select id="week" aria-label="Week"><option value="">All weeks</option>${Array.from({length:(84-start)/7},(_,i)=>'<option value="'+i+'">'+date(start+7*i)+'</option>').join('')}</select><button id="reset">Reset</button></div><div id="results"></div></article>`
 for(let id of ['query','issue','flag','week'])$(id).oninput=filterCases
 $('reset').onclick=cases;filterCases()
}
function filterCases(){
 let q=$('query').value.toLowerCase().trim(),k=$('issue').value,f=$('flag').value,w=$('week').value
 shown=base.filter(r=>(!k||k===r.topic)&&(!f||r[f])&&(w===''||Math.floor((r.day-start)/7)===Number(w))&&[r.id,r.seller,r.subject].join(' ').toLowerCase().includes(q))
 offset=0;table()
}
function table(){
 $('csv').disabled=!shown.length
 $('results').innerHTML=`<div class="scroll"><table><thead><tr>${['Case','Opened','Seller','Subject','Issue','Time','Prior contact'].map(x=>'<th>'+x+'</th>').join('')}</tr></thead><tbody>${shown.slice(offset,offset+10).map(r=>`<tr><td>${r.id}</td><td>${date(r.day)}</td><td>${r.seller}</td><td>${r.subject}</td><td>${r.topic}</td><td class="${r.late?'late':''}">${r.hours}h</td><td>${r.repeat?date(r.last_day):'—'}</td></tr>`).join('')}</tbody></table></div><p class="flex"><button id="prev" ${offset?'':'disabled'}>Previous</button>${shown.length?(offset+1)+'–'+Math.min(offset+10,shown.length)+' of '+shown.length:'No matches'}<button id="next" ${offset+10>=shown.length?'disabled':''}>Next</button></p>`
 $('prev').onclick=()=>{offset-=10;table()};$('next').onclick=()=>{offset+=10;table()}
}
function classifier(){
 $('page').innerHTML=`<div class="grid"><article><h2>Try a fictional seller message</h2><p class="muted">English only. Runs locally in this browser. Avoid real customer data.</p><textarea id="input" maxlength="800" aria-label="Seller message">My inventory is stranded and the warehouse has missing units.</textarea><div class="tools"><button class="primary" id="run">Classify issue</button><button id="sample">Another example</button></div></article><article id="answer" aria-live="polite"></article></div><div class="callout">Scores show relative model preference. A person should verify the category before routing a case.</div>`
 let i=0
 $('run').onclick=()=>{
 const {rank,review,hits}=classify($('input').value)
 $('answer').innerHTML=hits.length?`<small>${review?'HUMAN REVIEW':'SUGGESTED QUEUE'}</small><h2>${topics[rank[0].i]}</h2>${rank.slice(0,3).map(({i,p})=>`<p class="muted">${topics[i]} · ${pct(p)}<span class="track"><i style="width:${100*p}%"></i></span></p>`).join('')}<p class="muted">Recognised words · ${hits.join(', ')}</p>`:'<h2>Human review</h2><p>No recognised terms. Add more detail.</p>'
 }
 $('sample').onclick=()=>{$('input').value=DATA.tests[(i++ +12)%DATA.tests.length][0];$('run').click()}
 $('input').oninput=()=>{$('answer').textContent='Select Classify issue to refresh the scores.'}
 $('run').click()
}
function methods(){
 $('page').innerHTML=`<article><h2>What counts as a repeat?</h2><p>Python generates fictional closed tickets with a simulated listing spike. SQLite finds the previous opening for the same seller and category, including a two-week warm-up. A gap of 0–14 days counts as a repeat, even across reporting boundaries. This is a proxy for repeat contact, not proof of an unresolved case. The 24-hour target is illustrative.</p><h2>Classifier evaluation</h2><p>Multinomial Naive Bayes trained on 36 phrases with five introductory variations each. Accuracy ${pct(DATA.accuracy)} · macro F1 ${DATA.f1.toFixed(2)} on 18 held-out phrases. This small synthetic test cannot establish real-world accuracy. The dashboard uses generated labels. Scores below 70% or fewer than two recognised terms trigger review.</p><details><summary>Inspect all test predictions</summary><div class="scroll"><table><tr><th>Message</th><th>Expected</th><th>Predicted</th></tr>${DATA.tests.map(([s,a,b])=>`<tr><td>${s}</td><td>${topics[a]}</td><td class="${a!==b?'late':''}">${topics[b]}</td></tr>`).join('')}</table></div></details><p><strong>SQL used in the build</strong></p><pre id="sql"></pre></article>`
 $('sql').textContent=DATA.sql
}
if(typeof document!=='undefined'){
 document.querySelectorAll('nav button').forEach(b=>b.onclick=()=>render(b.dataset.tab))
 $('market').onchange=$('period').onchange=()=>render(tab)
 $('csv').onclick=()=>{
 const cols=Object.keys(shown[0]),s=[cols.join(','),...shown.map(r=>cols.map(k=>JSON.stringify(String(r[k]??''))).join(','))].join('\r\n')
 const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([s],{type:'text/csv'}));a.download='casepulse.csv';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000)
 }
 render(tab)
}
