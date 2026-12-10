#!/usr/bin/env python3
"""Loopback-only static preview for the common question bank.

This fallback is for local page review when macOS blocks sandbox-exec. It does
not expose code execution, account APIs, or company-specific question content.
"""
import json
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from pathlib import Path
from urllib.parse import urlsplit, parse_qs

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / "dist"
BANKS = json.loads((ROOT / "content/question-banks.json").read_text())
technical_questions = lambda questions: [question for question in questions if question.get("round") == "technical"]
COMMON = technical_questions(BANKS["common"])
COMPANIES = [
    {"id": item["id"], "name": item["name"], "context": item.get("context", ""), "questionCount": len(technical_questions(item["questions"]))}
    for item in BANKS["companies"]
]


class PreviewHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(DIST), **kwargs)

    def log_message(self, fmt, *args):
        print("Preview HTTP", args[1], urlsplit(self.path).path, flush=True)

    def end_headers(self):
        self.send_header("X-Content-Type-Options", "nosniff")
        self.send_header("Referrer-Policy", "same-origin")
        self.send_header("Cache-Control", "no-store")
        super().end_headers()

    def do_GET(self):
        parsed = urlsplit(self.path)
        if parsed.path != "/api/question-bank":
            return super().do_GET()
        query = parse_qs(parsed.query)
        scope = query.get("scope", ["common"])[-1]
        company = query.get("company", ["all"])[-1]
        if scope not in ("common", "company") or scope == "company" and company != "all" and company not in {item["id"] for item in COMPANIES}:
            return self.respond({"error": "Choose an available question bank and company."}, 400)
        metadata = {
            "scope": scope,
            "plan": "basic",
            "companies": COMPANIES,
            "counts": {"common": len(COMMON), "company": sum(item["questionCount"] for item in COMPANIES)},
            "provenance": BANKS["provenance"],
        }
        if scope == "company":
            return self.respond({**metadata, "error": "Company-specific questions require Pro access.", "code": "pro_required", "questions": []}, 402)
        return self.respond({**metadata, "questions": COMMON}, 200)

    def respond(self, value, status):
        body = json.dumps(value, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)


if __name__ == "__main__":
    server = ThreadingHTTPServer(("127.0.0.1", 8796), PreviewHandler)
    print("Question bank preview at http://127.0.0.1:8796 (static; code execution disabled)", flush=True)
    server.serve_forever()
