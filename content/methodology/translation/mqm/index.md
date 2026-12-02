---
title: "MQM"
description: "Rating translation quality by annotating errors with the Multidimensional Quality Metrics framework."
toc: true
---

<!--
DRAFT WORKING FILE. Everything below is outline and options, not page prose.
Sources (Zotero citekeys): lommel2014 (framework paper), freitag2021 (large MQM study),
lommel2024 (typology and scoring models, MQM Council, an advocacy paper).
Items marked [mine] are our own argument, not something the papers say.
-->

MQM (Multidimensional Quality Metrics) is a framework for rating translation quality by marking the errors in a translation.

## Outline

### Intro (no heading)

1. Opening paragraph: the definition sentence above.
2. MQM has two parts, an error typology and a scoring model (lommel2024). It came out of the EU QTLaunchPad project and was built for human and machine translation alike (lommel2014, lommel2024).

### How a translation is annotated

1. The annotator sees source and target, highlights a span, and assigns a category and a severity (freitag2021, Table 1).
2. Guideline rules that change the resulting data (freitag2021, Table 1):
   - Be as fine-grained as possible: two mistranslated words are two errors.
   - If one stretch contains several errors, mark only the most severe.
   - At most five errors per segment.
   - A garbled segment gets a single Non-translation error.
   - Source errors are marked separately.
3. The annotator judges against the document context and the project's specification. An error that does not deviate from the specification is not counted, and MQM identifies errors without assigning blame (lommel2014).
4. MQM also works as a holistic rating: the typology's categories become yes/some/no questions about the text (lommel2014).
5. [mine] A short constructed example of one annotated survey item, as a hand-written table, for the later sections to refer back to.
6. Annotation is expensive: in Freitag's study MQM cost three times as much as a scalar rating (freitag2021, section 3.4).

### Error typology

1. The typology is a hierarchy, and every node can serve as an issue type, so a metric is declared at whatever granularity the evaluation needs (lommel2014). The 2014 hierarchy had 114 types; the current one has seven high-level dimensions, with MQM-Core as a pre-defined subset and MQM-Full as the whole repository (lommel2024). TODO: get the names of the seven dimensions from the MQM site or the paper's scorecard figure.
2. Freitag's subset as a table of category, subcategory, description (freitag2021, Table 2).
3. How much detail to use: only as much as the task needs, because evaluators find fine categories harder to tell apart (lommel2014).
4. [mine] Which categories matter for questionnaires (terminology, register, locale conventions, accuracy of response scales).

### Severity

1. The four levels and what each means (lommel2024, A.3.2): Neutral (preferential changes, no penalty), Minor (limited impact on the content's purpose), Major (serious impact), Critical (makes the content unfit for its purpose; in many systems one critical error fails the sample).
2. Severity is defined by impact on the intended purpose, so the same error can differ in severity across projects.
3. Freitag dropped Critical because the Major/Critical boundary seemed too subjective for general MT (freitag2021).

### Scoring

1. The score is a weighted count: each error counts as severity multiplier times error-type weight. Default multipliers are 0-1-5-25 (lommel2024).
2. The penalty total is divided by the words evaluated, and the raw score is 1 minus that figure (or 100 minus 100 times it). A passing threshold gives pass/fail. Calibrated scores use a reference word count (often 1000) and a threshold chosen to be easy to read (lommel2024).
3. Error-type weights let some categories count more, for example Accuracy above Style for legal content (lommel2024).
4. Freitag's variant, for contrast (freitag2021): Major = 5, Minor = 1, Minor Fluency/Punctuation = 0.1, Non-translation = 25. Segment scores run from 0 to 25 and are averaged over three raters. Weights were picked by how stable the system ranking was under resampling, and different weights gave different stability (Table 3).
5. Weights are conventions, not measurements. Linear scoring also misfits longer texts, because tolerance for errors drops as text length grows, which is why the Council added a non-linear model (lommel2024). One or two sentences only.

### Reliability

1. Raters can disagree on an error's scope, its category, and its severity (lommel2024).
2. Agreement is hard to compute because MQM annotations are variable-length lists of category-and-severity items. Klubička et al. used binary agreement over categories and ignored severity. Freitag binned each rater's segment scores into seven bins and compared the bins (freitag2021).
3. Results as a small table (freitag2021, Table 9): English→German MQM 0.584 vs 0.304 for the scalar rating; Chinese→English 0.412 vs 0.169. Define the scalar rating here in one sentence: a rater gives each segment one number from 0 to 6, with no error marking (freitag2021, section 3.2). This is agreement on score bins, not on the errors themselves.
4. Raters differed in severity and category use: all within ±20% of the mean score in English→German and ±30% in Chinese→English, and in English→German one rater used Style/Awkward more, and rated fewer accuracy errors, than the others (freitag2021, section 4.4).
5. Segment-level disagreement is expected and reliability is meant to hold at the sample level. Roughly 300 words and up is where it stops mattering; below about 250 words they say to use statistical quality control instead (lommel2024). Flag that this is a position paper by MQM Council members.
6. Freitag's raters were professional translators with MQM training (freitag2021). Lommel et al. say training and continuous validation of evaluators improve agreement over time (lommel2024). Link to a general page on agreement statistics, if the site has one (TODO: check).

### Using MQM for survey translation

The papers say nothing about surveys, so everything here is [mine]. The sample-size threshold in the reliability section does not carry over: lommel2024 exempts evaluations that cover the entire text, so it would apply only if a questionnaire is annotated in part (a sampled subset of items).

1. Unlike back-translation, the annotator sees both source and target, so it can catch shifts that back-translation hides.

### LLM-based MQM annotation

Short section. TODO: read kocmi2023 (GEMBA-MQM), gladkoff2026 and almaghout2026 before writing anything. lommel2024 also argues against GenAI annotation (section 3), but it is an advocacy paper, so check its claims against the others.


### References

## Open questions

- Decided: "What it buys and what it costs" is cut. The cost point moved into the annotation section and the scalar rating is defined in Reliability.
- Decided: the worked scoring example is a hand-written table, no R. The page is an index.md.
- Decided: a short LLM section, once the three papers are read.
- Not yet added to `_nav.yml`, so the page is not in the site navigation.
