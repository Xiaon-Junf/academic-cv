---
title: 'SinCount: Frequency-Task Alignment for Single-Domain Crowd-Counting Generalization'
summary: 'A Fourier-domain approach that aligns high- and low-frequency information with complementary crowd-counting tasks.'
date: 2025-05-01
featured: true
tags:
  - Crowd Counting
  - Domain Generalization
  - Fourier Transform
  - Frequency-Domain Learning
---

## Overview

Crowd-counting models trained in one source scene can encounter substantial distribution shifts when camera angle, weather, illumination, background, or crowd density changes. **SinCount** studies whether frequency-domain cues can be aligned with the different information needs of crowd-counting tasks, improving robustness when target-domain training data are unavailable.

<figure>
  <img src="/media/research/sincount/image1.png" alt="SinCount qualitative crowd-counting examples">
  <figcaption>Example scenes and corresponding density predictions used in the SinCount study.</figcaption>
</figure>

## Frequency-task alignment

The method builds on a task-specific view of image frequency information:

- **High-frequency cues** retain local edges, head boundaries, and fine structures. SinCount uses them to strengthen spatially precise density regression.
- **Low-frequency cues** preserve broader scene layout and regional crowd distribution. SinCount uses them to support block-level classification.

The resulting task-frequency alignment is designed to produce complementary representations rather than forcing the same features to serve both objectives in the same way.

<figure>
  <img src="/media/research/sincount/image2.png" alt="SinCount cross-domain quantitative analysis">
  <figcaption>Quantitative analysis of cross-domain crowd-counting performance.</figcaption>
</figure>

<figure>
  <img src="/media/research/sincount/image3.png" alt="SinCount visual comparison on crowd-counting scenes">
  <figcaption>Visual comparison of density-map predictions across challenging crowd scenes.</figcaption>
</figure>

## My contribution

My formal role was **theoretical research and analysis**. I contributed to the study's model and experiment iteration, including ablation design, component configuration, result analysis, and manuscript development. This project built on practices developed in earlier crowd-counting work while moving from scale-oriented feature separation toward explicit frequency-aware task alignment.

## Outcome

The project produced **“Fourier transform-based single domain generalization for crowd counting,”** published in *Scientific Reports* on April 6, 2026. I was a sixth author on the collaborative paper.

## Research takeaway

The project strengthened my ability to move efficiently from a research hypothesis to experiments, analysis, writing, and revision. It also extended my interest in robust visual learning from spatial scale to the complementary frequency structures used by different prediction tasks.
