#!/usr/bin/env python3
"""Run every python block of a lesson and report pass, fail or skip (missing library, needs network/keys, needs command-line arguments, an input file, a running service or an environment variable).
Usage: python3 tools/run_examples.py content/lessons/50-ai-math.md"""
import re, subprocess, sys, tempfile, os
t = open(sys.argv[1]).read()
blocks = re.findall(r'^### (.+?)\n(?:(?!^### ).)*?```python\n(.*?)```', t, re.S | re.M)
bad = 0
for i, (h, code) in enumerate(re.findall(r'```python\n(.*?)```', t, re.S) and [(f'block {n}', c) for n, c in enumerate(re.findall(r'```python\n(.*?)```', t, re.S), 1)]):
    with tempfile.TemporaryDirectory() as d:
        r = subprocess.run([sys.executable, '-c', code], capture_output=True, text=True, timeout=180, cwd=d, env={**os.environ, 'MPLBACKEND': 'Agg'})
    err = r.stderr.strip().splitlines()[-1] if r.stderr.strip() else ''
    if r.returncode == 0:
        print(f'PASS {h}: {r.stdout.strip().splitlines()[-1][:90] if r.stdout.strip() else ""}')
    elif 'ModuleNotFoundError' in err or 'KeyError' in err and 'API' in err or 'EOF when reading' in err or ('IndexError' in err and 'sys.argv' in code) or ('must be set' in err and 'RuntimeError' in err) or 'FileNotFoundError' in err or 'ConnectionError' in err:
        print(f'SKIP {h}: {err[:90]}')
    else:
        bad += 1; print(f'FAIL {h}: {err[:160]}')
sys.exit(1 if bad else 0)
