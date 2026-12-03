// Starter glossary for the inference notebook. Plain definitions; the page
// sorts and groups them by letter. Add a term when a note uses it without
// defining it, and keep the wording generous enough to stand alone.

export interface GlossaryTerm {
  term: string;
  definition: string;
  aliases?: string[];
}

export const glossary: GlossaryTerm[] = [
  {
    term: 'Arithmetic intensity',
    definition:
      'Floating-point operations performed per byte moved from memory. Comparing it with a device’s compute-to-bandwidth ratio places a kernel on the roofline: below the ridge point it is bandwidth-bound, above it is compute-bound.',
  },
  {
    term: 'Attention',
    definition:
      'The operation that lets each token weight every earlier token: softmax(QKᵀ / √d + mask)V. Prefill costs O(T²d) work; decode costs O(Td) per new token because only one query is added.',
  },
  {
    term: 'Bandwidth',
    definition:
      'The rate at which a device can move bytes, usually quoted in GB/s or TB/s. Decode reads the weights and KV cache every step, so it is frequently bandwidth-bound.',
  },
  {
    term: 'Batching',
    definition:
      'Processing several requests together so weights and kernels are reused. It raises throughput, but a larger batch also raises per-request latency and KV memory.',
  },
  {
    term: 'Causal mask',
    definition:
      'A mask that prevents a token from attending to later tokens, preserving the autoregressive factorization during training and prefill.',
  },
  {
    term: 'Chunked prefill',
    definition:
      'Splitting a long prompt into chunks and interleaving those chunks with decode work. It avoids one huge prefill blocking every other request, smoothing TTFT and TPOT under load.',
  },
  {
    term: 'Continuous batching',
    definition:
      'A scheduler that adds and removes requests from a running batch as slots free up, instead of waiting for a fixed batch to finish. It is the main throughput win in modern serving engines.',
  },
  {
    term: 'Context window',
    definition:
      'The maximum number of tokens a model can condition on. KV-cache memory grows with the context length, and attention cost grows quadratically during prefill.',
  },
  {
    term: 'Decode',
    definition:
      'The autoregressive phase that generates one token per step from the prompt and the KV cache. It is sequential, so it is usually memory-bandwidth-bound rather than compute-bound.',
  },
  {
    term: 'FlashAttention',
    definition:
      'An exact attention kernel that tiles queries, keys and values through on-chip memory and never materializes the full T×T attention matrix. It trades extra recomputation for far less memory traffic.',
  },
  {
    term: 'FLOPs',
    definition:
      'Floating-point operations. A matrix multiply of M×K by K×N costs about 2MNK FLOPs, which is why GEMM dominates transformer prefill.',
  },
  {
    term: 'Goodput',
    definition:
      'The rate of requests that meet a stated latency or quality objective. It is more useful than raw throughput because a fast system that misses its SLO is not serving the workload.',
  },
  {
    term: 'GQA',
    definition:
      'Grouped-query attention. Several query heads share one key/value head, shrinking the KV cache and the bytes read during decode compared with full multi-head attention.',
    aliases: ['Grouped-query attention'],
  },
  {
    term: 'KV cache',
    definition:
      'The keys and values stored for every past token so decode does not recompute them. For a dense transformer, bytes per token are 2 · layers · KV heads · head dimension · bytes per value.',
  },
  {
    term: 'Logits',
    definition:
      'The unnormalized scores a model produces for each vocabulary token before softmax. Sampling operates on the logits after temperature and truncation.',
  },
  {
    term: 'MFU',
    definition:
      'Model FLOPs utilization: achieved model FLOPs divided by the hardware’s peak FLOPs. It is mainly a prefill metric; decode is better judged by bandwidth utilization.',
    aliases: ['Model FLOPs utilization'],
  },
  {
    term: 'MoE',
    definition:
      'Mixture of experts. A router sends each token to a small subset of expert feed-forward blocks, keeping per-token compute sparse while total weight memory and routing costs grow.',
    aliases: ['Mixture of experts'],
  },
  {
    term: 'MQA',
    definition:
      'Multi-query attention. All query heads share a single key/value head, the extreme end of the GQA spectrum and the smallest possible KV cache per layer.',
    aliases: ['Multi-query attention'],
  },
  {
    term: 'PagedAttention',
    definition:
      'A KV-cache layout that stores sequences in fixed-size blocks and maps logical positions through a block table, reducing fragmentation and enabling prefix sharing.',
  },
  {
    term: 'Perplexity',
    definition:
      'The exponent of average cross-entropy per token. Lower is better; it is a common quality check for quantization and small implementation changes.',
  },
  {
    term: 'Prefill',
    definition:
      'The first phase of a request, where the model processes the whole prompt in parallel. It is compute-heavy at high arithmetic intensity and dominates time to first token.',
  },
  {
    term: 'Prefix cache',
    definition:
      'Reusing the KV cache for a prompt prefix that another request already processed. Shared system prompts, tools and documents make it a large TTFT and cost win.',
  },
  {
    term: 'Quantization',
    definition:
      'Representing weights, activations or KV cache with fewer bits, such as INT8, INT4 or FP8. It reduces memory and bandwidth, but quality and kernel support depend on the scheme.',
  },
  {
    term: 'RMSNorm',
    definition:
      'A normalization layer that divides by the root mean square of the activations, then scales by a learned weight. It is cheaper than LayerNorm and common in Llama-style models.',
  },
  {
    term: 'Roofline',
    definition:
      'A performance model that bounds a kernel by peak compute and memory bandwidth. The ridge point sits at peak FLOPs divided by bandwidth; arithmetic intensity decides which limit applies.',
  },
  {
    term: 'RoPE',
    definition:
      'Rotary position embedding. It rotates query and key vectors by position-dependent angles so attention scores depend on relative position.',
  },
  {
    term: 'SLO',
    definition:
      'Service-level objective: a measurable target such as p99 TTFT under 500 ms or 99.9% availability. Goodput is measured against it.',
    aliases: ['Service-level objective'],
  },
  {
    term: 'Softmax',
    definition:
      'The function that turns logits into probabilities: exp(xᵢ) divided by the sum of exp(xⱼ). Numerically stable implementations subtract the maximum logit first.',
  },
  {
    term: 'Speculative decoding',
    definition:
      'A small draft model proposes several tokens and the target model verifies them in one pass. The speedup depends on the acceptance rate and the draft cost; exact verification preserves the target distribution.',
  },
  {
    term: 'SwiGLU',
    definition:
      'A gated feed-forward block that multiplies a SiLU-activated projection by a second linear projection. It is common in modern transformer FFNs.',
  },
  {
    term: 'Temperature',
    definition:
      'A scalar that divides logits before softmax. Lower values sharpen the distribution; higher values flatten it. Temperature changes sampling, not the model’s learned probabilities.',
  },
  {
    term: 'Throughput',
    definition:
      'Work completed per unit time, such as generated tokens per second or requests per second. Prefill and decode throughput should be reported separately.',
  },
  {
    term: 'Tokens per second',
    definition:
      'A generation-rate metric. For decode it is roughly the inverse of TPOT; for prefill it measures prompt processing and should not be mixed with decode speed.',
  },
  {
    term: 'Top-k and top-p',
    definition:
      'Sampling truncation methods. Top-k keeps the k highest-probability tokens; top-p keeps the smallest set whose cumulative probability reaches p. Both reshape the distribution before sampling.',
    aliases: ['Top-k', 'Top-p', 'Nucleus sampling'],
  },
  {
    term: 'TPOT',
    definition:
      'Time per output token, also called inter-token latency (ITL). It is dominated by decode bandwidth, KV-cache reads and scheduling gaps.',
    aliases: ['Time per output token', 'ITL', 'Inter-token latency'],
  },
  {
    term: 'TTFT',
    definition:
      'Time to first token: queueing delay plus prefill plus the first decode step. It is the latency users feel when a response starts.',
    aliases: ['Time to first token'],
  },
  {
    term: 'p50 and p99',
    definition:
      'The median and 99th-percentile of a latency distribution. Reporting only the median hides the tail that users actually experience under load.',
    aliases: ['p50', 'p99', 'Tail latency'],
  },
];
