import json
import subprocess
import sys
from pathlib import Path

root = Path(__file__).resolve().parents[1]
app = 'idrive7_dpf_app'
subprocess.run([sys.executable, 'kit/tools/build.py', '--no-sdk', app], cwd=root, check=True)
kit = root / 'dist' / app / 'source/javascript/kit'
spec = json.loads((kit / 'app-spec.json').read_text(encoding='utf-8'))
selector = spec['settings'][0]
assert selector['key'] == 'language' and selector['default'] == 'en'
expected = [['en', 'English']]
for file in sorted((root / 'translations/languages').glob('*.json')):
    catalog = json.loads(file.read_text(encoding='utf-8'))
    expected.append([file.stem, catalog['name']])
assert selector['options'] == expected
subprocess.run(['node', '-e', '''
const assert = require('assert'), i = require('./i18n');
assert.equal(i.t('Regeneration running'), 'Regeneration running');
i.setLanguage('CN');
assert.equal(i.t('Regeneration running'), '正在再生');
i.setLanguage('it');
assert.equal(i.t('Settings'), 'Impostazioni');
assert.equal(i.t('Regeneration requested'), 'Rigenerazione richiesta');
assert.equal(i.t('Regeneration running'), 'Rigenerazione in corso');
i.setLanguage('en');
assert.equal(i.t('Regeneration running'), 'Regeneration running');
'''], cwd=kit, check=True)
