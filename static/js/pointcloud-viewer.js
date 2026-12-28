const viewerContainers = document.querySelectorAll('[data-pointcloud-viewer]');
const isZh = (document.documentElement.lang || '').toLowerCase().startsWith('zh');

if (viewerContainers.length > 0) {
  let sceneModulePromise;

  const initializeViewer = async (container) => {
    const statusElement = container.querySelector('[data-pointcloud-status]');

    try {
      sceneModulePromise ||= import('./pointcloud-scene.js');
      const { mountPointCloudViewer } = await sceneModulePromise;
      await mountPointCloudViewer(container);
    } catch (error) {
      console.error('Unable to initialize interactive point cloud viewer:', error);
      if (statusElement) {
        statusElement.hidden = false;
        statusElement.textContent = isZh
          ? '当前浏览器无法加载交互式三维点云视图。'
          : 'The interactive 3D viewer could not be loaded in this browser.';
      }
    }
  };

  if ('IntersectionObserver' in window) {
    const viewerObserver = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          viewerObserver.unobserve(entry.target);
          initializeViewer(entry.target);
        });
      },
      { rootMargin: '300px 0px' }
    );

    viewerContainers.forEach((container) => viewerObserver.observe(container));
  } else {
    viewerContainers.forEach(initializeViewer);
  }
}