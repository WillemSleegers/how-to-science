---
title: Embeddings
description: How a piece of text becomes a list of numbers that can be compared for meaning
toc: true
---


- [From text to a list of numbers](#from-text-to-a-list-of-numbers)
- [Pooling is a choice](#pooling-is-a-choice)
- [How the lists get arranged](#how-the-lists-get-arranged)
- [Comparing two embeddings](#comparing-two-embeddings)
- [Reading a similarity score](#reading-a-similarity-score)
- [Choosing a model](#choosing-a-model)
- [Getting embeddings in R](#getting-embeddings-in-r)

<details class="code-fold">
<summary>Code</summary>

``` r
library(tidyverse)

theme_set(theme_minimal())

color_primary <- "#2171b5"
color_secondary <- "#888888"
color_reference <- "gray50"

options(digits = 2)
```

</details>

An embedding is a list of numbers standing in for a piece of text, arranged so that texts meaning similar things get similar lists. “How old are you” and “what is your age” ask for the same information while sharing no words, so a comparison based on the words themselves puts them far apart. Their embeddings, however, sit close together.

Comparing texts this way is what lets survey items be matched across questionnaires, open-ended responses be grouped by what they say, and a translation be checked against its source.

Four things have to happen for a similarity score between two texts to mean anything:

- A piece of text has to become a list of numbers.
- Those lists have to be arranged so that similar meaning gives similar numbers.
- Two lists have to be turned into one number saying how close they are.
- That number has to be interpreted.

## From text to a list of numbers

A text is split into tokens first, which are words or word fragments. Tokenizing is what gives the model a finite vocabulary to work with: the number of possible texts is unlimited, but the set of pieces they are built from is fixed, so a table can hold an entry for every piece. Each token in the vocabulary has an index number identifying it, and what the table stores against that index is not a single number but a list of them. One number could only arrange tokens along a single axis, from low to high. Words differ in many ways at once: their grammatical role, how concrete they are, what kind of thing they refer to. A list has room for several of those distinctions at the same time, and it is this list, rather than the characters, that the model computes on. [LLM Basics](../basics/) covers this machinery in more detail.

Those stored lists are called embeddings too, which is the source of a good deal of confusion. Both senses describe a list of numbers standing in for a piece of language, arranged so that similar pieces get similar lists, and what separates them is the unit. A token embedding stands in for one word or word fragment, and there is a finite number of those, so they can all sit in a table and be looked up. A text embedding stands in for a whole passage, and no table could hold those: there is no entry for “how old are you”, nor for any of the sentences nobody has written yet. A text embedding has to be built rather than retrieved.

Attention is what makes building one possible. Each token’s list is rewritten using the tokens around it, so the list at “bank” comes out different in “river bank” than in “savings bank”. By the final layer, every token’s list carries information about the text it sits in rather than about the word alone, which is what makes these lists usable as material for a text-level one.

That still leaves one list per token, and comparing two texts needs one list each. Combining the token lists into a single list is called pooling, and two approaches are common. Mean pooling averages the token lists element by element. CLS pooling takes the list belonging to one designated token that training made stand for the whole input.

The pooling has to match how the model was trained. `bge-m3` was trained with CLS pooling, so averaging its token lists produces a representation that training never optimized.

## Pooling is a choice

Pooling discards which token contributed what. That is usually a good trade, because one list per text is cheap to store and quick to compare, and it is the form a vector database holds.

Keeping every token list instead supports a different comparison: match each token in one text to its closest counterpart in the other, then score the pair from those matches. BERTScore on the [string similarity](../../../statistics/string-similarity/) page works this way, which is why it reports precision and recall rather than a single number. The cost is storage proportional to the number of tokens instead of one fixed-length list per text.

A third form drops the fixed-length list and stores a weight for each vocabulary term the text contains, which keeps exact-term matching available. `bge-m3` produces all three from a single pass over the text: a pooled list, the unpooled token lists, and term weights.

## How the lists get arranged

A generative model is trained to predict the next token. An embedding model is trained so that two texts meaning the same thing come out close together. Training runs on pairs known to match alongside pairs known not to, and the weights are adjusted to pull the matching pairs together and push the rest apart. This is contrastive training, and it is why distance between two whole texts tracks their meaning.

Embedding models are commonly encoders, which read a text and produce vectors but have no mechanism for generating text. Others start from a generative model and retrain it contrastively, which is what makes the resulting vectors suitable for comparison.

Hidden-layer vectors pulled out of a chat model are a by-product of next-token prediction rather than a target of training, so they generally compare texts less well than a model built for the purpose.

## Comparing two embeddings

A list of two numbers can be drawn as a point on a plane, one number per axis. Two texts are then two points, and the distance between them is one obvious way to say how close they are. Models in practice produce hundreds or thousands of numbers per text, too many to draw, though distance is defined the same way whatever the count.

The information is in the relative positions. Nothing in training assigns a meaning to a given position in the list, so reading off number 47 on its own says nothing about the text.

Cosine similarity compares two lists by the angle between them instead: the dot product of the two, divided by the product of their lengths. It runs from 1 for lists pointing the same direction, through 0 for perpendicular ones, to −1 for opposite ones.

The angle is used rather than the straight-line distance because length carries information that has little to do with meaning. Three lists of two numbers each are enough to show why:

``` r
vec_a <- c(2, 1)
vec_b <- c(6, 3)
vec_c <- c(-1, 2)

cosine <- function(x, y) sum(x * y) / (sqrt(sum(x^2)) * sqrt(sum(y^2)))
euclidean <- function(x, y) sqrt(sum((x - y)^2))

cosine(vec_a, vec_b)
```

    [1] 1

``` r
euclidean(vec_a, vec_b)
```

    [1] 4.5

``` r
cosine(vec_a, vec_c)
```

    [1] 0

``` r
euclidean(vec_a, vec_c)
```

    [1] 3.2

A and B point in exactly the same direction, so cosine scores them 1, even though B is three times longer and sits 4.5 units away. C is nearer in straight-line terms, 3.2 units, yet it points elsewhere and scores 0.

<details class="code-fold">
<summary>Code</summary>

``` r
vectors <- tibble(
  name = c("A", "B", "C"),
  x = c(2, 6, -1),
  y = c(1, 3, 2)
)

ggplot(vectors) +
  geom_segment(
    aes(x = 0, y = 0, xend = x, yend = y, color = name),
    arrow = arrow(length = unit(0.25, "cm")),
    linewidth = 0.8
  ) +
  geom_text(aes(x = x, y = y, label = name), vjust = -0.8) +
  scale_color_manual(
    values = c(A = color_primary, B = color_primary, C = color_secondary)
  ) +
  coord_fixed(xlim = c(-2, 7), ylim = c(-1, 4)) +
  labs(x = "First number", y = "Second number") +
  theme(legend.position = "none")
```

</details>

![Three lists of two numbers, drawn as arrows from the origin. A and B differ only in length, so the angle between them is zero.](index_files/figure-commonmark/cosine-geometry-1.svg)

Many embedding models return lists already scaled to length 1. Ranking by cosine and ranking by straight-line distance then agree, because once every list has the same length the two are related by a fixed formula.

## Reading a similarity score

A cosine score means something only against other scores from the same model. Unrelated text does not land at 0: `bge-m3` gives 0.53 to two survey questions with nothing in common, well above the 0 the formula allows.

The floor sits above 0 because a model’s vectors occupy a narrow region of the available space rather than spreading through it, so any two texts share some direction. Where the floor sits varies by model and by language.

Measuring the floor is the practical response. Scoring a few hundred random pairs of unrelated texts gives the score the model assigns to no relationship at all, and subtracting it rescales the range so unrelated text sits near 0 while an exact match stays at 1. The [string similarity](../../../statistics/string-similarity/) page works this through for BERTScore.

A threshold set this way belongs to one model and one language. Switching models, or applying an English threshold to Dutch, means measuring the floor again.

## Choosing a model

Language coverage, input length, and the retrieval prefix are the choices that change results.

Language coverage decides whether cross-lingual comparison works at all. `bge-m3` covers over 100 languages, which is what lets an English question and its Dutch translation score as a near match.

Input length is the quiet failure. Every model has a maximum, and text beyond it is truncated rather than refused, so a long open-ended response can end up scored on its opening sentences alone. Models built on BERT usually stop at 512 tokens; `bge-m3` accepts up to 8,192.

The retrieval prefix is worth checking. Models in the BGE and E5 families are trained for asymmetric use, where a short query is matched against a longer passage, and they expect the query to be marked with a prefix. Comparing two texts of the same kind is symmetric and needs no prefix, which is why the `prefix` argument in the functions below defaults to an empty string.

## Getting embeddings in R

The development version of the `ditto` package reads embeddings from a local `llama.cpp` server. The server must run with `--pooling none` so it returns one list per token, which `start_llama_server()` sets by default:

``` r
library(ditto)

start_llama_server(model = "~/models/bge-m3.gguf")
```

`token_embeddings()` returns the per-token lists for one string, as a matrix with one row per token and one column per dimension:

``` r
embeddings <- token_embeddings("to what extent do you agree")
dim(embeddings)
```

`cosine_similarity()` pools each string and returns the cosine between the two. The `pooling` argument has to match the model, so `bge-m3` needs `"cls"`:

``` r
cosine_similarity(
  "how much do you agree",
  "to what extent do you agree",
  pooling = "cls"
)
#> [1] 0.87
```

`stop_llama_server()` shuts the server down when the comparisons are done.
