---
title: "From Guth–Maynard to a Lean-Checked Proof: The Recent Riemann Hypothesis Debates"
date: 2026-11-26T04:13:01.563Z
updated: 2026-11-26T04:21:40.306Z
tags: ["science"]
lang: en
description: "As of 26 November 2026, a machine-checked proof of the Riemann hypothesis (RH) exists, yet the problem remains officially open. On 20 November 2026, Levent Alpöge released a…"
words: 2461
notion: "https://app.notion.com/p/42423fddc7bf818289d8d765a4712d25"
---
As of 26 November 2026, a machine-checked proof of the Riemann hypothesis (RH) exists, yet the problem remains officially open. On 20 November 2026, Levent Alpöge released a Lean proof developed with Anthropic's Claude. The Lean and Mathlib communities certified its statement within a day, while the Clay Mathematics Institute still lists the problem as unsolved (Cairn Commons, 2026; Effortless Math, 2026a, 2026b). That gap between formal certainty and institutional recognition is where the current debate lives.

Riemann's 1859 conjecture states that every nontrivial zero of the zeta function has real part 1/2, which would give the most regular possible distribution of primes (Encyclopaedia Britannica, 2026). For over a century, progress came in partial results: zero-free regions, zero-density bounds, and lower bounds on the share of zeros on the critical line. Between mid-2024 and late 2026, each of these fronts moved sharply, first through human work and then, increasingly, through AI systems.

---

### Prelude: a famous failure and a real breakthrough

The modern climate of skepticism was set in September 2018. At the Heidelberg Laureate Forum, Michael Atiyah announced a "simple proof" of RH resting on proof by contradiction (Freeman, 2018). The five-page write-up depended on an unpublished companion paper, and specialists quickly judged it incorrect or, at best, far from complete (Gizmodo, 2018). The episode reinforced a norm that would matter again in 2026: reputation does not substitute for checkable argument.

Genuine progress arrived in May 2024 from a different direction. Larry Guth (MIT) and James Maynard (Oxford) proved new large-value estimates for Dirichlet polynomials and derived the zero-density bound $N(\sigma, T) \le T^{30(1-\sigma)/13 + o(1)}$, with asymptotics for primes in short intervals of length $x^{17/30 + o(1)}$ (Guth & Maynard, 2026). It was the first substantial improvement on Ingham's 1940 bound, beating a record more than 80 years old (Cepelewicz, 2024). Terence Tao called it a remarkable breakthrough, though still very far from resolving the conjecture (Scientific American, 2024). This was the template of incremental, human-verified progress against which later AI claims would be measured.

A smaller episode foreshadowed the formal-verification debates. In April 2025, a purported Lean "proof" of RH was dismissed on the Lean community chat by David Loeffler, who noted that it was not a proof of RH or of anything remotely like it (Lean Prover Community, 2025). A proof assistant certifies only the statement actually written, so the match between formal and informal statements became a central checkpoint.

---

### August 2026: two-thirds of the zeros on the line

On 10 August 2026, Anthropic reported that an unreleased research version of Claude had raised the proven lower bound on the share of zeta zeros on the critical line (Anthropic, 2026). The paper, credited to Claude as author, proves unconditionally that at least two-thirds of the zeros are simple and on the line (Claude, 2026); the optimised constant is about 67.25%, up from the 41.6% established by Pratt and colleagues in 2020 (Wikipedia contributors, 2026).

Jarred Sumner, a non-mathematician on Anthropic's staff, had asked Claude to "take a real stab" at RH and left the mathematical choices to the model. Ralph Furman and Levent Alpöge studied the result, Brian Conrey and Dan Goldston examined the paper, and a Lean formalisation passed the standard comparator tool (Anthropic, 2026). James Maynard judged that the AI had made a genuinely interesting contribution, yet saw no pathway from such methods to RH itself (Scientific American, 2026).

---

### October 2026: the quasi-Riemann hypothesis

On 6 October 2026, OpenAI released a large batch of machine-generated manuscripts, one claiming to settle the quasi-Riemann hypothesis, the weaker statement that all nontrivial zeros avoid a fixed strip near the edges (Kakaes, 2026). One version confined the zeros to real parts between 1/8 and 7/8 in 199 Lean-verified pages; a second, 49-page version gave 1/12 to 11/12. Maksym Radziwiłł, Alexander Dunn, Peter Sarnak, Michael Rubinstein and Jared Duker Lichtman examined it, and experts largely agreed it is correct. Lichtman called it the most significant AI-for-mathematics achievement so far; Sarnak declined to treat it as a theorem until humans had checked every detail (Kakaes, 2026).

---

### 20 November 2026: two proofs in one day

On 20 November 2026, two independent claims of RH appeared within hours, one formally verified and machine-assisted, the other handwritten and unverified (Effortless Math, 2026b).

Levent Alpöge posted a four-page note and a Lean 4 archive of 175,187 files, about 17.4 million lines, built on a pinned Mathlib (Cairn Commons, 2026). The main theorem, <code>riemannHypothesis : RiemannHypothesis</code>, uses Mathlib's pre-existing definition; the archive also claims the generalised Riemann hypothesis for all Dirichlet L-functions. The work ran from 6 October to 16 November. The note's claim that an informal write-up would exceed 250,000 pages was later described by Alpöge as a joke (Interesting Engineering, 2026). He describes the method as a descendant of Stepanov's argument using theta lifts, with Claude contributing key steps (Effortless Math, 2026b). On 21 November the Lean and Mathlib communities, endorsed by the Lean FRO and the Mathlib Initiative, confirmed that the theorem matches Mathlib's vetted statement of RH (Weisstein, 2026). Independent kernels, Andrew Sutherland and Michael Rubinstein then accepted the proof, and Lean's default and paranoid kernels completed full checks on 22 and 23 November (Cairn Commons, 2026).

The second claim came from Alessandro Maria Masullo, a former Stanford doctoral student of Brian Conrad. Ravi Vakil posted Masullo's roughly 940-page manuscript on his Stanford blog, describing it as entirely human work (Effortless Math, 2026b). It claims the generalised hypothesis for Hecke L-functions over every number field via a trace formula. Within about eight hours Vakil noted reported problems; later audits disputed the central trace formula, and Masullo himself called the draft unfit for submission.

---

### After the announcement: audits, a reading guide and a clarification

Within five days, one expository guide and three independent code audits had examined Alpöge's archive. They converge on one finding: the geometric and Langlands-style scaffolding named throughout the code does little or no work on the path to the final theorem. They diverge sharply on what follows.

On 21 November, Manvir Jaswal (Toronto) posted a guide tracing the declarations from <code>Main.lean</code> back to their inputs in classical terms (Jaswal, 2026). On his reconstruction, the argument reduces RH to the non-vanishing of primitive Dirichlet L-functions for Re s > 1/2, converts window bounds on prime sums into zero-free half-planes through a Landau-type criterion, and proves the window bound along a chain of roughly √x theta lifts using a slope inequality, near-orthogonality and a covolume bound. Jaswal read the statements, not the proofs, and did not compile the archive. He records that two custom tactics assign proof terms without the elaborator's usual check, that the archive's Galois and local-parameter inputs are weaker than the published theorems, and that several intermediate statements have no known reference.

Richard Vigslist of Nuvira Technologies posted the first formal audit on 23 November (Vigslist, 2026b). He confirms that the top-level statements are Mathlib's own statements of RH and GRH, that the archive has no <code>sorry</code> or added axioms, and that independent kernels accept it. He does not claim the derivation fails. His eight findings document a gap between names and content: a central length equality discharged by definitional unfolding, a geometry predicate true for all inputs, and a stored length closed by reflexivity.

A third, independent red-team review by Chris Pang was reported by Vigslist on 25 November (Vigslist, 2026a). Pang reportedly located the same always-true predicate (<code>OverIx.lean</code>, line 19), flagged a Selmer-class condition as an obligation rather than a violation, and found no counterexample to the released theorem. These details rest on Vigslist's summary.

Jenny Lorraine Nielsen (Center for Topological Physics) drew the strongest conclusion, declaring the proof invalid and circular (Nielsen, 2026). Her evidence is extensive: the constant-true predicate <code>anyGeometry</code> occurs 118 times in 24 files, the divisor "geometry" is a degenerate model whose lattice-to-sections map is zero, and the divisor height is overwritten with an explicit formula, <code>hExpl6</code>, so the height equation closes by <code>rfl</code>. From this she concludes that the formal comparison is "Riemann to Riemann."

Her conclusion, however, may go further than the evidence she presents, and three features of the manuscript invite caution. The appendix intended to reproduce the pattern states a theorem that takes <code>RiemannHypothesis</code> as a hypothesis, whereas Alpöge's final theorem has none, so the demonstration may not capture the same situation. Her Section 8 also acknowledges that, once the height is eliminated, the remaining inequalities carry the numerical content of the deduction, which she attributes to roughly forty analytic estimates. Finally, <code>hExpl6</code> appears to be built from analytic size data rather than from RH itself. On this reading, her findings may lend more support to Vigslist's narrower thesis, that the geometry is inert and the operative argument is analytic, which would be consistent with Jaswal's reconstruction. Whether the circularity charge holds is a question that independent specialists are better placed to settle.

Alpöge responded on X on 23 November in a post headed "Stupid things I did" (Interesting Engineering, 2026). He said the 250,000-page figure was a joke, apologised for the confusion, and acknowledged that the Lean submission contains considerable unnecessary material that proved hard to clean up. Replying to criticism of the write-up, he called clear exposition a long-standing difficulty and suggested much of the argument could be simplified away. He did not retract the claim. Headlines that cast the post as admitting the proof "was a joke" misreport it: the joke concerned the page count, and the apology concerned clarity and code hygiene, not validity.

---

### The fault lines

The dispute is no longer whether the formal proof is valid but what its validity means. The first question is understanding. Kevin Buzzard has stressed that nobody yet knows why the theorem is true, and Terence Tao called it an enormous Lean-only proof that will take time to digest (Cairn Commons, 2026). The Association for Human Mathematics argued that an incomprehensible proof does not advance mathematics as human work does.

The second is trust in verification. Sutherland regards a hidden flaw in the formal proof as very unlikely (Cairn Commons, 2026). The November audits sharpened the distinction: a kernel-accepted proof can be valid while its names, structures and announced strategy misdescribe what it actually proves (Jaswal, 2026; Vigslist, 2026b).

The third is credit. The same-day release of two claims raised priority concerns, and the division of credit between Alpöge and Claude remains contested (Effortless Math, 2026b). The fourth is institutional. The Clay Millennium Prize requires publication and at least two years of general acceptance, so no award is possible before late 2028 (Cairn Commons, 2026). Until then, RH occupies an unusual status: formally verified, institutionally open, and conceptually unexplained.

---

### Timeline

| Date | Event | Source |
| --- | --- | --- |
| 1859 | Riemann states the hypothesis | Encyclopaedia Britannica (2026) |
| 1940 | Ingham's zero-density bound, unbeaten for 80+ years | Cepelewicz (2024) |
| 2000 | Clay Institute offers \$1 million Millennium Prize | Encyclopaedia Britannica (2026) |
| 24 Sep 2018 | Atiyah's claimed "simple proof"; widely rejected | Freeman (2018) |
| 2020 | Share of zeros on the critical line raised to 41.6% | Wikipedia contributors (2026) |
| May 2024 | Guth–Maynard zero-density bound posted | Guth & Maynard (2026) |
| 23 Apr 2025 | Purported Lean "proof" rejected on Lean Zulip | Lean Prover Community (2025) |
| 10 Aug 2026 | Claude proves about 67.25% of zeros simple and on the line | Anthropic (2026) |
| 6 Oct 2026 | OpenAI releases quasi-Riemann manuscripts | Kakaes (2026) |
| 6 Oct–16 Nov 2026 | Alpöge and Claude develop the Lean proof | Cairn Commons (2026) |
| 19 Oct 2026 | Experts largely accept the quasi-RH result | Kakaes (2026) |
| 20 Nov 2026 | Alpöge posts note and 17-million-line Lean proof | Cairn Commons (2026) |
| 20 Nov 2026 | Vakil posts Masullo's \~940-page manuscript; problems flagged | Effortless Math (2026b) |
| 21 Nov 2026 | Lean FRO and Mathlib Initiative certify the statement | Weisstein (2026) |
| 21 Nov 2026 | Jaswal's reading guide traces the Lean chain | Jaswal (2026) |
| 22 Nov 2026 | Lean default kernel accepts the full export | Cairn Commons (2026) |
| 23 Nov 2026 | Paranoid kernel accepts; Vigslist audit posted | Cairn Commons (2026); Vigslist (2026b) |
| 23 Nov 2026 | Alpöge calls the page count a joke and apologises | Interesting Engineering (2026) |
| 24 Nov 2026 | Clay still lists RH as open | Cairn Commons (2026) |
| 25 Nov 2026 | Nielsen declares the proof invalid; Vigslist reports Pang's red team | Nielsen (2026); Vigslist (2026a) |

---

### References

Anthropic. (2026, August 10). <i>Learning more about Claude's mathematical capabilities</i>. [https://www.anthropic.com/research/riemann-zeta](https://www.anthropic.com/research/riemann-zeta)

Cairn Commons. (2026, November 24). <i>Has the Riemann hypothesis been proved? Status on 24 November 2026</i>. [https://cairn-commons.com/guides/riemann-hypothesis-proof-claim-november-2026](https://cairn-commons.com/guides/riemann-hypothesis-proof-claim-november-2026)

Cepelewicz, J. (2024, July 15). 'Sensational' proof delivers new insights into prime numbers. <i>Quanta Magazine</i>. [https://www.quantamagazine.org/sensational-proof-delivers-new-insights-into-prime-numbers-20240715/](https://www.quantamagazine.org/sensational-proof-delivers-new-insights-into-prime-numbers-20240715/)

Claude. (2026). <i>More than two thirds of the zeros of the Riemann zeta function lie on the critical line</i> \[Preprint\]. Anthropic. [https://www-cdn.anthropic.com/564f962e60643842f5fcb4a17c9dbc8f608f1c37.pdf](https://www-cdn.anthropic.com/564f962e60643842f5fcb4a17c9dbc8f608f1c37.pdf)

Effortless Math. (2026a). <i>Riemann hypothesis solved? What's verified in 2026</i>. [https://www.effortlessmath.com/blog/riemann-hypothesis-explained/](https://www.effortlessmath.com/blog/riemann-hypothesis-explained/)

Effortless Math. (2026b). <i>Two Riemann hypothesis proofs: Claude vs Masullo (2026)</i>. [https://www.effortlessmath.com/blog/riemann-hypothesis-two-proofs/](https://www.effortlessmath.com/blog/riemann-hypothesis-two-proofs/)

Encyclopaedia Britannica. (2026). Riemann hypothesis. In <i>Encyclopædia Britannica</i>. [https://www.britannica.com/science/Riemann-hypothesis](https://www.britannica.com/science/Riemann-hypothesis)

Freeman, D. (2018, September 24). Retired mathematician rocks math world with claim that he's solved \$1 million problem. <i>NBC News</i>. [https://www.nbcnews.com/mach/science/retired-mathematician-rocks-math-world-claim-he-s-solved-1-ncna914046](https://www.nbcnews.com/mach/science/retired-mathematician-rocks-math-world-claim-he-s-solved-1-ncna914046)

Gizmodo. (2018). \[Report on mathematicians' skepticism of Atiyah's claimed proof\]. [https://gizmodo.com/mathematicians-skeptical-of-supposed-million-dollar-pro-1829301425](https://gizmodo.com/mathematicians-skeptical-of-supposed-million-dollar-pro-1829301425)

Guth, L., & Maynard, J. (2026). New large value estimates for Dirichlet polynomials. <i>Annals of Mathematics, 203</i>(2). [https://annals.math.princeton.edu/2026/203-2/p06](https://annals.math.princeton.edu/2026/203-2/p06)

Interesting Engineering. (2026, November 23). 250,000-page Riemann hypothesis proof 'was a joke,' Anthropic mathematician says. <i>Interesting Engineering</i>. [https://interestingengineering.com/ai-robotics/anthropic-mathematician-riemann-proof-joke](https://interestingengineering.com/ai-robotics/anthropic-mathematician-riemann-proof-joke)

Jaswal, M. (2026). <i>The Riemann hypothesis for Dirichlet L-functions \[after Levent Alpöge\]</i> (Version 1) \[Preprint\]. [https://hexagonmath.org/pdf/2611.00799v1](https://hexagonmath.org/pdf/2611.00799v1)

Kakaes, K. (2026, October 19). AI proved the quasi-Riemann hypothesis. What happens now? <i>Quanta Magazine</i>. [https://quantamagazine.org/ai-proved-the-quasi-riemann-hypothesis-what-happens-now-20261019](https://quantamagazine.org/ai-proved-the-quasi-riemann-hypothesis-what-happens-now-20261019)

Lean Prover Community. (2025, April 23). <i>Lean formalization of the Riemann hypothesis – open for test</i> \[Zulip chat archive\]. [https://leanprover-community.github.io/archive/stream/116395-maths/topic/Lean.20Formalization.20of.20the.20Riemann.20Hypothesis.20.E2.80.93.20Open.20for.20Test.html](https://leanprover-community.github.io/archive/stream/116395-maths/topic/Lean.20Formalization.20of.20the.20Riemann.20Hypothesis.20.E2.80.93.20Open.20for.20Test.html)

Nielsen, J. L. (2026). <i>The invalidity of Alpöge's proof of the Riemann hypothesis: How the height comparison reduces the argument to a tautology</i> \[Unpublished manuscript\]. PhilArchive. [https://philpapers.org/rec/NIEIOT-2](https://philpapers.org/rec/NIEIOT-2)

Scientific American. (2024). The biggest problem in mathematics is finally a step closer to being solved. <i>Scientific American</i>. [https://scientificamerican.com/article/the-riemann-hypothesis-the-biggest-problem-in-mathematics-is-a-step-closer](https://scientificamerican.com/article/the-riemann-hypothesis-the-biggest-problem-in-mathematics-is-a-step-closer)

Scientific American. (2026). No, Anthropic's AI didn't just solve math's hardest problem. <i>Scientific American</i>. [https://scientificamerican.com/article/no-ai-didnt-just-solve-the-thorniest-problem-in-math](https://scientificamerican.com/article/no-ai-didnt-just-solve-the-thorniest-problem-in-math)

Vigslist, R. \[@NuviraTech\]. (2026a, November 25). <i>A third person has entered the chat</i> \[Post\]. X. [https://x.com/NuviraTech/status/2125433746975281283](https://x.com/NuviraTech/status/2125433746975281283)

Vigslist, R. (2026b). <i>An audit of the claimed Lean proof of the Riemann hypothesis: Eight findings, with addresses</i> \[Preprint\]. Zenodo. [https://doi.org/10.5281/zenodo.24489395](https://doi.org/10.5281/zenodo.24489395)

Weisstein, E. W. (2026). Riemann hypothesis. In <i>MathWorld—A Wolfram web resource</i>. [https://mathworld.wolfram.com/RiemannHypothesis.html](https://mathworld.wolfram.com/RiemannHypothesis.html)

Wikipedia contributors. (2026). Riemann hypothesis. In <i>Wikipedia</i>. [https://en.wikipedia.org/wiki/Riemann\_hypothesis](https://en.wikipedia.org/wiki/Riemann_hypothesis)
