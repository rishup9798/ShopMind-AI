"""A local stand-in for an OpenAI-compatible API.

It lets tests drive the real CrewAI code path (agent, task, tool call, schema parsing) without
credentials or network access. It is NOT a language model: it says nothing about output quality.
"""
import json
import threading
import time
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer


class FakeLLM:
    def __init__(self, answer: dict, fail: bool = False):
        self.answer, self.fail, self.requests = answer, fail, []
        outer = self

        class Handler(BaseHTTPRequestHandler):
            def log_message(self, *_):
                pass

            def do_POST(self):
                body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                outer.requests.append({"path": self.path, "body": body})
                if outer.fail:
                    return self._send(400, {"error": {"message": "fake provider error", "type": "invalid_request"}})
                messages = body.get("messages", [])
                tools = body.get("tools") or []
                used_tool = any(m.get("role") == "tool" for m in messages)
                if tools and not used_tool:
                    message = {"role": "assistant", "content": None, "tool_calls": [{
                        "id": "call_1", "type": "function",
                        "function": {"name": tools[0]["function"]["name"], "arguments": "{}"}}]}
                    finish = "tool_calls"
                else:
                    message = {"role": "assistant", "content": json.dumps(outer.answer)}
                    finish = "stop"
                self._send(200, {
                    "id": "chatcmpl-fake", "object": "chat.completion", "created": int(time.time()),
                    "model": body.get("model"),
                    "choices": [{"index": 0, "message": message, "finish_reason": finish}],
                    "usage": {"prompt_tokens": 11, "completion_tokens": 7, "total_tokens": 18},
                })

            def _send(self, status, payload):
                data = json.dumps(payload).encode()
                self.send_response(status)
                self.send_header("Content-Type", "application/json")
                self.send_header("Content-Length", str(len(data)))
                self.end_headers()
                self.wfile.write(data)

        self.server = ThreadingHTTPServer(("127.0.0.1", 0), Handler)

    @property
    def url(self) -> str:
        return f"http://127.0.0.1:{self.server.server_port}/v1"

    def __enter__(self):
        threading.Thread(target=self.server.serve_forever, daemon=True).start()
        return self

    def __exit__(self, *_):
        self.server.shutdown()
        self.server.server_close()
