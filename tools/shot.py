"""play.html をスマホ幅でスクリーンショット。使い方: python tools/shot.py stage demoTicks [bot] [w h] [out]"""
import subprocess, sys, os, tempfile, re
EDGE = next(c for c in ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe','C:/Program Files/Microsoft/Edge/Application/msedge.exe'] if os.path.exists(c))
root = os.path.dirname(os.path.dirname(os.path.abspath(__file__))).replace(chr(92),'/')
sid = sys.argv[1]; demo = sys.argv[2]; bot = sys.argv[3] if len(sys.argv)>3 else 'smart'
w = sys.argv[4] if len(sys.argv)>4 else '390'; h = sys.argv[5] if len(sys.argv)>5 else '1500'
out = sys.argv[6] if len(sys.argv)>6 else os.path.join(tempfile.gettempdir(), 'sousai_%s.png'%sid)
extra = sys.argv[7] if len(sys.argv)>7 else ''
url = 'file:///%s/play.html?stage=%s&seed=7&demo=%s&bot=%s%s'%(root,sid,demo,bot,extra)
prof = tempfile.mkdtemp()
common=[EDGE,'--headless=new','--disable-gpu','--no-sandbox','--user-data-dir='+prof,'--allow-file-access-from-files','--hide-scrollbars']
fr = os.path.join(tempfile.mkdtemp(), 'frame.html')
open(fr,'w',encoding='utf-8').write('<body style="margin:0;background:#333"><iframe src="%s" style="width:%spx;height:%spx;border:0;display:block"></iframe></body>'%(url,w,h))
r = subprocess.run(common+['--virtual-time-budget=3000','--window-size=520,%d'%(int(h)+10),'--screenshot='+out,'file:///'+fr.replace(chr(92),'/')],capture_output=True,timeout=120)
r2 = subprocess.run(common+['--virtual-time-budget=3000','--dump-dom',url],capture_output=True,timeout=120)
dom = r2.stdout.decode('utf-8','replace')
m = re.search(r'data-err="([^"]*)"', dom)
print('errors:', m.group(1) if m else 'none'); print('shot:', out)
