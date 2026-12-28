import * as THREE from 'three';
import { PLYLoader } from './vendor/PLYLoader.js';
import { OrbitControls } from './vendor/OrbitControls.js';

const POINT_CLOUD_SOURCES = {
  color: '/media/research/pointcloud/stereo_color.ply',
  gray: '/media/research/pointcloud/stereo_gray.ply',
};

// Calibration values from mocha_stereo_params.yaml.
const CAMERA_PARAMETERS = {
  imageWidth: 1440,
  imageHeight: 1080,
  leftIntrinsics: {
    fx: 2351.12879411251,
    fy: 2350.91092532076,
    cx: 684.211917186478,
    cy: 535.82721288609,
  },
  rightIntrinsics: {
    fx: 2378.78921878422,
    fy: 2378.76031573074,
    cx: 704.929909147491,
    cy: 552.29363727407,
  },
  rotation: [
    0.999881446109575, -0.00596314843698324, -0.0141962877733237,
    0.00595112948101186, 0.999981896952876, -0.000888720668957332,
    0.0142013303505252, 0.000804131360975789, 0.999898832677101,
  ],
  translation: [-40.3920038624039, -0.0865079754122968, -0.648698769334083],
};

const FRUSTUM_SCALE = 80;
const COORDINATE_FRAME_SIZE = 30;
const FRUSTUM_EDGES = [
  [0, 1], [0, 2], [0, 3], [0, 4],
  [1, 2], [2, 3], [3, 4], [4, 1],
];

function createFrustumVertices(intrinsics, width, height, scale) {
  const { fx, fy, cx, cy } = intrinsics;
  const z = -scale;
  return [
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3((0 - cx) * z / fx, (0 - cy) * z / fy, z),
    new THREE.Vector3((width - cx) * z / fx, (0 - cy) * z / fy, z),
    new THREE.Vector3((width - cx) * z / fx, (height - cy) * z / fy, z),
    new THREE.Vector3((0 - cx) * z / fx, (height - cy) * z / fy, z),
  ];
}

function addCameraFrustum(scene, matrix, intrinsics, color) {
  const vertices = createFrustumVertices(
    intrinsics,
    CAMERA_PARAMETERS.imageWidth,
    CAMERA_PARAMETERS.imageHeight,
    FRUSTUM_SCALE
  );
  const linePoints = [];

  FRUSTUM_EDGES.forEach(([fromIndex, toIndex]) => {
    linePoints.push(
      vertices[fromIndex].clone().applyMatrix4(matrix),
      vertices[toIndex].clone().applyMatrix4(matrix)
    );
  });

  const frustumGeometry = new THREE.BufferGeometry().setFromPoints(linePoints);
  const frustumMaterial = new THREE.LineBasicMaterial({
    color,
    linewidth: 2,
    transparent: true,
    opacity: 0.95,
  });
  scene.add(new THREE.LineSegments(frustumGeometry, frustumMaterial));

  const cameraCenter = new THREE.Vector3(0, 0, 0).applyMatrix4(matrix);
  const centerMarker = new THREE.Mesh(
    new THREE.SphereGeometry(4.5, 12, 12),
    new THREE.MeshBasicMaterial({ color })
  );
  centerMarker.position.copy(cameraCenter);
  scene.add(centerMarker);
}

function addCoordinateFrame(scene, rotationMatrix, origin, size) {
  const axes = [
    { direction: new THREE.Vector3(1, 0, 0), color: 0xff4d4d },
    { direction: new THREE.Vector3(0, 1, 0), color: 0x4ade80 },
    { direction: new THREE.Vector3(0, 0, 1), color: 0x60a5fa },
  ];

  axes.forEach(({ direction, color }) => {
    const worldDirection = direction.clone().transformDirection(rotationMatrix).normalize();
    const arrow = new THREE.ArrowHelper(worldDirection, origin, size, color, 7, 3.5);
    scene.add(arrow);
  });
}

function addCameraRig(scene) {
  const flipXMatrix = new THREE.Matrix4().makeScale(-1, 1, 1);
  const rightCameraTransform = new THREE.Matrix4().set(
    CAMERA_PARAMETERS.rotation[0], CAMERA_PARAMETERS.rotation[1], CAMERA_PARAMETERS.rotation[2], CAMERA_PARAMETERS.translation[0],
    CAMERA_PARAMETERS.rotation[3], CAMERA_PARAMETERS.rotation[4], CAMERA_PARAMETERS.rotation[5], CAMERA_PARAMETERS.translation[1],
    CAMERA_PARAMETERS.rotation[6], CAMERA_PARAMETERS.rotation[7], CAMERA_PARAMETERS.rotation[8], CAMERA_PARAMETERS.translation[2],
    0, 0, 0, 1
  );

  const leftCameraMatrix = flipXMatrix.clone();
  const rightCameraMatrix = flipXMatrix.clone().multiply(rightCameraTransform);

  addCameraFrustum(scene, leftCameraMatrix, CAMERA_PARAMETERS.leftIntrinsics, 0xff4d4d);
  addCameraFrustum(scene, rightCameraMatrix, CAMERA_PARAMETERS.rightIntrinsics, 0x60a5fa);

  const coordinateRotation = new THREE.Matrix4().set(
    -1, 0, 0, 0,
    0, 1, 0, 0,
    0, 0, -1, 0,
    0, 0, 0, 1
  );
  const rightCameraRotation = new THREE.Matrix4().set(
    CAMERA_PARAMETERS.rotation[0], CAMERA_PARAMETERS.rotation[1], CAMERA_PARAMETERS.rotation[2], 0,
    CAMERA_PARAMETERS.rotation[3], CAMERA_PARAMETERS.rotation[4], CAMERA_PARAMETERS.rotation[5], 0,
    CAMERA_PARAMETERS.rotation[6], CAMERA_PARAMETERS.rotation[7], CAMERA_PARAMETERS.rotation[8], 0,
    0, 0, 0, 1
  );
  const rightOrigin = new THREE.Vector3(...CAMERA_PARAMETERS.translation).applyMatrix4(flipXMatrix);
  const leftAxesRotation = coordinateRotation.clone().multiply(flipXMatrix);
  const rightAxesRotation = leftAxesRotation.clone().multiply(rightCameraRotation);

  addCoordinateFrame(scene, leftAxesRotation, new THREE.Vector3(0, 0, 0), COORDINATE_FRAME_SIZE);
  addCoordinateFrame(scene, rightAxesRotation, rightOrigin, COORDINATE_FRAME_SIZE);
}

function preparePointCloudGeometry(geometry) {
  const positions = geometry.getAttribute('position');
  for (let index = 0; index < positions.count; index += 1) {
    positions.setX(index, -positions.getX(index));
  }
  positions.needsUpdate = true;
  geometry.computeBoundingBox();
  geometry.computeBoundingSphere();
  return geometry;
}

export async function mountPointCloudViewer(container) {
  const stage = container.querySelector('[data-pointcloud-stage]');
  const statusElement = container.querySelector('[data-pointcloud-status]');
  const pointCountElement = container.querySelector('[data-pointcloud-count]');
  const sourceButtons = container.querySelectorAll('[data-pointcloud-source]');
  const resetButton = container.querySelector('[data-pointcloud-reset]');

  if (!stage) throw new Error('Missing point cloud stage element.');

  const isZh = (document.documentElement.lang || '').toLowerCase().startsWith('zh');
  const labels = isZh
    ? {
        loading: '正在加载点云…',
        loadError: '无法加载点云数据。',
        webglError: '当前浏览器不支持 WebGL，无法显示三维点云视图。',
        canvasAria: '带标定左、右相机视锥体的交互式三维点云视图',
        points: (count) => `${count.toLocaleString('zh-CN')} 个点`,
      }
    : {
        loading: 'Loading point cloud…',
        loadError: 'Unable to load the point cloud data.',
        webglError: 'WebGL is unavailable in this browser, so the 3D viewer cannot be displayed.',
        canvasAria: 'Interactive 3D point cloud with calibrated left and right camera frustums',
        points: (count) => `${count.toLocaleString('en-US')} points`,
      };

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: false,
      powerPreference: 'high-performance',
    });
  } catch (error) {
    if (statusElement) {
      statusElement.hidden = false;
      statusElement.textContent = labels.webglError;
    }
    throw error;
  }

  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.setClearColor(0x0d0d0d, 1);
  renderer.domElement.setAttribute('role', 'img');
  renderer.domElement.setAttribute('aria-label', labels.canvasAria);
  stage.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x0d0d0d);

  const camera = new THREE.PerspectiveCamera(30, 16 / 9, 2, 6000);
  const DEFAULT_CAMERA_POSITION = new THREE.Vector3(85, 95, 260);
  const DEFAULT_TARGET = new THREE.Vector3(0, -45, -600);
  camera.position.copy(DEFAULT_CAMERA_POSITION);

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.target.copy(DEFAULT_TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.screenSpacePanning = true;
  controls.rotateSpeed = 0.75;
  controls.zoomSpeed = 0.85;
  controls.panSpeed = 0.8;
  controls.minDistance = 15;
  controls.maxDistance = 4000;
  controls.mouseButtons = {
    LEFT: THREE.MOUSE.ROTATE,
    MIDDLE: THREE.MOUSE.DOLLY,
    RIGHT: THREE.MOUSE.PAN,
  };
  controls.touches = {
    ONE: THREE.TOUCH.ROTATE,
    TWO: THREE.TOUCH.DOLLY_PAN,
  };
  controls.update();

  addCameraRig(scene);

  const pointCloudLoader = new PLYLoader();
  const geometryCache = new Map();
  const pointMaterial = new THREE.PointsMaterial({
    size: 1.7,
    sizeAttenuation: false,
    vertexColors: true,
  });
  let pointCloudObject = null;
  let activeRequestId = 0;

  const setActiveSourceButton = (sourceName) => {
    sourceButtons.forEach((button) => {
      const isActive = button.dataset.pointcloudSource === sourceName;
      button.classList.toggle('is-active', isActive);
      button.setAttribute('aria-pressed', String(isActive));
    });
  };

  const loadSourceGeometry = async (sourceName) => {
    if (geometryCache.has(sourceName)) {
      return geometryCache.get(sourceName);
    }

    const geometry = await pointCloudLoader.loadAsync(POINT_CLOUD_SOURCES[sourceName]);
    const preparedGeometry = preparePointCloudGeometry(geometry);
    geometryCache.set(sourceName, preparedGeometry);
    return preparedGeometry;
  };

  const showSource = async (sourceName) => {
    const requestId = ++activeRequestId;
    setActiveSourceButton(sourceName);
    if (statusElement) {
      statusElement.hidden = false;
      statusElement.textContent = labels.loading;
    }

    try {
      const geometry = await loadSourceGeometry(sourceName);
      if (requestId !== activeRequestId) return;

      if (pointCloudObject) {
        scene.remove(pointCloudObject);
      }
      pointCloudObject = new THREE.Points(geometry, pointMaterial);
      scene.add(pointCloudObject);

      if (pointCountElement) {
        const pointCount = geometry.getAttribute('position').count;
        pointCountElement.textContent = labels.points(pointCount);
      }
      if (statusElement) statusElement.hidden = true;
    } catch (error) {
      if (requestId !== activeRequestId) return;
      console.error('Unable to load point cloud:', error);
      if (statusElement) {
        statusElement.hidden = false;
        statusElement.textContent = labels.loadError;
      }
    }
  };

  const resetView = () => {
    camera.position.copy(DEFAULT_CAMERA_POSITION);
    controls.target.copy(DEFAULT_TARGET);
    camera.updateProjectionMatrix();
    controls.update();
  };

  const resizeRenderer = () => {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    renderer.setSize(width, height, false);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
  };

  resizeRenderer();
  const resizeObserver = new ResizeObserver(resizeRenderer);
  resizeObserver.observe(stage);

  sourceButtons.forEach((button) => {
    button.addEventListener('click', () => {
      showSource(button.dataset.pointcloudSource);
    });
  });
  resetButton?.addEventListener('click', resetView);

  const renderFrame = () => {
    controls.update();
    renderer.render(scene, camera);
    requestAnimationFrame(renderFrame);
  };
  renderFrame();

  await showSource('color');
}
