"""
AURA AI Windows Desktop Agent — safe first MVP.
Only opens an explicit allowlist of apps and websites. It never runs arbitrary shell commands.
Run: py agent.py
"""
import json
import os
import re
import subprocess
import webbrowser
from http.server import BaseHTTPRequestHandler, HTTPServer
from urllib.parse import quote_plus

HOST = "127.0.0.1"
PORT = 8765

APP_COMMANDS = {
    "notepad": ["notepad.exe"],
    "calculator": ["calc.exe"],
    "paint": ["mspaint.exe"],
    "file explorer": ["explorer.exe"],
    "explorer": ["explorer.exe"],
    "task manager": ["taskmgr.exe"],
}
WEBSITES = {
    "youtube": "https://www.youtube.com",
    "google": "https://www.google.com",
    "gmail": "https://mail.google.com",
    "whatsapp": "https://web.whatsapp.com",
    "chatgpt": "https://chatgpt.com",
    "github": "https://github.com",
}

def handle_command(text):
    text = (text or "").strip()
    if not text:
        return {"ok": False, "message": "Command khaali hai."}
    low = text.lower()

    # Open known apps only; no arbitrary command execution.
    match = re.search(r"(?:open|kholo|khol do|chalao)\\s+(.+)$", low)
    if match:
        target = match.group(1).strip().rstrip(".")
        if target in APP_COMMANDS:
            subprocess.Popen(APP_COMMANDS[target], shell=False)
            return {"ok": True, "message": target.title() + " open kar diya."}
        if target in WEBSITES:
            webbrowser.open(WEBSITES[target])
            return {"ok": True, "message": target.title() + " browser mein open kar diya."}
        return {"ok": False, "message": "Ye app abhi safe allowlist mein nahi hai: " + target}

    match = re.search(r"(?:search|google|dhundo| खोजो)\\s+(.+)$", text, re.I)
    if match:
        query = match.group(1).strip()
        webbrowser.open("https://www.google.com/search?q=" + quote_plus(query))
        return {"ok": True, "message": "Google par search khol diya: " + query}

    return {
        "ok": False,
        "message": "Abhi ye commands supported hain: Notepad kholo, Calculator kholo, YouTube kholo, Google par [topic] search karo."
    }

class Handler(BaseHTTPRequestHandler):
    def _send(self, code, payload):
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Access-Control-Allow-Origin", "http://127.0.0.1:8765")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self):
        self._send(200, {"ok": True})

    def do_GET(self):
        if self.path == "/health":
            return self._send(200, {"app": "AURA Desktop Agent", "status": "running"})
        self._send(404, {"ok": False, "message": "Not found"})

    def do_POST(self):
        if self.path != "/command":
            return self._send(404, {"ok": False, "message": "Not found"})
        try:
            length = int(self.headers.get("Content-Length", "0"))
            if length > 4096:
                return self._send(413, {"ok": False, "message": "Command too large"})
            data = json.loads(self.rfile.read(length) or b"{}")
            result = handle_command(data.get("command", ""))
            self._send(200 if result["ok"] else 400, result)
        except Exception:
            self._send(400, {"ok": False, "message": "Command samajh nahi aaya."})

    def log_message(self, fmt, *args):
        print("[AURA]", fmt % args)

if __name__ == "__main__":
    print("AURA Desktop Agent running only on this PC: http://127.0.0.1:8765")
    print("Allowed apps:", ", ".join(APP_COMMANDS))
    print("Press Ctrl+C to stop.")
    HTTPServer((HOST, PORT), Handler).serve_forever()
