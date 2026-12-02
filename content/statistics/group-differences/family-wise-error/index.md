---
title: Family-Wise Error
description: >-
  A guide to deciding whether a set of tests needs a multiple-comparisons
  correction.
toc: true
draft: true
---


- [What family-wise error is](#what-family-wise-error-is)
- [A family is the set of tests behind a single claim](#a-family-is-the-set-of-tests-behind-a-single-claim)
- [When one significant test is enough to support the claim](#when-one-significant-test-is-enough-to-support-the-claim)
- [When the claim needs every test to be significant](#when-the-claim-needs-every-test-to-be-significant)
- [When the tests back different claims](#when-the-tests-back-different-claims)
- [When you want to know which effects are real](#when-you-want-to-know-which-effects-are-real)
- [When the claim is about a pattern](#when-the-claim-is-about-a-pattern)
- [Summary](#summary)

<details class="code-fold">
<summary>Code</summary>

``` r
library(tidyverse)

theme_set(theme_minimal())

color_primary <- "#2171b5"
color_reference <- "gray50"
```

</details>

Run twenty tests on data where nothing is going on and there is a good chance that one of them comes out significant anyway. This is the worry behind the advice to correct for multiple comparisons, and the advice is usually given as though the number of tests were what mattered. However, what decides whether a multiple comparisons correction is needed is whether a set of tests belong together as support for a single claim.

## What family-wise error is

A single test run at α = .05 carries a 5% chance of a false positive when the effect it tests is absent. Run several independent such tests and the chance that at least one comes out significant grows, since each test brings its own 5% opportunity. The family-wise error rate is the probability of at least one false positive across a set of tests, called a family.

The rate only means something once you say which tests make up the family. Twenty tests might form one family, or twenty families of one, and their number says nothing about which of the two it is.

## A family is the set of tests behind a single claim

The tests in a family are the ones that work together to support one claim. Take a treatment tested on four outcomes. If the claim is that the treatment works, and any one of the four outcomes showing a difference would support that, then the four tests back a single claim and form one family. If each outcome is instead a separate question with its own conclusion, each test stands alone and there are four families of one.

So the thing to ask about a set of tests is what claim they support, and what would have to happen for that claim to be wrongly asserted, meaning asserted despite being false. The answer decides whether running more tests puts the claim at more risk and therefore whether a correction is necessary.

## When one significant test is enough to support the claim

Some claims are supported the moment any one test comes out significant. A researcher measures four outcomes, not knowing in advance which one the treatment will move, and concludes that the treatment works when one of them shows a difference. Another correlates ten personality measures with job performance and concludes that personality predicts performance on the strength of the one correlation that reached significance. A third splits the sample into six subgroups and reports that the effect is there in one of them. In each case a single significant test is enough, so every test added is another opportunity to support the same claim. This is the structure behind much of what is called researcher degrees of freedom <span data-cite-id="simmons2011" data-cite-quote="[]" data-cite-page="" class="cite-ref">(**simmons2011?**)</span>.

How often does such a claim go wrong? Suppose the treatment does nothing at all, so none of the four outcomes has a real effect. The claim is then asserted whenever any one of the tests comes out significant by chance, which gives four separate opportunities for a 5% event.

<details class="code-fold">
<summary>Code</summary>

``` r
alpha <- 0.05
k_max <- 20

fwer_any_effect <- tibble(
  m = 1:k_max,
  fwer = 1 - (1 - alpha)^m
)

ggplot(fwer_any_effect, aes(x = m, y = fwer)) +
  geom_line(color = color_primary) +
  geom_point(color = color_primary) +
  geom_hline(yintercept = alpha, linetype = "dashed", color = color_reference) +
  scale_y_continuous(labels = scales::percent_format()) +
  labs(
    x = "Number of tests run (m)",
    y = "P(claim wrongly asserted)"
  )
```

</details>

![Probability of wrongly claiming at least one real effect for independent tests, as a function of the number of tests run. The dashed line marks α = .05.](index_files/figure-commonmark/fwer-any-effect-1.svg)

With one test the risk is the 5% we started with. With four it is 19%, with ten it is 40%, and with twenty it is over 60%.

A correction brings the risk back down by making each individual test harder to pass. Bonferroni’s version divides the threshold by the number of tests, so with four outcomes each test needs a p-value below .0125 instead of .05. Any single significant test still supports the claim, but chance now has a smaller opening in each test, and the four openings together add back up to the 5% the claim was meant to carry.

How fast the risk grows depends on how correlated the tests are, meaning how often a chance significant result on one test comes bundled with a chance significant result on another rather than each test succeeding or failing on its own. The calculation behind the figure above assumes the tests are independent, which four outcomes measured on the same participants usually are not. Tests that move together tend to come out significant together, so a chance result on one arrives alongside chance results on the others rather than creating a fresh opportunity to go wrong. Four measures of much the same underlying thing amount to a single test, and the risk stays near 5% however many of them are run. The figure therefore overstates the risk for correlated tests, and a Bonferroni correction applied to them sets the threshold lower than the situation calls for. The claim stays protected, and what it costs is detecting real effects that a less strict threshold would have caught.

## When the claim needs every test to be significant

Other claims require every one of their tests to come out significant. A researcher comparing four treatment conditions against a shared control and claiming that all four work needs four significant tests. Mediation works the same way, since the claim needs X to affect the mediator, the mediator to affect the outcome, and the indirect path to hold up. So does a paper claiming its effect showed up in every one of its five studies rather than somewhere among them.

Wrongly asserting a claim like this takes more than wrongly asserting the disjunctive kind above. The claim is false as soon as one of its parts is false, so asserting it wrongly means every test came out significant while at least one of the effects was actually absent.

Say three of the four treatments really do work and the fourth does nothing. Claiming that all four work then requires the fourth test to come out significant by chance, which happens 5% of the time. If two of the treatments do nothing, both of their tests have to come out significant by chance at the same time, which happens far less often, and the more treatments that do nothing, the more chance results have to line up at once. The risk is highest when exactly one part of the claim is false, and that risk is capped at 5%, so no correction is needed.

## When the tests back different claims

Tests backing separate claims do not form a family at all. A paper reporting three unrelated hypotheses makes three claims, each resting on its own test at 5%. Correcting across them would control the risk of a compound claim nobody is making, that all three findings hold at once, and readers take each of the three on its own terms.

The same three outcomes could instead be folded into one claim, that the treatment works on at least one of them, in which case they need the correction from the section above. Treating them as three separate claims is not a way around that correction. It is a different claim, one where each conclusion stands or falls on its own rather than being lumped with the others.

This holds as long as the three hypotheses were fixed in advance and each is reported whatever its test says. Choosing which hypotheses to write up after seeing which ones came out significant turns them back into a batch supporting one implicit claim, that something here is worth reporting, and any single significant test supports that.

## When you want to know which effects are real

Screening many effects and reporting the ones that came out significant looks like the same move as the outcomes example above, running many tests and reporting on the significant ones, but the claim being made is different. There, a single significant result supports one claim, that the treatment works, and it makes no difference which outcome carried it. Here, each significant result is its own claim. A study testing fifty candidate genes and reporting the seven that reached significance is not asserting that at least one of the fifty genes matters. It is asserting seven separate things, one for each gene named.

That changes what is worth controlling. A single claim is either right or wrong, but a set of seven can be partly wrong, so the useful quantity is the share of the seven that are false positives, known as the false discovery rate. Keeping that share low, with a procedure such as Benjamini-Hochberg, is less strict than demanding no more than a 5% chance of even one mistake across all fifty tests. It suits work meant to produce candidates for follow-up, where a few false leads are tolerable and missing the real ones is not.

## When the claim is about a pattern

A moderation claim says an effect is present in one condition and absent in another, which mixes a rejection with a non-rejection. Showing the effect in the first condition means rejecting a null. Showing its absence in the second means affirming one, and a non-significant test is not evidence that an effect is zero.

The claim that the two conditions differ is a single test, the interaction, and that is the test the moderation claim should rest on. A significant simple effect in one condition alongside a non-significant one in the other is not a test of moderation, because the difference between significant and not significant is not itself significant <span data-cite-id="gelman2006" data-cite-quote="[]" data-cite-page="" class="cite-ref">(**gelman2006?**)</span>.

Resting the moderation claim on the interaction leaves nothing to correct, since one claim is then supported by one test. But researchers usually want more than that bare claim: not just whether the two conditions differ, but which one carries the effect. That is a second, more specific claim, and it needs its own test, typically the simple effect in the condition thought to carry it. Those simple-effect tests form a family of their own, supporting the pattern claim rather than the moderation claim, and it is there, not in the interaction test, that the multiplicity question resurfaces.

## Summary

The question to ask is which tests form a family, and a family is the set of tests supporting a single claim. Whether a correction is needed follows from the answer, and the number of tests run has no say in it. A claim that any one significant test would support gains a way to go wrong with every test added, and a correction is what holds its risk at 5%. A claim needing all of its tests already sits at or below 5%, so correcting only costs power. Tests backing separate claims are separate families and need nothing. A single planned comparison is a family of one, where the risk is 5% and there is nothing to correct.

None of this is settled by the data. Two researchers can look at the same output and disagree about how many families it contains, because the answer depends on what each of them is claiming, and that is decided before the analysis rather than found inside it.
