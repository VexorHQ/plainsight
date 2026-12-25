# RESULTS — PlainSight

Status: awaiting the local VisionPsy2 model run in the 11–17 Jan 2027 window.
There is no real model result yet; the public demo samples are fictional and
are not used as evidence. Pipeline: `pipeline/run_local.py` +
`pipeline/prompts.json`.

How to fill this in: run `python3 pipeline/run_local.py --mode <mode>
--image <photo>` for each example, paste the model's raw answer as-is, and
mark every human correction.

## Example 1 — medicine label (clear)

- Image: _filled during the real run_
- Expectation: name, written dosage, contents, and expiry read exactly.
- Raw VisionPsy2 answer: _none yet_
- Final result: _none yet_
- Human corrections: _none yet_
- CPU latency: _not measured yet_

## Example 2 — billing letter (clear)

- Image: _filled during the real run_
- Expectation: sender, amount, and due date read exactly.
- Raw VisionPsy2 answer: _none yet_
- Final result: _none yet_
- Human corrections: _none yet_
- CPU latency: _not measured yet_

## Example 3 — blurry food label (hard case)

- Image: _filled during the real run_
- Expectation: allergens and sugar read; the unreadable expiry field is
  marked "not readable", never invented.
- Raw VisionPsy2 answer: _none yet_
- Final result: _none yet_
- Human corrections: _none yet_
- CPU latency: _not measured yet_
