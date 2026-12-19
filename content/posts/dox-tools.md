---
title: "DOX Tools"
date: 2019-10-21T00:21:30.969Z
updated: 2019-10-21T00:21:30.969Z
tags: ["science"]
lang: en
description: "The design of experiments (DOE, DOX, or experimental design) is the design of any task that aims to describe or explain the variation of…"
medium: "https://hkilter.medium.com/dox-tools-d81c2664eb3"
keep: true
---
<figure><img src="/images/medium/dox-tools-01.jpg" alt="Blue liquid being poured into a laboratory beaker." loading="lazy" decoding="async" /><figcaption>Credit: Yasin Arıbuğa, Unsplash.</figcaption></figure>

The **design of experiments** (**DOE**, **DOX**, or **experimental design**) is the design of any task that aims to describe or explain the variation of information under conditions that are hypothesized to reflect the variation[1]. Montgomery[2] specifies that **experimental design** is a tool for engineers and scientists to use for product design and development as well as process development and improvement.

Statistical software are specialized computer programs for analysis in statistics. In general, statistical software is needed to calculate necessary numerical values when you analyze the subject in DOX. There are various statistical software tools[3] you can use in your study. Some authors prefer to use open-source, public domain, or freeware tools in their DOX books while others use proprietary software or add-ons.

## Recommendations

You can see couple of products in below table which I prefer to use in my studies.

**Products — Open Source**

[GNU Octave](https://en.wikipedia.org/wiki/GNU_Octave) — For help: [GNU Octave Wiki](https://wiki.octave.org/GNU_Octave_Wiki)<br />
[gretl](https://en.wikipedia.org/wiki/Gretl) — For help: [Gretl User’s Guide](http://gretl.sourceforge.net/gretl-help/gretl-guide.pdf)<br />
[R](https://en.wikipedia.org/wiki/R_(programming_language)) — For help: [R packages for DOX](https://cran.r-project.org/web/views/ExperimentalDesign.html)<br />
[SciPy](https://en.wikipedia.org/wiki/SciPy) — For help: [DOX packages for Python](https://pythonhosted.org/pyDOE/)

**Products — Proprietary**

[EViews](https://en.wikipedia.org/wiki/EViews) — For help: [EViews Help](http://www.eviews.com/help/helpintro.html)<br />
[Maple](https://en.wikipedia.org/wiki/Maple_(software)) — For help: [Maple Help](https://www.maplesoft.com/support/helpJP/Maple/view.aspx?path=NAG/g04)<br />
[Minitab](https://en.wikipedia.org/wiki/Minitab) — For help: [Minitab Support](https://support.minitab.com/en-us/minitab/18/getting-started/designing-an-experiment/)<br />
[Mathematica](https://en.wikipedia.org/wiki/Mathematica) — For help: [Statistical Data Analysis](https://reference.wolfram.com/language/guide/Statistics.html)<br />
[MATLAB](https://en.wikipedia.org/wiki/MATLAB) — For help: [Mathworks Documentation](https://www.mathworks.com/help/stats/design-of-experiments-1.html)<br />
[SPSS](https://en.wikipedia.org/wiki/SPSS) — For help: [SPSS Help](https://www.ibm.com/products/spss-statistics/support)

## An Example

*Example from Montgomery[2], p.25.*

An engineer is studying the formulation of a Portland cement mortar. He has added a polymer latex emulsion during mixing to determine if this impacts the curing time and tension bond strength of the mortar. The experimenter prepared 10 samples of the original formulation and 10 samples of the modified formulation.

<figure><img src="/images/medium/dox-tools-02.png" alt="Table 2.1: tension bond strength data for the modified and unmodified mortar, ten samples each." loading="lazy" decoding="async" /><figcaption><strong>Figure:</strong> Screenshot of the Table 2.1. in Montgomery’s book[2], p.26.</figcaption></figure>

## Solution in R Language

See *Appendix: R Code*.

```
> t.test(y1,y2,var.equal=TRUE)

	Two Sample t-test

data: y1 and y2
t = -2.1869, df = 18, p-value = 0.0422
alternative hypothesis: true difference
                        in means is not equal to 0
95 percent confidence interval:
 -0.54507339 -0.01092661
sample estimates:
mean of x mean of y
   16.764 17.042
```

```
> t.test(y1,y2)

	Welch Two Sample t-test

data: y1 and y2
t = -2.1869, df = 17.025, p-value = 0.043
alternative hypothesis: true difference
                        in means is not equal to 0
95 percent confidence interval:
 -0.546174139 -0.009825861
sample estimates:
mean of x mean of y
   16.764 17.042
```

<figure><img src="/images/medium/dox-tools-03.png" alt="Dot diagram of the modified and unmodified mortar strengths." loading="lazy" decoding="async" /><figcaption><strong>Figure:</strong> Dot diagram, created with R.</figcaption></figure>

<figure><img src="/images/medium/dox-tools-04.png" alt="Histogram of random normal deviates N(70,5)." loading="lazy" decoding="async" /><figcaption><strong>Figure:</strong> Histogram, created with R.</figcaption></figure>

<figure><img src="/images/medium/dox-tools-05.png" alt="Box plots of the modified and unmodified mortar strengths." loading="lazy" decoding="async" /><figcaption><strong>Figure:</strong> Box plots, created with R.</figcaption></figure>

<figure><img src="/images/medium/dox-tools-06.png" alt="The standard normal density curve with a shaded tail." loading="lazy" decoding="async" /><figcaption><strong>Figure:</strong> The normal density function, created with R.</figcaption></figure>

## Solution in Wolfram Mathematica

```
In[4]:= y1={16.85,16.40,...,16.59,16.57}
Out[4]= {16.85,16.4,...,16.59,16.57}
In[5]:= y2={16.62,16.75,...,17.08,17.27}
Out[5]= {16.62,16.75,...,17.08,17.27}
```

```
In[46]:= TTest[{y1,y2},Automatic, "TestData"]
Out[46]= {-2.18688,0.0421967}
In[48]:= Mean[y1]-Mean[y2]
Out[48]= -0.278
In[65]:= TTest[{y1,y2},0]
Out[65]= 0.0421967
In[69]:= MeanDifferenceCI[y1,y2]
Out[69]= {-0.546174,-0.00982586}
In[68]:= MeanDifferenceCI[y1,y2,EqualVariances->True]
Out[68]= {-0.545073,-0.0109266}
```

<figure><img src="/images/medium/dox-tools-07.png" alt="Mathematica histogram of 200 random normal variates." loading="lazy" decoding="async" /><figcaption><strong>Figure:</strong> Histogram, created with Mathematica.</figcaption></figure>

<figure><img src="/images/medium/dox-tools-08.png" alt="Mathematica box-and-whisker chart of y1 and y2." loading="lazy" decoding="async" /><figcaption><strong>Figure:</strong> Box plots, created with Mathematica.</figcaption></figure>

<figure><img src="/images/medium/dox-tools-09.png" alt="Mathematica plot of the standard normal density function." loading="lazy" decoding="async" /><figcaption><strong>Figure:</strong> The normal density function, created with Mathematica.</figcaption></figure>

<figure><img src="/images/medium/dox-tools-10.png" alt="Mathematica smooth histograms of the two datasets." loading="lazy" decoding="async" /><figcaption><strong>Figure:</strong> Plotting two datasets, created with Mathematica.</figcaption></figure>

References

[1] Wikipedia. 2019. WikipediA: the Free Encyclopedia. Retrieved from [wikipedia:Design of experiments](https://en.wikipedia.org/wiki/Design_of_experiments).

[2] Douglas C. Montgomery. 2013. *Design and Analysis of Experiments* (8th. ed.). Wiley, New York, NY.

[3] Wikipedia. 2019. WikipediA: the Free Encyclopedia. Retrieved from [wikipedia:List of statistical software](https://en.wikipedia.org/wiki/List_of_statistical_software).

[Appendix: R Code](https://hkilter.com/index.php?title=DOX_Tools)

---

*First published on Medium on 21 October 2019: [the original post](https://hkilter.medium.com/dox-tools-d81c2664eb3).*
