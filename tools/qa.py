import subprocess,sys,re,pathlib
chrome=r'C:\Program Files\Google\Chrome\Application\chrome.exe'
root=pathlib.Path(r'C:\Users\Patrick\Desktop\Files for Claude\hs-calculus-honors-s2-sparkle')
pages=sys.argv[1:]
for p in pages:
    for wd in (1200,500):
        f=(root/(p+'.html')).as_uri()
        r=subprocess.run([chrome,'--headless=new','--disable-gpu','--enable-logging=stderr','--v=0',f'--window-size={wd},900','--virtual-time-budget=15000','--dump-dom',f],capture_output=True,text=True,encoding='utf8',errors='ignore')
        dom=r.stdout
        errs=[l for l in r.stderr.splitlines() if 'CONSOLE' in l and ('ERROR' in l.upper() or 'Uncaught' in l)]
        mj=len(re.findall(r'<mjx-merror|data-mjx-error|MathJax_Error',dom))
        mjx=len(re.findall(r'<mjx-container',dom))
        print(p,wd,'dom',len(dom),'mjx',mjx,'mathjax-errors',mj,'console-errors',len(errs), errs[:2])
