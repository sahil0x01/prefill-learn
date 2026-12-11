# Inference from Zero — Content Plan

> **Note (Dec 2026):** written for the earlier course/skill layout. The site now uses series,
> parts and lessons; see the README.

This is the working outline for the first real ladder. It is a **plan**, not published prose. The
tutor fills a session kit for each lesson (see `TEACHING.md`); you rewrite it in your own words and
publish it under `src/content/`.

---

## Course shape

| Field | Value |
|---|---|
| Subject | Inference |
| Mode | Mixed |
| Target | 4/5 (independent) |
| Audience | Programmers comfortable with a terminal; no ML or GPU experience required |
| Time | 35–45 hours, self-paced |
| Hardware | Any CPU for theory; one free/cheap CUDA GPU for the kernel and serving labs |
| Follow-on ladders | Rust from Zero, CUDA from Zero, Serving and Scheduling |

**Promise:** by the end, the learner can explain what happens between a prompt and a token, measure
TTFT and TPOT without mixing them, read a serving benchmark critically, and defend one optimisation
with numbers.

**Not promised:** training a model, building a production serving platform, or a framework tour.

---

## Skills

| Skill id | Title | Target | Evidence |
|---|---|---|---|
| `inference.phases` | Prefill and decode | 4 | Explain, predict, debug, teach |
| `inference.latency` | Latency and throughput | 4 | Measure, report, critique a benchmark |
| `inference.roofline` | Roofline and arithmetic intensity | 4 | Derive, apply to a GPU, debug a bottleneck claim |
| `inference.kv-cache` | KV cache | 4 | Derive bytes/token, compute a budget, explain paging |
| `inference.batching` | Batching and scheduling | 4 | Predict throughput/TPOT trade-offs, read a queueing trace |
| `inference.quantization` | Quantization | 4 | Compare formats, measure quality/cost, spot a bad benchmark |
| `inference.kernels` | GPU kernels and attention | 4 | Read a kernel, profile it, explain the memory wall |
| `inference.serving` | Serving systems | 4 | Read an engine architecture, choose an optimisation |

Each skill gets 4–6 questions per level that matters, a diagnostic question, a spaced-review pool and
a teach-back. The skill map is the course's source of truth.

---

## Modules and sessions

### Module 0 — Orientation

| Lesson | Type | Content | Evidence |
|---|---|---|---|
| 0.1 Where are you now? | diagnostic | 5 questions across the skills, easy → hard. No teaching. | Placement only |
| 0.2 The map and the rules | theory | How 0–5 works, how checks are earned, and how review works. | None |

Kit: the course manifest, the skill map, the session protocol. No new concept.

---

### Module 1 — The mental model

**Module outcome:** separate the prompt pass from the generation loop and name the two user metrics.

| Lesson | Type | Read | Do | Questions |
|---|---|---|---|---|
| 1.1 What inference is | theory | `inference-overview` | Draw the request lifecycle | Recall, predict |
| 1.2 Prefill vs decode | theory | `prefill-vs-decode` | Use the latency-budget widget | Explain, apply |
| 1.3 The two clocks | theory | `latency-metrics` | Compute total latency for three workloads | Predict, debug |
| 1.4 Measure a toy request | lab | `measure-tokens` (first half) | Time TTFT/TPOT on a small local model | Apply |

Kit for 1.1–1.3:

- Glossary senses: inference, prefill, decode, TTFT, TPOT, throughput, batch.
- Concept drafts: the two phases; the cost model `TTFT + (N−1)·TPOT`; what each metric hides.
- Worked examples: 2k prompt / 50 output vs 50 prompt / 2k output.
- Code: a tiny timing harness that records timestamps around a local model call.
- Questions: 2 recall, 3 predict, 3 explain, 2 apply, 1 debug, 1 teach.
- Sources: transformer inference papers, a serving benchmark, a latency-metrics post.

---

### Module 2 — The cost model

**Module outcome:** explain why decode is memory-bound and use a roofline to predict a bottleneck.

| Lesson | Type | Read | Do | Questions |
|---|---|---|---|---|
| 2.1 Arithmetic intensity | theory | `arithmetic-intensity` | Classify operations as compute- or memory-bound | Recall, apply |
| 2.2 The roofline | theory | `roofline` | Plot a GPU's ridge point; place prefill/decode | Explain, debug |
| 2.3 Memory bandwidth is the wall | theory | `memory-bandwidth` | Estimate decode tokens/s from bandwidth | Apply, debug |
| 2.4 Measure the wall | lab | `measure-bandwidth` | Run a bandwidth microbenchmark and a decode loop | Apply |

Kit:

- Glossary senses: FLOP, byte, arithmetic intensity, roofline, ridge point, bandwidth, compute-bound,
  memory-bound.
- Derivations: `I = F/B`, `t_step ≈ bytes/bandwidth`, the ridge point.
- Code: a bandwidth copy kernel or a simple benchmark; a decode-loop timing script.
- Lab: record achieved bandwidth vs spec; explain the gap.
- Questions: 1 recall, 2 predict, 3 explain, 2 apply, 1 debug, 1 teach.
- Sources: Roofline paper, GPU whitepaper, a memory-bandwidth benchmark.

---

### Module 3 — The KV cache

**Module outcome:** derive the cache size, compute a context budget, and explain why it changes
serving.

| Lesson | Type | Read | Do | Questions |
|---|---|---|---|---|
| 3.1 Why a cache | theory | `kv-cache` | Trace what is reused during decode | Recall, explain |
| 3.2 Bytes per token | theory | `kv-cache-size` | Derive `2·L·H_kv·d_head·b`; compute for 8B | Apply, predict |
| 3.3 Context is a memory problem | theory | `context-budget` | Build a budget for a GPU; find the max batch | Apply, debug |
| 3.4 Paging and fragmentation | theory | `paged-attention` | Compare contiguous vs paged allocation | Explain, debug |
| 3.5 Measure the cache | lab | `measure-kv-cache` | Measure memory growth with context | Apply |

Kit:

- Glossary senses: KV cache, context window, head dimension, GQA/MQA, paged attention, fragmentation.
- Derivations: bytes per token, bytes per sequence, batch budget.
- Code: a KV-cache size calculator; a script that records allocated memory vs context.
- Lab: measure actual vs predicted memory; explain the gap.
- Questions: 2 recall, 2 predict, 3 explain, 2 apply, 1 debug, 1 teach.
- Sources: MQA/GQA papers, PagedAttention/vLLM paper, model configs.

---

### Module 4 — Batching and scheduling

**Module outcome:** explain why throughput and per-user latency pull in different directions.

| Lesson | Type | Read | Do | Questions |
|---|---|---|---|---|
| 4.1 Static batching | theory | `static-batching` | Compute the batch budget from KV memory | Recall, apply |
| 4.2 Continuous batching | theory | `continuous-batching` | Trace a request joining and leaving a batch | Explain, predict |
| 4.3 Queueing | theory | `queueing` | Estimate wait time from arrival rate and service rate | Apply, debug |
| 4.4 The latency/throughput trade-off | theory | `latency-throughput-tradeoff` | Plot TPOT vs batch size; find the knee | Predict, debug |
| 4.5 Read a scheduler trace | lab | `scheduler-trace` | Instrument a small server; identify queue wait | Apply |

Kit:

- Glossary senses: batch, continuous batching, queueing, arrival rate, service rate, preemption,
  head-of-line blocking, p99.
- Math: Little's law, utilization, the queue-wait term.
- Code: a toy scheduler simulator; a trace logger.
- Lab: run a small server at increasing concurrency; record TTFT/TPOT/throughput.
- Questions: 2 recall, 2 predict, 3 explain, 2 apply, 2 debug, 1 teach.
- Sources: continuous batching (Orca), vLLM, a queueing primer.

---

### Module 5 — Quantization

**Module outcome:** compare numeric formats by memory, speed and quality, and spot a benchmark that
hides the quality cost.

| Lesson | Type | Read | Do | Questions |
|---|---|---|---|---|
| 5.1 Precision and range | theory | `numeric-formats` | Map FP32/FP16/BF16/FP8/INT8 to bytes and range | Recall, explain |
| 5.2 Weight-only quantization | theory | `weight-quantization` | Estimate memory savings vs quality risk | Predict, apply |
| 5.3 Activation and KV quantization | theory | `activation-quantization` | Explain outliers and per-channel scales | Explain, debug |
| 5.4 Measure quality | lab | `measure-quantization` | Run a small eval before/after quantization | Apply |
| 5.5 The benchmark trap | theory | `quantization-benchmarks` | Critique a tokens/s claim with no quality data | Debug, teach |

Kit:

- Glossary senses: FP16, BF16, FP8, INT8, scale, zero-point, outlier, perplexity, task eval.
- Math: bytes per weight, memory savings, quantization error.
- Code: a quantize/dequantize toy; a small eval harness.
- Lab: measure latency and a task metric at two precisions; report both.
- Questions: 2 recall, 2 predict, 3 explain, 2 apply, 2 debug, 1 teach.
- Sources: LLM.int8(), GPTQ/AWQ, FP8 papers, a quality benchmark.

---

### Module 6 — Kernels and attention

**Module outcome:** read a GPU kernel, explain the memory wall, and know what a fused attention kernel
changes.

| Lesson | Type | Read | Do | Questions |
|---|---|---|---|---|
| 6.1 The GPU execution model | theory | `gpu-execution` | Map a grid/block/warp to a matmul | Recall, explain |
| 6.2 The memory hierarchy | theory | `gpu-memory-hierarchy` | Classify reads/writes by level | Explain, apply |
| 6.3 A naive attention kernel | theory | `naive-attention` | Count memory traffic for one head | Apply, debug |
| 6.4 FlashAttention | theory | `flashattention` | Explain tiling and online softmax | Explain, predict |
| 6.5 Profile a kernel | lab | `profile-attention` | Run Nsight/`ncu`; find the bottleneck | Apply |

Kit:

- Glossary senses: kernel, warp, block, shared memory, register, occupancy, tiling, online softmax,
  memory coalescing.
- Math: attention FLOPs, memory traffic, arithmetic intensity.
- Code: a naive attention kernel (CUDA C or Triton), then a tiled version.
- Lab: profile both; report achieved bandwidth and occupancy.
- Questions: 2 recall, 2 predict, 3 explain, 2 apply, 2 debug, 1 teach.
- Sources: CUDA programming guide, FlashAttention, online softmax, a profiling guide.

---

### Module 7 — Serving systems

**Module outcome:** read an engine architecture and choose the next optimisation from evidence.

| Lesson | Type | Read | Do | Questions |
|---|---|---|---|---|
| 7.1 The engine anatomy | theory | `serving-engine` | Draw the request path: tokenizer → scheduler → model → detokenizer | Recall, explain |
| 7.2 Prefix caching | theory | `prefix-caching` | Compute the hit rate for a workload | Apply, predict |
| 7.3 Speculative decoding | theory | `speculative-decoding` | Compute the acceptance-rate break-even | Explain, apply |
| 7.4 Disaggregated prefill/decode | theory | `disaggregation` | Compare colocated vs disaggregated | Explain, debug |
| 7.5 Read an engine trace | lab | `engine-trace` | Trace a real request in vLLM/SGLang/llama.cpp | Apply |
| 7.6 Capstone | project | `capstone` | Pick one bottleneck, change one thing, measure before/after | Integrative |

Kit:

- Glossary senses: scheduler, prefill/decode disaggregation, prefix cache, speculative decoding,
  acceptance rate, draft model, goodput, SLO.
- Math: prefix-cache hit rate, speculative break-even, goodput.
- Code: a trace parser; a small benchmark harness.
- Lab: read a real engine's source path; produce a one-page trace.
- Capstone: baseline, profile, hypothesis, one change, re-measure, cost.
- Sources: vLLM, SGLang, llama.cpp, Orca, speculative decoding papers.

---

## Assessment

The final assessment is a mixed set:

- one recall question per skill,
- one explain question per skill,
- one debug question from Modules 2–7,
- one integrative problem: "A workload has a 4k prompt, 200 output tokens, batch 16, and a 24 GB GPU.
  It misses its TTFT SLO. Give three hypotheses, the measurement that separates them, and the
  cheapest fix."

The course is complete only when every skill is at 4 and the assessment is passed. A learner can
override the starting point, but not the target.

---

## Glossary seed

Add senses as the course needs them. The first pass should cover:

`inference`, `prefill`, `decode`, `TTFT`, `TPOT`, `throughput`, `batch`, `continuous batching`,
`queueing`, `arithmetic intensity`, `roofline`, `ridge point`, `bandwidth`, `compute-bound`,
`memory-bound`, `KV cache`, `context window`, `GQA`, `MQA`, `paged attention`, `fragmentation`,
`quantization`, `FP16`, `BF16`, `FP8`, `INT8`, `scale`, `outlier`, `perplexity`, `kernel`, `warp`,
`shared memory`, `occupancy`, `tiling`, `online softmax`, `prefix cache`, `speculative decoding`,
`acceptance rate`, `goodput`, `SLO`.

Each sense gets its own entry. "Entropy" is the model for polysemy: information theory and security
are separate senses, with separate qualifiers and URLs.

---

## Labs and code inventory

| Lab | What it measures | Hardware |
|---|---|---|
| `measure-tokens` | TTFT, TPOT, throughput | CPU or small GPU |
| `measure-bandwidth` | achieved vs spec bandwidth | CUDA GPU |
| `measure-kv-cache` | memory growth vs context | CUDA GPU or CPU |
| `scheduler-trace` | queue wait, batch size, TPOT | small GPU |
| `measure-quantization` | latency and a task metric | GPU |
| `profile-attention` | occupancy, memory traffic | CUDA GPU |
| `engine-trace` | request path in a real engine | any |
| `capstone` | one bottleneck, before/after | GPU |

Every lab needs a safety note, a checkpoint, a record table and a "what this does not tell you" line.

---

## Order of work

1. Rewrite Module 0 and Module 1. They prove the loop.
2. Write the first 12 questions and run the diagnostic on yourself.
3. Publish one concept and one lab; check the graph, glossary and review queue.
4. Add Module 2 and 3. Do not add Module 6 before the roofline is solid.
5. Add Module 4 and 5.
6. Add Module 6 only when a GPU is available; otherwise keep it theory + a hosted lab.
7. Add Module 7 and the capstone.
8. Run the final assessment yourself. If you cannot pass it, the course is not done.

The course is a ladder, not a book. Ship one rung at a time.
