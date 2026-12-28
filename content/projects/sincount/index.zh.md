---
title: 'SinCount：面向单域泛化人群计数的频域-任务对齐方法'
summary: '一种基于傅里叶变换的方法，将高频与低频信息分别对齐到互补的人群计数子任务。'
date: 2025-05-01
featured: true
tags:
  - 人群计数
  - 域泛化
  - 傅里叶变换
  - 频域学习
---

## 研究概述

在单一源场景上训练的人群计数模型，在面临相机视角、天气、光照、背景或人群密度变化时，往往会遭遇显著的分布偏移。**SinCount** 研究如何将频域线索与人群计数中不同子任务的信息需求进行对齐，从而在无法获取目标域训练数据时提升模型的鲁棒性。

<figure>
  <img src="/media/research/sincount/image1.png" alt="SinCount 定性人群计数示例">
  <figcaption>SinCount 研究中所使用的示例场景及对应的密度图预测结果。</figcaption>
</figure>

## 频域-任务对齐

该方法基于任务特定的图像频域信息视角构建：

- **高频线索**保留局部边缘、人头边界与精细结构。SinCount 利用高频信息强化空间位置精确的密度回归任务。
- **低频线索**保留更宏观的场景布局与区域人群分布。SinCount 利用低频信息支撑分块级分类任务。

通过这种任务-频域对齐机制，模型能够学习到互补的特征表征，而不是迫使同一组特征以相同方式同时服务于两个目标。

<figure>
  <img src="/media/research/sincount/image2.png" alt="SinCount 跨域定量分析">
  <figcaption>跨域人群计数性能的定量分析结果。</figcaption>
</figure>

<figure>
  <img src="/media/research/sincount/image3.png" alt="SinCount 人群计数场景可视化对比">
  <figcaption>复杂人群场景下密度图预测结果的可视化对比。</figcaption>
</figure>

## 个人贡献

我的正式角色为**理论研究与分析**。我参与了该研究的模型与实验迭代工作，包括消融实验设计、组件配置、结果分析以及论文撰写。本项目延续并拓展了早期人群计数研究中的实践，从面向尺度的特征解耦进一步推进到显式的频域感知任务对齐。

## 研究成果

本项目产出了论文 **“Fourier transform-based single domain generalization for crowd counting”**，于 2026 年 4 月 6 日发表于 *Scientific Reports*。我在这篇合作论文中担任第六作者。

## 研究收获

该研究提升了我在“研究假设—实验验证—结果分析—论文撰写与修改”这一完整科研流程中的执行效率，也将我对鲁棒视觉学习的关注从空间尺度延伸到了不同预测任务所依赖的互补频域结构。
