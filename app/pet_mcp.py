"""The pet's own tools, offered to a command-line agent (cli_backend.py) over MCP.

A tiny MCP server (JSON-RPC over HTTP) on 127.0.0.1, on a free port, behind a random token
made at each start. It holds no tools and decides nothing: every call goes to `run`, which
brain.py sets for the length of one reply, so the pet's own checks still apply there.
Between replies `run` is None and every call is refused."""
import json
import secrets
import threading
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

NAME = "pet"


class PetMcp:
    def __init__(self, schemas):
        self.schemas = schemas  # function returning the tools in OpenAI form
        self.run = None         # run(name, args) -> (text, [base64 JPEG]) during a reply
        self.token = secrets.token_urlsafe(24)
        owner = self

        class Handler(BaseHTTPRequestHandler):
            protocol_version = "HTTP/1.1"

            def log_message(self, *args):
                pass

            def _send(self, code, body=None):
                data = b"" if body is None else json.dumps(body, ensure_ascii=False).encode("utf-8")
                self.send_response(code)
                if data:
                    self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

            def do_GET(self):  # no server-sent stream
                self._send(405)

            do_DELETE = do_GET

            def do_POST(self):
                raw = self.rfile.read(int(self.headers.get("Content-Length") or 0))
                given = self.headers.get("Authorization") or ""
                if not secrets.compare_digest(given.encode(), f"Bearer {owner.token}".encode()):
                    self._send(401)
                    return
                try:
                    message = json.loads(raw)
                except ValueError:
                    self._send(400)
                    return
                if not isinstance(message, dict) or "id" not in message:  # a notification
                    self._send(202)
                    return
                reply = owner.answer(message.get("method"), message.get("params") or {})
                self._send(200, {"jsonrpc": "2.0", "id": message["id"], **reply})

        class Server(ThreadingHTTPServer):
            daemon_threads = True

            def handle_error(self, request, client_address):
                pass  # the CLI was stopped with the connection open: normal, once per reply

        self.server = Server(("127.0.0.1", 0), Handler)
        self.url = f"http://127.0.0.1:{self.server.server_address[1]}/mcp"
        self.headers = {"Authorization": f"Bearer {self.token}"}
        threading.Thread(target=self.server.serve_forever, daemon=True).start()

    def answer(self, method, params):
        """One JSON-RPC request -> {"result": …} or {"error": …}."""
        if method == "initialize":
            return {"result": {"protocolVersion": params.get("protocolVersion") or "2025-06-18",
                               "capabilities": {"tools": {}},
                               "serverInfo": {"name": NAME, "version": "1"}}}
        if method == "ping":
            return {"result": {}}
        if method == "tools/list":
            return {"result": {"tools": [
                {"name": f["name"], "description": f.get("description", ""),
                 "inputSchema": f.get("parameters") or {"type": "object", "properties": {}}}
                for f in (s["function"] for s in self.schemas())]}}
        if method == "tools/call":
            text, images = self.call(params.get("name", ""), params.get("arguments") or {})
            return {"result": {"content": [{"type": "text", "text": text}] + [
                {"type": "image", "data": i, "mimeType": "image/jpeg"} for i in images]}}
        return {"error": {"code": -32601, "message": f"unknown method {method}"}}

    def call(self, name, args):
        run = self.run
        if run is None:
            return "现在没有在回答主人，不能使用工具。", []
        try:
            return run(name, args)
        except Exception as e:  # noqa: BLE001 - a failed tool is something to tell the model
            return f"工具出错了：{e}", []

    def close(self):
        self.server.shutdown()
        self.server.server_close()
