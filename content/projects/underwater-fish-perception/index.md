---
title: 'Stereo-Fisher: A Binocular Dataset for 3D Fish Pose Estimation'
summary: 'Underwater 3D perception and 3D fish pose estimation (the first benchmark for 3D FPE).'
date: 2026-12-11
featured: true
tags:
  - Underwater Vision
  - Stereo Vision
  - 3D Reconstruction
  - Fish Pose Estimation
  - Dataset and Benchmark
# image:
#   caption: 'Field data collection at an offshore aquaculture site.'
#   focal_point: '50% 45%'
---

## Overview

This project grew from an individual study of underwater stereo vision into a team research effort on fish pose perception in complex aquatic environments. The two stages are closely connected: accurate underwater depth and geometric reconstruction provide the foundation for estimating fish pose in three dimensions, while real-world fish data expose the limits of methods designed for land scenes.

The work targets a practical scientific gap. Refraction, turbidity, low illumination, active-light glare, weak texture, transparent body regions, and dense self-occlusion make standard stereo and pose-estimation pipelines unreliable underwater. In offshore net pens, fixed multi-camera calibration is also difficult to maintain under currents, and active depth sensors can fail in scattering water.

<figure>
  <img src="/media/research/fieldwork.jpg" alt="Offshore fieldwork during underwater data collection">
  <figcaption>Fieldwork environment: collecting underwater imagery at an offshore aquaculture site.</figcaption>
</figure>

## Research path

### 1. Underwater stereo vision and 3D reconstruction

I began this work as an independent researcher, studying camera geometry, calibration, stereo matching, and depth estimation. I designed and ran controlled accuracy tests in air and in aquaculture tanks, evaluated six monocular and stereo depth-estimation methods, and iteratively improved the image-processing and reconstruction pipeline for fish imagery, including weak-texture and semi-transparent body regions.

These experiments established a practical stereo-vision foundation for subsequent 3D fish pose research. They also showed that methods with strong results on land can produce severely distorted depth in real underwater scenes.

<figure>
  <img src="/media/research/underwater/image4.png" alt="Stereo pair and reconstruction example from the underwater vision study">
  <figcaption>Stereo observations used to investigate underwater matching and reconstruction.</figcaption>
</figure>

<figure>
  <img src="/media/research/underwater/image6.png" alt="Underwater depth-estimation comparison">
  <figcaption>Qualitative depth comparison illustrating the domain gap between underwater imagery and land-trained stereo methods.</figcaption>
</figure>

<figure>
  <img src="/media/research/underwater/image7.png" alt="Example 3D reconstruction of fish in an underwater scene">
  <figcaption>A reconstructed underwater scene used to inspect geometric structure and depth quality.</figcaption>
</figure>

### 2. Fish pose perception and dataset construction

As the research direction expanded, I led a five-person project on 2D/3D fish pose perception and abnormal-behavior sensing. The central contribution was to establish a real-world benchmark for underwater 3D fish pose estimation rather than evaluating only in controlled laboratory tanks.

**Stereo-Fisher** contains more than 80,000 synchronized stereo image pairs and approximately 60,000 annotated keypoints, collected across three environments: aquaculture tanks, lakes/rivers, and offshore net pens. We defined a 15-keypoint fish topology informed by fish anatomy and landmark-based geometric morphometrics, and evaluated 13 pose-estimation methods to establish a baseline benchmark.

I contributed across the research lifecycle: problem formulation and literature review; stereo hardware selection and procurement; calibration and reconstruction experiments; field data collection; data curation and image processing; annotation-tool development and annotation protocol design; benchmark construction; model development and evaluation; and manuscript preparation and rebuttal.

<figure>
  <img src="/media/research/underwater/fishr-gcn.svg" alt="FisHR-GCN framework">
  <figcaption>FisHR-GCN combines stereo/depth cues and fish-structure priors to support robust 3D pose estimation.</figcaption>
</figure>

<figure>
  <img src="/media/research/underwater/annotation-tool.gif" alt="Annotation interface used during dataset preparation">
  <figcaption>Annotation-tool demonstration: reviewing underwater frames and recording fish keypoints.</figcaption>
</figure>

<figure>
  <img src="/media/research/underwater/image9.png" alt="Representative visual challenges in underwater fish perception">
  <figcaption>Representative challenges include turbidity, weak texture, illumination artifacts, occlusion, and difficult poses.</figcaption>
</figure>

## FisHR-GCN baseline

To study pose estimation under these conditions, we developed **FisHR-GCN**, a baseline that brings together stereo-derived depth priors, synthetic-data priors, and fish-specific structural priors. The framework connects RGB-D keypoint detection with graph-based 3D pose lifting and correction. Its design avoids relying on a rigid land-animal skeleton prior; at inference, the model can use a monocular RGB observation and learned structural cues rather than requiring a synchronized stereo pair or a highly accurate depth map.

## Evaluation and data quality

The project treated dataset reliability as part of the research method. I designed split rules to limit temporal-frame and left/right-view leakage, while balancing the three acquisition environments across training, validation, and test sets. I also organized repeated and cross-annotator checks, measuring keypoint consistency at pixel scale in 2D and millimeter scale in 3D. Depth-estimation outputs were compared with annotation ground truth to identify where land-trained methods fail in underwater scenes.

## Why it matters

Three-dimensional fish pose can provide richer non-contact measurements than sparse body-length landmarks, support analysis of swimming kinematics, and provide a foundation for studying abnormal posture and behavior. The benchmark is intended to make research reproducible across controlled tanks, natural waters, and offshore aquaculture settings, while informing future visual monitoring and bio-inspired robotics work.

## Selected visual results

<figure>
  <img src="/media/research/underwater/image11.png" alt="Stereo reconstruction accuracy analysis">
  <figcaption>Stereo calibration and reconstruction accuracy analysis.</figcaption>
</figure>

<figure>
  <img src="/media/research/underwater/image12.png" alt="Measured 3D reconstruction examples">
  <figcaption>Example 3D measurements from the stereo reconstruction study.</figcaption>
</figure>
