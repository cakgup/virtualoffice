import sqlite3, json, threading, uuid, re
from pathlib import Path
from datetime import datetime, timezone
class Store:
    OFFICE_CAPACITY = 4

    def __init__(self,path):
        self.lock=threading.RLock(); self.db=sqlite3.connect(path,check_same_thread=False)
        self.db.execute('CREATE TABLE IF NOT EXISTS state (id INTEGER PRIMARY KEY, data TEXT NOT NULL)')
        if not self.db.execute('SELECT 1 FROM state').fetchone():
            self.write(dict(agents=json.loads(Path(__file__).with_name('seed.json').read_text()),tasks=[],logs=[]))
        with self.lock:
            s=self.read()
            for t in s['tasks']:
                if t['status']=='running' and t['mode']!='simulation': t.update(status='failed',output='Server restarted during execution; inspect runtime before retry.')
            self.write(s)
    def read(self):
        with self.lock: return json.loads(self.db.execute('SELECT data FROM state WHERE id=1').fetchone()[0])
    def write(self,s):
        with self.lock, self.db: self.db.execute('INSERT OR REPLACE INTO state VALUES(1,?)',(json.dumps(s),))
    def change(self,fn):
        with self.lock:
            s=self.read(); result=fn(s); self.write(s); return result
    @staticmethod
    def log(s,msg):
        s['logs'].insert(0,dict(msg=msg,time=datetime.now(timezone.utc).isoformat())); s['logs']=s['logs'][:200]
    def agent(self,data):
        def apply(s):
            a=dict(id=data.get('id') or uuid.uuid4().hex,name=str(data['name']).strip()[:80],role=str(data['role']).strip()[:120],skills=[str(x)[:100] for x in data['skills']][:30],runtime='opencode',model=str(data.get('model',''))[:150],color='#527bb6')
            if not a['name'] or not a['role']: raise ValueError('Nama dan jabatan wajib')
            old=next((x for x in s['agents'] if x['id']==a['id']),None)
            if data.get('id') and not old: raise ValueError('Agent tidak ditemukan')
            if old and old not in s['agents'][:self.OFFICE_CAPACITY]: raise ValueError('Pegawai ini diarsipkan')
            if not old and len(s['agents']) >= self.OFFICE_CAPACITY: raise ValueError('Kantor sudah berisi empat pegawai')
            if a['model'] and not re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.:#/-]+',a['model']): raise ValueError('Model harus provider/model')
            a['appearance']=data.get('appearance',old.get('appearance','standard') if old else 'standard')
            a['uniform']=data.get('uniform',old.get('uniform','navy') if old else 'navy')
            if a['appearance'] not in ('standard','glasses','hijab') or a['uniform'] not in ('navy','royal'): raise ValueError('Penampilan tidak valid')
            if old: a['color']=old['color']; s['agents'][s['agents'].index(old)]=a
            else: s['agents'].append(a)
            self.log(s,'Profil: '+a['name']); return a
        return self.change(apply)
    def task(self,data):
        def apply(s):
            if not any(a['id']==data['agent'] for a in s['agents'][:self.OFFICE_CAPACITY]): raise ValueError('Pilih pegawai aktif')
            title=str(data['title']).strip()[:160]; prompt=str(data.get('prompt','')).strip()[:12000]
            if not title: raise ValueError('Judul wajib')
            t=dict(id=uuid.uuid4().hex,title=title,prompt=prompt,agent=data['agent'],status='queued',mode='',output=''); s['tasks'].append(t); self.log(s,'Tugas: '+title); return t
        return self.change(apply)
    def transition(self,id,action,mode='simulation'):
        def apply(s):
            t=next((t for t in s['tasks'] if t['id']==id),None)
            if not t: raise ValueError('Tugas tidak ditemukan')
            if t.get('archived'): raise ValueError('Pulihkan tugas dari arsip terlebih dahulu')
            allowed={'start':('queued','running'),'restart':('failed','running'),'review':('running','review'),'approve':('review','done'),'reject':('review','queued'),'retry':('failed','queued')}
            before,after=allowed[action]
            if t['status']!=before: raise ValueError('Transisi tidak valid')
            if action=='review' and t['mode']!='simulation': raise ValueError('Runtime belum selesai')
            if after=='running':
                if not any(a['id']==t['agent'] for a in s['agents'][:self.OFFICE_CAPACITY]): raise ValueError('Pegawai ini diarsipkan')
                if any(x['status']=='running' and x['agent']==t['agent'] for x in s['tasks']): raise ValueError('Agent sedang bekerja')
                t.update(mode=mode,output='')
            t['status']=after; self.log(s,t['title']+' → '+after+' ('+t['mode']+')'); return dict(t)
        return self.change(apply)
    def archive_tasks(self):
        def apply(s):
            tasks = [task for task in s['tasks'] if not task.get('archived')]
            eligible = [task for task in tasks if task['status'] in ('queued', 'failed', 'done')]
            for task in eligible:
                task['archived'] = True
            return {'archived': len(eligible), 'remaining': len(tasks) - len(eligible)}
        return self.change(apply)

    def restore_tasks(self):
        def apply(s):
            tasks = [task for task in s['tasks'] if task.get('archived')]
            for task in tasks:
                del task['archived']
            return {'restored': len(tasks)}
        return self.change(apply)

    def clear_activity(self):
        def apply(s):
            count = len(s['logs'])
            s['logs'] = []
            return {'cleared': count}
        return self.change(apply)

    def progress(self,id,output):
        def apply(s):
            t=next(x for x in s['tasks'] if x['id']==id)
            if t['status']=='running' and t['mode']=='ollama': t['output']=output[-50000:]
        self.change(apply)
    def finish(self,id,ok,output):
        def apply(s):
            t=next(x for x in s['tasks'] if x['id']==id)
            if t['status']=='running': t.update(status='review' if ok else 'failed',output=output[-50000:]); self.log(s,t['title']+' → '+t['status'])
        self.change(apply)
