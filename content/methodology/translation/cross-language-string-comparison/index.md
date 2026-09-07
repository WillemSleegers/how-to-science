---
title: "Cross-Language String Comparison"
description: "How string similarity metrics behave when the texts compared are not in English"
toc: true
---

Comparing a translated questionnaire against its source means comparing two strings, and the [string similarity](../../../statistics/string-similarity/) page covers the metrics for it: Levenshtein counts the character edits between two strings, Jaccard and cosine compare which characters they share, BLEU matches word tokens, and embedding-based metrics compare the meaning a model assigns to each. All of them were developed primarily with English in mind.

BLEU needs word tokens, so it tokenizes correctly in languages where words are separated by spaces; languages without space-delimited words, such as Chinese or Japanese, require a dedicated tokenizer before it can be applied. Levenshtein, Jaccard, and cosine operate on individual characters instead, so word boundaries don't affect them either way. Within space-delimited languages, two features reduce metric reliability: morphological richness and diacritics.

## Morphological richness

Morphology refers to how much a language varies the surface form of a word to express grammatical meaning. In English, a verb has a small number of forms: *walk*, *walks*, *walked*, *walking*. In Turkish, the same root can produce hundreds of forms through suffixation: *evlerinden* ("from their houses") is a single token built from *ev* ("house") plus suffixes for plurality, possession, and case. Arabic works similarly, combining a consonantal root with different vowel patterns to produce words with related but distinct meanings.

BLEU is most affected by morphological richness, because it matches exact word tokens. When two questions express the same idea with different inflected forms, the word tokens may share nothing even though the meaning is the same, so BLEU's n-gram precision drops: bigrams and trigrams in the candidate do not appear verbatim in the reference.

Levenshtein, Jaccard, and cosine are less affected, because as used on the string similarity page all three operate on individual characters rather than words. Shared character sequences still contribute to the score even when inflectional suffixes differ. The scores will underestimate similarity, but less so than a word-level metric like BLEU.

Semantic similarity is the most robust to morphological variation. Different surface forms of the same concept are mapped to nearby vectors, so a morphologically varied paraphrase scores similarly to one with identical word forms.

## Diacritics

Diacritics are marks attached to base letters to indicate pronunciation. When they are inconsistently present across texts, surface metrics treat the same word as two different strings. Polish diacritics appear consistently in standard written text, so the issue mainly arises when comparing across sources with inconsistent encoding. Arabic vowel markers are optional and frequently omitted, meaning the same word can appear with or without them across different sources.

Levenshtein counts each diacritic as a character, so a word written with and without diacritics has a non-zero distance. Jaccard and cosine are similarly affected: the character set or frequency vector shifts when diacritical characters appear or disappear. BLEU is affected at the token level: a diacritised and an undiacritised form of the same word will not match.

When texts are inconsistently diacritised, stripping diacritics before any comparison avoids this. For Arabic:

```r
strip_arabic_diacritics <- function(x) {
  str_remove_all(x, "[ً-ٰٟ]")
}
```

Semantic similarity is largely robust to diacritics. Embedding models are trained on text with both diacritised and undiacritised forms and typically map both variants to nearby vectors.
