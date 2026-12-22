"""Add this demo's card to the top of Projects in ./index.html. Does nothing if it is already there."""
import pathlib
page = pathlib.Path('index.html')
s = page.read_text(encoding='utf-8')
if '/immersive-class-demo/' in s:
    print('card already there')
else:
    card = pathlib.Path('immersive-class-demo/project-card.html').read_text(encoding='utf-8')
    mark = '<div class="projects-grid">'
    i = s.index(mark) + len(mark)
    page.write_text(s[:i] + '\n' + card.rstrip('\n') + s[i:], encoding='utf-8')
    print('card added')
