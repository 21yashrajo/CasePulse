"""Optional local generative baseline. Usage: python compare_llm.py MODEL_NAME"""
import json, sys, time, urllib.request, urllib.error
from pathlib import Path

def evaluate(model, generate):
    data=json.loads(Path('dist/data.js').read_text()[11:-1])
    names=data['topics']
    correct=0
    start=time.monotonic()
    for message,expected,_ in data['tests']:
        body={'model':model,'stream':False,'options':{'temperature':0},
              'prompt':'Choose one issue label from '+json.dumps(names)+' for this seller message. Return the label as JSON. Message: '+message,
              'format':{'type':'object','properties':{'label':{'type':'string','enum':names}},'required':['label']}}
        label=generate(body)
        correct+=label==names[expected]
        print(message,'| expected',names[expected],'| got',label)
    print(correct,'of',len(data['tests']),'correct in',round(time.monotonic()-start,2),'seconds')

def local(body):
    req=urllib.request.Request('http://127.0.0.1:11434/api/generate',data=json.dumps(body).encode(),headers={'Content-Type':'application/json'})
    with urllib.request.urlopen(req,timeout=120) as resp:
        return json.loads(json.load(resp)['response'])['label']

if __name__=='__main__':
    if len(sys.argv)!=2:
        sys.exit('Usage: python compare_llm.py MODEL_NAME')
    try:
        evaluate(sys.argv[1],local)
    except (OSError,ValueError,KeyError) as e:
        sys.exit(f'Check local Ollama, installed model and JSON support. {e}')
