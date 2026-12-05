import subprocess, sys, os, re, tempfile, html
EDGE = next(c for c in ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe'] if os.path.exists(c))
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace(chr(92),'/')
sid = sys.argv[1]; bot = sys.argv[2] if len(sys.argv)>2 else 'smart'; seed = sys.argv[3] if len(sys.argv)>3 else '7919'
prof = tempfile.mkdtemp()
r = subprocess.run([EDGE,'--headless=new','--disable-gpu','--no-sandbox','--user-data-dir='+prof,'--allow-file-access-from-files','--virtual-time-budget=60000','--dump-dom','file:///%s/debug.html?n=1&only=zz&trace=%s&bot=%s&seed=%s'%(root,sid,bot,seed)],capture_output=True,timeout=120)
m = re.search(r'<pre id="out">(.*?)</pre>', r.stdout.decode('utf-8','replace'), re.S)
print(html.unescape(m.group(1)) if m else 'no output')
