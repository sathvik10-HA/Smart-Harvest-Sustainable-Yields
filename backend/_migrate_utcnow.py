"""One-off migration: replace deprecated datetime.utcnow() with timezone-aware now(timezone.utc)."""
import pathlib
import re

ROOT = pathlib.Path(__file__).parent / "app"
patterns = [
    (re.compile(r'datetime\.datetime\.utcnow\(\)\.isoformat\(\) \+ "Z"'), 'datetime.datetime.now(datetime.timezone.utc).isoformat()'),
    (re.compile(r'datetime\.datetime\.utcnow\(\)'), 'datetime.datetime.now(datetime.timezone.utc)'),
]

changed = []
for path in ROOT.rglob("*.py"):
    text = original = path.read_text(encoding="utf-8")
    for pattern, repl in patterns:
        text = pattern.sub(repl, text)
    if text != original:
        path.write_text(text, encoding="utf-8")
        changed.append(str(path.relative_to(ROOT.parent)))

print(f"Updated {len(changed)} files:")
for c in changed:
    print(" -", c)
