"""debug.html をヘッドレス Edge で実行して、bot の結果を表にする。使い方: python tools/run_debug.py [n] [stage]"""
import subprocess, sys, os, json, re, tempfile
EDGE = next(c for c in ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe'] if os.path.exists(c))
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace(chr(92),'/')
n = sys.argv[1] if len(sys.argv)>1 else '20'
only = ('&only='+sys.argv[2]) if len(sys.argv)>2 else ''
prof = tempfile.mkdtemp()
r = subprocess.run([EDGE,'--headless=new','--disable-gpu','--no-sandbox','--user-data-dir='+prof,'--allow-file-access-from-files','--virtual-time-budget=240000','--dump-dom','file:///%s/debug.html?n=%s%s'%(root,n,only)],capture_output=True,timeout=280)
html = r.stdout.decode('utf-8','replace')
m = re.search(r'<pre id="out">(.*?)</pre>', html, re.S)
txt = m.group(1) if m else ''
try:
    d = json.loads(txt.replace('&quot;','"').replace('&amp;','&'))
except Exception as e:
    print('PARSE FAIL', txt[:500]); sys.exit(1)
for sid, bots in d.items():
    print(sid)
    for b, v in bots.items():
        print('  %-8s win %-6s days %-4s res %-5s eco %-3s casc %-4s score %-3s %s' % (b, v['win'], v['days'], v['rs'], v['eco'], v['casc'], v['score'], v['why']))
