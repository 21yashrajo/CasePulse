"""Run from the project root with Python 3.11+."""
import csv, json, random, sqlite3
from datetime import date, timedelta
from pathlib import Path
from shutil import copyfile

# Keep the browser sources separate from the deployable build.
Path("dist").mkdir(exist_ok=True)
for asset in ("app.js", "index.html", "style.css"):
    copyfile(asset, Path("dist") / asset)
from sklearn.feature_extraction.text import CountVectorizer
from sklearn.naive_bayes import MultinomialNB
from sklearn.metrics import accuracy_score, f1_score, confusion_matrix

# Last two phrases per topic are reserved for a small challenge set.
phrases = {
'Listing issues': ['listing suppressed missing image','product page disappeared from search','inactive offer listing','title update rejected','catalog feed error','cannot publish product','suppressed listing after title edit','search shows no product page'],
'Inventory': ['stranded inventory warehouse','stock unavailable units','inventory count incorrect','units reserved in fulfillment center','missing warehouse stock','inventory adjustment needed','my units are stranded','warehouse count shows zero'],
'Payments': ['payout missing bank transfer','payment delayed','settlement balance wrong','disbursement on hold','unexpected fee charged','bank deposit failed','bank rejected payment','settlement is still on hold'],
'Shipping': ['shipment tracking missing','carrier pickup delayed','order delivery late','shipping label error','parcel lost in transit','inbound shipment not received','carrier lost my parcel','tracking shows delivery failed'],
'Account access': ['account suspended appeal','identity verification rejected','login failed','account deactivated','cannot sign in password reset','two factor authentication issue','cannot access account','appeal rejected after verification'],
'Returns': ['customer return missing','damaged item returned','refund amount wrong','return request disputed','buyer refund pending','reimbursement for broken item','customer requested refund','return label failed']}
topics=list(phrases)
prefix=['Please check','I need help with','Can you investigate','Following up on','Still seeing']
train=[(a+' '+x,i) for i,k in enumerate(topics) for x in phrases[k][:-2] for a in prefix]
test=[(x,i) for i,k in enumerate(topics) for x in phrases[k][-2:]]
test += [('stock available but listing missing',0),('shipment received but missing units',1),('refund fee charged twice',2),('customer return lost in transit',3),('verification page disappeared',4),('seller disputed payment for returned item',5)]
X,y=zip(*train)
T,z=zip(*test)
vec=CountVectorizer(token_pattern=r'[a-z0-9]{2,}',stop_words=['in','my','on','an','is','to','the','for','not','after','with','are'])
model=MultinomialNB(alpha=1).fit(vec.fit_transform(X),y)
pred=model.predict(vec.transform(T))
# Equal training counts give equal class priors.
out=dict(topics=topics,weights={w:model.feature_log_prob_[:,j].tolist() for j,w in enumerate(vec.get_feature_names_out())},
         accuracy=accuracy_score(z,pred),f1=f1_score(z,pred,average='macro'),matrix=confusion_matrix(z,pred).tolist(),
         tests=[[x,i,int(p)] for (x,i),p in zip(test,pred)])
rng=random.Random(42)
db=sqlite3.connect(':memory:')
db.execute('CREATE TABLE tickets(id INTEGER PRIMARY KEY, day INTEGER, seller TEXT, market TEXT, topic TEXT, hours INTEGER, subject TEXT)')
rows=[]
for d in range(-14,84):
    for _ in range(rng.randint(12,26)+(16 if 50<=d<=56 else 0)):
        if rows and rng.random()<.18:
            _,_,seller,m,k,_,_=rng.choice(rows[-150:])
        else:
            s=rng.randrange(1200)
            seller=f'S{s:04}'
            m=['US','US','US','UK','IN'][s%5]
            k=rng.choices(topics,[55 if 50<=d<=56 else 28,24,17,13,10,8])[0]
        hours=max(1,round(rng.gammavariate(2,[8,12,7,6,14,8][topics.index(k)])))
        rows.append((10001+len(rows),d,seller,m,k,hours,rng.choice(prefix)+' '+rng.choice(phrases[k])))
db.executemany('INSERT INTO tickets VALUES(?,?,?,?,?,?,?)',rows)
sql=Path('analysis.sql').read_text()
view,report=sql.split(';',1)
db.execute(view)
out['sql']=sql
out['report']=db.execute(report).fetchall()
def export(name,query):
    q=db.execute(query)
    records=[dict(zip([c[0] for c in q.description],row)) for row in q]
    for row in records:
        row['date']=str(date(2026,9,7)+timedelta(days=row['day']))
    with open(name,'w',newline='') as f:
        w=csv.DictWriter(f,fieldnames=records[0])
        w.writeheader()
        w.writerows(records)
    return records
export('raw.csv','SELECT * FROM tickets ORDER BY id')
out['rows']=export('scored.csv','SELECT * FROM scored ORDER BY id DESC')
Path('dist/data.js').write_text('const DATA='+json.dumps(out,separators=(',',':'))+';')
print(len(out['rows']),out['report'],out['accuracy'],out['f1'])
