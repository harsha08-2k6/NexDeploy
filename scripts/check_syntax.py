import ast
import os
import sys

errors = []
base_dir = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
roots_to_check = [
    os.path.join(base_dir, 'backend'),
    os.path.join(base_dir, 'deployment-agent'),
]

skip_dirs = {'__pycache__', '.venv', 'venv', 'migrations', 'node_modules'}

for root_dir in roots_to_check:
    for root, dirs, files in os.walk(root_dir):
        dirs[:] = [d for d in dirs if d not in skip_dirs]
        for fname in files:
            if fname.endswith('.py'):
                fpath = os.path.join(root, fname)
                try:
                    with open(fpath, 'r', encoding='utf-8') as fh:
                        ast.parse(fh.read(), filename=fpath)
                except SyntaxError as e:
                    errors.append(f'SYNTAX ERROR {fpath}: {e}')

if errors:
    for err in errors:
        print(err)
    sys.exit(1)
else:
    print('All Python files parsed without syntax errors.')
