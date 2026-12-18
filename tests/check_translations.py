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
template = json.loads((root / 'translations/template.json').read_text(encoding='utf-8'))['strings']
guide = (root / 'translations/PHRASE_GUIDE.md').read_text(encoding='utf-8')
assert all(f'| `{key}` |' in guide for key in template)
for lang in ('it', 'CN'):
    strings = json.loads((root / f'translations/languages/{lang}.json').read_text(encoding='utf-8'))['strings']
    missing = [key for key in template if not strings.get(key, '').strip()]
    assert not missing, (lang, missing)
print(f'{len(template)} phrases covered in Italian, Simplified Chinese and the phrase guide')
expected = [['en', 'English']]
for file in sorted((root / 'translations/languages').glob('*.json')):
    catalog = json.loads(file.read_text(encoding='utf-8'))
    expected.append([file.stem, catalog['name']])
assert selector['options'] == expected
subprocess.run(['node', '-e', '''
const assert = require('assert'), i = require('./i18n');
assert.equal(i.t('Regeneration running'), 'Regeneration running');
for (const language of ['it','CN']) {
    i.setLanguage(language);
    const path = require('path'), base = path.resolve('../../../../../translations');
    const template = require(path.join(base,'template.json')).strings;
    const catalog = require(path.join(base,'languages',language+'.json')).strings;
    for (const key of Object.keys(template)) assert.strictEqual(i.t(key),catalog[key],language+' '+key);
    for (const key of ['Close','Install Cluster Render','Confirm installation','Cancel','Restart required','Installation failed','Service unavailable','Not installed','Check again','Checking availability','Ready','Installing','Check MGU Store']) {
        assert.notStrictEqual(i.t(key), key);
    }
}
i.setLanguage('CN');
assert.equal(i.t('Regeneration running'), '正在再生');
i.setLanguage('it');
assert.equal(i.t('Settings'), 'Impostazioni');
assert.equal(i.t('Regeneration requested'), 'Rigenerazione richiesta');
assert.equal(i.t('Regeneration running'), 'Rigenerazione in corso');
i.setLanguage('en');
assert.equal(i.t('Regeneration running'), 'Regeneration running');
'''], cwd=kit, check=True)
