from playwright.sync_api import sync_playwright
import shutil,os
from pathlib import Path
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get('CHROME',shutil.which('chromium')),args=['--no-sandbox'])
 p=b.new_page(viewport={'width':1280,'height':720})
 p.context.set_offline(True)
 p.goto(Path('Cancao-do-Castelo.html').resolve().as_uri())
 p.click('#start');p.click('#skip');p.click('#flower0');assert p.evaluate('state.progress.a.length')==0
 p.evaluate("stage(1)")
 p.drag_and_drop('#piece0','#slot')
 assert p.evaluate('state.progress.a')==[0]
 p.evaluate("stage(2)");p.click('#leaf0');p.click('#leaf0');assert p.evaluate('state.progress.a')==[0]
 p.evaluate("stage(3)");p.wait_for_timeout(2700)
 p.click('#mush0');p.click('#mush2');p.click('#mush2');p.click('#mush1');assert p.evaluate('state.motifs[3]')==[2,1]
 p.wait_for_timeout(1000);p.screenshot(path='Bosque.png')
 p.evaluate('state.motifs[0]=[1,2];state.motifs[1]=[0,1,2];state.motifs[2]=[0,1,2];stage(4)')
 for i in range(4):p.click('#inst'+str(i))
 p.click('#bell');p.wait_for_selector('#again',timeout=32000)
 assert p.evaluate('state.done')==5
 print('OK')
