---
title: 'Stereo-Fisher: A Binocular Dataset for 3D Fish Pose Estimation'
summary: 'The first benchmark for underwater 3D FPE.'
date: 2026-12-11
math: true
featured: true
tags:
  - Underwater Vision
  - Stereo Vision
  - 3D Reconstruction
  - Fish Pose Estimation
  - Dataset and Benchmark
image:
  preview_only: true
#   caption: 'Field data collection at an offshore aquaculture site.'
#   focal_point: '50% 45%'
---

<!-- Explore the filtered color point cloud reconstructed from the stereo images. The red and blue wireframes show the calibrated left and right camera frustums; drag to inspect the underwater scene from any angle. -->

<div class="pointcloud-viewer" data-pointcloud-viewer>
  <div class="pointcloud-toolbar">
    <div class="pointcloud-heading">
      <span class="pointcloud-title">Stereo reconstruction point cloud</span>
      <!-- <span class="pointcloud-count" data-pointcloud-count>Loading…</span> -->
    </div>
    <div class="pointcloud-actions">
      <div class="pointcloud-switch" role="group" aria-label="Point cloud appearance">
        <button type="button" class="is-active" data-pointcloud-source="color" aria-pressed="true">Reconstruct without image processing</button>
        <button type="button" data-pointcloud-source="gray" aria-pressed="false">Adding CLAHE and other algo</button>
      </div>
      <button type="button" class="pointcloud-reset" data-pointcloud-reset>Reset view</button>
    </div>
  </div>
  <div class="pointcloud-stage" data-pointcloud-stage>
    <div class="pointcloud-status" data-pointcloud-status>Loading point cloud…</div>
  </div>
  <div class="pointcloud-footer">
    <div class="pointcloud-legends">
      <span class="pointcloud-legend-item"><i class="pointcloud-dot pointcloud-dot--left"></i>Left camera</span>
      <span class="pointcloud-legend-item"><i class="pointcloud-dot pointcloud-dot--right"></i>Right camera</span>
      <span class="pointcloud-legend-item pointcloud-axis-legend">
        <span class="pointcloud-axis pointcloud-axis--x">X</span>
        <span class="pointcloud-axis pointcloud-axis--y">Y</span>
        <span class="pointcloud-axis pointcloud-axis--z">Z</span>
        coordinate frame
      </span>
    </div>
    <span class="pointcloud-hint">Drag to rotate · Right-drag to pan · Scroll or pinch to zoom</span>
  </div>
</div>

<script type="importmap">
{
  "imports": {
    "three": "/js/vendor/three.module.js"
  }
}
</script>
<script type="module" src="/js/pointcloud-viewer.js"></script>


## Overview

This project grew from an individual study of underwater stereo vision into a team research effort on marine life pose perception in complex aquatic environments. The two stages are closely connected: accurate underwater depth and geometric reconstruction provide the foundation for estimating fish pose in three dimensions, while real-world fish data expose the limits of methods designed for land scenes.

The work targets a practical scientific gap. Refraction, turbidity, low illumination, active-light glare, weak texture, transparent body regions, and dense self/inter-occlusion make standard stereo and pose-estimation pipelines unreliable underwater. In offshore cages, fixed multi-camera calibration is also difficult to maintain under currents, and active depth sensors can fail underwater.

<figure>
  <img src="/media/research/fieldwork.jpg" alt="Offshore fieldwork during underwater data collection">
  <!-- <figcaption>Fieldwork environment: collecting underwater imagery at an offshore aquaculture site.</figcaption> -->
</figure>

## Research path

### 1. Underwater stereo vision and 3D reconstruction for Stereo-Fisher

I began this work as an independent researcher, studying camera geometry, calibration, stereo matching, and depth estimation. I designed and ran controlled accuracy tests in air and in aquaculture tanks, evaluated six monocular and stereo depth-estimation methods, and iteratively improved the image-processing and reconstruction pipeline for fish imagery, including weak-texture and semi-transparent body regions.

### 1.1. Camera calibration (in air)
具体而言，首先，我在空气中拍摄大量棋盘格图像，通过 MATLAB 获取初始的相机内参及双目相机外参等，以下是具体的参数，参数命名和符号与OpenCV和COLMAP保持一致：
| Name | Parameters |
| ---  |    ---      |
| Intrinsic & Distortion | $f_x, f_y, c_x, c_y, k_1, k_2, p_1, p_2$ |
| Extrinsics | $ \textbf{R, t, 0,} 1$ |

在本工作的后续流程中，并未使用到高阶畸变项 $k_3, k_4, k_5, k_6$。左相机坐标系被定义为与世界坐标系重合，因此右相机的'camera to world'实际上是一个'camera_R to camera_L'的变换。这个姿态由一个 3x4 变换矩阵表示：

$$ \textbf{T} = \textbf{(R|t)}=\left ( \begin{array} {ccc|c}
                r_{x1} & r_{y1} & r_{z1} & t_x \\\
                r_{x2} & r_{y2} & r_{z2} & t_y \\\
                r_{x3} & r_{y3} & r_{z3} & t_z
  \end{array} \right ) $$
其中，$\textbf R$ 是一个旋转矩阵，$\textbf t$ 是平移向量。它将齐次坐标中的 3D 点从相机坐标系转换到世界坐标系：
$$\textbf{X}_{world} = \textbf{TX}_{camera}$$
The vector $\textbf{t} = (t_x, t_y, t_z)^T$ describes the position of the camera in world coordinates. The column vectors of the rotation matrix represent the axes of the cameras coordinate system in world coordinates.

### 1.2. Camera calibration (underwater)
#### 1.2.1. 前提引入
在开始介绍这一小节的工作之前，必须先强调：在水下进行标定会使得求解器将水下畸变吸收进相机内参及畸变项中，因此后续介绍的ray-tracing triangulation与本章节的所有内容不相关。在水下进行标定是因为若要考虑防水罩以及光线逆折射，则无法做到图像去畸变可视化，因为 `去畸变` 依赖于 `线性成像模型` ——对于绝大多数镜头，所有的入射光线相交于同一个点，也就是标准的带畸变针孔模型；这对于折射模型而言并不成立，因为光线在溶液中发生折射时，光线不再相交于一个点，而是在一条轴线上相交，使其成为轴向模型。而后续的人在回路标定一定程度上依赖于去畸变后的 `极线匹配` 假设。尽管这份线性假设违背水下非线性成像的物理规律，在实践中，这份假设极大地简化了人工标注的流程，大幅减轻了标注者的工作量。据我与标注人员的观察，在淡水养殖桶、淡水湖河中，画面中心的多数关键点的确符合极线匹配假设，而未落于同一极线的点对则会进行人工调整，后续的标注章节会详细介绍。
> TLDR：水下标定仅用于去畸变可视化及标注，不参与到3D GT数据的生成。

#### 1.2.2. 标定流程
我将双目相机放至装满淡水的养殖桶底部，使用室内散射光线，光线可从四周均匀进入水体，避免光源从某个角度直射水面，尽可能去除浅水桶中的 `焦散效应` ，从而避免焦散亮纹破坏桶中物体的几何一致性。接着使用氧化铝棋盘格标定板进行拍摄。值得注意的是，使用镜头畸变进行折射补偿的方法在水下标定时，棋盘格前后移动的距离不能过大，这与空气中标定的直觉相反(参考 [COLMAP](https://github.com/MDSKiel/colmap_underwater) 与 [Calibmar](https://mdskiel.github.io/calibmar_documentation/should_i_calibrate_my_housing.html))，因为折射畸变是距离相关的，物体在镜头前后移动幅度越大，水-防水壳-空气-相机折射所带来的距离偏差越大，因此只需要在工作距离标定即可，见下图右。

<figure>
  <img src="/media/research/underwater/image11.png" alt="Stereo reconstruction accuracy analysis">
  <!-- <figcaption>Stereo calibration and reconstruction accuracy analysis.</figcaption> -->
</figure>

另外，外参必须使用水下的参数，不能使用水上的外参参数，因为水下的等效相机已经不是空气中的物理相机。本工作使用的相机是平面端口的防水壳，其光学行为可以用一个简化的几何模型来说明。设相机光心为原点 $O$，光轴为 $z$ 轴，平板玻璃内表面位于 $z=d$（$d$ 为光心到玻璃内表面的距离）。像面上任一像素对应的光线在空气中与光轴的夹角为 $\theta_a$，它打在玻璃内表面上的高度为 $d\tan\theta_a$。由于平板两侧表面平行，由斯涅尔定律有
$$n_a\sin\theta_a = n_g\sin\theta_g = n_w\sin\theta_w,$$
其中 $n_a\approx 1$ 为空气折射率，$n_g$ 为玻璃（蓝宝石）折射率，$n_w\approx 1.333$ 为淡水折射率。可以看到，最终进入水中的光线方向只由 $n_a$ 和 $n_w$ 决定，与玻璃折射率无关；玻璃层的厚度和折射率只带来一个毫米量级的横向平移，可以等效并入 $d$。因此下文直接使用空气—水的等效折射。

对水中一点 $(x,z)$（$z$ 从相机光心沿光轴量起，$z>d$），几何关系为
$$x = d\tan\theta_a + (z-d)\tan\theta_w . \tag{1}$$
在近轴近似 $\tan\theta\approx\theta$ 下，$\theta_w\approx\theta_a/n_w$，代入得
$$x = \theta_a\left[d+\frac{z-d}{n_w}\right] = \frac{\theta_a}{n_w}\left[z+d(n_w-1)\right].$$
为简化记号先忽略镜头自身的畸变项（它由单独的一组畸变参数吸收），像面坐标 $u = f\theta_a$ 满足
$$u = f\theta_a = \frac{n_w f\cdot x}{z+d(n_w-1)} = \frac{f_w\,x}{z-z_v}, \tag{2}$$
其中 $f$ 为空气中的焦距（像素），$f_w = n_w f$，$z_v = -d(n_w-1)$。式 (2) 表明，近轴意义下，平板端口的水下相机等价于一台**有效焦距放大约 $n_w$ 倍、投影中心沿光轴向相机后方（远离端口方向）平移 $d(n_w-1)$** 的针孔相机。以 $d=50\,\mathrm{mm}$、$n_w=1.333$ 为例，等效光心相对物理光心后移约 $16.7\,\mathrm{mm}$，等效焦距变为原来的 $1.333$ 倍——这就定量说明了为什么“水下的等效相机已经不是空气中的物理相机”，因此必须使用水下标定的外参。

<figure>
  <img src="/media/research/underwater/image12.png" alt="Measured 3D reconstruction examples">
  <!-- <figcaption>Example 3D measurements from the stereo reconstruction study.</figcaption> -->
</figure>

### 1.3. Housing calibration

为了在水下更精确地确定鱼类的身体位置，本作还需对防水壳进行标定。由于使用的是平面端口防水壳，以下是需要使用到的 Housing 参数（符号与 1.2.2 保持一致），分为 `Freeze parameters` 和 `Optimized parameters`：

| Freeze Parameters | Description |
|  --- |    ---      |
| $t_\mathrm{glass}$ | Interface thickness `int_thick`. The thickness of the flat or dome port material. |
| $n_a, n_g, n_w$ | Refractive indices `na, ng, nw` of air, port material (glass) and water. |
| $f_x, f_y, c_x, c_y, k_1, k_2, p_1, p_2$ | Intrinsic & Distortion (in air) |


| Optimized Parameters | Description |
|  --- |    ---      |
| $\mathbf N=(N_x,N_y,N_z)^T$ | The interface normal `Nx, Ny, Nz`. Would usually be initialized with `(0,0,1)`. |
| $r_\mathrm{flat} = d$ | Interface distance `int_dist`. The distance from the camera optical center to the inner surface of the flat port along the normal (the same $d$ as in 1.2.2). |

<figure>
  <img src="/media/research/underwater/dome_flat_diagram.svg" alt="dome_flat_diagram">
  <!-- <figcaption>FisHR-GCN combines stereo/depth cues and fish-structure priors to support robust 3D pose estimation.</figcaption> -->
</figure>

上图左即为平面端口防水壳，上图右为穹顶端口防水壳。若要参考穹顶端口标定方法和工具，见[Calibmar](https://mdskiel.github.io/calibmar_documentation/housing_calibration.html)。

在选择水下图像为防水壳标定时，在确保角点清晰的情况下尽可能地前后左右移动，与章节 1.2.2 的固定距离标定不同。

<!-- <details>
  <summary>点击展开查看详情</summary>

  沿用 1.2.2 的几何设定与符号：光心为原点、光轴为 $z$ 轴，平板端口内表面位于 $z=d$，空气中、玻璃中与水中的光线夹角 $\theta_a,\theta_g,\theta_w$ 仍满足 1.2.2 的斯涅尔关系；标定板位于 $z=Z$ 的平面（$Z\gg d$）。1.2.2 已说明玻璃层可以等效并入 $d$；为了使上表的 Housing 参数参与建模，保留端口厚度 $t_\mathrm{glass}$ 与折射率 $n_g$，将 1.2.2 式 (1) 推广为光线到达标定板平面时的径向位置：
$$x(\theta_a; Z_i, d) = d\tan\theta_a + t_\mathrm{glass}\tan\theta_g + (Z-d-t_\mathrm{glass})\tan\theta_w \ i \in . \tag{3}$$
  其中，$x(\theta_a; Z, d)$ 中的 $\theta_a$ 为自变量，$Z_i, d$ 为参数，且 $Z, d$为需求解器优化的参数

在水下标定中，相机内参与畸变项由空气标定固定（即上表的 Freeze parameters），待估量是每张图像的标定板位姿 $(\mathbf R_i^{\mathrm b},\mathbf t_i^{\mathrm b})$（6 自由度；上标 $\mathrm b$ 表示标定板，以区别于 1.1 的相机外参 $\mathbf R,\mathbf t$）和端口几何 $(d,\mathbf N)$（$\mathbf N$ 为端口法向，2 自由度）。记标定板角点的已知世界坐标为 $\mathbf X_j$、观测像素为 $\mathbf p_{ij}$，优化目标为
$$E\big(d,\mathbf N,\{\mathbf R_i^{\mathrm b},\mathbf t_i^{\mathrm b}\}\big) = \sum_i\sum_j \big\|\mathbf p_{ij} - \Pi(\mathbf R_i^{\mathrm b}\mathbf X_j+\mathbf t_i^{\mathrm b};\,d,\mathbf N)\big\|^2 , \tag{4}$$
其中 $\Pi$ 是由式 (3) 定义的折射投影。

**（a）左右平移被自由位姿严格吸收。** 设某个视图把标定板在平行于端口的平面内平移 $\Delta\mathbf s$，即 $\mathbf X_j\to\mathbf X_j+\Delta\mathbf s$。同时取 $\mathbf t_i^{\mathrm b}\to\mathbf t_i^{\mathrm b}+\mathbf R_i^{\mathrm b}\Delta\mathbf s$，就有
$$\mathbf R_i^{\mathrm b}(\mathbf X_j+\Delta\mathbf s) + (\mathbf t_i^{\mathrm b}+\mathbf R_i^{\mathrm b}\Delta\mathbf s) = \mathbf R_i^{\mathrm b}\mathbf X_j + \mathbf t_i^{\mathrm b} ,$$
式 (4) 的残差完全不变。因此左右平移只是改写了该视图的自由位姿参数，对 $d$ 和 $\mathbf N$ 不产生任何新约束；它唯一的作用是改变该视图在画面上采样的视场角范围。

**（b）物距变化：一阶退化与三次项信号。** 1.2.2 式 (2) 表明，$d$ 的一阶效应表现为等效投影中心沿光轴后移，因而与物距简并；下面直接在其基础上保留玻璃层，并用三阶项说明什么打破了这种退化。将式 (3) 对 $\theta_a$ 展开到三阶。利用 $\sin\theta_n=\sin\theta_a/n$ 与 $\tan\theta\approx\theta+\theta^3/3$，有
$$\tan\theta_a = \theta_a + \frac{\theta_a^3}{3} + O(\theta_a^5),\qquad
\tan\theta_n = \frac{\theta_a}{n} + \left(-\frac{1}{6n}+\frac{1}{2n^3}\right)\theta_a^3 + O(\theta_a^5)\quad (n\in\{n_g,n_w\}).$$
代入式 (3) 得
$$x = A\,\theta_a + B\,\theta_a^3 + O(\theta_a^5),$$
其中
$$A = d+\frac{t_\mathrm{glass}}{n_g}+\frac{Z-d-t_\mathrm{glass}}{n_w} = \frac{Z+d(n_w-1)+t_\mathrm{glass}(n_w/n_g-1)}{n_w},\qquad
B = \frac{d}{3}+t_\mathrm{glass}\,c_g+(Z-d-t_\mathrm{glass})\,c_w,\qquad
c_n = -\frac{1}{6n}+\frac{1}{2n^3}.$$

$d$ 的一阶效应只出现在 $A$ 上：$d\to d+\Delta$ 时 $\delta A=\Delta\,(1-1/n_w)$。而这可以被该视图的景深变化
$$\delta Z = -(n_w-1)\,\Delta \tag{5}$$
完全抵消（$t_\mathrm{glass}=0$ 时 $n_w A=Z+d(n_w-1)$，即 1.2.2 式 (2) 分母中的组合）。因为每张图的 $Z$ 是自由位姿参数，所以在近轴近似下 $d$ 与“标定板到相机的距离”完全退化——无论多少张图像，单靠一阶项只能确定组合 $Z+d(n_w-1)+t_\mathrm{glass}(n_w/n_g-1)$，无法确定 $d$ 本身。

打破退化的只有三阶项。在按式 (5) 补偿深度后，三阶系数的变化为
$$\delta B = \Delta\left(\frac{1}{3}-n_w c_w\right) = \frac{\Delta}{2}\left(1-\frac{1}{n_w^2}\right), \tag{6}$$
它几乎与 $Z$、$t_\mathrm{glass}$、$n_g$ 无关（$Z$ 的影响已被式 (5) 吸收）。换算到像面（沿用 1.2.2 式 (2) 的像面坐标 $u=f\theta_a$，在近轴展开下 $\delta u \approx f\,\delta x/A$），$d$ 偏差 $\Delta$ 留下的残差量级为
$$\delta u(\theta_a)\;\sim\;\frac{f\,\Delta}{2A}\left(1-\frac{1}{n_w^2}\right)\theta_a^3
\;\propto\;\frac{\Delta\,\theta_a^3}{Z}. \tag{7}$$
式 (7) 给出两条拍摄原则：**视场角越大（盖到边角）信号越强**、**物距越近（$Z$ 小）信号越强**；远距离、小视场、固定物距的数据几乎不含关于 $d$ 的信息。

为验证式 (7) 的标度关系，按式 (3) 做精确光线追踪数值实验（$d=50\,$mm，$t_\mathrm{glass}=2.8\,$mm，$n_g=1.77$，$n_w=1.332$，$f=1700\,$px，视场 $0\sim 24^\circ$，每个视图允许最优的景深补偿）：

| 标定板距离 $Z$ | 0.3 m | 0.5 m | 1.0 m | 2.0 m |
|---|---|---|---|---|
| $d$ 偏 10 mm 时的像面 RMS | 0.26 px | 0.16 px | 0.08 px | 0.04 px |

同一 $Z$ 下残差与 $\Delta$ 成正比（$Z=0.5\,$m 时 $\Delta=2/5/10/20\,$mm 分别对应 0.03/0.08/0.16/0.32 px），最优景深补偿约 $-3.7\,$mm，与式 (5) 的 $-3.3\,$mm 同量级。可见残差确实按 $1/Z$ 衰减：前后移动标定板、尤其让部分视图靠近相机，正是放大该信号的手段；同时在多个 $Z$ 上成像，还要求同一个 $d$ 同时解释不同距离下形状不同的折射畸变（对应文档 1/3/5 m 的对比）。

**（c）左右覆盖与倾斜仍有必要，但作用是提供大视场角和非对称信息。** 上述展开只考虑了径向。端口法向 $\mathbf N$ 偏离光轴一个小角度 $\boldsymbol\alpha$ 时，一阶效应是水中光线整体偏转 $\boldsymbol\alpha(1-1/n_w)$，在固定 $Z$ 下等价于标定板的侧向平移，同样会被位姿吸收；$\mathbf N$ 可被辨识的部分来自与视场角有关的高阶项（此时畸变不再径向对称）。因此需要让标定板出现在画面左右两侧和四角等离轴位置、并改变朝向，使这些非对称高阶项可观测并与位姿的旋转/平移区分。倾斜标定板还会使板面在单个视图内跨越一段物距范围，额外提供深度多样性。

**（d）小结。**
1. 固定物距下左右平移标定板，只等价于改变每张图的位姿平移量，是优化问题的精确对称，不约束端口参数；
2. 端口距离 $d$ 的一阶效应与位姿深度 $Z$ 退化（$\delta Z=-(n_w-1)\delta d$），可辨识性来自视场角三次项，像面信号 $\propto \Delta\,\theta_a^3/Z$；
3. 因此水下拍摄应前后移动标定板、包含近距离视图，并让标定板覆盖画面边缘和四角、角度各异：前者放大三次项信号，后者使法向倾斜等非对称项可观测。

</details> -->

---

These experiments established a practical stereo-vision foundation for subsequent 3D fish pose research. They also showed that methods with strong results on land can produce severely distorted depth in real underwater scenes.

<figure>
  <img src="/media/research/underwater/image4.png" alt="Stereo pair and reconstruction example from the underwater vision study">
  <!-- <figcaption>Stereo observations used to investigate underwater matching and reconstruction.</figcaption> -->
</figure>

<figure>
  <img src="/media/research/underwater/image6.png" alt="Underwater depth-estimation comparison">
  <!-- <figcaption>Qualitative depth comparison illustrating the domain gap between underwater imagery and land-trained stereo methods.</figcaption> -->
</figure>

<figure>
  <img src="/media/research/underwater/image7.png" alt="Example 3D reconstruction of fish in an underwater scene">
  <!-- <figcaption>A reconstructed underwater scene used to inspect geometric structure and depth quality.</figcaption> -->
</figure>


### 2. Fish pose perception and dataset construction

As the research direction expanded, I led a five-person project on 2D/3D fish pose perception and abnormal-behavior sensing. The central contribution was to establish a real-world benchmark for underwater 3D fish pose estimation. As all we know, this is the first dataset for 3D FPE task.

**Stereo-Fisher** contains more than 80,000 synchronized stereo image pairs and approximately 60,000 annotated keypoints, collected across three environments: aquaculture tanks, lakes/rivers, and offshore net pens. We defined a 15-keypoint fish topology informed by fish anatomy and landmark-based geometric morphometrics, and evaluated 13 pose-estimation methods to establish a baseline benchmark.

I contributed across the research lifecycle: problem formulation and literature review; stereo hardware selection and procurement; calibration and reconstruction experiments; field data collection; data curation and image processing; annotation-tool development and annotation protocol design; benchmark construction; model development and evaluation; and manuscript preparation and rebuttal.

<figure>
  <img src="/media/research/underwater/fishr-gcn.svg" alt="FisHR-GCN framework">
  <!-- <figcaption>FisHR-GCN combines stereo/depth cues and fish-structure priors to support robust 3D pose estimation.</figcaption> -->
</figure>

<figure>
  <img src="/media/research/underwater/annotation-tool.gif" alt="Annotation interface used during dataset preparation">
  <!-- <figcaption>Annotation-tool demonstration: reviewing underwater frames and recording fish keypoints.</figcaption> -->
</figure>

<figure>
  <img src="/media/research/underwater/image9.png" alt="Representative visual challenges in underwater fish perception">
  <!-- <figcaption>Representative challenges include turbidity, weak texture, illumination artifacts, occlusion, and difficult poses.</figcaption> -->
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
  <!-- <figcaption>Stereo calibration and reconstruction accuracy analysis.</figcaption> -->
</figure>

<figure>
  <img src="/media/research/underwater/image12.png" alt="Measured 3D reconstruction examples">
  <!-- <figcaption>Example 3D measurements from the stereo reconstruction study.</figcaption> -->
</figure>
