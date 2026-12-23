"""Preserve original titles and respectful public UI wording in every locale."""
from pathlib import Path
from html.parser import HTMLParser
from urllib.parse import urlparse
import re, xml.etree.ElementTree as ET

class UI(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True); self.skip=0; self.copy=[]
    def handle_starttag(self,tag,attrs):
        if tag in ('script','style'): self.skip+=1
        if not self.skip:
            self.copy.extend(v for k,v in attrs if k in ('aria-label','placeholder','title') and v)
    def handle_endtag(self,tag):
        if tag in ('script','style') and self.skip: self.skip-=1
    def handle_data(self,data):
        if not self.skip and data.strip(): self.copy.append(' '.join(data.split()))
HU=re.compile(r'\b(?:te|téged|neked|rólad|veled|magad|magadra|magadról|számodra|rajtad|nálad|rád|tőled|helyetted|szeretnél|szeretnéd|tudod|válaszd|nézd|kérj|kattints|küldd|gondold|tudd|írj|írd|add meg|ismerd|találd|ráderőltetünk|ismersz|látod|kezdj|döntsd|mondj|mondd|foglalj|lépj|írd le|válassz|használd|töltsd|keresd|megerősíted|elmúltál|fotóztok|dolgoztok|vállaltok|segítetek|tudtok)\b',re.I)
DE=re.compile(r'\b(?:du|dich|dir|dein(?:e|en|em|er|es)?|machst|möchtest|willst|kannst|findest|brauchst|siehst)\b',re.I)
count=0;errors=[]
for entry in ET.parse('sitemap.xml').getroot():
    loc=entry.find('{*}loc')
    if loc is None: continue
    route=urlparse(loc.text).path
    if route=='/references/portfolio.pdf':
        assert Path(route.lstrip('/')).is_file(), 'Public portfolio PDF missing'
        continue # Linked document, not a localised website UI page.
    file=Path(route.strip('/'))/'index.html'
    if not file.exists(): errors.append('Missing: '+route);continue
    count+=1
    ui=UI();ui.feed(file.read_text())
    rule=HU if route.startswith('/hu/') else DE if route.startswith('/de-at/') else None
    if rule:
        for copy in ui.copy:
            # Authentic historical title and French bank street name are not informal address.
            if route=='/hu/rendezvenyreferenciak/': copy=copy.replace('Te is lehetsz…','')
            if route=='/de-at/impressum/': copy=copy.replace('Rue du Trône','')
            if rule.search(copy): errors.append(f'{route}: {copy[:200]}')
assert count==63, f'Expected 63 canonical pages; got {count}'
# UI wording embedded in the dormant/restricted gallery dialog must also be formal.
js=Path('assets/js/main.js').read_text()
assert 'A megnyitással megerősíti, hogy betöltötte a 18. életévét.' in js
assert 'Mit dem Öffnen bestätigen Sie, dass Sie mindestens 18 Jahre alt sind.' in js
assert 'megerősíted, hogy elmúltál' not in js and 'bestätigst du' not in js
assert not errors, '\n'.join(errors)
print(f'Formal-address gate PASS: {count} canonical HTML pages, visible controls and accessible labels; formal localized runtime dialogue, original exhibition title retained.')
