from playwright.sync_api import sync_playwright
from pathlib import Path
import shutil,os
with sync_playwright() as w:
 b=w.chromium.launch(executable_path=os.environ.get("CHROME",shutil.which("chromium")),args=['--no-sandbox'])
 for width,height,l in [(844,390,1),(390,844,0),(1366,768,2),(1024,768,1)]:
  p=b.new_page(viewport={'width':width,'height':height},has_touch=True)
  p.set_default_timeout(9000)
  p.on('pageerror',lambda e:print(e,flush=True))
  p.goto(Path('Cancao-do-Castelo.html').resolve().as_uri())
  def shot(n):
   if width in [844,390]:p.screenshot(path=f'/tmp/{width}-{n}.jpg')
  def tap(id):p.locator('#'+id).tap()
  shot('title')
  if l!=1:
   tap('menu')
   for _ in range((l-1)%3):tap('level')
   tap('sound');tap('back')
  tap('start');tap('skip');shot('garden')
  for i in [[1],[1,2],[1,0,2]][l]:tap('flower'+str(i))
  tap('next');shot('map');tap('place1');shot('bridge')
  if l==1:tap('piece0');p.reload();tap('start')
  for i in [[0],[1,2],[0,2,0,2]][l]:tap('piece'+str(i))
  tap('next');tap('place2');shot('pond')
  for i in range([2,3,5][l]):tap('leaf'+str(i))
  assert p.evaluate("getComputedStyle(document.querySelector('.sprite')).backgroundImage!=='none'");tap("next");tap("place3");shot('echo')
  p.locator('#mush0').wait_for()
  for seq in [[[1]],[[0,2]],[[1,2,0],[2,0,1,2]]][l]:
   p.wait_for_timeout(850+850*len(seq))
   for i in seq:tap('mush'+str(i))
  tap("mush1");tap("mush0");assert p.evaluate("state.motifs[3]")==[1,0];tap("next");tap("place4");shot('castle')
  for i in range(4):tap('inst'+str(i))
  tap('bell');p.wait_for_timeout(500);tap('end');tap('next')
  print(width,p.evaluate('state'),flush=True);p.close()
