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
Specifically, I first captured a large number of checkerboard images in air and obtained the initial camera intrinsics and stereo extrinsics in MATLAB. The parameters are listed below, following the naming and notation conventions of OpenCV and COLMAP:
| Name | Parameters |
| ---  |    ---      |
| Intrinsic & Distortion | $f_x, f_y, c_x, c_y, k_1, k_2, p_1, p_2$ |
| Extrinsics | $ \textbf{R, t, 0,} 1$ |

In the subsequent pipeline of this work, higher-order distortion terms $k_3, k_4, k_5, k_6$ are not used. The left camera coordinate frame is defined to coincide with the world coordinate frame, so the right camera's `camera to world` transform is in practice a `camera_R to camera_L` transform. This pose is represented by a 3×4 transformation matrix:

$$ \textbf{T} = \textbf{(R|t)}=\left ( \begin{array} {ccc|c}
                r_{x1} & r_{y1} & r_{z1} & t_x \\\
                r_{x2} & r_{y2} & r_{z2} & t_y \\\
                r_{x3} & r_{y3} & r_{z3} & t_z
  \end{array} \right ) $$
where $\textbf R$ is a rotation matrix and $\textbf t$ is a translation vector. It transforms a 3D point in homogeneous coordinates from the camera frame to the world frame:
$$\textbf{X}_{world} = \textbf{TX}_{camera}$$
The vector $\textbf{t} = (t_x, t_y, t_z)^T$ describes the position of the camera in world coordinates. The column vectors of the rotation matrix represent the axes of the cameras coordinate system in world coordinates.

### 1.2. Camera calibration (underwater)
#### 1.2.1. Motivation and scope
Before introducing this section, it is important to emphasize that calibrating underwater causes the solver to **absorb** underwater refractive distortion into the camera intrinsics and distortion coefficients; therefore, the ray-tracing triangulation introduced later does not use any results from this section. Underwater calibration is performed because if the waterproof housing and inverse refraction of rays are modeled explicitly, image undistortion for visualization is not possible: undistortion relies on a **linear imaging model**, in which (for most lenses) all incoming rays intersect at a single optical center—the standard pinhole model with distortion. This no longer holds for a refractive model, where rays refracted through water intersect along an axis rather than at a single point, forming an axial camera model. Subsequent human-in-the-loop annotation relies to some extent on the **epipolar matching** assumption after undistortion. Although this linear assumption violates the physics of nonlinear underwater imaging, in practice it greatly simplifies the manual annotation workflow and substantially reduces annotator effort. Based on observations by me and the annotators, in freshwater aquaculture tanks and lakes/rivers, most keypoints near the image center indeed satisfy the epipolar matching assumption, while point pairs that do not lie on the same epipolar line are manually adjusted, as detailed in the annotation section.
> TLDR: Underwater calibration is used solely for undistorted visualization and annotation, and is not involved in generating 3D ground-truth data.

#### 1.2.2. Calibration procedure
I placed the stereo camera at the bottom of an aquaculture tank filled with freshwater under diffuse indoor lighting, so that light enters the water evenly from all sides without direct illumination at a single angle on the water surface. This minimizes **caustic effects** in shallow tanks and prevents bright caustic patterns from disrupting the geometric consistency of objects inside the tank. I then captured images of an alumina checkerboard target. Notably, when compensating for refraction using lens distortion coefficients during underwater calibration, the checkerboard should not be moved too far forward or backward—contrary to the intuition for in-air calibration (see [COLMAP](https://github.com/MDSKiel/colmap_underwater) and [Calibmar](https://mdskiel.github.io/calibmar_documentation/should_i_calibrate_my_housing.html)). Because refractive distortion is distance-dependent, larger front-to-back motion introduces greater distance-related discrepancy from the water–housing–air–camera refraction path; one only needs **(and must)** calibrate at the working distance, as shown on the right below.

<figure>
  <img src="/media/research/underwater/image11.png" alt="Stereo reconstruction accuracy analysis">
  <!-- <figcaption>Stereo calibration and reconstruction accuracy analysis.</figcaption> -->
</figure>

Moreover, the extrinsics must come from underwater checkerboard calibration rather than in-air calibration, because the equivalent underwater camera is no longer the physical camera in air. The camera used in this work has a flat-port waterproof housing whose optical behavior can be described by a simplified geometric model. Let the camera optical center be the origin $O$, the optical axis be the $z$-axis, and the inner surface of the flat glass plate lie at $z=d$ (where $d$ is the distance from the optical center to the inner surface of the glass). A ray corresponding to a pixel on the image plane makes an angle $\theta_a$ with the optical axis in air and hits the inner surface of the glass at height $d\tan\theta_a$. Because the two surfaces of the flat plate are parallel, Snell's law gives
$$n_a\sin\theta_a = n_g\sin\theta_g = n_w\sin\theta_w,$$
where $n_a\approx 1$ is the refractive index of air, $n_g$ is the refractive index of the glass (sapphire), and $n_w\approx 1.333$ is the refractive index of freshwater. The final ray direction in water depends only on $n_a$ and $n_w$, independent of the glass refractive index; the thickness and refractive index of the glass only introduce a millimeter-scale lateral shift that can be absorbed into $d$. We therefore directly use the equivalent air–water refraction below.

For a point $(x,z)$ in water ($z$ measured from the camera optical center along the optical axis, $z>d$), the geometry gives
$$x = d\tan\theta_a + (z-d)\tan\theta_w . \tag{1}$$
Under the paraxial approximation $\tan\theta\approx\theta$, we have $\theta_w\approx\theta_a/n_w$, so
$$x = \theta_a\left[d+\frac{z-d}{n_w}\right] = \frac{\theta_a}{n_w}\left[z+d(n_w-1)\right].$$
Omitting the lens's own distortion terms for brevity (**absorbed** by a separate distortion parameter set), the image coordinate $u = f\theta_a$ satisfies
$$u = f\theta_a = \frac{n_w f\cdot x}{z+d(n_w-1)} = \frac{f_w\,x}{z-z_v}, \tag{2}$$
where $f$ is the focal length in air (in pixels), $f_w = n_w f$, and $z_v = -d(n_w-1)$. Eq. (2) shows that, in the paraxial sense, a flat-port underwater camera is equivalent to a pinhole camera whose **effective focal length is scaled by roughly $n_w$ and whose projection center is shifted backward along the optical axis (away from the port) by $d(n_w-1)$**. Taking $d=50\,\mathrm{mm}$ and $n_w=1.333$ as an example, the equivalent optical center shifts backward by about $16.7\,\mathrm{mm}$ relative to the physical optical center and the effective focal length becomes $1.333$ times the original—quantitatively explaining why the equivalent underwater camera is no longer the physical camera in air, and why underwater-calibrated extrinsics must be used.

<figure>
  <img src="/media/research/underwater/image12.png" alt="Measured 3D reconstruction examples">
  <!-- <figcaption>Example 3D measurements from the stereo reconstruction study.</figcaption> -->
</figure>

#### 1.2.3. Image processing and undistortion (epipolar matching)
Based on prior studies and experimental observations, directly applying raw stereo images to underwater 3D reconstruction yields poor results, even in well-lit indoor aquaculture tanks. Specifically, fish scales cause substantial light reflection and offer sparse surface texture, while transparent and semi-transparent fins further complicate stereo matching. Therefore, image preprocessing and undistortion are essential: preprocessing enhances local image features, while undistortion introduces the epipolar matching assumption, strengthening matchable features to assist downstream 3D reconstruction. Experimental observations show that applying CLAHE on grayscale images enables most reconstruction algorithms to recover denser and more accurate point clouds (detailed analysis to be published in the paper). The figures below show 2D and 3D visual reference examples.

<figure>
  <img src="/media/research/underwater/image4.png" alt="Stereo pair and reconstruction example from the underwater vision study">
  <!-- <figcaption>Stereo observations used to investigate underwater matching and reconstruction.</figcaption> -->
</figure>

<figure>
  <img src="/media/research/underwater/image7.png" alt="Example 3D reconstruction of fish in an underwater scene">
  <!-- <figcaption>A reconstructed underwater scene used to inspect geometric structure and depth quality.</figcaption> -->
</figure>

### 1.3. Housing calibration

To localize fish bodies more accurately underwater, this work also calibrates the waterproof housing. Because a flat-port housing is used, the required housing parameters (using notation consistent with Section 1.2.2) are split into `Freeze parameters` and `Optimized parameters`:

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

The left side of the figure above shows a flat-port housing and the right side shows a dome-port housing. For dome-port housing calibration methods and tools, see [Calibmar](https://mdskiel.github.io/calibmar_documentation/housing_calibration.html). When calibrating the waterproof housing underwater, move the checkerboard forward/backward and side-to-side as widely as possible while keeping corners sharp, **which differs from the fixed-distance calibration in Section 1.2.2.**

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

These experiments established a practical stereo-vision foundation for subsequent 3D fish pose research.<!-- They also showed that methods with strong results on land can produce severely distorted depth in real underwater scenes. -->

---




<figure>
  <img src="/media/research/underwater/image6.png" alt="Underwater depth-estimation comparison">
  <!-- <figcaption>Qualitative depth comparison illustrating the domain gap between underwater imagery and land-trained stereo methods.</figcaption> -->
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

## Co-authors
[Prof. Xiao-Han Chen](https://sjxy.gdou.edu.cn/info/1020/12014.htm): Oversaw all research ideas and overall paper direction, and provided equipment, laboratory, and funding support; second author and corresponding author. <br>
[Prof. Ying-Cong Chen](https://www.yingcong.me/): Guided the overall paper direction and provided extensive advice on dataset splitting; fourth author. <br>
Man-Ting Zhan: Assisted with in-air camera calibration, image capture, and dataset construction; evaluated numerous lifting models and established the 3D lifting benchmark; assisted with submissions to ECCV'26 and AAAI'27; developed a working understanding of underwater imaging models and camera calibration principles; second student author. <br>

### Acknowledgments
Ying-Ran Li: Assisted in shaping the research idea and gained an initial understanding of the paper's core concept. <br>
Ming-Han Liu: Assisted in getting several HPE models running and worked to understand the core project idea. <br>
Jing-Yi Sun: Assisted with extensive calibration work in the early stage of the project and navigated the hardest initial exploration together with the author. <br>
**CS Software Team**: Most Class of 2024 members participated in the pilot dataset annotation to measure inter-annotator variance on the same keypoints. <br>
**Sea Whale Intelligent Vision Group**: Same as the CS Software Team.
