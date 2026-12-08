"""Download Figma exports listed in frontend/figma-assets.json that are not in the repo yet."""
import json, pathlib, sys, urllib.request

root = pathlib.Path("frontend")
manifest = json.loads((root / "figma-assets.json").read_text())
failed = []
for rel, url in manifest.items():
    if rel.startswith("_"):
        continue
    dest = root / rel
    if dest.exists() and dest.stat().st_size > 0:
        continue
    dest.parent.mkdir(parents=True, exist_ok=True)
    try:
        with urllib.request.urlopen(url, timeout=60) as r:
            data = r.read()
        if not data:
            raise ValueError("empty response")
        dest.write_bytes(data)
        print(f"downloaded {rel} ({len(data)} bytes)")
    except Exception as e:  # keep going, report at the end
        failed.append(f"{rel}: {e}")
if failed:
    print("FAILED:\n" + "\n".join(failed))
    sys.exit(1)
