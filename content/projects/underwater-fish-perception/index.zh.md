---
title: 'Stereo-Fisher：用于三维鱼类姿态估计的双目数据集'
summary: '首个面向水下三维鱼类姿态估计（3D FPE）的基准数据集。'
date: 2026-12-11
math: true
featured: true
tags:
  - 水下视觉
  - 双目视觉
  - 三维重建
  - 鱼类姿态估计
  - 数据集与基准
image:
  preview_only: true
#   caption: 'Field data collection at an offshore aquaculture site.'
#   focal_point: '50% 45%'
---

<!-- 探索由双目图像重建得到的滤波后彩色点云。红蓝线框分别表示标定后的左、右相机视锥体；拖拽可从任意角度观察水下场景。 -->

<div class="pointcloud-viewer" data-pointcloud-viewer>
  <div class="pointcloud-toolbar">
    <div class="pointcloud-heading">
      <span class="pointcloud-title">双目三维重建点云</span>
      <!-- <span class="pointcloud-count" data-pointcloud-count>正在加载…</span> -->
    </div>
    <div class="pointcloud-actions">
      <div class="pointcloud-switch" role="group" aria-label="点云外观">
        <button type="button" class="is-active" data-pointcloud-source="color" aria-pressed="true">无图像预处理直接重建</button>
        <button type="button" data-pointcloud-source="gray" aria-pressed="false">加入 CLAHE 等预处理算法</button>
      </div>
      <button type="button" class="pointcloud-reset" data-pointcloud-reset>重置视角</button>
    </div>
  </div>
  <div class="pointcloud-stage" data-pointcloud-stage>
    <div class="pointcloud-status" data-pointcloud-status>正在加载点云…</div>
  </div>
  <div class="pointcloud-footer">
    <div class="pointcloud-legends">
      <span class="pointcloud-legend-item"><i class="pointcloud-dot pointcloud-dot--left"></i>左相机</span>
      <span class="pointcloud-legend-item"><i class="pointcloud-dot pointcloud-dot--right"></i>右相机</span>
      <span class="pointcloud-legend-item pointcloud-axis-legend">
        <span class="pointcloud-axis pointcloud-axis--x">X</span>
        <span class="pointcloud-axis pointcloud-axis--y">Y</span>
        <span class="pointcloud-axis pointcloud-axis--z">Z</span>
        坐标系
      </span>
    </div>
    <span class="pointcloud-hint">左键拖拽旋转 · 右键拖拽平移 · 滚轮或双指缩放</span>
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


## 研究概述

本项目最初源于我对水下双目视觉的个人探索，随后逐步发展为面向复杂水域环境中海洋生物姿态感知的团队研究工作。这两个阶段紧密相连：准确的水下深度与几何重建为鱼类三维姿态估计奠定了基础，而真实场景下的鱼类数据则暴露了面向陆地场景设计的方法在水下的局限性。

这项工作瞄准了一个切实的科学空白。折射、浑浊、低光照、主动光眩光、弱纹理、透明身体区域以及密集的自遮挡与互遮挡，使得标准双目重建与姿态估计流程在水下难以可靠运行。在近海网箱中，固定多相机标定在海流冲击下也难以长期保持稳定，且主动深度传感器在水下可能失效。

<figure>
  <img src="/media/research/fieldwork.jpg" alt="水下数据采集期间的海上实地采样">
  <!-- <figcaption>Fieldwork environment: collecting underwater imagery at an offshore aquaculture site.</figcaption> -->
</figure>



## 研究路径

### 1. 面向 Stereo-Fisher 的水下双目视觉与三维重建

我以独立研究者的身份开启了这一工作，系统学习相机几何、标定、立体匹配与深度估计。我在空气中与养殖水桶内设计并开展了受控精度测试，评估了六种单目与双目深度估计方法，并针对包含弱纹理和半透明身体区域的鱼类图像，持续迭代改进了图像处理与三维重建流程。

### 1.1. 相机标定（空气中）
具体而言，首先，我在空气中拍摄大量棋盘格图像，通过 MATLAB 获取初始的相机内参及双目相机外参等，以下是具体的参数，参数命名和符号与OpenCV和COLMAP保持一致：
| 名称 | 参数 |
| ---  |    ---      |
| 内参及畸变参数 | $f_x, f_y, c_x, c_y, k_1, k_2, p_1, p_2$ |
| 外参 | $ \textbf{R, t, 0,} 1$ |

在本工作的后续流程中，并未使用到高阶畸变项 $k_3, k_4, k_5, k_6$。左相机坐标系被定义为与世界坐标系重合，因此右相机的'camera to world'实际上是一个'camera_R to camera_L'的变换。这个姿态由一个 3x4 变换矩阵表示：

$$ \textbf{T} = \textbf{(R|t)}=\left ( \begin{array} {ccc|c}
                r_{x1} & r_{y1} & r_{z1} & t_x \\\
                r_{x2} & r_{y2} & r_{z2} & t_y \\\
                r_{x3} & r_{y3} & r_{z3} & t_z
  \end{array} \right ) $$
其中，$\textbf R$ 是一个旋转矩阵，$\textbf t$ 是平移向量。它将齐次坐标中的 3D 点从相机坐标系转换到世界坐标系：
$$\textbf{X}_{world} = \textbf{TX}_{camera}$$
向量 $\textbf{t} = (t_x, t_y, t_z)^T$ 描述了相机在世界坐标系中的位置，旋转矩阵的各列向量则表示相机坐标系的坐标轴在世界坐标系下的方向。

### 1.2. 相机标定（水下）
#### 1.2.1. 前提引入
在开始介绍这一小节的工作之前，必须先强调：在水下进行标定会使得求解器将水下畸变**吸收**进相机内参及畸变项中，因此后续介绍的ray-tracing triangulation与本章节的所有内容不相关。在水下进行标定是因为若要考虑防水罩以及光线逆折射，则无法做到图像去畸变可视化，因为 `去畸变` 依赖于 `线性成像模型` ——对于绝大多数镜头，所有的入射光线相交于同一个点，也就是标准的带畸变针孔模型；这对于折射模型而言并不成立，因为光线在溶液中发生折射时，光线不再相交于一个点，而是在一条轴线上相交，使其成为轴向模型。而后续的人在回路标定一定程度上依赖于去畸变后的 `极线匹配` 假设。尽管这份线性假设违背水下非线性成像的物理规律，在实践中，这份假设极大地简化了人工标注的流程，大幅减轻了标注者的工作量。据我与标注人员的观察，在淡水养殖桶、淡水湖河中，画面中心的多数关键点的确符合极线匹配假设，而未落于同一极线的点对则会进行人工调整，后续的标注章节会详细介绍。
> TLDR：水下标定仅用于去畸变可视化及标注，不参与到3D GT数据的生成。

#### 1.2.2. 标定流程
我将双目相机放至装满淡水的养殖桶底部，使用室内散射光线，光线可从四周均匀进入水体，避免光源从某个角度直射水面，尽可能去除浅水桶中的 `焦散效应` ，从而避免焦散亮纹破坏桶中物体的几何一致性。接着使用氧化铝棋盘格标定板进行拍摄。值得注意的是，使用镜头畸变进行折射补偿的方法在水下标定时，棋盘格前后移动的距离不能过大，这与空气中标定的直觉相反(参考 [COLMAP](https://github.com/MDSKiel/colmap_underwater) 与 [Calibmar](https://mdskiel.github.io/calibmar_documentation/should_i_calibrate_my_housing.html))，因为折射畸变是距离相关的，物体在镜头前后移动幅度越大，水-防水壳-空气-相机折射所带来的距离偏差越大，因此只需要 **（必须）** 在工作距离标定即可，见下图右。

<figure>
  <img src="/media/research/underwater/image11.png" alt="双目重建精度分析">
  <!-- <figcaption>Stereo calibration and reconstruction accuracy analysis.</figcaption> -->
</figure>

另外，必须使用水下拍摄棋盘格标定而来的外参，不能使用水上的外参参数，因为水下的等效相机已经不是空气中的物理相机。本工作使用的相机是平面端口的防水壳，其光学行为可以用一个简化的几何模型来说明。设相机光心为原点 $O$，光轴为 $z$ 轴，平板玻璃内表面位于 $z=d$（$d$ 为光心到玻璃内表面的距离）。像面上任一像素对应的光线在空气中与光轴的夹角为 $\theta_a$，它打在玻璃内表面上的高度为 $d\tan\theta_a$。由于平板两侧表面平行，由斯涅尔定律有
$$n_a\sin\theta_a = n_g\sin\theta_g = n_w\sin\theta_w,$$
其中 $n_a\approx 1$ 为空气折射率，$n_g$ 为玻璃（蓝宝石）折射率，$n_w\approx 1.333$ 为淡水折射率。可以看到，最终进入水中的光线方向只由 $n_a$ 和 $n_w$ 决定，与玻璃折射率无关；玻璃层的厚度和折射率只带来一个毫米量级的横向平移，可以等效并入 $d$。因此下文直接使用空气—水的等效折射。

对水中一点 $(x,z)$（$z$ 从相机光心沿光轴量起，$z>d$），几何关系为
$$x = d\tan\theta_a + (z-d)\tan\theta_w . \tag{1}$$
在近轴近似 $\tan\theta\approx\theta$ 下，$\theta_w\approx\theta_a/n_w$，代入得
$$x = \theta_a\left[d+\frac{z-d}{n_w}\right] = \frac{\theta_a}{n_w}\left[z+d(n_w-1)\right].$$
为简化记号先忽略镜头自身的畸变项（它由单独的一组畸变参数**吸收**），像面坐标 $u = f\theta_a$ 满足
$$u = f\theta_a = \frac{n_w f\cdot x}{z+d(n_w-1)} = \frac{f_w\,x}{z-z_v}, \tag{2}$$
其中 $f$ 为空气中的焦距（像素），$f_w = n_w f$，$z_v = -d(n_w-1)$。式 (2) 表明，近轴意义下，平板端口的水下相机等价于一台**有效焦距放大约 $n_w$ 倍、投影中心沿光轴向相机后方（远离端口方向）平移 $d(n_w-1)$** 的针孔相机。以 $d=50\,\mathrm{mm}$、$n_w=1.333$ 为例，等效光心相对物理光心后移约 $16.7\,\mathrm{mm}$，等效焦距变为原来的 $1.333$ 倍——这就定量说明了“水下的等效相机已经不是空气中的物理相机”，因此必须使用水下标定的外参。

<figure>
  <img src="/media/research/underwater/image12.png" alt="三维重建实测示例">
  <!-- <figcaption>Example 3D measurements from the stereo reconstruction study.</figcaption> -->
</figure>

#### 1.2.3. 图像处理与去畸变（极线匹配）
根据过往研究与实际实验观察，直接使用原始双目图像对水下场景进行3D重建效果差，哪怕在光照条件良好的室内养殖桶中这种情况都经常发生。具体来说，鱼鳞会造成大量的光线反射且表面纹理稀少，透明、半透明的鱼鳍又为立体匹配带来了困难，因此先进行图像预处理和去畸变相当必要，图像预处理可以增强图像局部的特征，去畸变则会引入极线匹配的假设，这种做法可以增强可匹配的特征，协助下游的3D重建。根据实验观察：在灰度图上使用CLAHE可以使大部分重建算法重建出更多、更准确的点云（具体论述待论文发表）。下图为可视化2D、3D参考图。

<figure>
  <img src="/media/research/underwater/image4.png" alt="水下视觉研究中的双目图像对与重建示例">
  <!-- <figcaption>Stereo observations used to investigate underwater matching and reconstruction.</figcaption> -->
</figure>

<figure>
  <img src="/media/research/underwater/image7.png" alt="水下场景鱼类三维重建示例">
  <!-- <figcaption>A reconstructed underwater scene used to inspect geometric structure and depth quality.</figcaption> -->
</figure>

### 1.3. 防水壳标定（Housing calibration）

为了在水下更精确地确定鱼类的身体位置，本作还需对防水壳进行标定。由于使用的是平面端口防水壳，以下是需要使用到的 Housing 参数（符号与 1.2.2 保持一致），分为 `Freeze parameters` 和 `Optimized parameters`：

| 固定参数（Freeze Parameters） | 说明 |
|  --- |    ---      |
| $t_\mathrm{glass}$ | 端口界面厚度 `int_thick`，即平面端口或穹顶端口材料的厚度。 |
| $n_a, n_g, n_w$ | 空气、端口材料（玻璃）与水的折射率 `na, ng, nw`。 |
| $f_x, f_y, c_x, c_y, k_1, k_2, p_1, p_2$ | 空气中的内参及畸变参数。 |


| 优化参数（Optimized Parameters） | 说明 |
|  --- |    ---      |
| $\mathbf N=(N_x,N_y,N_z)^T$ | 端口界面法向量 `Nx, Ny, Nz`，通常初始化为 `(0,0,1)`。 |
| $r_\mathrm{flat} = d$ | 界面距离 `int_dist`，即相机光心沿法线方向到平面端口内表面的距离（与 1.2.2 中的 $d$ 相同）。 |

<figure>
  <img src="/media/research/underwater/dome_flat_diagram.svg" alt="平面端口与穹顶端口示意图">
  <!-- <figcaption>FisHR-GCN combines stereo/depth cues and fish-structure priors to support robust 3D pose estimation.</figcaption> -->
</figure>

上图左即为平面端口防水壳，上图右为穹顶端口防水壳。若要参考穹顶端口标定方法和工具，见[Calibmar](https://mdskiel.github.io/calibmar_documentation/housing_calibration.html)。在水下为防水壳标定时，需确保角点清晰的情况下尽可能地前后左右移动，**与章节 1.2.2 的固定距离标定不同。**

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

这些实验为后续的三维鱼类姿态研究奠定了切实可行的双目视觉基础
<!-- ，同时也表明：在陆地场景上表现优异的方法，在真实水下场景中可能会产生严重失真的深度估计结果。 -->
---









### 2. 鱼类姿态感知与数据集构建

随着研究方向的拓展，我带领一支五人团队开展鱼类二维/三维姿态感知与异常行为感知研究。其核心贡献在于构建了一个面向水下三维鱼类姿态估计的真实场景基准。据我们所知，这是首个面向 3D FPE 任务的数据集。

**Stereo-Fisher** 包含超过 80,000 对同步双目图像以及约 60,000 个标注关键点，采集于三类环境：养殖水桶、湖泊/河流以及近海网箱。我们结合鱼类解剖学与基于地标点的几何形态测量学定义了一套 15 关键点鱼类拓扑结构，并评估了 13 种姿态估计方法以建立基准参考。

我参与并主导了整个研究生命周期：问题定义与文献调研、双目硬件选型与采购、标定与重建实验、实地数据采集、数据整理与图像处理、标注工具开发与标注规范设计、基准构建、模型开发与评估，以及论文撰写与rebuttal。

#### 2.1. 水下立体匹配-重建/深度估计

<figure>
  <img src="/media/research/underwater/image9.png" alt="水下鱼类感知中的典型视觉挑战">
  <!-- <figcaption>Representative challenges include turbidity, weak texture, illumination artifacts, occlusion, and difficult poses.</figcaption> -->
</figure>


<figure>
  <img src="/media/research/underwater/image6.png" alt="水下深度估计对比">
  <!-- <figcaption>Qualitative depth comparison illustrating the domain gap between underwater imagery and land-trained stereo methods.</figcaption> -->
</figure>

上图表现了几种常见的对水下生物3D重建的视觉挑战。半透明、遮挡、高速拍摄采集到的不均匀照明、死鱼、强光等等。尽管对于生物的关键点重建工作来说，匹配左右图像的同一关键点再进行三角测量是更好的选择，但这需要双倍的标注工作量，这种标注方式尤其昂贵。因此我选择先使用表现较好的模型跑出所有的左图深度，为所有的左去畸变图2D关键点赋值初始深度，接着基于 **极线匹配** 的假设，使用 **逆三角测量** 跑出所有的右去畸变图对应2D坐标，然后人工 **先水平平移** 右图关键点位置， **再上下微调** 以消除 **极线匹配失效** 的情况，使得左右两图的关键点匹配。此时得到线性假设下的深度值，因此需要将所有左右图像和2D 标注 **逆去畸变**，也就是将关键点在去畸变图上的位置还原到原始位置，得到左右图像的2D GT，再根据第1章的参数，进行水下光线逆折射三角测量，核心见下推导，下图为标注工具的GUI gif动态图。

<figure>
  <img src="/media/research/underwater/annotation-tool.gif" alt="数据集制备过程中使用的标注界面">
  <!-- <figcaption>Annotation-tool demonstration: reviewing underwater frames and recording fish keypoints.</figcaption> -->
</figure>

##### 2.1.1. 像面 $\to$ 相机镜头 $\to$ 空气

首先，将像素坐标 $\mathbf{p}_c$ 去掉空气焦距和主点，变换到焦距为 1 的归一化成像平面：

$$
x_d = \frac{u_c - c_{x,c}}{f_{x,c}}, \qquad y_d = \frac{v_c - c_{y,c}}{f_{y,c}} \tag{3}
$$

其中，$\mathbf{p}_c = (u_c, v_c)^T$，指关键点在相机 $c$ 原始带畸变图像上的像素坐标（即“逆去畸变”后的 2D GT），$(x_d, y_d)$ 是仍然带有镜头畸变的归一化像面坐标（下标 $d$ 表示 distorted），等式右侧的分母意为将焦距变换为单位1，把像素单位转换为无量纲的视角坐标，剥离相机传感器分辨率和焦距的影响。

在 OpenCV 模型中，无畸变归一化坐标 $(\tilde{x}, \tilde{y})$ 经镜头畸变映射到 $(x_d, y_d)$ 的正向关系为：

$$\begin{aligned}
x_d &= \tilde{x}\,(1 + k_{1,c} r^2 + k_{2,c} r^4) + 2 p_{1,c} \tilde{x}\tilde{y} + p_{2,c}(r^2 + 2\tilde{x}^2), \\
y_d &= \tilde{y}\,(1 + k_{1,c} r^2 + k_{2,c} r^4) + p_{1,c}(r^2 + 2\tilde{y}^2) + 2 p_{2,c} \tilde{x}\tilde{y},
\end{aligned} \qquad r^2 = \tilde{x}^2 + \tilde{y}^2 \tag{4}$$

$(\tilde{x}, \tilde{y})$ 是去除**镜头自身光学畸变**（不含水下折射）后的归一化坐标；$r$ 是该点到光轴的径向距离。由已知 $(x_d, y_d)$ 反解出 $(\tilde{x}, \tilde{y})$，从而还原光线进入镜头前在**空气中**的真实方向。

其次，构造空气中的单位入射光线，光线从相机物理光心 $\mathbf{O}_c = (0,0,0)^T$ 逆向出发，沿方向 $(\tilde{x}, \tilde{y}, 1)^T$ 射向平口玻璃(flat port)内表面，归一化后得：

$$\mathbf{r}_{a,c} = \frac{(\tilde{x},\ \tilde{y},\ 1)^T}{\sqrt{\tilde{x}^2 + \tilde{y}^2 + 1}} \tag{5}$$

$\mathbf{r}_{a,c}$ 是相机 $c$ 坐标系下空气中的单位光线方向向量（$\|\mathbf{r}_{a,c}\|=1$）。(5)式作为下一步三维光线追踪的初始入射方向。

##### 2.1.2. 光线追踪穿过平板玻璃（空气 $\to$ 玻璃 $\to$ 水）
定义玻璃内表面是法向量为 $\mathbf{N}_c$ 到原点距离为 $d_c$ 的平面，任意相机 $c$ 坐标系下的三维点 $\mathbf{X}_c$ 在法线方向 $\mathbf{N}_c$ 上的投影长度为 $\mathbf{N}_c^T \mathbf{X}_c = d_c$。将从原点出发的射线 $\mathbf{X}(s) = s\,\mathbf{r}_{a,c}$ 代入平面方程，解得行进距离 $s_{1,c}$ 与交点 $\mathbf{P}_{1,c}$：

$$s_{1,c} = \frac{d_c}{\mathbf{N}_c^T \mathbf{r}_{a,c}}, \qquad \mathbf{P}_{1,c} = s_{1,c}\,\mathbf{r}_{a,c} \tag{6}$$

其中，$s_{1,c} > 0$ 是光线从光心飞到玻璃内表面的欧氏距离；$\mathbf{P}_{1,c}$ 是光线打在玻璃内表面上的三维点。式(6)描述的是确定第一次折射发生的三维空间位置。

当单位入射光线 $\mathbf{v}_{\mathrm{in}}$ 从折射率为 $n_1$ 的介质穿过法向为 $\mathbf{N}_c$（指向出射介质一侧）的界面进入折射率为 $n_2$ 的介质时，单位出射光线 $\mathbf{v}_{\mathrm{out}} = \mathcal{S}(\mathbf{v}_{\mathrm{in}}; n_1, n_2)$ 为：

$$\mathcal{S}(\mathbf{v}_{\mathrm{in}}; n_1, n_2) = \rho\,\mathbf{v}_{\mathrm{in}} - \Big(\rho\cos\theta_1 - \sqrt{1 - \rho^2(1 - \cos^2\theta_1)}\Big)\mathbf{N}_c \tag{7}$$

其中：
* $\rho = \dfrac{n_1}{n_2}$：两种介质的相对折射率之比；
* $\cos\theta_1 = \mathbf{N}_c^T \mathbf{v}_{\mathrm{in}}$：入射角 $\theta_1$ 的余弦（因 $\mathbf{N}_c$ 与 $\mathbf{v}_{\mathrm{in}}$ 均指向水体一侧，$\cos\theta_1 > 0$）；
* 根号项 $\sqrt{1 - \rho^2(1 - \cos^2\theta_1)} = \sqrt{1 - \rho^2\sin^2\theta_1} = \cos\theta_2$ 是折射角 $\theta_2$ 的余弦（即 $n_1\sin\theta_1 = n_2\sin\theta_2$ 的直接推论）。
* **作用**：在三维向量空间中直接计算折射后的新方向，无需显式求角度或旋转平面。式 (7) 等价于把切向分量乘以 $\rho$（满足斯涅尔定律）、把法向分量替换为 $\cos\theta_2\,\mathbf{N}_c$（保证出射向量仍为单位长）。

按物理顺序依次执行：

1. **空气 $\to$ 玻璃折射**（在 $\mathbf{P}_{1,c}$ 处）：
   $$\mathbf{r}_{g,c} = \mathcal{S}(\mathbf{r}_{a,c};\, n_a, n_g) \tag{8}$$
2. **穿过玻璃到达外表面**（外表面平面方程为 $\mathbf{N}_c^T \mathbf{X} = d_c + t_{\mathrm{glass},c}$，将 $\mathbf{P}_{1,c} + s_{2,c}\,\mathbf{r}_{g,c}$ 代入并利用 $\mathbf{N}_c^T \mathbf{P}_{1,c} = d_c$）：
   $$s_{2,c} = \frac{t_{\mathrm{glass},c}}{\mathbf{N}_c^T \mathbf{r}_{g,c}}, \qquad \mathbf{P}_{2,c} = \mathbf{P}_{1,c} + s_{2,c}\,\mathbf{r}_{g,c} \tag{9}$$
3. **玻璃 $\to$ 水折射**（在 $\mathbf{P}_{2,c}$ 处）：
   $$\mathbf{r}_{w,c} = \mathcal{S}(\mathbf{r}_{g,c};\, n_g, n_w) \tag{10}$$

* **符号**：$s_{2,c}$ 是光线在玻璃内部穿行的路径长度；$\mathbf{P}_{2,c}$ 是光线穿出玻璃外表面的三维临界点；$\mathbf{r}_{g,c}, \mathbf{r}_{w,c}$ 分别是玻璃中、水中的单位光线方向。
* **作用**：得到像素 $\mathbf{p}_c$ 在**相机 $c$ 坐标系**下对应的水下三维射线：
  $$\boldsymbol{\ell}_c(s) = \mathbf{P}_{2,c} + s\,\mathbf{r}_{w,c}, \qquad s \ge 0 \tag{11}$$
  （注意：虽然 $\mathbf{r}_{w,c}$ 最终只取决于 $n_a/n_w$，但 $\mathbf{P}_{2,c}$ 依赖 $t_{\mathrm{glass},c}$ 和 $n_g$，所以玻璃厚度与折射率决定了水下射线的横向平移起点。）

##### 2.1.3. 轴向相机的等效变换

> TLDR：为像素构造“虚拟针孔相机”。

本章开始前，设两个重要符号：
  * $\mathbf{C}_{v,c} \in \mathbb{R}^3$：为像素 $\mathbf{p}_c$ 构造的**虚拟针孔相机光心**在实相机 $c$ 坐标系下的位置。
  * $\mathbf{P}_c \in \mathbb{R}^{3 \times 4}$：虚拟相机 $c$ 的世界到相机投影矩阵（`virtual_from_world`）。

平板折射相机不是单视点（single view point, SVP）相机，不同像素的水下射线不交于物理光心 $\mathbf{O}_c$。但所有光线都绕折射轴 $\mathbf{L}_{\mathrm{axis}}(\alpha) = \alpha\,\mathbf{N}_c$ 旋转对称：任一水下射线 $\boldsymbol{\ell}_c$ 与折射轴共面，其反向延长线必与折射轴相交于一点 $\mathbf{C}_{v,c}$。只要把**单个像素**看成是由一台光心位于 $\mathbf{C}_{v,c}$ 的普通针孔相机拍到的，就能直接套用标准线性三角化和重投影公式。

第一步是求虚拟光心 $\mathbf{C}_{v,c}$（水下射线反向延长线与折射轴的交点）。令折射轴上一点 $\mathbf{Q}_1(\alpha) = \alpha\,\mathbf{N}_c$，水下射线反向延长线上一点 $\mathbf{Q}_2(\beta) = \mathbf{P}_{2,c} - \beta\,\mathbf{r}_{w,c}$。求解两直线最近点条件 $(\mathbf{Q}_1 - \mathbf{Q}_2) \perp \mathbf{N}_c$ 且 $(\mathbf{Q}_1 - \mathbf{Q}_2) \perp \mathbf{r}_{w,c}$，记 $c_w = \mathbf{N}_c^T \mathbf{r}_{w,c}$（即水中光线与法向夹角 $\theta_w$ 的余弦），当光线不与法向平行（$1 - c_w^2 > 0$）时有闭式解：

$$\alpha^\ast = \frac{\mathbf{N}_c^T \mathbf{P}_{2,c} - c_w\,(\mathbf{r}_{w,c}^T \mathbf{P}_{2,c})}{1 - c_w^2}, \qquad \beta^\ast = \frac{\mathbf{r}_{w,c}^T \mathbf{P}_{2,c} - c_w\,(\mathbf{N}_c^T \mathbf{P}_{2,c})}{1 - c_w^2} \tag{12}$$

$$\mathbf{C}_{v,c} = \frac{1}{2}\Big(\alpha^\ast \mathbf{N}_c + \mathbf{P}_{2,c} - \beta^\ast \mathbf{r}_{w,c}\Big) = \alpha^\ast \mathbf{N}_c \tag{13}$$

（当光线沿法向垂直入射、$1 - c_w^2 \approx 0$ 时，代码直接取 $\mathbf{C}_{v,c} = \mathbf{0}$。）

* **符号**：$\alpha^\ast$ 是虚拟光心在折射轴上的有符号坐标（通常为负，表示光心沿 $-\mathbf{N}_c$ 向相机后方移动）；$\beta^\ast$ 是从 $\mathbf{P}_{2,c}$ 沿 $-\mathbf{r}_{w,c}$ 回退到折射轴的距离；由于两直线在平板模型下严格共面相交，$\alpha^\ast\mathbf{N}_c = \mathbf{P}_{2,c} - \beta^\ast\mathbf{r}_{w,c}$，取中点仅用于数值稳定。
* **与式 (2) 的联系**：当 $\mathbf{N}_c = (0,0,1)^T$、$t_{\mathrm{glass},c} = 0$ 且取近轴小角度极限时，式 (12) 恰好退化为 $\alpha^\ast \to -d_c(n_w - 1) = z_v$！不同之处在于，这里是**精确非近轴解**，每个视场角 $\theta_a$ 都有自己独立的 $\alpha^\ast(\theta_a)$（视角越大，虚拟光心后移越多，这就是轴向相机的焦散/非单视点效应）。

第二步是设虚拟相机位姿并归一化观测坐标。在实践代码中，将虚拟相机姿态设为与实相机平行（无旋转，仅平移到 $\mathbf{C}_{v,c}$）：

$$\mathbf{R}_{v,c} = \mathbf{I}_3, \qquad \mathbf{t}_{v,c} = -\mathbf{C}_{v,c} \tag{14}$$

同时把水中光线方向 $\mathbf{r}_{w,c} = (r_{w,c,x},\ r_{w,c,y},\ r_{w,c,z})^T$ 做齐次归一化，得到虚拟相机在 $z=1$ 平面上的观测坐标 $\mathbf{m}_c$：

$$\mathbf{m}_c = \begin{pmatrix} m_{c,x} \\ m_{c,y} \end{pmatrix} = \begin{pmatrix} r_{w,c,x} / r_{w,c,z} \\ r_{w,c,y} / r_{w,c,z} \end{pmatrix} \tag{15}$$

并构造一台 `SimplePinhole` 虚拟相机，其焦距 $\bar{f}_c$ 与虚拟主点 $(c_{v,c,x}, c_{v,c,y})$ 为：

$$\bar{f}_c = \frac{f_{x,c} + f_{y,c}}{2}, \qquad c_{v,c,x} = u_c - \bar{f}_c\,m_{c,x}, \qquad c_{v,c,y} = v_c - \bar{f}_c\,m_{c,y} \tag{16}$$

* **符号**：$\mathbf{I}_3$ 为 $3\times 3$ 单位矩阵；$(\mathbf{R}_{v,c}, \mathbf{t}_{v,c})$ 是实相机到虚拟相机的刚体变换（`virtual_from_real`），把实相机坐标 $\mathbf{X}_c$ 变为 $\mathbf{X}_{v,c} = \mathbf{X}_c - \mathbf{C}_{v,c}$；$\mathbf{m}_c$ 是虚拟针孔相机下的无畸变归一化像面点。
* **作用**：式 (16) 刻意配平了虚拟主点，使得把原像素 $\mathbf{p}_c=(u_c, v_c)^T$ 代入这台虚拟针孔相机反投影时，$(u_c - c_{v,c,x})/\bar{f}_c = m_{c,x}$、$(v_c - c_{v,c,y})/\bar{f}_c = m_{c,y}$，精确还原出水中光线方向 $\mathbf{r}_{w,c}$。因此**在纯三角化阶段，$\bar{f}_c$ 的具体取值会完全消掉，不影响 3D 点结果**；它只在第 6 步 BA 计算像素尺度重投影误差时起到把角度误差换算为像素误差的缩放作用。

##### 2.1.4. 将左右虚拟相机统一到世界坐标系（左相机坐标系）
在上文第1章中，外参 $\mathbf{T} = (\mathbf{R} \mid \mathbf{t})$ 定义为 `camera_R` $\to$ `camera_L`（即 $\mathbf{X}_{\mathrm{world}} = \mathbf{R}\mathbf{X}_R + \mathbf{t}$）。
* 而三角化需要的是相反方向 `world` $\to$ `camera`：
  * 对左相机（世界系即左相机系）：$\mathbf{X}_L = \mathbf{I}_3 \mathbf{X}_{\mathrm{world}} + \mathbf{0}$；
  * 对右相机（对 $\mathbf{X}_{\mathrm{world}} = \mathbf{R}\mathbf{X}_R + \mathbf{t}$ 求逆）：$\mathbf{X}_R = \mathbf{R}^T \mathbf{X}_{\mathrm{world}} - \mathbf{R}^T \mathbf{t}$。

再将第 2.1.3. 小节的 `virtual_from_real`（$\mathbf{X}_{v,c} = \mathbf{X}_c - \mathbf{C}_{v,c}$）复合上去，得到左右虚拟相机的 $3 \times 4$ 投影矩阵 $\mathbf{P}_L, \mathbf{P}_R$：

$$\mathbf{P}_L = \big(\mathbf{I}_3 \ \big|\ -\mathbf{C}_{v,L}\big), \qquad \mathbf{P}_R = \big(\mathbf{R}^T \ \big|\ -\mathbf{R}^T \mathbf{t} - \mathbf{C}_{v,R}\big) \tag{17}$$

$\mathbf{P}_L, \mathbf{P}_R \in \mathbb{R}^{3 \times 4}$ 将世界坐标系下的齐次三维点 $\tilde{\mathbf{X}}_{\mathrm{world}} = (X, Y, Z, 1)^T$ 直接映射到左、右虚拟相机坐标系：$\mathbf{X}_{v,c} = \mathbf{P}_c \tilde{\mathbf{X}}_{\mathrm{world}}$。式(17)是将两条原本定义在各自相机坐标系下的水下射线，统一表达到了同一个世界坐标系中。

##### 2.1.5. DLT 线性三角测量（求水下三维点 $\mathbf{X}_{\mathrm{world}}$）

第一步是建立投影共线方程，在虚拟针孔模型下，三维点 $\tilde{\mathbf{X}}_{\mathrm{world}}$ 投影到虚拟像面应与观测 $\mathbf{m}_c = (m_{c,x}, m_{c,y})^T$ 重合，即存在深度因子 $\lambda_c > 0$ 使得：

$$\lambda_c \begin{pmatrix} m_{c,x} \\ m_{c,y} \\ 1 \end{pmatrix} = \mathbf{P}_c \tilde{\mathbf{X}}_{\mathrm{world}} = \begin{pmatrix} \mathbf{P}_c^{(1)} \tilde{\mathbf{X}}_{\mathrm{world}} \\ \mathbf{P}_c^{(2)} \tilde{\mathbf{X}}_{\mathrm{world}} \\ \mathbf{P}_c^{(3)} \tilde{\mathbf{X}}_{\mathrm{world}} \end{pmatrix}, \qquad c \in \{L, R\} \tag{18}$$

$\mathbf{P}_c^{(k)} \in \mathbb{R}^{1 \times 4}$ 表示矩阵 $\mathbf{P}_c$ 的第 $k$ 行（$k = 1, 2, 3$）；$\lambda_c = \mathbf{P}_c^{(3)} \tilde{\mathbf{X}}_{\mathrm{world}}$ 是该点在虚拟相机 $c$ 下的 $z$ 深度。该式把未知深度 $\lambda_c$ 代入前两行消去，每台相机提供 2 条关于 $\tilde{\mathbf{X}}_{\mathrm{world}}$ 的齐次线性方程：
  $$m_{c,x}\mathbf{P}_c^{(3)}\tilde{\mathbf{X}}_{\mathrm{world}} - \mathbf{P}_c^{(1)}\tilde{\mathbf{X}}_{\mathrm{world}} = 0, \qquad m_{c,y}\mathbf{P}_c^{(3)}\tilde{\mathbf{X}}_{\mathrm{world}} - \mathbf{P}_c^{(2)}\tilde{\mathbf{X}}_{\mathrm{world}} = 0 \tag{19}$$

第二步是堆叠求解（SVD）。将左右两台相机的 4 条方程堆成 $4 \times 4$ 矩阵 $\mathbf{A}$：

$$\mathbf{A} = \begin{pmatrix}
m_{L,x}\mathbf{P}_L^{(3)} - \mathbf{P}_L^{(1)} \\
m_{L,y}\mathbf{P}_L^{(3)} - \mathbf{P}_L^{(2)} \\
m_{R,x}\mathbf{P}_R^{(3)} - \mathbf{P}_R^{(1)} \\
m_{R,y}\mathbf{P}_R^{(3)} - \mathbf{P}_R^{(2)}
\end{pmatrix} \in \mathbb{R}^{4 \times 4}, \qquad \tilde{\mathbf{X}}_{\mathrm{world}}^\ast = \arg\min_{\|\tilde{\mathbf{X}}\|=1} \|\mathbf{A}\tilde{\mathbf{X}}\|_2 \tag{20}$$

对 $\mathbf{A} = \mathbf{U}\boldsymbol{\Sigma}\mathbf{V}^T$ 做奇异值分解（SVD），取右奇异矩阵 $\mathbf{V}$ 的最后一列（最小奇异值对应的特征向量）作为 $\tilde{\mathbf{X}}_{\mathrm{world}}^\ast = (\tilde{X}, \tilde{Y}, \tilde{Z}, \tilde{W})^T$，去齐次化即得最终水下三维点坐标：

$$\mathbf{X}_{\mathrm{world}} = \begin{pmatrix} \tilde{X}/\tilde{W} \\ \tilde{Y}/\tilde{W} \\ \tilde{Z}/\tilde{W} \end{pmatrix} \tag{21}$$

* **符号**：$\mathbf{U}, \boldsymbol{\Sigma}, \mathbf{V}$ 为 $\mathbf{A}$ 的奇异值分解因子；$\tilde{W}$ 为齐次解的第 4 分量。
* **几何直觉**：现实中因为 2D 标注噪声和标定误差，左右两条水下三维射线在空间中通常是**异面直线**（并不严格相交）。式 (20) 在代数误差最小意义下求出了两条水中射线的“交点”：
  * 左水中射线（世界系）：起点 $\mathbf{C}_{v,L}$，方向 $\mathbf{r}_{w,L}$；
  * 右水中射线（世界系）：起点 $\mathbf{R}\mathbf{C}_{v,R} + \mathbf{t}$，方向 $\mathbf{R}\mathbf{r}_{w,R}$。

##### 2.1.6. 有效性检验与非线性精化

1. 正深度检验（Cheirality Check）：
  $$\mathbf{P}_L^{(3)} \tilde{\mathbf{X}}_{\mathrm{world}} > 0 \quad \text{且} \quad \mathbf{P}_R^{(3)} \tilde{\mathbf{X}}_{\mathrm{world}} > 0 \tag{22}$$
  该式剔除落在任意一台虚拟相机背后的无效解（因为直线双向延伸可能在相机后方相交）。

2. 三角化夹角检验：
  设两台虚拟相机光心在世界系中的位置为 $\mathbf{O}_{v,L} = \mathbf{C}_{v,L}$ 和 $\mathbf{O}_{v,R} = \mathbf{R}\mathbf{C}_{v,R} + \mathbf{t}$，计算两条视线在 $\mathbf{X}_{\mathrm{world}}$ 处的夹角 $\gamma$：

  $$\cos\gamma = \frac{(\mathbf{X}_{\mathrm{world}} - \mathbf{O}_{v,L})^T (\mathbf{X}_{\mathrm{world}} - \mathbf{O}_{v,R})}{\|\mathbf{X}_{\mathrm{world}} - \mathbf{O}_{v,L}\|\,\|\mathbf{X}_{\mathrm{world}} - \mathbf{O}_{v,R}\|}, \qquad \gamma \ge \gamma_{\min} \tag{23}$$

  $\gamma$ 是两道水中光线的交会角；$\gamma_{\min}$ 是最小允许夹角阈值（`min_tri_angle`）。当交会角过小时（目标太远或近乎平行光线），极小的像素误差会被放大成巨大的深度误差，此步用于过滤病态三角化点。

3. 折射重投影残差（BA 精化，可选）：
  DLT 最小化的是代数误差；若要进一步把 $\mathbf{X}_{\mathrm{world}}$ 精化到像素重投影误差最优，可以直接在每像素的虚拟针孔相机中计算残差：

  $$\mathbf{X}_{v,c} = \begin{pmatrix} X_{v,c} \\ Y_{v,c} \\ Z_{v,c} \end{pmatrix} = \mathbf{P}_c \tilde{\mathbf{X}}_{\mathrm{world}}, \qquad \mathbf{e}_c = \begin{pmatrix} \bar{f}_c \dfrac{X_{v,c}}{Z_{v,c}} + c_{v,c,x} - u_c \\[8pt] \bar{f}_c \dfrac{Y_{v,c}}{Z_{v,c}} + c_{v,c,y} - v_c \end{pmatrix} = \bar{f}_c \begin{pmatrix} \dfrac{X_{v,c}}{Z_{v,c}} - m_{c,x} \\[8pt] \dfrac{Y_{v,c}}{Z_{v,c}} - m_{c,y} \end{pmatrix} \tag{24}$$

  * **符号**：$\mathbf{X}_{v,c}$ 是当前三维点在虚拟相机 $c$ 坐标系下的三维坐标；$\mathbf{e}_c \in \mathbb{R}^2$ 是像素尺度的重投影残差向量；第二等号利用了式 (16) 对 $c_{v,c}$ 的定义。
  * **作用**：在保持标定参数固定、仅优化三维点时，最小化 $\|\mathbf{e}_L\|^2 + \|\mathbf{e}_R\|^2$ 等价于**在虚拟针孔平面上做非线性最小二乘精化**，避免正向迭代投影 `IterativeProjection` 的巨大计算开销（每一步只需要一次解析光线追踪，不需要牛顿迭代求 3D $\to$ 2D 折射投影）。

在得到所有的GT后，我开始思考并搜集文献：是否有人与我的标注方法一样，深度的来源是立体匹配、深度估计模型的空间先验以及人工微调构成的？COCO Keypoints将所有的关键点分类为0（不在画面中或难以确认位置），1（在画面中但不可见遮挡，且能人工判断出其精确位置）和2（可见）。它的本质是一个单视角的数据集，怎样构建一个能够更加显现出双目工作，且有利于其他研究者在这个数据集上做研究呢？为此，我将数据集分为了……（欲知后事如何，且待论文出版。由于对于此部分数据较为敏感，在论文公开发表之前暂不公开，感谢读者理解）。

## FisHR-GCN 基线方法

为了在上述复杂条件下开展姿态估计研究，我提出了 **FisHR-GCN** 基线方法，将双目深度先验、深度估计模型先验以及鱼类特定结构先验有机结合。该框架将 RGB-D 关键点检测与基于图神经网络的三维姿态提升与校正相连。其设计避免了对刚性陆生动物骨骼先验的依赖；在推理阶段，模型仅凭单目 RGB 观测和学到的结构先验即可完成预测，而无需同步双目图像对或高精度深度图。当然，它也支持双目输入，并进行双视图三角化。
<figure>
  <img src="/media/research/underwater/fishr-gcn.svg" alt="FisHR-GCN 框架图">
  <!-- <figcaption>FisHR-GCN combines stereo/depth cues and fish-structure priors to support robust 3D pose estimation.</figcaption> -->
</figure>

## 评估与数据质量

本项目将数据集可靠性本身视为研究方法的一部分。我设计了数据划分规则以抑制时序帧泄漏和左右视图泄漏，同时在训练集、验证集与测试集中平衡三类采集环境。此外，我还组织了重复标注与跨标注者一致性检查，分别在二维像素尺度与三维毫米尺度上衡量关键点标注一致性，并将深度估计输出与标注真值进行对比，以定位陆地训练模型在水下场景中的失效之处。

## 研究意义

相较于稀疏的体长地标点，三维鱼类姿态能够提供更丰富的非接触式测量信息，支持游动运动学分析，并为异常姿态与行为研究奠定基础。该基准旨在提升受控水桶、自然水域与近海网箱养殖等场景下的研究可复现性，同时为未来的行为异常监测与仿生机器人研究提供支撑。

<!-- ## 部分可视化结果 -->

<!-- <figure>
  <img src="/media/research/underwater/image11.png" alt="双目重建精度分析">
</figure> -->

<!-- <figure>
  <img src="/media/research/underwater/image12.png" alt="三维重建实测示例">
</figure> -->

## 合著人员
[陈小瀚-教授](https://sjxy.gdou.edu.cn/info/1020/12014.htm)：负责把关所有Idea，总体论文走向，给予装备、实验室、经费的支持；第二作者兼通讯作者。**特殊事迹：第一次出海采集数据时，陈小瀚老师为了更好地控制相机姿态，不让相机侧翻或者被卡在网箱外围的网兜中，不顾我浮在海面的呕吐物奋身跳进了网箱中，抱着相机努力保持平衡。尽管没有起到作用，但为了科研奋不顾身的样子第一次在我的眼前具象化，和我以前听到的那些伟大科学家相比，老师的形象甚至比他们还要高大。** <br>
[陈颖聪-教授](https://www.yingcong.me/)：负责把关论文走向，给予了大量数据集划分的指导。第四作者。 <br>
**詹漫婷**：协助完成陆上相机标定，协助拍摄与数据集构建，负责测试大量Lifting模型并建立3D Lifting基准，协助投稿ECCV'26与AAAI'27，基本理解水下成像模型与相机标定原理，第二学生作者。<br>

### 特别鸣谢
**李颖然**：协助完成Idea思路构建，初步理解了我的论文Idea。<br>
**刘铭瀚**：协助跑通了部分HPE模型，并尝试理解项目核心Idea。<br>
**孙婧祎**：项目初期协助完成了大量标定工作，与作者一同完成了最艰难的初期探索工作。<br>
**创数软件团队**：大部分2024级成员参与了数据集试标工作，这一工作用于对比同一关键点在不同人员标注下的差异。<br>
**鲸海智能视觉小组**：同创数软件团队。<br>
冯少金<br>
李通<br>
叶爱萍<br>
[潘文涛](https://doom9527.github.io/blog/)<br>
伍卓澜