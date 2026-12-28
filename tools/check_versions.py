#!/usr/bin/env python3
"""List GitHub Actions taught in the lessons that are behind their latest major version.
Needs git and network. Usage: python3 tools/check_versions.py   (exit code 1 when something is behind)"""
import collections, glob, re, subprocess, sys

used = collections.defaultdict(set)
for f in glob.glob('content/lessons/*.md') + glob.glob('.github/workflows/*.yml'):
    for repo, ref, note in re.findall(r'uses: *([\w.-]+/[\w.-]+)[\w./-]*@([\w.]+)(?: *# *v?([\d.]+))?', re.sub('.*bad example.*', '', open(f).read())):
        major = note or ref.lstrip('v')
        if re.match(r'\d+(\.|$)', major):
            used[repo].add(major)
behind = 0
for repo, versions in sorted(used.items()):
    out = subprocess.run(['git', 'ls-remote', '--tags', f'https://github.com/{repo}'], capture_output=True, text=True,
                         env={'GIT_TERMINAL_PROMPT': '0', **__import__('os').environ}).stdout
    tags = [tuple(map(int, t.split('.'))) for t in re.findall(r'refs/tags/v?(\d+(?:\.\d+)*)$', out, re.M)]
    if not tags:
        continue                                   # placeholder names such as org/repo
    new = max(tags)
    for v in sorted(versions):
        old = tuple(map(int, v.strip('.').split('.')))
        if old[0] < new[0] or (new[0] == 0 and old[:2] < new[:2]):
            behind += 1
            print(f'BEHIND {repo}: lessons use {v}, latest is {".".join(map(str, new))}')
print(f'{len(used)} actions checked, {behind} behind')
sys.exit(1 if behind else 0)
