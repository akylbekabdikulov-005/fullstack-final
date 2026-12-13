"""Publish a game build: create the GitHub Release <tag> and upload its files. The site follows the newest
release whose tag starts with game.json "release.tagPrefix" by itself (no site rebuild).
Auth: the saved git login of <github-login> (git credential fill); the token is never printed.
usage: python scripts/publish_release.py OWNER/REPO <github-login> v0.2.0 "MY GAME 0.2.0" notes.md dist/*
File names must end with the "asset" suffixes in game.json, e.g. -Windows-Setup.exe, -Windows-x64.zip, -macOS-AppleSilicon.zip."""
import json, os, subprocess, sys, urllib.request, urllib.error, urllib.parse

repo, login, tag, title, notes_path = sys.argv[1:6]
files = sys.argv[6:]
cred = subprocess.run(['git', 'credential', 'fill'], input=f'protocol=https\nhost=github.com\nusername={login}\n\n',
                      capture_output=True, text=True, check=True).stdout
token = dict(l.split('=', 1) for l in cred.splitlines() if '=' in l).get('password', '')
if not token: sys.exit('no credential for ' + login)
H = {'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json', 'User-Agent': 'release-script'}

def call(method, url, body=None, ctype='application/json'):
    data = json.dumps(body).encode() if isinstance(body, dict) else body
    req = urllib.request.Request(url, data=data, method=method, headers={**H, **({'Content-Type': ctype} if data else {})})
    try:
        with urllib.request.urlopen(req, timeout=600) as r: return r.status, json.loads(r.read() or b'{}')
    except urllib.error.HTTPError as e: return e.code, json.loads(e.read() or b'{}')

st, rel = call('GET', f'https://api.github.com/repos/{repo}/releases/tags/{tag}')
if st == 404:
    st, rel = call('POST', f'https://api.github.com/repos/{repo}/releases',
                   {'tag_name': tag, 'name': title, 'body': open(notes_path, encoding='utf-8').read(), 'draft': False, 'prerelease': False})
print('release', tag, 'HTTP', st)
if st >= 300: sys.exit(1)
have = {a['name'] for a in rel.get('assets', [])}
for f in files:
    name = os.path.basename(f)
    if name in have: print('exists', name); continue
    st, a = call('POST', f'https://uploads.github.com/repos/{repo}/releases/{rel["id"]}/assets?name={urllib.parse.quote(name)}',
                 open(f, 'rb').read(), 'application/octet-stream')
    print(name, 'HTTP', st, a.get('size', ''))
