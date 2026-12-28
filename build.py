import glob,os
B=os.path.dirname(os.path.abspath(__file__))
js='\n'.join(open(f,encoding='utf8').read() for f in sorted(glob.glob(B+'/src/*.js')))
css=open(B+'/src/style.css',encoding='utf8').read()
V=B+'/vendor/'
peer=open(V+'peerjs.min.js',encoding='utf8').read();qr=open(V+'qrcode.js',encoding='utf8').read()
html=f'''<!DOCTYPE html>
<html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-title" content="Peldaño"><link rel="apple-touch-icon" href="icon.png"><link rel="icon" href="icon.png"><title>Peldaño, práctica de PLC</title>
<meta name="claude:search" content="Peldaño is an original PLC practice workbench with a virtual CPU. A person creates a project, adds a controller, writes ladder, function block or SCL programs, compiles, downloads to a simulated CPU and monitors it online with switches, lamps and HMI screens. It looks like a desktop engineering tool with a project tree, editors and an inspector. Also described as a ladder logic simulator.">
<style>
{css}</style></head><body><div id="app"></div>
<script>{peer}</script>
<script>{qr}</script>
<script>
{js}
</script></body></html>'''
open(B+'/index.html','w',encoding='utf8').write(html);print(len(html))
