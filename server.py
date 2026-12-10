from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from pathlib import Path
import json, threading, os, secrets
from agentworks.store import Store
from agentworks import ollama, runtime, skills
ROOT=Path(__file__).resolve().parent
DATA=ROOT/'data'; DATA.mkdir(exist_ok=True)
catalog, inaccessible_skill_roots = skills.load_catalog(ROOT, DATA/'skill-roots.json')
try:
    ollama_model = json.loads((DATA/'runtime.json').read_text(encoding='utf-8-sig'))['ollamaModel']
except FileNotFoundError:
    ollama_model = ''
if not isinstance(ollama_model, str) or ollama_model.endswith((':cloud', '-cloud')):
    raise ValueError('Pilih model Ollama lokal di data/runtime.json')
store=Store(DATA/'office.sqlite3'); TOKEN=secrets.token_hex(32)
class Handler(BaseHTTPRequestHandler):
    def send(self,status,data,mime='application/json'):
        body=json.dumps(data).encode() if mime=='application/json' else data
        self.send_response(status); self.send_header('Content-Type',mime); self.send_header('Content-Length',str(len(body))); self.send_header('Cache-Control','no-store'); self.send_header('X-Content-Type-Options','nosniff'); self.end_headers(); self.wfile.write(body)
    def trusted(self): return self.headers.get('Host') in ('127.0.0.1:8765','localhost:8765')
    def do_GET(self):
        if not self.trusted(): return self.send(403,{'error':'Invalid host'})
        if self.path=='/api/state':
            state = store.read()
            hidden = state['agents'][store.OFFICE_CAPACITY:]
            state['agents'] = state['agents'][:store.OFFICE_CAPACITY]
            mode = 'ollama' if ollama_model else 'opencode' if runtime.available() else ''
            return self.send(200, dict(
                **state, realAvailable=bool(mode), realMode=mode, ollamaModel=ollama_model, token=TOKEN,
                archivedAgentNames={a['id']: a['name'] for a in hidden},
                skillCatalog=sorted(catalog), inaccessibleSkillRoots=inaccessible_skill_roots,
            ))
        files={'/theme.js':('theme.js','text/javascript'),'/assets/kemenkeu.png':('assets/kemenkeu.png','image/png'),'/':('index.html','text/html; charset=utf-8'),'/navigation.js':('navigation.js','text/javascript'),'/office.js':('office.js','text/javascript'),'/app.js':('app.js','text/javascript'),'/style.css':('style.css','text/css')}
        files.update({'/layout.js':('layout.js','text/javascript'),'/editor.js':('editor.js','text/javascript'),'/isometric.js':('isometric.js','text/javascript'),'/sprites.js':('sprites.js','text/javascript')})
        for appearance in ('standard','glasses','hijab'):
            for uniform in ('navy','royal'):
                name=f'assets/sprite-{appearance}-{uniform}.png'; files['/'+name]=(name,'image/png')
        if self.path in files:
            name,mime=files[self.path]; path=ROOT/'web'/name
            if path.is_file(): return self.send(200,path.read_bytes(),mime)
        self.send(404,{'error':'Not found'})
    def do_POST(self):
        if not self.trusted() or self.headers.get('X-Office-Token')!=TOKEN or self.headers.get('Origin') not in (None,'http://127.0.0.1:8765','http://localhost:8765'): return self.send(403,{'error':'Forbidden'})
        try:
            n=int(self.headers.get('Content-Length','0'))
            if not 0<n<=100000: raise ValueError('Invalid request size')
            d=json.loads(self.rfile.read(n))
            if self.path=='/api/agents': r=store.agent(d)
            elif self.path=='/api/tasks': r=store.task(d)
            elif self.path=='/api/housekeeping':
                actions = {
                    'archive-tasks': store.archive_tasks,
                    'restore-tasks': store.restore_tasks,
                    'clear-activity': store.clear_activity,
                }
                r = actions[d['action']]()
            elif self.path=='/api/action':
                mode=d.get('mode','simulation')
                if mode not in ('simulation','opencode','ollama'): raise ValueError('Invalid mode')
                action = d['action']
                starts = action in ('start','restart')
                if starts and mode=='opencode' and not runtime.available(): raise ValueError('OpenCode unavailable or disabled')
                if starts and mode=='ollama' and not ollama_model: raise ValueError('Ollama belum dikonfigurasi')
                r=store.transition(d['id'],action,mode)
                if starts and mode=='opencode': threading.Thread(target=runtime.run,args=(store,r,catalog),daemon=True).start()
                if starts and mode=='ollama': threading.Thread(target=ollama.run,args=(store,r,catalog,ollama_model),daemon=True).start()
            else: return self.send(404,{'error':'Not found'})
            self.send(200,r)
        except (ValueError,KeyError,TypeError,AttributeError) as exc: self.send(400,{'error':str(exc)})
if __name__=='__main__':
    print('AgentWorks: http://127.0.0.1:8765',flush=True); ThreadingHTTPServer(('127.0.0.1',8765),Handler).serve_forever()
