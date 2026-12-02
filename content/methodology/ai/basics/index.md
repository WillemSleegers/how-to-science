---
title: LLM Basics
description: How large language models work.
toc: true
---


- [Tokenization](#tokenization)
- [Embeddings](#embeddings)
- [Attention](#attention)
  - [Queries and keys](#queries-and-keys)
  - [Values](#values)
  - [Only earlier tokens](#only-earlier-tokens)
  - [Heads](#heads)
  - [Context window](#context-window)
- [Position](#position)
- [Feedforward layers](#feedforward-layers)
- [Decoding](#decoding)
- [What the weights are](#what-the-weights-are)

<details class="code-fold">
<summary>Code</summary>

``` r
library(tidyverse)
library(rtiktoken)

theme_set(theme_minimal())

color_primary <- "#2171b5"
color_negative <- "#d6604d"

# Draw matrices side by side as tiles, vertically centered on the tallest one
plot_blocks <- function(
  blocks,
  operators = NULL,
  label_space = 5,
  label_angle = 90,
  x_extra = 0
) {
  n_rows <- max(map_int(blocks, \(b) nrow(b$m)))
  middle <- (n_rows + 1) / 2

  tiles <- imap(blocks, \(b, i) {
    as_tibble(b$m, rownames = "row") |>
      mutate(y = middle + (nrow(b$m) - 1) / 2 - row_number() + 1) |>
      pivot_longer(-c(row, y), names_to = "column") |>
      filter(!is.na(value)) |>
      mutate(
        block = i,
        x = b$x + 1.4 * match(column, colnames(b$m)),
        label = sprintf(
          str_c("%.", b$digits %||% 1, "f"),
          round(value, b$digits %||% 1) + 0
        ),
        row_labels = b$row_labels %||% TRUE
      )
  }) |>
    list_rbind()

  column_labels <- tiles |>
    group_by(block) |>
    mutate(y = max(y) + 0.7) |>
    distinct(block, column, x, y)

  row_labels <- tiles |>
    filter(row_labels) |>
    group_by(block, row, y) |>
    summarise(x = min(x) - 0.9, .groups = "drop")

  titles <- tibble(
    title = map_chr(blocks, \(b) b$title %||% ""),
    x = map_dbl(seq_along(blocks), \(i) mean(range(tiles$x[tiles$block == i])))
  )

  p <- ggplot(tiles, aes(x, y)) +
    geom_tile(
      aes(fill = value),
      width = 1.4,
      height = 1,
      color = "white",
      linewidth = 1
    ) +
    geom_text(aes(label = label, color = abs(value) > 0.75), size = 3) +
    geom_text(
      data = column_labels,
      aes(label = column),
      angle = label_angle,
      hjust = if (label_angle == 0) 0.5 else 0,
      vjust = if (label_angle == 0) 0 else 0.5,
      size = 3.2,
      color = "gray30"
    ) +
    geom_text(
      data = row_labels,
      aes(label = row),
      hjust = 1,
      size = 3.2,
      color = "gray30"
    ) +
    geom_text(
      data = titles,
      aes(y = n_rows + label_space, label = title),
      size = 3.8,
      fontface = "bold"
    ) +
    scale_fill_gradient2(
      low = color_negative,
      mid = "gray95",
      high = color_primary,
      limits = c(-1, 1),
      oob = scales::squish
    ) +
    scale_color_manual(values = c("FALSE" = "gray20", "TRUE" = "white")) +
    coord_fixed(
      clip = "off",
      xlim = c(min(tiles$x) - 2.9, max(tiles$x) + 0.9 + x_extra),
      ylim = c(0.5, n_rows + label_space + 0.5)
    ) +
    theme_void() +
    theme(legend.position = "none")

  if (!is.null(operators)) {
    p <- p +
      geom_text(data = operators, aes(y = middle, label = label), size = 7)
  }

  p
}
```

</details>

A large language model (LLM) is a statistical model trained to predict the next token in a text, where a token is a word or part of a word. Trained on enough text, a model built for this one task can generate fluent, coherent language.

It generates text one token at a time. Given the text so far, the model computes a probability for every token that could come next, picks one at random according to those probabilities, adds it to the text, and repeats.

To compute those probabilities, the model first splits the text into tokens and turns each token into a list of numbers. It then passes these numbers through a series of layers of attention and feedforward calculations, and turns the output of the last layer into probabilities. Every step after tokenization uses a large number of adjustable numbers called weights, and the model’s predictions depend on their values.

The weights start out random and are set during training. The model predicts each next token in a stretch of real text, and each prediction is compared with the token that actually came next. Every weight is then nudged slightly in the direction that would have made the error smaller. Repeated over trillions of tokens, this settles the weights into values that produce good predictions. After training, the weights stay fixed while the model is in use.

The sections below follow these steps in order. The first two, tokenization and embeddings, cover how text becomes lists of numbers. The next three cover what happens inside a layer: attention, how the model keeps track of word order, and the feedforward network. Decoding covers how the output of the last layer becomes probabilities and a chosen token. The last section counts where a model’s weights sit.

## Tokenization

Tokenization splits text into the tokens the model works with: mostly words and parts of words, but also punctuation marks, numbers, spaces, and single characters. The splitting rules are set before training by a separate procedure. The most common one, byte-pair encoding, starts with the 256 possible bytes, the units computers store text in: an English letter takes one byte, an emoji usually four. It repeatedly merges the pair that occurs most often in a large body of text into a new token, until the vocabulary, the list of all possible tokens, reaches a chosen size. Because single bytes stay in the vocabulary, any text can be tokenized.

Frequent words end up as a single token, and rarer words are split into frequent pieces. The code below uses GPT-4o’s tokenizer through the rtiktoken package:

``` r
tokenize <- function(text, model = "gpt-4o") {
  get_tokens(text, model) |>
    map_chr(\(id) decode_tokens(id, model))
}

tokenize("The cats are running")
```

    [1] "The"      " cats"    " are"     " running"

``` r
tokenize("an act of unkindness")
```

    [1] "an"   " act" " of"  " un"  "kind" "ness"

``` r
tokenize("the field of psychometrics")
```

    [1] "the"    " field" " of"    " psych" "om"     "etrics"

Each word in the first example is common enough to be a single token, and every word after the first includes the space before it. Before merging, the tokenizer splits text into words, each with its leading space, so a token can be part of a word or a whole word but never span two. “unkindness” and “psychometrics” are rarer and are split into pieces. The split of “unkindness” happens to match its prefix, root, and suffix, but “om” and “etrics” are not parts of “psychometrics” in any meaningful sense. Both splits come from the same procedure: the tokenizer applies its merges in the order they were learned and never checks whether the result matches the parts of the word.

The vocabulary size is a trade-off. Single bytes alone would cover any text but turn it into very long sequences, and every token in a sequence passes through every step of the model. Whole words would give short sequences but need an entry for every form of every word, and would still miss new words, names, and typos. Byte-pair encoding sits between the two, and the chosen size sets where: LLaMA 2 has 32,000 tokens, LLaMA 3 has 128,256, GPT-4 around 100,000, and GPT-4o around 200,000.

## Embeddings

The model is a long series of calculations, multiplying and adding numbers, and calculations need numbers, not words. Before anything else, each token is therefore replaced by a list of numbers called its embedding, and these numbers are what the rest of the model turns into a prediction of the next token. The embeddings are stored in the embedding table, which has one row for every token in the vocabulary.

The tokenizer identifies each token by a number, its ID, which is the token’s position in the vocabulary:

``` r
text <- "The cat and the cats and the dog"
get_tokens(text, "gpt-4o") |> set_names(tokenize(text))
```

      The   cat   and   the  cats   and   the   dog 
      976  9059   326   290 28854   326   290  6446 

The ID says which row of the embedding table holds the token’s embedding. The ID is a number too, but only a label: ” cat” is 9059, the ID after it, 9060, is “crypt”, and ” dog” is 6446. An embedding has room to place ” cat” and ” dog” close together, and training is what puts them there.

Embeddings start out as random numbers and are set during training. In “The cat was hungry”, the embedding of “cat” goes through the rest of the model to a prediction of the next token. If “was” gets a low probability, the numbers in the embedding of “cat” are nudged so that it gets a higher one next time. The same happens to “dog” in “The dog was hungry”, and because the two words are followed by much the same tokens, their embeddings are nudged toward similar numbers. Tokens that appear in similar contexts end up with similar embeddings, and a token that appears in different contexts, like “democracy”, ends up with a different one. Since words used in similar ways tend to mean similar things, the embeddings come to reflect meaning, but only as far as usage shows it. “Hot” and “cold” appear in much the same contexts and can end up close together, although they mean opposite things.

With made-up values, the first five numbers of a few embeddings could look like this:

<details class="code-fold">
<summary>Code</summary>

``` r
embeddings <- matrix(
  c(
    0.23,
    -0.41,
    0.87,
    0.12,
    -0.05,
    0.19,
    -0.30,
    0.91,
    0.02,
    -0.11,
    -0.62,
    0.15,
    -0.08,
    0.71,
    0.33
  ),
  nrow = 3,
  byrow = TRUE,
  dimnames = list(c("cat", "dog", "democracy"), 1:5)
)

plot_blocks(
  list(list(m = embeddings, x = 0, digits = 2)),
  label_space = 1.2,
  label_angle = 0,
  x_extra = 0.8
) +
  annotate("text", x = 8.2, y = 1:3, label = "…", size = 4)
```

</details>

![](index_files/figure-commonmark/embedding-values-1.svg)

The numbers of “cat” and “dog” are close to each other in every column, while those of “democracy” are not.

Each embedding holds thousands of numbers. The length of an embedding is called the embedding dimension and is a design choice made by the model’s creators: LLaMA 2 7B uses 4,096 and LLaMA 2 70B uses 8,192. More numbers leave room for more information about each token, but every later step in the model works on lists of this length, so its weights grow with it too.

The embedding table has one row per token and one column per number. LLaMA 2 7B, with 32,000 tokens and an embedding dimension of 4,096, has 131 million weights in its table, about 2% of its total. LLaMA 3 8B has the same embedding dimension but a vocabulary of 128,256 tokens, so its table holds 525 million, about 6.5% of its total. A larger vocabulary shortens sequences at the cost of more weights.

## Attention

The embedding of a token is the same wherever the token appears. “Bank” gets the same list of numbers in “river bank” as in “savings bank”, although it means something different in each. Attention lets each token take in information from the tokens before it, so that its numbers come to reflect its context. From here on, a token’s list of numbers is called its representation: it starts as the embedding, and attention and the feedforward step add to it.

Consider the sentence “The cat walked past the dogs because it was hungry.” By the time the model reaches “it”, it has two candidates, “cat” and “dogs”, and only “cat” is singular. To predict what comes after “it”, the model needs to connect the two, across several tokens.

### Queries and keys

For every pair of tokens, attention computes a number called the attention score, which says how much of the earlier token’s information should end up in the later one. In the example sentence, the score for “it” and “cat” has to come out high, and the score for “it” and “the” low.

The score is the fit between two descriptions. Every token gets a description of what it is, called its key: for “cat”, something along the lines of a singular animate noun. Every token also gets a description of what would be relevant to it, called its query: for “it”, something along the lines of a singular animate noun mentioned earlier in the sentence. The query of “it” fits the key of “cat” well, the key of “dogs” less well, and the key of “the” not at all.

The query and the key are computed from the token’s representation, each by its own matrix: a grid of weights that the model applies to every token in the same way. The key matrix picks out the aspects of a representation that other tokens might be looking for, and the query matrix the aspects that say what the token itself needs. Because the same matrices apply to every token, the model does not learn a query for “it” in particular. It learns rules, such as one that gives pronouns a query that fits the keys of nouns.

To see how such a rule can work, imagine that three of the numbers in a representation measured how much a token is a noun, singular, and a pronoun, positive for yes and negative for no. Each number in a key is a weighted sum of all three numbers in the representation, with the weights taken from one column of the key matrix. The key matrix could give large weights to the first two and small ones to the rest, so that “cat” gets a key high on noun and singular, “dogs” high on noun but low on singular, and “the” low on both. The query matrix could turn “is a pronoun” into “wants a noun” and “is singular” into “wants singular”, so that “it” gets a query high on both. “Cat” then fits on both counts, “dogs” on one, and “the” on neither, which is the order the scores need. Real representations have no labeled numbers like these, and training finds whatever combinations make the scores useful. The principle is the same: one rule for every token, building queries and keys from aspects of the representation.

<details class="code-fold">
<summary>Code</summary>

``` r
sentence <- c("The", "cat", "walked", "past", "the", "dogs", "because", "it")
aspects <- c("noun", "singular", "pronoun")

representations <- matrix(
  c(
    -0.4,
    0.9,
    -0.6,
    -0.5,
    -0.4,
    0.8,
    -0.7,
    0.1,
    0.3,
    0.8,
    -0.1,
    0.0,
    0.2,
    -0.7,
    0.1,
    0.7,
    -0.6,
    -0.3,
    -0.4,
    -0.5,
    -0.6,
    -0.2,
    -0.3,
    0.9
  ),
  ncol = 3,
  dimnames = list(sentence, aspects)
)

key_matrix <- matrix(
  c(0.9, -0.1, -0.2, 0.1, 0.8, 0.1),
  ncol = 2,
  dimnames = list(aspects, c("noun", "singular"))
)

query_matrix <- matrix(
  c(0.1, 0.0, 1.5, -0.1, 1.2, 0.2),
  ncol = 2,
  dimnames = list(aspects, c("wants noun", "wants singular"))
)

keys <- representations %*% key_matrix
queries <- representations %*% query_matrix

plot_blocks(
  list(
    list(m = representations, x = 0, title = "Representations"),
    list(m = key_matrix, x = 8.4, title = "Key matrix"),
    list(m = keys, x = 12.9, title = "Keys", digits = 2, row_labels = FALSE),
    list(m = representations, x = 19.5, title = "Representations"),
    list(m = query_matrix, x = 27.9, title = "Query matrix"),
    list(
      m = queries,
      x = 32.6,
      title = "Queries",
      digits = 2,
      row_labels = FALSE
    )
  ),
  operators = tibble(
    x = c(5.8, 12.75, 25.3, 32.45),
    label = c("×", "=", "×", "=")
  )
)
```

</details>

![The thought experiment as matrices, with made-up numbers. Every token’s representation goes through the same key matrix to give its key, and through the same query matrix to give its query. Large weights in the key matrix carry noun and singular into the key; in the query matrix they turn pronoun into wants noun and singular into wants singular.](index_files/figure-commonmark/query-key-matrices-1.svg)

Training sets both matrices the same way it sets every other weight: by how well the model predicts the next token. In sentences where what comes next depends on what “it” stands for, a query of “it” that fits “dogs” better than “cat” leads to a worse prediction, and both matrices are nudged so that “cat” fits a little better next time. Over billions of sentences, this produces rules like the one in the thought experiment, without anyone writing them.

A query and a key are two lists, and the score has to be a single number saying how well they fit. It is computed by going through the positions one at a time and multiplying how much the query wants that aspect by how much the key has it. The product is large when both are large, zero when the query does not care about the aspect or the key lacks it, and negative when the key has the opposite of what the query wants. Adding the products up gives the score, a calculation called the dot product. For “it” and “cat”, noun gives 1.36 × 0.79 = 1.07 and singular 1.01 × 0.70 = 0.71, so the score is 1.78. For “dogs”, noun gives 1.13 but singular gives 1.01 × −0.50 = −0.51, so the score drops to 0.62.

<details class="code-fold">
<summary>Code</summary>

``` r
query_it <- queries["it", ]

query_rows <- matrix(
  query_it,
  nrow = length(sentence),
  ncol = 2,
  byrow = TRUE,
  dimnames = list(sentence, names(query_it))
)

products <- keys * query_rows

scores <- tibble(token = sentence, score = rowSums(products))

plot_blocks(
  list(
    list(m = keys, x = 0, title = "Keys", digits = 2),
    list(
      m = query_rows,
      x = 4.6,
      title = "Query of “it”",
      digits = 2,
      row_labels = FALSE
    ),
    list(
      m = products,
      x = 9.0,
      title = "Products",
      digits = 2,
      row_labels = FALSE
    ),
    list(
      m = matrix(scores$score, dimnames = list(sentence, "sum")),
      x = 13.4,
      title = "Score",
      digits = 2,
      row_labels = FALSE
    )
  ),
  operators = tibble(x = c(4.4, 8.9, 13.3), label = c("×", "=", "→"))
)
```

</details>

![The scores of “it” with every token in the example sentence. Each key is multiplied position by position with the query of “it”, and the products in each row are added up to give the score.](index_files/figure-commonmark/scores-1.svg)

### Values

The scores say how relevant each earlier token is to “it”, but “it” still has to receive something from them. What a token passes on is a third list, its value, computed from its representation by a third matrix. The value is separate from the key because finding a token and using it call for different information. In the thought experiment, the key of “cat” only needs to make it findable as a singular noun, while its value could carry what is useful to the token that finds it, such as that it is an animal.

To combine the values, the scores are turned into proportions that add up to 1, with higher scores getting a disproportionately large share. The values of “it” and every token before it are multiplied by their proportions and added up, so the largest share comes from “cat”. The result is added to the representation of “it”, which keeps everything it already carried and now also carries information from “cat”.

<details class="code-fold">
<summary>Code</summary>

``` r
proportion <- exp(scores$score) / sum(exp(scores$score))

values <- matrix(
  c(
    -0.3,
    0.9,
    -0.2,
    -0.4,
    -0.3,
    0.8,
    -0.5,
    0.2,
    -0.1,
    0.8,
    -0.1,
    -0.2,
    -0.1,
    -0.4,
    -0.2,
    0.0
  ),
  ncol = 2,
  dimnames = list(sentence, c("animal", "feline"))
)

weighted <- values * proportion

plot_blocks(
  list(
    list(
      m = matrix(scores$score, dimnames = list(sentence, " ")),
      x = 0,
      title = "Score",
      digits = 2
    ),
    list(
      m = matrix(proportion, dimnames = list(sentence, " ")),
      x = 3.6,
      title = "Proportion",
      digits = 2,
      row_labels = FALSE
    ),
    list(m = values, x = 6.9, title = "Values", row_labels = FALSE),
    list(
      m = weighted,
      x = 11.4,
      title = "Weighted",
      digits = 2,
      row_labels = FALSE
    ),
    list(
      m = matrix(
        colSums(weighted),
        nrow = 1,
        dimnames = list("it", colnames(values))
      ),
      x = 15.9,
      title = "Output",
      digits = 2,
      row_labels = FALSE
    )
  ),
  operators = tibble(
    x = c(3.2, 6.65, 11.25, 15.75),
    label = c("→", "×", "=", "→")
  )
)
```

</details>

![The output of attention for “it”, with made-up values. The scores become proportions that add up to 1, each token’s value is multiplied by its proportion, and the weighted values are added up per column.](index_files/figure-commonmark/values-1.svg)

“Cat” gets 48% of the attention of “it”, “dogs” 15%, “it” itself 13%, and every other token between 4% and 6%. With made-up values for two aspects, animal and feline, the output carries 0.50 of animal, mostly from “cat” and “dogs”, and 0.29 of feline: 0.38 from “cat”, pulled down by the negative feline values of “dogs” and the other tokens.

### Only earlier tokens

Each token’s query is compared only with its own key and the keys of the tokens before it. The reason lies in training. For “The cat walked past the dogs”, the model predicts every next token at once: the representation of “The” is used to predict “cat”, that of “cat” to predict “walked”, and so on. If “walked” could draw on “past”, the token it has to predict, the model would learn to copy the next token instead of predicting it, which is useless once the next token is not there to copy. Blocking attention to later tokens means every prediction is made from the preceding tokens only, the same situation as in generation. This restriction is called the causal mask.

The figure applies the rule from the thought experiment to every token in the sentence. Each row shows how one token divides its attention, and the empty upper half is the causal mask.

<details class="code-fold">
<summary>Code</summary>

``` r
all_scores <- queries %*% t(keys)
all_scores[upper.tri(all_scores)] <- NA

proportions <- exp(all_scores) / rowSums(exp(all_scores), na.rm = TRUE)
dimnames(proportions) <- list(sentence, sentence)

plot_blocks(list(list(m = proportions, x = 0, title = "Draws on", digits = 2)))
```

</details>

![Proportions for every token in the example sentence, using the made-up rule from the thought experiment. Each row is a token and each column a token it can draw on: itself and the tokens before it. Only the query of “it” fits one key much better than the others, so the other tokens spread their attention more evenly.](index_files/figure-commonmark/causal-mask-1.svg)

### Heads

Each layer runs attention many times side by side, on the same representations. Each of these runs is called a head and has its own query, key, and value matrices, applied to every token in the sequence.

A single head can express one kind of relevance at a time, since it gives each token one query. “It” needs to find the noun it stands for, but also benefits from knowing that “because” has just announced a reason, and one query cannot single out both. Many heads let a layer track several relationships at once.

The heads share out the length of the representation. LLaMA 2 7B has 32 heads per layer and a representation of 4,096 numbers, so each head’s queries, keys, and values are 4,096 / 32 = 128 numbers long. For each token, the outputs of the 32 heads are placed side by side into one list of 4,096 numbers, and a fourth matrix, the output matrix, combines them before the result is added to the representation.

### Context window

A model’s context window is the largest number of tokens it can take in at once, counting both the text it is given and the text it generates. Attention makes long windows expensive: every token is compared with every token before it, so doubling the length of a text roughly quadruples the number of comparisons. LLaMA 2 has a context window of 4,096 tokens, about 3,000 English words. LLaMA 3.1 raised it to 128,000 tokens, about the length of a novel.

## Position

The order of the tokens carries much of a sentence’s meaning. “The dog chased the cat” and “The cat chased the dog” contain the same tokens but describe opposite events, and what comes next, such as who gets caught, depends on which one it is. The attention score cannot see this order on its own. It comes from the query of one token and the key of the other, and both are produced from what the tokens are, not from where they are. The query of “it” fits the key of “cat” equally well whether “cat” came two tokens earlier or two hundred.

The causal mask gives the model some sense of order anyway, because each token sees a different number of tokens: the first token sees only itself, the hundredth sees a hundred. Language models trained without any position information perform close to standard models, and probing shows that they still acquire a sense of each token’s position, most likely from this difference. Even so, LLaMA and other widely used models give position explicitly.

LLaMA builds position into the queries and keys. The numbers in a query are taken in pairs, and each pair is treated as the two coordinates of a point and rotated around the center by one step for each position in the text, so the query of the token at position 7 is turned 7 steps. The key of every token is rotated the same way, by the steps for its own position. The value is left as it is. This method is called rotary position embeddings, and LLaMA applies it in every layer.

The rotation makes the score depend on how far apart two tokens are. The dot product of two pairs depends on their lengths and on the angle between them, and rotating a pair changes its angle but not its length. If the query at position 10 is turned 10 steps and the key at position 7 is turned 7 steps, the angle between them changes by 3 steps, and the same holds for positions 110 and 107. The score between two tokens thus depends on what they are and on how far apart they are, but not on where in the text they sit. Because the value is not rotated, position affects how much a token draws on each of the others but not what it draws.

The pairs do not all turn at the same speed. In LLaMA 2 7B, a query of 128 numbers has 64 pairs: the fastest turns a full circle about every 6 positions, and the slowest about every 54,000. A fast pair separates nearby positions clearly, since one position already changes its angle a lot, but it comes back to almost the same angle after about 6 positions, so on its own it mixes up some distances. The slower pairs separate larger distances without coming back around, and taken together the 64 pairs let the score reflect both short and long distances.

## Feedforward layers

Attention moves information between positions. The feedforward network works on one position at a time. Once attention has run, each token’s representation goes through the feedforward network on its own, and the same weights are applied at every position. Its output is added to the representation, as attention’s output was. The two steps together make up one layer: gather from the rest of the sentence, then work on what is now there.

The network widens the representation and then narrows it again. The first matrix turns the representation into a much longer list, several times the embedding dimension, so an embedding dimension of 4,096 becomes an intermediate list of around 11,000 numbers. A nonlinear function is then applied to each of those numbers separately. The second matrix brings the result back down to the width of the representation, which is what allows it to be added back.

The nonlinear function in the middle is what makes the layers worth stacking. Multiplying by one matrix and then by another is the same as multiplying by a single matrix, their product. Without something nonlinear in between, the whole stack would collapse into one matrix, and dozens of layers would compute no more than one. Applying a nonlinear function to each intermediate number blocks that collapse, so each layer can do something the layers before it could not.

The width of the middle is what gives the step its capacity. Each of the roughly 11,000 intermediate numbers is a weighted combination of the entire representation, so each one responds to a particular pattern in it, and the nonlinear function makes that response conditional: close to zero unless the pattern is there. When one of them does respond, its own column of weights in the second matrix determines what gets added to the representation. The middle layer is therefore room for thousands of separate pattern-to-addition rules, all checked at once on a single token.

This is where much of the model’s factual knowledge is thought to be stored, and that structure is the reason: a pattern in the representation triggers specific content being added to it, which is what retrieving a fact amounts to. It is also where most of a model’s weights sit, roughly two thirds of them, since the intermediate list is several times wider than the representation. Many current models use a gated version of the step with three matrices rather than two, where the extra matrix controls how much of each intermediate number passes through.

A model has dozens of layers, and the output of each one is the input to the next. Every step adds its output to the representation instead of replacing it. The representation that leaves the last layer is therefore the embedding plus everything the attention and feedforward steps in all layers added. A later layer can work on what an earlier one put there. For example, attention in a later layer can draw on information that attention in an earlier layer moved into another token’s representation.

## Decoding

The output layer turns the final representation into a prediction. It is a matrix with one column for every token in the vocabulary. Multiplying the representation of the last token in the text by it gives one score per vocabulary token. These scores become probabilities the same way attention scores became proportions. With made-up numbers, after “The capital of France is”, ” Paris” could get 0.85, ” Lyon” 0.03, and the rest of the vocabulary the remaining 0.12.

Picking a token at random according to these probabilities is called sampling. Two settings change the probabilities before a token is picked. Temperature divides every score by a number before the scores become probabilities. Below 1, the gaps between scores grow, so the most likely tokens are picked even more often. Above 1, the gaps shrink, so unlikely tokens are picked more often. Top-p, also called nucleus sampling, keeps the most likely tokens until their probabilities add up to a threshold p, such as 0.9, and picks only among those.

## What the weights are

The weights are what gets shipped when a model is released. Every weight sits in one of a handful of components. The table below counts them for LLaMA 2 7B, which has a vocabulary of 32,000 tokens, an embedding dimension of 4,096, and 32 layers.

| Component                       | Shape                | Weights |
|---------------------------------|----------------------|---------|
| Embedding table                 | 32,000 × 4,096       | 131M    |
| Attention matrices, per layer   | 4 × (4,096 × 4,096)  | 67M     |
| Feedforward matrices, per layer | 3 × (4,096 × 11,008) | 135M    |
| All 32 layers                   | 32 × 202M            | 6.48B   |
| Output layer                    | 4,096 × 32,000       | 131M    |
| Total                           |                      | 6.74B   |

The total is where the 7B in the model’s name comes from: models are labeled by how many weights they contain. Each layer also holds a few thousand normalization weights, too few to affect the total.

The embedding table works differently from the rest. It holds one row of 4,096 numbers per vocabulary token, and using it means selecting the row for the token at hand. Every other component is a matrix that gets multiplied with whatever representation arrives. The attention matrices produce the query, key, and value of each token and recombine the outputs of the heads; the feedforward matrices then transform each token’s representation on its own. Each of the 32 layers holds its own copy of all seven matrices, so the attention matrices in layer 1 and layer 17 are separate sets of numbers.

Everything else about the model is fixed before training starts. Together these choices are called the architecture: the embedding dimension of 4,096, the 32 layers, the number of attention heads, the dot product that produces attention scores, and the tokenizer’s vocabulary. Training changes the weights counted in the table above and nothing else.
