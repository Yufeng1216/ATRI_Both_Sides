"""The long walks of Home's tests, in shares that run side by side: each node process gets SHARE and SHARES."""
import os
import subprocess
from concurrent.futures import ThreadPoolExecutor

SHARES = max(1, min(8, (os.cpu_count() or 2) // 2))


def side_by_side(commands, cwd):
    """Runs them all, a few at a time; gives [(code, out, err)] in their order."""
    def run(args):
        r = subprocess.run(args, cwd=cwd, capture_output=True, encoding="utf-8", timeout=600)
        return r.returncode, r.stdout, r.stderr
    with ThreadPoolExecutor(SHARES) as pool:
        return list(pool.map(run, commands))


def shares(code, cwd, prelude=""):
    """The same code once for each share, with SHARE and SHARES set."""
    return side_by_side([["node", "-e", f"const SHARE = {n}; const SHARES = {SHARES};{prelude}{code}"] for n in range(SHARES)], cwd)
