"""Cloudflare Tunnel for 手机通话: runs cloudflared while phone calls are switched on,
so the phone page is reachable at your own https address from anywhere, with nothing
opened on the router. Two kinds of tunnel work:

- made on this computer (cloudflared tunnel create): phone_tunnel_credentials points at
  its <id>.json; the routing (phone_host -> http://localhost:<phone_port>) is written
  here, into data/tunnel.yml, each time it starts;
- made in the Cloudflare dashboard: its token in phone_tunnel_token_file, and the
  routing set in the dashboard. The token reaches cloudflared through its environment
  (not the command line, where other programs could read it)."""
import json
import os
import shutil
import subprocess
import threading

LOG_FILE = "data/tunnel_log.txt"
WINDOWS_PATHS = [r"C:\Program Files (x86)\cloudflared\cloudflared.exe",
                 r"C:\Program Files\cloudflared\cloudflared.exe"]


def find_cloudflared(config):
    path = str(config.get("cloudflared_path") or "").strip()
    if path and os.path.exists(path):
        return path
    found = shutil.which("cloudflared")
    if found:
        return found
    return next((p for p in WINDOWS_PATHS if os.path.exists(p)), "")


def read_token(config):
    path = str(config.get("phone_tunnel_token_file") or "").strip()
    if not path or not os.path.exists(path):
        return ""
    with open(path, encoding="utf-8") as f:
        return f.readline().strip()


def credentials(config):
    path = os.path.expanduser(str(config.get("phone_tunnel_credentials") or "").strip())
    return path if path and os.path.exists(path) else ""


def wanted(config):
    """Phone calls go through the tunnel when one is configured."""
    return bool(str(config.get("phone_tunnel_credentials") or "").strip()
                or str(config.get("phone_tunnel_token_file") or "").strip())


CONFIG_FILE = "data/tunnel.yml"


def write_config(config, creds):
    """Routing for a tunnel made on this computer: phone_host to the phone page."""
    with open(creds, encoding="utf-8") as f:
        tunnel_id = json.load(f)["TunnelID"]
    host = str(config.get("phone_host") or "").strip()
    port = int(config.get("phone_port", 8765))
    os.makedirs(os.path.dirname(CONFIG_FILE), exist_ok=True)
    with open(CONFIG_FILE, "w", encoding="utf-8") as f:
        f.write("\n".join([
            f"tunnel: {tunnel_id}",
            f"credentials-file: {json.dumps(os.path.abspath(creds))}",
            "ingress:",
            f"  - hostname: {json.dumps(host)}",
            f"    service: http://localhost:{port}",
            "  - service: http_status:404",
            ""]))
    return CONFIG_FILE


class Tunnel:
    """start() launches cloudflared; on_state(state, note) runs in a worker thread with
    state "connected", "stopped" or "failed"."""

    def __init__(self, config, on_state):
        self.config = config
        self.on_state = on_state
        self.proc = None
        self.connected = False

    def start(self):
        if self.proc is not None:
            return
        exe = find_cloudflared(self.config)
        if not exe:
            self.on_state("failed", "没找到 cloudflared：先安装它（winget install Cloudflare.cloudflared）")
            return
        creds, token = credentials(self.config), read_token(self.config)
        env = dict(os.environ)
        if creds:
            if not str(self.config.get("phone_host") or "").strip():
                self.on_state("failed", "config 里还没填 phone_host（手机页面的地址）")
                return
            args = [exe, "tunnel", "--no-autoupdate", "--config", write_config(self.config, creds), "run"]
        elif token:
            env["TUNNEL_TOKEN"] = token
            args = [exe, "tunnel", "--no-autoupdate", "run"]
        else:
            self.on_state("failed", "找不到隧道：phone_tunnel_credentials 或 phone_tunnel_token_file 不对")
            return
        try:
            self.proc = subprocess.Popen(
                args, env=env,
                stdout=subprocess.DEVNULL, stderr=subprocess.PIPE, stdin=subprocess.DEVNULL,
                creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0))
        except OSError as e:
            self.proc = None
            self.on_state("failed", f"cloudflared 启动失败：{e}")
            return
        threading.Thread(target=self._watch, args=(self.proc,), daemon=True).start()

    def stop(self):
        proc, self.proc = self.proc, None
        self.connected = False
        if proc is not None and proc.poll() is None:
            proc.terminate()
            try:
                proc.wait(timeout=5)
            except subprocess.TimeoutExpired:
                proc.kill()

    def _watch(self, proc):
        """cloudflared logs to stderr: keep the log, and notice when it is connected."""
        os.makedirs(os.path.dirname(LOG_FILE), exist_ok=True)
        with open(LOG_FILE, "w", encoding="utf-8") as log:
            for raw in proc.stderr:
                line = raw.decode("utf-8", "replace").rstrip()
                log.write(line + "\n")
                log.flush()
                if not self.connected and "Registered tunnel connection" in line:
                    self.connected = True
                    self.on_state("connected", "")
        code = proc.wait()
        self.connected = False
        if self.proc is proc:  # it died on its own
            self.proc = None
            self.on_state("failed", f"cloudflared 退出了（{code}），详情见 {LOG_FILE}")
        else:
            self.on_state("stopped", "")
