from pathlib import Path
import base64
s=Path('jogo/index.html').read_text()
for f in Path('jogo').glob('*.png'):s=s.replace("'"+f.name+"'","'data:image/png;base64,"+base64.b64encode(f.read_bytes()).decode()+"'")
Path('Cancao-do-Castelo.html').write_text(s)
