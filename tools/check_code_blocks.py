"""Check every code block in the lessons for mistakes a learner would hit when copy-pasting.

Checks: bash syntax (blocks with <placeholders> are skipped), Python compiles, JSON and YAML parse,
Dockerfile instructions with trailing '# comments' (Docker does not allow them), and shell lines
where a backslash is followed by a comment (breaks the line continuation).
Run from the repo root:  python3 tools/check_code_blocks.py     Exit code 1 if anything fails.
"""
import re, glob, os, sys, json, subprocess, tempfile
try:
    import yaml
except ImportError:
    yaml = None
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
FENCE = re.compile(r'^([ \t]*)```(\w*)[^\n]*\n([\s\S]*?)^\1```', re.M)
DOCKER_INS = re.compile(r'^\s*(FROM|COPY|ADD|ENV|EXPOSE|USER|WORKDIR|ARG|LABEL|HEALTHCHECK|VOLUME|ENTRYPOINT|CMD)\b.*\S\s{2,}#\s')
bad = []; n = 0
for f in sorted(glob.glob(os.path.join(ROOT, 'content/lessons/*.md'))):
    name = os.path.basename(f)
    for i, m in enumerate(FENCE.finditer(open(f).read()), 1):
        lang, body = m[2].lower(), m[3]
        if m[1]:
            body = '\n'.join(l[len(m[1]):] if l.startswith(m[1]) else l for l in body.split('\n'))
        n += 1; where = f'{name} block {i} ({lang or "plain"})'
        if lang in ('bash', 'sh', 'shell'):
            if re.search(r'\\[ \t]+#', body):
                bad.append(f'{where}: a backslash followed by a comment breaks the line continuation')
            if not re.search(r'<[a-z][\w -]*>', body):
                r = subprocess.run(['bash', '-n'], input=body, text=True, capture_output=True)
                if r.returncode:
                    bad.append(f'{where}: {r.stderr.strip().splitlines()[-1][:120]}')
        elif lang in ('python', 'py'):
            try: compile(body, where, 'exec')
            except SyntaxError as e: bad.append(f'{where}: {e}')
        elif lang == 'json':
            try: json.loads(body)
            except ValueError as e: bad.append(f'{where}: {e}')
        elif lang in ('yaml', 'yml') and yaml:
            try: list(yaml.safe_load_all(body))
            except yaml.YAMLError as e:
                if '# ' + 'roles/' not in body and not re.search(r'^# \S+\.(ya?ml|j2)', body, re.M):  # multi-file snippets are allowed
                    bad.append(f'{where}: {str(e).splitlines()[0][:100]}')
        elif lang == 'dockerfile':
            for l in body.split('\n'):
                if DOCKER_INS.match(l):
                    bad.append(f'{where}: Dockerfile instruction with a trailing comment: {l.strip()[:60]}')
print(f'checked {n} code blocks, {len(bad)} problem(s)')
for b in bad: print(' -', b)
sys.exit(1 if bad else 0)
