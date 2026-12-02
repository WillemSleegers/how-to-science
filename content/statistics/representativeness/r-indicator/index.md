---
title: The R-Indicator
description: >-
  What the R-indicator measures, how it is built from response propensities, and
  how to read it (and its coefficient of variation) as a bound on non-response
  bias
toc: true
order: 2
draft: true
---


- [Response rates hide within-sample unevenness](#response-rates-hide-within-sample-unevenness)
- [Response propensity](#response-propensity)
- [Turning the spread into a number](#turning-the-spread-into-a-number)
  - [The coefficient of variation](#the-coefficient-of-variation)
  - [Why the bound is conservative](#why-the-bound-is-conservative)
- [Simulation: one frame variable, three response mechanisms](#simulation-one-frame-variable-three-response-mechanisms)
- [Estimating the indicator from a sample](#estimating-the-indicator-from-a-sample)
- [What the indicator does not see](#what-the-indicator-does-not-see)
- [Practical notes](#practical-notes)

<details class="code-fold">
<summary>Code</summary>

``` r
library(tidyverse)

theme_set(theme_minimal())

color_primary <- "#2171b5"
color_secondary <- "#888888"
color_reference <- "gray50"

set.seed(42)
```

</details>

The R-indicator (“R” for representativeness) is a single number for how evenly a survey’s response is spread across the groups you can see in the sampling frame. It sits at 1 when every group responds at the same rate and falls as response tilts toward some groups and away from others. It was introduced by <span class="cite-ref" data-cite-id="schouten2009" data-cite-ids="[&quot;schouten2009&quot;]" data-cite-quote="[]" data-cite-page="">Schouten et al. (2009)</span> as an alternative to the response rate for judging the quality of survey response: two surveys can share a response rate while one draws a balanced set of respondents and the other a lopsided one, and the response rate alone cannot tell them apart.

It is used to compare fieldwork strategies against each other, to monitor response as data collection proceeds, and to flag when the composition of a responding sample has drifted from the population. It is built entirely from the auxiliary variables in the sampling frame, so it can only detect the imbalance those variables express — a limit worth keeping in view throughout.

## Response rates hide within-sample unevenness

A single response rate is an average over everyone invited. It says nothing about whether the people who responded resemble the people who didn’t.

<span class="cite-ref" data-cite-id="schouten2009" data-cite-ids="[&quot;schouten2009&quot;]" data-cite-quote="[]" data-cite-page="">Schouten et al. (2009)</span> give an example from a Dutch living-conditions survey. After one month of fieldwork the response rate was 47%. A second month of interviewing, using a different mode and extra effort, raised it to 60%. But the additional respondents were less like the population than the first month’s respondents had been: on two register variables available for everyone, the responding sample moved *further* from the population totals as the response rate went up. More response produced worse representativeness.

The R-indicator is a way to put a number on that within-sample unevenness, so that a change in fieldwork can be judged on whether it balanced the response rather than only on whether it raised the count.

## Response propensity

The R-indicator is built on the idea of a response propensity, which takes a few steps to set up.

**Each person has a probability of responding.** Give every person in the frame a response propensity: the probability that they would respond if invited. Picture a weighted coin that belongs to that person and is flipped once when they are contacted. Someone with a propensity of 0.8 is someone the survey would capture on four invitations in five, across hypothetical repeats.

**Individual propensities aren’t observable, but group-level ones are.** You never see a single person’s coin, because each person either responds once or doesn’t. But people who share the characteristics recorded in the frame — age band, region, household type — can be treated as sharing a propensity, and that group-level propensity can be estimated from the share of the group that responded.

**Equal propensities preserve composition; unequal ones distort it.** If every group has the same propensity, response is a random thinning of the sample: you lose people, but the survivors have the same composition as the whole. If propensities differ across groups, the responding sample is tilted toward the high-propensity groups.

**So representativeness becomes a question about variation.** “How representative is the response” turns into “how much do response propensities vary from person to person”. No variation means the response is a clean miniature of the sample. A lot of variation means it isn’t.

## Turning the spread into a number

The spread of the response propensities across the population is summarised by their standard deviation:

$$
S(\rho) = \sqrt{\frac{1}{N-1} \sum_{i=1}^{N} (\rho_i - \bar\rho)^2}
$$

where $\rho_i$ is person $i$’s propensity and $\bar\rho$ is the average propensity, which equals the overall response rate. $S(\rho)$ is 0 when every propensity is identical and grows as they spread out.

<span class="cite-ref" data-cite-id="schouten2009" data-cite-ids="[&quot;schouten2009&quot;]" data-cite-quote="[]" data-cite-page="">Schouten et al. (2009)</span> show that $S(\rho)$ can be at most $\tfrac{1}{2}$, so they define the R-indicator to rescale it onto a 0–1 range:

$$
R(\rho) = 1 - 2\,S(\rho)
$$

$R = 1$ means no variation in response propensity — every group responds at the same rate. Lower values mean more selective response. One wrinkle: the lowest value $R$ can reach depends on the response rate. When the response rate is near 0 or near 1 there is little room for propensities to vary, so $R$ cannot fall far below 1; the most room for variation is at a 50% response rate.

### The coefficient of variation

Dividing $S(\rho)$ by the response rate instead of rescaling by 2 gives the coefficient of variation of the response propensities:

$$
CV(\rho) = \frac{S(\rho)}{\bar\rho} = \frac{1 - R(\rho)}{2\bar\rho}
$$

It is the same ingredient as $R$, scaled differently, and it is the form <span class="cite-ref" data-cite-id="schouten2011" data-cite-ids="[&quot;schouten2011&quot;]" data-cite-quote="[]" data-cite-page="">Schouten et al. (2011)</span> recommend when the goal is to reason about bias. The reason is that the maximal non-response bias of an unadjusted respondent mean, for any survey variable $y$, works out to

$$
|\text{bias}| \le CV(\rho) \times S(y)
$$

The response rate cancels. So $CV(\rho)$ is the largest distortion, in standard-deviation units of the outcome, that this response pattern could inflict on any standardised estimate — regardless of how many people responded. A $CV(\rho)$ of 0.1 means no standardised estimate can be off by more than 0.1 SD; a $CV(\rho)$ of 0.5 means one could be off by half a standard deviation. $R$ is bounded and easy to compare across surveys at a glance, which is what it was built for; $CV(\rho)$ is unbounded but reads directly as a bias magnitude.

### Why the bound is conservative

That bias bound is a worst case. The actual bias of a respondent mean is

$$
\text{bias} = \text{corr}(\rho, y) \times CV(\rho) \times S(y)
$$

and $CV(\rho) \times S(y)$ is only reached when $\text{corr}(\rho, y) = \pm 1$, meaning the outcome is a perfect linear function of the response propensity. Real survey items are correlated with response propensity to some degree, but rarely strongly, so the realised bias is usually a small fraction of the bound. $CV(\rho)$ describes the most exposed item the survey could contain, not a typical one — which is the right quantity when you don’t yet know which items will be analysed, and a pessimistic one for any item in particular.

## Simulation: one frame variable, three response mechanisms

To watch the indicator move, we build a population of 100,000 people with a single frame variable `x` (standardised — think of it as age expressed in standard deviations from the mean) and three response mechanisms that all produce the same overall response rate but differ in how strongly the propensity depends on `x`.

``` r
N <- 100000

population <- tibble(x = rnorm(N)) |>
  mutate(
    p_flat   = 0.5,
    p_mild   = plogis(0.4 * x),
    p_strong = plogis(1.5 * x)
  )

head(population)
```

|          x | p_flat |    p_mild |  p_strong |
|-----------:|-------:|----------:|----------:|
|  1.3709584 |    0.5 | 0.6337604 | 0.8865965 |
| -0.5646982 |    0.5 | 0.4437691 | 0.3000526 |
|  0.3631284 |    0.5 | 0.5362491 | 0.6329034 |
|  0.6328626 |    0.5 | 0.5629505 | 0.7209732 |
|  0.4042683 |    0.5 | 0.5403390 | 0.6471197 |
| -0.1061245 |    0.5 | 0.4893891 | 0.4602871 |

Because `x` is symmetric around 0, each logistic curve still averages to a 0.5 response probability; only the spread of propensities differs. We compute $S(\rho)$, $R$, and $CV(\rho)$ directly from the true propensities.

``` r
design_indicators <- population |>
  pivot_longer(
    starts_with("p_"),
    names_to = "mechanism",
    names_prefix = "p_",
    values_to = "p"
  ) |>
  mutate(mechanism = factor(mechanism, levels = c("flat", "mild", "strong"))) |>
  summarise(
    response_rate = mean(p),
    S = sd(p),
    R = 1 - 2 * sd(p),
    CV = sd(p) / mean(p),
    .by = mechanism
  )

design_indicators
```

| mechanism | response_rate |         S |         R |        CV |
|:----------|--------------:|----------:|----------:|----------:|
| flat      |     0.5000000 | 0.0000000 | 1.0000000 | 0.0000000 |
| mild      |     0.4996060 | 0.0966398 | 0.8067204 | 0.1934320 |
| strong    |     0.4989912 | 0.2713146 | 0.4573709 | 0.5437262 |

The flat mechanism has no variation in propensity: $S = 0$, $R = 1$, $CV = 0$. The mild mechanism spreads the propensities enough to pull $R$ down to about 0.81 and implies a worst-case bias of roughly 0.19 SD. The strong mechanism pushes $R$ to about 0.46, with a worst-case bias near 0.54 SD.

<div id="fig-propensity-spread">

![](index_files/figure-commonmark/fig-propensity-spread-1.svg)

Figure 1: Distribution of response propensities under the three mechanisms, all with the same 50% average. A single bar means no variation (R = 1); a wider spread means more selective response and a lower R.

</div>

## Estimating the indicator from a sample

In a real survey the propensities are unknown. What you have is a sample, a record of who responded, and the frame variables for everyone in that sample. The estimate is built in two steps: fit a model for the propensity (logistic regression of a response indicator on the frame variables), then take the standard deviation of the fitted propensities and plug it into the formula.

``` r
sample_frame <- population |> slice_sample(n = 5000)

estimate_indicators <- function(beta) {
  d <- sample_frame |>
    mutate(
      p_true = plogis(beta * x),
      responded = runif(n()) < p_true
    )

  fit <- glm(responded ~ x, family = binomial, data = d)
  p_hat <- predict(fit, type = "response")

  tibble(
    response_rate = mean(d$responded),
    R_hat = 1 - 2 * sd(p_hat),
    CV_hat = sd(p_hat) / mean(p_hat)
  )
}

bind_rows(
  flat   = estimate_indicators(0),
  mild   = estimate_indicators(0.4),
  strong = estimate_indicators(1.5),
  .id = "mechanism"
)
```

| mechanism | response_rate |     R_hat |    CV_hat |
|:----------|--------------:|----------:|----------:|
| flat      |        0.4982 | 0.9861430 | 0.0139071 |
| mild      |        0.5104 | 0.8050872 | 0.1909412 |
| strong    |        0.4994 | 0.4479770 | 0.5526862 |

The estimates land close to the design values from the previous table. The flat mechanism does not give exactly $R = 1$: the model fits a little noise into the `x` coefficient, so the fitted propensities have a slight spread. In small samples this goes the other way — with too few cases to estimate any propensity variation, the model collapses to a single fitted value and the indicator reads $R = 1$ by default, which is why <span class="cite-ref" data-cite-id="schouten2009" data-cite-ids="[&quot;schouten2009&quot;]" data-cite-quote="[]" data-cite-page="">Schouten et al. (2009)</span> stress that the indicator needs a reasonable sample size to be trusted.

## What the indicator does not see

The estimate is only as complete as the frame variables in the model. It measures unevenness *across those variables*. If response depends on something the model does not have, the fitted propensities will look flat and the indicator will read close to 1 even though the response is selective.

We add a variable `u` that is not in the frame, make response depend on it as strongly as the “strong” mechanism above, and give the survey an outcome `y` that is correlated with `u`.

``` r
hidden <- population |>
  mutate(
    u = rnorm(N),
    y = 0.7 * u + rnorm(N),
    p_u = plogis(1.5 * u)
  ) |>
  slice_sample(n = 5000) |>
  mutate(responded = runif(n()) < p_u)

fit <- glm(responded ~ x, family = binomial, data = hidden)
p_hat <- predict(fit, type = "response")

tibble(
  R_hat_from_x    = 1 - 2 * sd(p_hat),
  CV_hat_from_x   = sd(p_hat) / mean(p_hat),
  true_CV_from_u  = sd(hidden$p_u) / mean(hidden$p_u)
)
```

| R_hat_from_x | CV_hat_from_x | true_CV_from_u |
|-------------:|--------------:|---------------:|
|    0.9963284 |     0.0036908 |      0.5408169 |

The indicator computed from `x` stays high, well above 0.9, with a coefficient of variation near 0.05 — an essentially representative response, on this evidence. The true coefficient of variation, computed from the propensities that actually drove response, is an order of magnitude larger. That is the exposure the frame-based estimate misses, and the respondent mean of `y` is off as a result:

``` r
respondent_y <- mean(hidden$y[hidden$responded])

c(
  population_mean = mean(hidden$y),
  respondent_mean = respondent_y,
  bias            = respondent_y - mean(hidden$y)
)
```

    population_mean respondent_mean            bias 
        -0.02125546      0.34194987      0.36320532 

The people who responded have systematically higher `u`, so the estimate of `y` is pulled upward, while the frame-based indicator gave no warning.

This is the same limitation the [selection-bias](../selection-bias/) page describes for frame and register comparisons, because the R-indicator is that comparison expressed as one number. It screens for imbalance on the variables you have, and it is informative about bias in an outcome only to the extent the outcome is related to those variables. When response is driven by the outcome itself — the not-missing-at-random case — the indicator cannot see it. <span class="cite-ref" data-cite-id="schouten2009" data-cite-ids="[&quot;schouten2009&quot;]" data-cite-quote="[]" data-cite-page="">Schouten et al. (2009)</span> are explicit that no summary of the observed data can: “in a missing-data mechanism that is strongly non-ignorable, R-indicators will not do a good job. However, without knowledge about the missing-data mechanism, no other indicator would either.”

## Practical notes

**It is comparative, not absolute.** An R-indicator of 0.85 has no fixed interpretation on its own. It is meant for comparing surveys, modes, or fieldwork phases that were estimated with the same set of auxiliary variables. Change the variable set and the numbers are no longer comparable.

**It is model-dependent.** The indicator measures deviation from representativeness *at the resolution of the auxiliary variables used*. Adding a variable that predicts response can only lower $R$; it never raises it. Comparing two surveys requires the same auxiliary variables to be available for both.

**Point estimates need a standard error.** Because $\hat R$ is estimated from a sample and involves a fitted model, it carries sampling variability. <span class="cite-ref" data-cite-id="schouten2009" data-cite-ids="[&quot;schouten2009&quot;]" data-cite-quote="[]" data-cite-page="">Schouten et al. (2009)</span> estimate its standard error by bootstrap and report confidence intervals; a difference in $\hat R$ between two fieldwork strategies should be judged against that interval, not taken at face value.

**Partial R-indicators locate the problem.** <span class="cite-ref" data-cite-id="schouten2012" data-cite-ids="[&quot;schouten2012&quot;]" data-cite-quote="[]" data-cite-page="">Schouten et al. (2012)</span> decompose the overall indicator into variable-level and category-level parts: which auxiliary variables drive the unevenness, and which specific categories are over- or under-represented. The overall $R$ says how much imbalance there is; the partial indicators say where it is, which is what a fieldwork intervention needs to target.

<div id="refs" class="references csl-bib-body hanging-indent" data-entry-spacing="0" data-line-spacing="2">

<div id="ref-schouten2012" class="csl-entry">

Schouten, B., Bethlehem, J., Beullens, K., Kleven, Ø., Loosveldt, G., Luiten, A., Rutar, K., Shlomo, N., & Skinner, C. (2012). Evaluating, comparing, monitoring, and improving representativeness of survey response through R-indicators and partial R-indicators. *International Statistical Review*, *80*(3), 382–399. <https://doi.org/10.1111/j.1751-5823.2012.00189.x>

</div>

<div id="ref-schouten2009" class="csl-entry">

Schouten, B., Cobben, F., & Bethlehem, J. (2009). Indicators for the representativeness of survey response. *Survey Methodology*, *35*(1), 101–113.

</div>

<div id="ref-schouten2011" class="csl-entry">

Schouten, B., Shlomo, N., & Skinner, C. (2011). Indicators for monitoring and improving representativeness of response. *Journal of Official Statistics*, *27*(2), 231–253.

</div>

</div>
