# Local VisionPsy2 pipeline

PlainSight is designed to read photos on the user's device with a local
VisionPsy2 model — no cloud, no API key.

## Integration plan (submission window 11–17 Jan 2027)

1. Download VisionPsy2-850M GGUF (q4_k_m-imat) + mmproj q8 from the
   official Tether/QVAC repository.
2. Run a pinned llama-server on 127.0.0.1, for example:
   `llama-server -m visionpsy2-850m-q4_k_m-imat.gguf --mmproj mmproj-q8.gguf --host 127.0.0.1 --port 8080`
3. The app sends the image before the question, `enable_thinking=False`,
   one extraction prompt per mode asking for JSON matching the field schema.
4. The model's raw answer is shown as-is in the "Model's original answer"
   panel. Unparseable JSON is shown as a failure; unreadable fields are
   marked, never invented.
5. RESULTS.md is filled with 3 real examples (including 1 blurry): image,
   expectation, raw answer, final result, marked corrections.

## Honest status

The public page is currently a flow demo with clearly labelled fictional
samples. The model is not connected in the public demo and no real model
result is claimed. Integration and CPU latency measurement happen in the
official build window.
