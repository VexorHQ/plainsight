#!/usr/bin/env python3
"""PlainSight — local VisionPsy2 pipeline through llama-server (OpenAI-compatible).

The image is sent before the question, enable_thinking=False, one prompt per
mode from prompts.json (all 18 app modes). The model's raw answer is always
printed as-is; unparseable or non-object JSON is reported as a failure,
never invented. The server must be genuinely local: the hostname is parsed
and checked, so look-alike hosts such as 127.0.0.1.example.com are refused
and documents never leave the device.

Example:
  llama-server -m visionpsy2-850m-q4_k_m-imat.gguf --mmproj mmproj-q8.gguf \
      --host 127.0.0.1 --port 8080
  python3 pipeline/run_local.py --mode obat --image label.jpg
  python3 pipeline/run_local.py --mode struk --image receipt.jpg --dry-run
"""
import argparse, base64, json, mimetypes, pathlib, sys, time, urllib.parse, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
PROMPTS = json.loads((HERE / "prompts.json").read_text(encoding="utf-8"))
LOCAL_HOSTS = {"127.0.0.1", "localhost", "::1"}


def build_payload(mode: str, image_path: pathlib.Path) -> dict:
    spec = PROMPTS["modes"][mode]
    mime = mimetypes.guess_type(image_path.name)[0] or "image/jpeg"
    b64 = base64.b64encode(image_path.read_bytes()).decode()
    schema = {f: None for f in spec["fields"]}
    return {
        "model": "visionpsy2",
        "temperature": 0,
        "enable_thinking": False,
        "messages": [
            {"role": "system", "content": PROMPTS["system"]},
            {"role": "user", "content": [
                {"type": "image_url",
                 "image_url": {"url": f"data:{mime};base64,{b64}"}},
                {"type": "text",
                 "text": spec["prompt"] + "\nJSON schema: " + json.dumps(schema)},
            ]},
        ],
    }


def is_local_server(url: str) -> bool:
    parsed = urllib.parse.urlparse(url)
    return parsed.scheme in ("http", "https") and parsed.hostname in LOCAL_HOSTS


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--mode", required=True, choices=sorted(PROMPTS["modes"]))
    ap.add_argument("--image", required=True, type=pathlib.Path)
    ap.add_argument("--server", default="http://127.0.0.1:8080")
    ap.add_argument("--dry-run", action="store_true",
                    help="print the payload without contacting the server")
    args = ap.parse_args()

    if not args.image.is_file():
        print(f"Image not found: {args.image}", file=sys.stderr)
        return 2
    mime = mimetypes.guess_type(args.image.name)[0] or ""
    if not mime.startswith("image/"):
        print(f"Not an image file: {args.image} ({mime or 'unknown type'})",
              file=sys.stderr)
        return 2
    payload = build_payload(args.mode, args.image)
    if args.dry_run:
        redacted = json.loads(json.dumps(payload))
        redacted["messages"][1]["content"][0]["image_url"]["url"] = "data:<image>"
        print(json.dumps(redacted, indent=2, ensure_ascii=False))
        return 0

    if not is_local_server(args.server):
        print("Server must be local (127.0.0.1/localhost) for document privacy.",
              file=sys.stderr)
        return 2
    req = urllib.request.Request(
        args.server.rstrip("/") + "/v1/chat/completions",
        data=json.dumps(payload).encode(),
        headers={"Content-Type": "application/json"})
    started = time.time()
    try:
        with urllib.request.urlopen(req, timeout=300) as resp:
            body = json.loads(resp.read())
    except (OSError, json.JSONDecodeError) as exc:
        print(f"llama-server unreachable or invalid reply at {args.server}: {exc}",
              file=sys.stderr)
        return 1
    try:
        raw = body["choices"][0]["message"]["content"]
        if not isinstance(raw, str):
            raise TypeError("content is not text")
    except (KeyError, IndexError, TypeError) as exc:
        print(f"Unexpected server reply shape: {exc}; body: {body!r:.500}",
              file=sys.stderr)
        return 1
    print(f"Latency: {time.time() - started:.1f}s", file=sys.stderr)
    print("=== Raw model answer ===")
    print(raw)
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        print("=== JSON failed to parse — shown as-is, not invented ===")
        return 1
    if not isinstance(parsed, dict):
        print("=== Model answer is not a JSON object — shown as-is, not invented ===")
        return 1
    expected = PROMPTS["modes"][args.mode]["fields"]
    missing = [f for f in expected if f not in parsed]
    extra = [f for f in parsed if f not in expected]
    nulls = [f for f in expected if parsed.get(f) is None]
    print("=== Final result (null field = unreadable) ===")
    print(json.dumps(parsed, indent=2, ensure_ascii=False))
    print(f"Schema check: {len(expected)-len(missing)}/{len(expected)} fields present, "
          f"null/unreadable: {nulls or 'none'}, "
          f"extra fields: {extra or 'none'}", file=sys.stderr)
    return 0 if not missing else 1


if __name__ == "__main__":
    raise SystemExit(main())
