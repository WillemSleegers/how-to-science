---
title: Comparing String Similarity
description: >-
  Comparing strings with edit-distance, n-gram, and embedding-based similarity
  metrics
toc: true
toc-depth: 3
---


- [Edit distance](#edit-distance)
  - [Levenshtein similarity](#levenshtein-similarity)
  - [Other character-level metrics](#other-character-level-metrics)
  - [WER](#wer)
  - [TER](#ter)
- [n-gram](#n-gram)
  - [Jaccard similarity](#jaccard-similarity)
  - [Cosine similarity](#cosine-similarity)
  - [BLEU](#bleu)
  - [ROUGE](#rouge)
  - [METEOR](#meteor)
  - [CHRF](#chrf)
  - [Other n-gram metrics](#other-n-gram-metrics)
- [Embedding](#embedding)
  - [Whole-string cosine](#whole-string-cosine)
  - [BERTScore](#bertscore)
  - [Other embedding metrics](#other-embedding-metrics)
- [Choosing a metric](#choosing-a-metric)
- [Item-level vs. document-level](#item-level-vs-document-level)

<details class="code-fold">
<summary>Code</summary>

``` r
library(tidyverse)
library(stringdist)
library(ditto)

options(digits = 2)
```

</details>

String similarity metrics reduce the comparison between two pieces of text to a single number, making it possible to rank, filter, or aggregate comparisons at scale.

These metrics fall into three categories, distinguished by what counts as similar. Edit distance metrics count the insertions, deletions, and substitutions needed to turn one string into the other, whether applied character by character or word by word. n-gram metrics cut both strings into short sequences of characters or words and compare which sequences the two have in common, wherever in the string they appear. Embedding-based metrics set aside the surface text and compare the meaning a language model assigns to each string.

The examples below show how to compute various metrics in R, using the `stringdist` package and the development version of the `ditto` package. A few more peripheral metrics have no R implementation and are described without code.

## Edit distance

Any string can be turned into any other by a series of small changes: inserting a character, deleting one, or replacing one with another. An edit distance is the number of changes that takes. Two strings that are nearly the same need only a few, while two with nothing in common need about as many changes as the longer one has characters, so a lower count means a more similar pair.

### Levenshtein similarity

The Levenshtein distance counts the smallest number of single-character edits (insertions, deletions, or substitutions) needed to turn one string into the other. Turning `"next"` into `"text"` requires one substitution, replacing `'n'` with `'t'`, so the distance is 1.

Raw counts are hard to compare across strings of different lengths. One edit in a 4-character string is a larger change than one edit in a 40-character string. `stringsim()` normalizes the distance by dividing by the length of the longer string, producing a 0–1 score where 1 means identical and 0 means completely different.

Both `"next"` and `"text"` have 4 characters, so the normalized similarity is 1 − 1/4 = **0.75**. The table below shows more examples.

<details class="code-fold">
<summary>Code</summary>

``` r
tribble(
  ~a                 , ~b                , ~note                      ,
  "agree"            , "agree"           , "identical"                ,
  "next"             , "text"            , "one substitution (n → t)" ,
  "agree"            , "agreed"          , "one insertion (add d)"    ,
  "agree"            , "disagree"        , "prefix insertion (dis–)"  ,
  "completely agree" , "completely agre" , "typo (missing e)"         ,
  "agree"            , "skip"            , "no characters in common"
) |>
  mutate(similarity = stringsim(a, b, method = "lv"))
```

</details>

| a                | b               | note                     | similarity |
|:-----------------|:----------------|:-------------------------|-----------:|
| agree            | agree           | identical                |       1.00 |
| next             | text            | one substitution (n → t) |       0.75 |
| agree            | agreed          | one insertion (add d)    |       0.83 |
| agree            | disagree        | prefix insertion (dis–)  |       0.62 |
| completely agree | completely agre | typo (missing e)         |       0.94 |
| agree            | skip            | no characters in common  |       0.00 |

### Other character-level metrics

Several other edit-distance metrics count character-level edits, as Levenshtein does, and each adds an assumption that Levenshtein does not make: that differences come from swapped adjacent characters, that the two strings are the same length, that a shared start counts for more than a shared ending, or that substitutions should cost double. Each assumption pays off in the setting it was built for, such as typo correction, fixed-format codes, or name matching. When differences can fall anywhere, none of them buys anything over plain Levenshtein.

Optimal string alignment (OSA) extends Levenshtein by treating a transposition (swapping two adjacent characters) as a single edit rather than two substitutions: `"teh"` is one transposition from `"the"`, so OSA assigns it a distance of 1 where Levenshtein assigns 2. Each character position can only be involved in one edit, so cascading transpositions still require multiple steps. Damerau-Levenshtein lifts that restriction and allows cascading transpositions; the two metrics agree on most inputs and only diverge on strings where the same character would need to be involved in multiple edits. Available as `method = "osa"` and `method = "dl"`.

Hamming distance counts positions where two same-length strings differ, character by character. It only applies to strings of equal length, which rules out most open-ended text but fits fixed-format strings such as coded response options. Available as `method = "hamming"`.

LCS distance allows only insertions and deletions, not substitutions, so a single substitution costs two operations instead of one. LCS distances are always at least as large as Levenshtein distances on the same pair. Available as `method = "lcs"`.

Jaro-Winkler counts how many characters in one string appear within a matching window of the other, discounts matches that appear in a different order, and then adds a bonus when the two strings share an identical prefix. That prefix weighting makes it a common choice for matching personal names, where a shared start (“Jon”, “Jonathan”) is a stronger signal than a shared ending, but it adds little when comparing full sentences or paragraphs, where prefix position carries no special meaning. Available as `method = "jw"`, but the prefix bonus is off by default: at `p = 0` the score for “Jon” and “Jonathan” is 0.79, and setting `p = 0.1` raises it to 0.85.

### WER

Word error rate (WER) applies edit distance at the word level rather than the character level. The count of word-level edits needed to turn the candidate into the reference is divided by the number of reference words. Take the reference “to what extent do you agree with the statement,” nine words long, against the candidate “to what extent do you agree with this statement.” The two differ in exactly one position: “this” where the reference has “the.” That single substitution is the only edit needed, so WER = 1/9 ≈ **0.11**.

Levenshtein similarity divides by the longer of the two strings, which bounds it between 0 and 1. WER divides by the reference, whichever string is longer, so a candidate that needs more edits than the reference has words scores above 1. Scoring the candidate “to what extent do you agree with the statement” against the three-word reference “do you agree” takes six insertions, so WER = 6/3 = **2**.

That difference comes from the fields the two metrics were built for, not from characters versus words. `stringdist`’s Levenshtein similarity comes from record linkage, where two entries are matched against each other and neither is the correct one, so the denominator has to treat both the same. WER comes from speech recognition, where there is always a reference transcript, and dividing by it is what lets errors be added up across many sentences.

Neither pairing is forced. Character-level edits can be divided by the reference length just as well: `stringsim()` has no option for it, but `stringdist()` returns the raw distance, which you can normalize yourself. The question to ask is whether the two strings are peers or one is the standard the other should match.

### TER

TER (Translation Edit Rate) adds one operation to word error rate: moving a contiguous block of words to a different position counts as a single edit, called a shift, no matter how far the block moves or how many words it contains. Take the reference “for each statement indicate how strongly you agree” against the candidate “indicate how strongly you agree for each statement,” which says the same thing with the opening phrase moved to the end. That move is one shift, so TER = 1/8 ≈ **0.13**. Without shifts, “for each statement” has to be deleted from the front and inserted again at the end, six edits rather than one, which `wer()` scores as 6/8 = **0.75**.

A candidate can usually be reordered in many different ways, and finding the combination of shifts that reaches the reference in the fewest edits would mean checking an unmanageable number of them. Implementations settle for a good-enough answer instead: apply whichever single shift lowers the edit count the most, then look again, and stop once no shift lowers it further. That is not guaranteed to find the smallest possible number of edits, and implementations do not all search in the same way, so the same pair can score differently depending on the tool.

The table below applies both metrics to the four candidates used throughout this page, plus a reordered candidate:

``` r
ref_ter <- "to what extent do you agree with the statement"

tribble(
  ~candidate                                        , ~note              ,
  "to what extent do you agree with the statement"  , "identical"        ,
  "to what extent do you agree with this statement" , "one word differs" ,
  "with the statement to what extent do you agree"  , "reordered"        ,
  "how much do you agree with the statement"        , "paraphrase"       ,
  "what is your date of birth"                      , "unrelated"
) |>
  mutate(
    wer = map_dbl(candidate, wer, reference = ref_ter),
    ter = map_dbl(candidate, ter, reference = ref_ter)
  ) |>
  select(candidate, note, wer, ter)
```

| candidate                                       | note             |  wer |  ter |
|:------------------------------------------------|:-----------------|-----:|-----:|
| to what extent do you agree with the statement  | identical        | 0.00 | 0.00 |
| to what extent do you agree with this statement | one word differs | 0.11 | 0.11 |
| with the statement to what extent do you agree  | reordered        | 0.67 | 0.11 |
| how much do you agree with the statement        | paraphrase       | 0.33 | 0.33 |
| what is your date of birth                      | unrelated        | 0.89 | 0.89 |

The two metrics agree everywhere except the reordered candidate. WER has to delete “with the statement” from the front of the candidate and insert it again at the end, six edits for 6/9 = 0.67, while TER moves the block in one shift for 1/9 = 0.11.

## n-gram

A second way to compare two strings is to cut both into small pieces and count the pieces they have in common. Each piece is n consecutive characters or words, called an n-gram: “agree” cut into pieces of three gives “agr”, “gre”, “ree”. Nothing is aligned and nothing is turned into anything else, so a piece counts wherever it appears. That makes the comparison indifferent to order, except for the order held inside each piece.

### Jaccard similarity

Jaccard ignores how often each piece appears, so a string becomes the set of distinct pieces it contains. By default the pieces are single characters, and `stringsim()`’s `q` argument sets how many characters each piece holds. The similarity is the size of the intersection divided by the size of the union: the pieces present in both strings, divided by all distinct pieces across both. Identical sets score 1, and strings sharing no pieces score 0.

Take `"yes"` and `"yet"` at `q = 1`, where each piece is a single character. Their sets are {y, e, s} and {y, e, t} (3 pieces each). The intersection is {y, e} (2 pieces). The union is all 4 distinct pieces across both: {y, e, s, t}. The similarity score 2/4 = **0.5**.

<details class="code-fold">
<summary>Code</summary>

``` r
tribble(
  ~a                           , ~b                           , ~note                              ,
  "completely agree"           , "completely agree"           , "identical"                        ,
  "completely agree"           , "strongly agree"             , "one word differs"                 ,
  "completely agree"           , "not applicable"             , "no words shared"                  ,
  "neither agree nor disagree" , "disagree nor agree neither" , "same characters, different order" ,
  "strongly strongly agree"    , "strongly agree"             , "repetition ignored"
) |>
  mutate(
    q1 = stringsim(a, b, method = "jaccard"),
    q3 = stringsim(a, b, method = "jaccard", q = 3)
  )
```

</details>

| a | b | note | q1 | q3 |
|:---|:---|:---|---:|---:|
| completely agree | completely agree | identical | 1.00 | 1.00 |
| completely agree | strongly agree | one word differs | 0.64 | 0.30 |
| completely agree | not applicable | no words shared | 0.53 | 0.00 |
| neither agree nor disagree | disagree nor agree neither | same characters, different order | 1.00 | 0.82 |
| strongly strongly agree | strongly agree | repetition ignored | 1.00 | 0.86 |

At `q = 1` only the character set matters, so `"neither agree nor disagree"` and `"disagree nor agree neither"` come out identical, and “strongly” appearing twice counts the same as once. Three-character pieces span word boundaries, so they change when words move. “nor disagree” contributes `"r d"` and `" di"`, and both disappear once the words are rearranged, which is why the reordered pair no longer scores 1. Repetition itself is still discarded either way, since a set records which pieces occur and never how many times. The repeated pair drops to 0.86 for the same reason the reordered pair drops: pieces that span a word boundary. The join in “strongly strongly” adds `"y s"` and `" st"`, so the two strings share 12 of 14 pieces.

### Cosine similarity

Cosine similarity counts how often each character appears in each string, then asks whether the two strings have similar distributions. If the same characters show up with similar frequency in both strings, the score is high. If the distributions are very different, the score is low.

For `"agree"` and `"disagree"`, the character frequencies are {a:1, e:2, g:1, r:1} and {a:1, d:1, e:2, g:1, i:1, r:1, s:1}. The dot product is (1×1) + (2×2) + (1×1) + (1×1) = 7. The magnitude of each frequency vector is √(1²+2²+1²+1²) = √7 ≈ 2.65 and √(1²+2²+1²+1²+1²+1²+1²) = √10 ≈ 3.16. The similarity score is 7 / (2.65 × 3.16) ≈ **0.84**. The score is high because all of `"agree"`’s characters appear in `"disagree"` with the same frequency.

<details class="code-fold">
<summary>Code</summary>

``` r
tribble(
  ~a                 , ~b                    , ~note                                               ,
  "completely agree" , "completely agree"    , "identical"                                         ,
  "completely agree" , "completely disagree" , "share almost all characters; 'd', 'i', 's' differ" ,
  "agree"            , "disagree"            , "'agree' characters are a subset of 'disagree'"     ,
  "agree"            , "next"                , "share only the letter 'e'"                         ,
  "yes"              , "yesterday"           , "all characters of 'yes' appear in 'yesterday'"
) |>
  mutate(similarity = stringsim(a, b, method = "cosine"))
```

</details>

| a | b | note | similarity |
|:---|:---|:---|---:|
| completely agree | completely agree | identical | 1.00 |
| completely agree | completely disagree | share almost all characters; ‘d’, ‘i’, ‘s’ differ | 0.95 |
| agree | disagree | ‘agree’ characters are a subset of ‘disagree’ | 0.84 |
| agree | next | share only the letter ‘e’ | 0.38 |
| yes | yesterday | all characters of ‘yes’ appear in ‘yesterday’ | 0.80 |

### BLEU

BLEU (Bilingual Evaluation Understudy) cuts both strings into pieces of consecutive words and measures the fraction of the candidate’s pieces that turn up in the reference. Measuring in that direction makes BLEU a precision score: it asks how much of the candidate is in the reference, not how much of the reference the candidate covers. It was built for evaluating machine translation, where the candidate is a system’s output and the reference a human translation.

BLEU combines three ideas. First, *n-gram precision*: it checks matches at several lengths, from single words (unigrams) to pairs (bigrams), triples (trigrams), and longer sequences. Matching longer sequences is a stronger signal than matching single words, because the candidate would have to produce multiple words in exactly the right order. The standard implementation uses up to 4-grams. Second, *clipping*: each reference word can only be credited once, preventing a candidate that repeats a single word from scoring artificially high. Third, a *brevity penalty*: candidates shorter than the reference are penalized, since short strings have fewer n-grams to get wrong. For short strings, `max_n` is capped at the length of the shorter string, so a two-word label like “completely agree” is scored on unigrams and bigrams, not penalized for lacking 4-grams.

Take the reference “to what extent do you agree with the statement” against the candidate “how much do you agree with the statement,” which replaces “to what extent” with “how much.” Six of the candidate’s eight words appear in the reference, so its unigram precision is 6/8. The two new words also break every longer piece that contains them: 5 of the candidate’s 7 bigrams appear in the reference, 4 of its 6 trigrams, and 3 of its 5 4-grams. BLEU combines the four precisions with a geometric mean, (6/8 × 5/7 × 4/6 × 3/5)^(1/4) ≈ 0.68. The candidate is one word shorter than the reference, so the brevity penalty applies. It equals exp(1 − reference length / candidate length), here exp(1 − 9/8) ≈ 0.88, and the score is 0.68 × 0.88 ≈ **0.60**. Because the precisions are multiplied, a single length with no matches at all sets the whole score to 0.

The `bleu()` function from `ditto` takes a candidate string and a reference and returns a score between 0 and 1; the table below shows several examples.

``` r
ref_bleu <- "to what extent do you agree with the statement"

tribble(
  ~candidate                                        , ~note              ,
  "to what extent do you agree with the statement"  , "identical"        ,
  "to what extent do you agree with this statement" , "one word differs" ,
  "how much do you agree with the statement"        , "paraphrase"       ,
  "what is your date of birth"                      , "unrelated"
) |>
  mutate(bleu = map_dbl(candidate, bleu, reference = ref_bleu)) |>
  select(candidate, note, bleu)
```

| candidate                                       | note             | bleu |
|:------------------------------------------------|:-----------------|-----:|
| to what extent do you agree with the statement  | identical        | 1.00 |
| to what extent do you agree with this statement | one word differs | 0.75 |
| how much do you agree with the statement        | paraphrase       | 0.60 |
| what is your date of birth                      | unrelated        | 0.00 |

BLEU is a poor fit for strings only a few words long. On a two-word item like “completely agree”, the score is 1 for an exact match and 0 for any other two-word candidate, since one differing word leaves no matching bigram. Capping max_n avoids penalizing such an item for lacking 4-grams, but the score still rests entirely on that one bigram.

### ROUGE

ROUGE-n is the recall-oriented counterpart to BLEU, computed at a chosen n-gram order: ROUGE-1 counts single words (unigrams), ROUGE-2 counts word pairs (bigrams), and so on. ROUGE-n asks the reverse: what fraction of the reference’s n-grams appear in the candidate. BLEU’s brevity penalty docks a candidate for being short, but nothing in BLEU says which reference content is missing. ROUGE-n measures that directly.

ROUGE-L replaces n-gram counts with the longest common subsequence: the longest set of words both strings contain in the same order, ignoring anything in between. Five words of “do you agree with the statement” survive inside “do you personally agree with this statement”, in order, split up by “personally” and “this”. Because those words need not be adjacent, ROUGE-L is less sensitive to exact phrasing than ROUGE-n.

ROUGE is the standard evaluation metric for summarization, where coverage of the reference matters more than precision. `ditto`’s `rouge()` computes ROUGE-1, ROUGE-2, and ROUGE-L, selected with the `variant` argument. It returns an F-score by default, and `measure = "recall"` gives the recall described above. For ROUGE-L that is a simplification: Lin (2004) defines it as an F-score of LCS precision and recall, so the table shows only its recall half.

``` r
ref_rouge <- "to what extent do you agree with the statement"

tribble(
  ~candidate                                        , ~note              ,
  "to what extent do you agree with the statement"  , "identical"        ,
  "to what extent do you agree with this statement" , "one word differs" ,
  "how much do you agree with the statement"        , "paraphrase"       ,
  "the statement to what extent do you agree with"  , "reordered"        ,
  "what is your date of birth"                      , "unrelated"
) |>
  mutate(
    rouge_1 = map_dbl(
      candidate,
      rouge,
      reference = ref_rouge,
      variant = "1",
      measure = "recall"
    ),
    rouge_l = map_dbl(
      candidate,
      rouge,
      reference = ref_rouge,
      variant = "l",
      measure = "recall"
    )
  ) |>
  select(candidate, note, rouge_1, rouge_l)
```

| candidate | note | rouge_1 | rouge_l |
|:---|:---|---:|---:|
| to what extent do you agree with the statement | identical | 1.00 | 1.00 |
| to what extent do you agree with this statement | one word differs | 0.89 | 0.89 |
| how much do you agree with the statement | paraphrase | 0.67 | 0.67 |
| the statement to what extent do you agree with | reordered | 1.00 | 0.78 |
| what is your date of birth | unrelated | 0.11 | 0.11 |

ROUGE-1 and ROUGE-L agree everywhere in this table except on the reordered candidate. It contains every reference word, so ROUGE-1, which ignores order, scores it as a perfect match; ROUGE-L’s longest common subsequence is broken up by the reordering and scores it lower.

### METEOR

METEOR uses both directions at once, BLEU’s precision and ROUGE’s recall, combining them into a single F-score over unigrams weighted heavily toward recall, so covering the reference counts for much more than avoiding extra words.

Take the reference “to what extent do you agree with the statement”. The candidate “do you agree” is perfectly precise, since every word it uses appears in the reference, but it recovers only three of the reference’s nine words, and METEOR scores it 0.35. The candidate “to what extent do you really personally agree with the statement” recovers all nine and adds two words of its own, and scores 0.97.

METEOR then applies a fragmentation penalty when the matching words are scattered rather than contiguous, so a candidate that matches the reference in one run scores higher than one matching the same words out of order.

METEOR also relaxes what counts as a match. Where BLEU requires exact words, it extends matching to stems and synonyms: “walking” matches “walk”, and a synonym from an external lexicon counts as a match. This generally produces better correlation with human judgments than BLEU, but it requires external resources, a stemmer and a synonym lexicon, which are not available for every language.

`ditto`’s `meteor()` covers the exact-match and stem-matching stages only; it omits synonym matching. The table below scores it against the same four candidates used throughout this page:

``` r
ref_meteor <- "to what extent do you agree with the statement"

tribble(
  ~candidate                                        , ~note              ,
  "to what extent do you agree with the statement"  , "identical"        ,
  "to what extent do you agree with this statement" , "one word differs" ,
  "how much do you agree with the statement"        , "paraphrase"       ,
  "what is your date of birth"                      , "unrelated"
) |>
  mutate(meteor = map_dbl(candidate, meteor, reference = ref_meteor)) |>
  select(candidate, note, meteor)
```

| candidate                                       | note             | meteor |
|:------------------------------------------------|:-----------------|-------:|
| to what extent do you agree with the statement  | identical        |   1.00 |
| to what extent do you agree with this statement | one word differs |   0.88 |
| how much do you agree with the statement        | paraphrase       |   0.67 |
| what is your date of birth                      | unrelated        |   0.06 |

The identical candidate scores 0.9993, shown as 1.00, because even a single contiguous run of matches carries a small fragmentation penalty, one that shrinks as the sentence gets longer.

### CHRF

CHRF (character n-gram F-score) applies the same precision and recall idea to character n-grams instead of word ones, averaged over every order from 1 up to 6 characters, the standard setting. Making the pieces smaller changes what counts as a partial match. Two forms of the same word share most of their characters, so “walking” against “walked” still matches on “walk”, where BLEU needs whole words and finds nothing. METEOR reaches the same place through stemming, but that requires a stemmer for the language, while CHRF gets it from the characters themselves. CHRF++ extends the metric by also counting word unigrams and bigrams.

`ditto`’s `chrf()` computes this, scored against the same four candidates used throughout this page:

``` r
ref_chrf <- "to what extent do you agree with the statement"

tribble(
  ~candidate                                        , ~note              ,
  "to what extent do you agree with the statement"  , "identical"        ,
  "to what extent do you agree with this statement" , "one word differs" ,
  "how much do you agree with the statement"        , "paraphrase"       ,
  "what is your date of birth"                      , "unrelated"
) |>
  mutate(chrf = map_dbl(candidate, chrf, reference = ref_chrf)) |>
  select(candidate, note, chrf)
```

| candidate                                       | note             | chrf |
|:------------------------------------------------|:-----------------|-----:|
| to what extent do you agree with the statement  | identical        | 1.00 |
| to what extent do you agree with this statement | one word differs | 0.89 |
| how much do you agree with the statement        | paraphrase       | 0.70 |
| what is your date of birth                      | unrelated        | 0.15 |

Character overlap survives where whole words differ, which puts every non-identical candidate above its BLEU and METEOR scores. It also lifts the bottom: the unrelated candidate shares nothing but stray letters and still scores 0.15, where BLEU gives it 0.

### Other n-gram metrics

A few more n-gram metrics exist, none of which adds much for comparing two pieces of text: two are variations on ideas already covered, and two were built for other tasks.

q-gram counts how often each character n-gram occurs in each string, then adds up the size of the difference for every n-gram appearing in either. The n-grams are single characters by default, so “yes” and “yet” reduce to these counts:

|       | y   | e   | s   | t   |
|-------|-----|-----|-----|-----|
| “yes” | 1   | 1   | 1   | 0   |
| “yet” | 1   | 1   | 0   | 1   |

The distance is the sum of the differences down the columns: 0 + 0 + 1 + 1 = 2. Available in `stringdist` as `method = "qgram"`.

NIST reweights BLEU’s n-gram precision so that matching an unexpected sequence counts for more than matching a predictable one. Matching “of the” says little, since nearly any English text contains it, while matching a distinctive phrase says a great deal. NIST works out which is which by counting how often each sequence appears across a corpus of reference translations. That makes it a corpus-level metric: it scores a system over a test set, not one pair of strings.

ΔBLEU weights each reference by a human quality rating from −1 to +1, so a candidate is rewarded for matching a reference rated good and penalized for matching one rated bad. It was built for tasks with many acceptable outputs, such as generating conversational responses, and needs rated references prepared in advance, which most projects do not have.

CIDEr scores image captions against a set of reference captions, weighting n-grams by how distinctive they are across a caption corpus, the same idea behind NIST’s weighting. It then compares the weighted counts by angle, the same operation as the cosine section above. It is not designed for comparing two arbitrary pieces of text; it is mentioned here only because it commonly appears alongside BLEU and ROUGE in NLP evaluation literature.

## Embedding

Embedding-based metrics compare meaning rather than wording. A language model turns text into lists of numbers, arranged so that text meaning similar things gets similar lists, and the metric scores a pair by comparing their lists. A paraphrase built from different words can therefore score high even where the character and word metrics have nothing to count.

Those lists come one per token rather than one per string, so each string arrives as one list for every token in it. Collapsing them into a single list leaves one comparison to settle a pair, and no record of which token contributed what. Keeping them and matching each token to its closest counterpart in the other string holds on to that record, at a cost in time and storage that grows with the length of the strings. Each of the two metrics takes one of these routes.

### Whole-string cosine

Whole-string cosine scores a pair by the angle between two vectors, one per string. Getting to one vector per string takes a step first, since the model returns one per token. Combining them into one is called pooling. Mean pooling averages the token vectors element by element, so every token contributes equally to every number in the result. CLS pooling keeps one token’s vector and discards the rest.

``` r
# stand-in for the token vectors of "how much do you agree";
# bge-m3 returns 1024 numbers per token, not 4
tokens <- rbind(
  "<s>" = c(0.31, -0.12, 0.44, 0.05),
  "how" = c(0.02, 0.61, -0.23, 0.18),
  "much" = c(-0.15, 0.41, 0.12, 0.37),
  "do" = c(0.44, -0.31, 0.08, -0.22),
  "you" = c(0.19, 0.27, -0.05, 0.41),
  "agree" = c(-0.28, 0.14, 0.55, 0.09)
)

round(colMeans(tokens), 2) # mean pooling
```

    [1] 0.09 0.17 0.15 0.15

``` r
tokens["<s>", ] # CLS pooling
```

    [1]  0.31 -0.12  0.44  0.05

Both forms collapse the matrix to four numbers: mean pooling by taking the column means, CLS pooling by taking the first row and discarding the other five.

The token in that first row is one the tokenizer inserts rather than one it split off the text. Because it goes in front of every input regardless of the text, its starting vector is the same for every string. Attention then rewrites every row of that matrix, layer by layer, as a mixture of all the rows. The first row is rewritten like any other, so whatever distinguishes one string’s from another’s came from the text’s own tokens.

Nothing so far makes the first row a better summary of the string than the average of all six. Training is the difference: an embedding model has its pooling form fixed before training starts, and the loss is computed through that form, scoring pairs on whatever it returns and adjusting the weights until matching pairs score high and mismatched pairs low. The other form returns a vector the loss never scored, so training never pushed it to place matching pairs together. Pooling has to match the model for that reason, and `bge-m3` was trained with CLS pooling.

The angle comes from the same formula as the [character-count cosine](#cosine-similarity) above: the dot product of the two vectors divided by the product of their lengths. Dividing by the lengths leaves direction and drops magnitude, which suits an embedding. Training arranges the vectors by direction, pulling pairs that mean the same thing to point the same way and pushing everything else apart.

``` r
cosine_similarity(
  "how much do you agree",
  "to what extent do you agree",
  pooling = "cls"
)
#> [1] 0.87
cosine_similarity(
  "what is your date of birth",
  "to what extent do you agree",
  pooling = "cls"
)
#> [1] 0.53
```

The paraphrase scores 0.87 and the unrelated question 0.53. The two questions have only “do you agree” in common, so the surface metrics score the pair far lower; CHRF gives it 0.43. The embedding score reflects the meaning the questions share rather than their wording.

The unrelated question’s 0.53 is still well above 0, so a cosine on embeddings means something only next to other scores from the same model.

### BERTScore

BERTScore keeps the per-token vectors rather than pooling them, which lets it compare the two strings piece by piece. Each token is embedded in the context of its sentence, so “agree” in one question and “agree” in the other carry vectors shaped by the words around them rather than one fixed vector each.

Every token in one string is compared against every token in the other, using the same cosine as above, and each token keeps its single best match. Matches are picked independently, so two tokens can both claim the same partner.

Scoring in one direction gives an incomplete picture, which is why the result has three parts. Precision averages the match scores over the candidate’s tokens and recall over the reference’s, so a candidate that adds material lowers precision while one that leaves material out lowers recall. The f1 is their harmonic mean, which stays low unless both are high.

``` r
bertscore("how much do you agree", "to what extent do you agree")
#>  precision     recall         f1
#>      0.934      0.927      0.930
bertscore("what is your date of birth", "to what extent do you agree")
#>  precision     recall         f1
#>      0.746      0.755      0.751
```

The paraphrase scores 0.93 and the unrelated question 0.75. Even the unrelated pair scores high because a model’s token vectors occupy a narrow region of the space available to them, so every cosine between two tokens starts well above 0. `bertscore()` can rescale scores against a baseline from `bertscore_baseline()`, the average score of 400 random pairs of unrelated sentences: a pair scoring exactly the baseline gets 0, a perfect match gets 1, and pairs less alike than the average random pair go negative. The rescaling is linear, so it makes the scores easier to read without changing their order or what a threshold separates. The baseline is specific to the model and the language, so it should be estimated from text like the text being compared.

### Other embedding metrics

A few other embedding-based approaches solve the same problem as whole-string cosine and BERTScore.

Word Mover’s Distance (WMD) frames similarity as a transport problem: each word in a string is placed at its position in embedding space, and WMD finds the cheapest way to move the candidate’s words onto the reference’s words. Every word on both sides has to be used, so a reference word with no close counterpart still has to be covered from a more distant candidate word, which raises the total cost. Because the cost depends on how close word embeddings are rather than whether words are identical, WMD handles paraphrases without requiring exact matches: “car” and “automobile” are close in embedding space, so using one where the reference uses the other incurs a low transport cost.

Two things limit it. WMD relies on static word embeddings such as GloVe or Word2Vec, where each word maps to a single fixed vector regardless of context, so “bank” gets the same vector in “river bank” and “bank account”. It is also expensive: finding the optimal transport plan scales poorly with string length compared to cosine similarity or greedy token matching.

MoverScore applies the same transport idea using contextual BERT embeddings instead of static word vectors, which removes the fixed-vector limitation. On the benchmarks it was introduced with, it does only marginally better than BERTScore, and on par with BERTScore’s f1 when both use the same BERT layer. A likely reason is that each contextual token vector already carries information about the whole sentence, which makes BERTScore’s token-by-token matching less rigid than it looks.

MEANT 2.0 and YiSi-1_srl take a different approach, scoring similarity from shallow semantic parses (who did what to whom) built on top of word embeddings, rather than from token-level matching. They correlate well with human judgment in evaluation studies but need a semantic role labeler for each language, which most languages don’t have, so they see little practical use outside a few well-resourced ones.

## Choosing a metric

Levenshtein, Jaccard, and cosine often agree, but they diverge in predictable ways that reflect what each one measures.

Levenshtein is position-sensitive: a character in the wrong place is penalised the same as a missing character. It responds to small, local changes such as a typo, a missing word ending, or a transposition.

Jaccard ignores order and frequency. Where Jaccard and Levenshtein disagree, either word order has shifted or a character appears a different number of times.

Cosine also ignores order but tracks character frequency. It distinguishes between a character appearing once and appearing many times, which Jaccard does not. Cosine and Jaccard agree when frequency makes no difference; they split when it does. For most purposes, cosine is more informative than Jaccard.

Levenshtein is the right choice when small character-level edits matter. Cosine is better suited when strings differ substantially in length but share the same character patterns, because it is not penalised by extra characters the way Levenshtein is. Jaccard adds little alongside cosine, since cosine captures everything Jaccard measures and more.

BLEU operates at a different level. Rather than characters, BLEU measures the overlap of word sequences between the candidate and the reference. This makes it sensitive to word order in a way the character metrics are not. Two strings with the same words in a different order score lower on BLEU but are indistinguishable on cosine or Jaccard. For evaluating translations, where word arrangement carries meaning, BLEU is more appropriate.

TER trades BLEU’s bounded 0–1 score for a literal word-level edit count. That is easier to read as “how many words would need to change,” but because it is unbounded, it is harder to compare across candidate-reference pairs of different lengths.

CHRF replaces BLEU’s word n-grams with character n-grams. Because it does not require whole words to match, an inflected or slightly misspelled candidate keeps scoring well where BLEU’s exact word matching drops sharply.

ROUGE adds the recall that BLEU’s brevity penalty only approximates, so a candidate that omits reference content is penalized directly rather than through a length proxy. That makes it the better choice when the candidate is expected to cover the reference’s content rather than reproduce its exact wording, as in summarization.

METEOR keeps BLEU’s word-level matching but adds stemming and a penalty for scattering the matched words instead of keeping them contiguous. It rewards an inflected paraphrase that BLEU would score as a total mismatch, while still preferring a candidate that matches the reference in one run over one that matches the same words out of order.

None of these surface metrics captures meaning. When paraphrasing is expected, surface overlap underestimates similarity, and semantic similarity from embeddings gives a more accurate picture.

Between the two embedding metrics, whole-string cosine is cheaper: it pools each string into a single vector and compares two numbers. BERTScore keeps one vector per token and matches them individually, which captures partial overlap that whole-string pooling can wash out, at the cost of comparing every token pair instead of two vectors. Unless the strings are long enough that partial matches matter, whole-string cosine is the more practical default.

All of these metrics were developed with English in mind. [Cross-language string comparison](../../methodology/translation/cross-language-string-comparison/) covers how they behave on languages without space-delimited words, on morphologically rich languages, and on text that is inconsistently diacritised.

## Item-level vs. document-level

The examples above compare single strings. For full questionnaires or multi-item instruments, there are two approaches:

**Document-level:** All items are concatenated into one long string and similarity is computed once. This is fast but hides variation within the instrument: a questionnaire that is nearly identical on most items but differs on one key question looks the same as one that is slightly different throughout.

**Item-level:** Source and variant items are aligned one-to-one, similarity is computed for each pair, and the results are summarized across items. This requires aligned data but reveals where the variants diverge.

``` r
items <- tribble(
  ~item , ~source                                                     , ~version_a                                                  , ~version_b                                        ,
      1 , "To what extent do you agree with this statement?"          , "To what extent do you agree with this statement?"          , "How much do you agree with the statement below?" ,
      2 , "How satisfied are you with the service?"                   , "How satisfied are you with the service?"                   , "How happy were you with the service provided?"   ,
      3 , "How likely are you to recommend us to a friend or family?" , "How likely are you to recommend us to a friend or family?" , "Would you recommend us to people you know?"
) |>
  mutate(across(source:version_b, clean))

items |>
  mutate(
    sim_a = stringsim(version_a, source, method = "lv"),
    sim_b = stringsim(version_b, source, method = "lv")
  ) |>
  summarise(
    mean_a = mean(sim_a),
    mean_b = mean(sim_b),
    min_a = min(sim_a),
    min_b = min(sim_b)
  )
```

| mean_a | mean_b | min_a | min_b |
|-------:|-------:|------:|------:|
|      1 |   0.55 |     1 |  0.46 |

The item-level summary shows not just the average similarity but also where a version diverges most from the original.
