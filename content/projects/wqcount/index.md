---
title: 'WQCount: Single-Domain Generalization for Crowd Counting via Feature Decoupling'
summary: 'A study of scale-aware feature decoupling for crowd counting models evaluated on unseen visual domains.'
date: 2024-01-01
featured: true
tags:
  - Crowd Counting
  - Domain Generalization
  - Feature Decoupling
  - Computer Vision
---

## Overview

Crowd-counting models often lose accuracy when deployed in a new scene, where camera viewpoint, illumination, background, density, and apparent head scale differ from the source training data. Domain adaptation can rely on target-domain examples, but a single-domain generalization setting asks a model trained on one source domain to transfer to previously unseen scenes without access to target data.

**WQCount** studies this problem through explicit feature decoupling. The motivation is that feature levels encode people at different apparent scales; directly concatenating or fusing them can cause scale information to interfere, reducing robustness under domain shift.

<figure>
  <img src="/media/research/wqcount/image1.png" alt="WQCount cross-domain qualitative density-map results">
  <figcaption>Qualitative crowd-counting results across different scenes and density patterns.</figcaption>
</figure>

## Method

The framework separates multi-scale representations so that individual branches can specialize in crowd information at different scales. This design encourages more structured use of scale-related features and supports density prediction under changes in scene appearance and crowd distribution.

## My contribution

My role was **theoretical research and analysis**, rather than project leadership. I contributed to algorithm modeling, ablation-experiment design, and manuscript review and editing. In particular, the ablation work helped examine failure modes and whether the proposed feature components contributed as intended.

## Outcome

The project produced the WQCount method and the paper **“WQCount: Single Domain Generalization for Crowd Counting Based on Feature Decoupling,”** published in *Computer Vision and Image Understanding (CVIU)*. My contribution to this collaborative paper was as a fifth author.

## Research takeaway

This project strengthened my ability to analyze model components and design controlled ablations. It also gave me a complementary perspective to my underwater work: rather than building a new perception benchmark from field data, WQCount investigates how learned visual representations can remain useful when the deployment domain changes.
