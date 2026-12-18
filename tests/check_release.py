"""Validate public TGZ layout and absence of bundled OAP SDK."""
import json, sys, tarfile
from pathlib import Path, PurePosixPath
p = Path(sys.argv[1])
with tarfile.open(p, 'r:gz') as t:
    members = t.getmembers()
    names = {m.name for m in members}
    for m in members:
        parts = PurePosixPath(m.name).parts
        assert parts[0] == 'package' and '..' not in parts, m.name
        assert m.isfile() or m.isdir(), m.name
        assert 'oap-sdk' not in parts and 'oap-sdk.zip' not in parts, m.name
    for name in ('package.json', 'javascript/app.js', 'javascript/cluster-install.js', 'javascript/kit/mgu.js', 'rhmiData/application.json'):
        assert 'package/' + name in names, name
    pkg = json.load(t.extractfile('package/package.json'))
    assert pkg['mguHmi'] == ['ID7', 'ID8']
    assert pkg['mguNeeds'] == ['renderer'] and pkg['mguRequires']['mgu-render']
    assert 'package/javascript/driving-request.js' in names
    for hmi in pkg['mguHmi']:
        assert f'package/rhmiData/uiDescriptions/{hmi}/application.xml' in names
    listing = json.loads(Path('mgu-store.json').read_text(encoding='utf-8'))['apps'][pkg['name']]
    spec = json.loads(Path('apps', pkg['name'], 'app.json').read_text(encoding='utf-8'))
    assert pkg['version'] == spec['version']
    prefix = 'package/rhmiDataStartWidget/'
    widget = json.load(t.extractfile(prefix + 'application.json'))['application']
    assert widget['type'] == 'StartWidget'
    assert prefix + 'uiDescriptions/ID7/application.xml' in names
    assert b'LT_Table_OnlineApps_DriveRecorderWidget' in t.extractfile(prefix + 'uiDescriptions/ID7/uiDescription.json').read()
    assert 'package/javascript/home-widget.js' in names
    assert listing['title'] == spec['title']
    icon = Path('apps', pkg['name'], 'icon.png').read_bytes()
    assert t.extractfile(f"package/rhmiData/variantGroups/Common/images/{pkg['name']}_icon.png").read() == icon
    assert listing['description'] == pkg['description']
    atlas = json.load(t.extractfile('package/javascript/kit/fonts/cjk.json'))['sizes'][0]['glyphs']
    cn = json.loads(Path('translations/languages/CN.json').read_text(encoding='utf-8'))
    missing = {c for text in cn['strings'].values() for c in text if ord(c) > 255 and str(ord(c)) not in atlas}
    assert not missing, missing
    assert p.name == f"{pkg['name']}@{pkg['version']}.tgz"
    assert b"require('oap-sdk')" in t.extractfile('package/javascript/kit/mgu.js').read()
print('Public TGZ structure and SDK exclusion: OK')
