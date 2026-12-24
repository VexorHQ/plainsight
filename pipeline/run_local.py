#!/usr/bin/env python3
"""PlainSight — pipeline lokal VisionPsy2 lewat llama-server (OpenAI-compatible).

Gambar dikirim sebelum pertanyaan, enable_thinking=False, satu prompt per mode
dari prompts.json. Jawaban asli model selalu dicetak apa adanya; JSON gagal
parse dilaporkan sebagai gagal, tidak dikarang.

Contoh:
  llama-server -m visionpsy2-850m-q4_k_m-imat.gguf --mmproj mmproj-q8.gguf \
      --host 127.0.0.1 --port 8080
  python3 pipeline/run_local.py --mode obat --image label.jpg
  python3 pipeline/run_local.py --mode struk --image nota.jpg --dry-run
"""
import argparse, base64, json, mimetypes, pathlib, sys, time, urllib.request

HERE = pathlib.Path(__file__).resolve().parent
PROMPTS = json.loads((HERE / "prompts.json").read_text(encoding="utf-8"))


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
                 "text": spec["prompt"] + "\nSkema JSON: " + json.dumps(schema)},
            ]},
        ],
    }


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument("--mode", required=True, choices=sorted(PROMPTS["modes"]))
    ap.add_argument("--image", required=True, type=pathlib.Path)
    ap.add_argument("--server", default="http://127.0.0.1:8080")
    ap.add_argument("--dry-run", action="store_true",
                    help="cetak payload tanpa menghubungi server")
    args = ap.parse_args()

    if not args.image.is_file():
        print(f"Gambar tidak ditemukan: {args.image}", file=sys.stderr)
        return 2
    payload = build_payload(args.mode, args.image)
    if args.dry_run:
        redacted = json.loads(json.dumps(payload))
        redacted["messages"][1]["content"][0]["image_url"]["url"] = "data:<gambar>"
        print(json.dumps(redacted, indent=2, ensure_ascii=False))
        return 0

    if not args.server.startswith(("http://127.0.0.1", "http://localhost")):
        print("Server harus lokal (127.0.0.1/localhost) demi privasi dokumen.",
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
    except OSError as exc:
        print(f"llama-server tidak terjangkau di {args.server}: {exc}",
              file=sys.stderr)
        return 1
    raw = body["choices"][0]["message"]["content"]
    print(f"Latensi: {time.time() - started:.1f} dtk", file=sys.stderr)
    print("=== Jawaban asli model ===")
    print(raw)
    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        print("=== JSON gagal parse — ditampilkan apa adanya, tidak dikarang ===")
        return 1
    expected = PROMPTS["modes"][args.mode]["fields"]
    missing = [f for f in expected if f not in parsed]
    extra = [f for f in parsed if f not in expected]
    nulls = [f for f in expected if parsed.get(f) is None]
    print("=== Hasil akhir (field null = tidak terbaca) ===")
    print(json.dumps(parsed, indent=2, ensure_ascii=False))
    print(f"Validasi skema: {len(expected)-len(missing)}/{len(expected)} field ada, "
          f"null/tidak terbaca: {nulls or 'tidak ada'}, "
          f"field ekstra: {extra or 'tidak ada'}", file=sys.stderr)
    return 0 if not missing else 1


if __name__ == "__main__":
    raise SystemExit(main())
