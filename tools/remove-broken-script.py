"""Remove the broken duplicate Achievements script from ./index.html, after a timestamped backup.

Safe to run again. Used once on the live page, which has edits that are not in this repository.
"""
import re
import shutil
import time

s = open('index.html', encoding='utf-8', newline='').read()
new, count = re.subn(
    r'\n+    <script>\s*document\.addEventListener\(.DOMContentLoaded.(?:(?!</script>).)*'
    r'highlight-pulse(?:(?!</script>).)*</script>\n',
    '\n', s, flags=re.S)
if count == 1:
    shutil.copy2('index.html', time.strftime('index.html.bak-%F-%H%M%S'))
    open('index.html', 'w', encoding='utf-8', newline='').write(new)
    print('fixed')
else:
    print('nothing changed')
