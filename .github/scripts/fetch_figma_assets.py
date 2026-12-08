"""Download Figma exports listed in frontend/figma-assets.json that are not in the repo yet."""
import json, pathlib, subprocess, sys, time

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
    ok = False
    for attempt in range(4):  # Figma renders exports on first request; retry until bytes arrive
        r = subprocess.run(["curl", "-fsSL", "--retry", "2", "-A", "Mozilla/5.0 (X11; Linux x86_64) Chrome/130 Safari/537.36",
                            "-H", "Accept: image/avif,image/webp,image/png,image/svg+xml,*/*", "-o", str(dest), url],
                           capture_output=True, text=True)
        if r.returncode == 0 and dest.exists() and dest.stat().st_size > 0:
            ok = True
            print(f"downloaded {rel} ({dest.stat().st_size} bytes)")
            break
        time.sleep(3 * (attempt + 1))
    if not ok:
        if dest.exists():
            dest.unlink()
        failed.append(f"{rel}: curl exit {r.returncode} {r.stderr.strip()[:120]}")
if failed:
    print("FAILED:\n" + "\n".join(failed))
    sys.exit(1)
