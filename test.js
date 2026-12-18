const fs=require('node:fs'),assert=require('node:assert/strict')
const code=['dist/data.js','dist/app.js'].map(f=>fs.readFileSync(f,'utf8')).join('\n')
const {DATA,classify}=new Function(code+'\nreturn {DATA,classify}')()
for(const [text,,expected] of DATA.tests)assert.equal(classify(text).rank[0].i,expected)
assert(classify('xyz unfamiliar').review)
assert(classify('stock').review)
const raw=fs.readFileSync('raw.csv','utf8').trim().split(/\r?\n/).slice(1)
const prior=new Map(),byId=new Map(DATA.rows.map(r=>[r.id,r]))
for(const line of raw){
 const [id,d,s,m,k,h]=line.split(','),key=s+k
 if(+d>=0){
 const r=byId.get(+id)
 assert.equal(r.last_day,prior.get(key)??null)
 assert.equal(r.repeat,Number(+d-prior.get(key)<=14))
 assert.equal(r.late,Number(+h>24))
 }
 prior.set(key,+d)
}
for(const [t,n,r,,b] of DATA.report){
 const a=DATA.rows.filter(x=>x.topic===t)
 assert.equal(a.length,n)
 assert.equal(a.filter(x=>x.repeat).length,r)
 assert.equal(a.filter(x=>x.late).length,b)
}
console.log('SQL flags, counts, model parity and review tests passed')
