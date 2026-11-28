const frame = document.querySelector(".sculpture");
const canvas = frame.querySelector("canvas");
const control = frame.querySelector("button");
const fallback = frame.querySelector(".sculpture-fallback");
const preference = matchMedia("(prefers-reduced-motion: reduce)");

async function mountSculpture() {
  const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.160.1/build/three.module.min.js");
  const renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 30);
  const sculpture = new THREE.Group();
  scene.add(sculpture);

  // Stacked elliptical loops twist around a shared spine.
  const geometry = new THREE.TorusGeometry(1, 0.059, 14, 112);
  const material = new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 surface;
      void main() {
        surface = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 surface;
      void main() {
        vec3 n = normalize(surface);
        float band = dot(n, normalize(vec3(-0.6, 0.85, 0.5)));
        vec3 color = mix(vec3(0.16, 0.09, 0.25), vec3(0.56, 0.48, 0.89), smoothstep(-0.9, 0.1, band));
        color = mix(color, vec3(1.0, 0.59, 0.44), smoothstep(0.15, 0.69, band));
        color += vec3(0.52, 0.65, 0.74) * pow(max(band, 0.0), 12.0);
        color += vec3(0.24, 0.17, 0.32) * pow(1.0 - abs(n.z), 3.0);
        gl_FragColor = vec4(color, 1.0);
      }`
  });
  for (let layer = 0; layer < 27; layer++) {
    const t = layer / 26;
    const ring = new THREE.Mesh(geometry, material);
    const radius = 0.66 + 0.31 * Math.sin(t * Math.PI);
    ring.scale.set(radius * 1.48, radius * 0.77, 0.88);
    ring.rotation.set(Math.PI / 2, 0, t * 2.7);
    ring.position.set(0.18 * Math.sin(t * Math.PI * 2), (t - 0.5) * 2.42, 0);
    sculpture.add(ring);
  }

  let moving = !preference.matches;
  let onScreen = true;
  let angle = 0;
  let last = 0;
  let target = 0;
  let tilt = 0;
  function render(now = 0) {
    if (moving && last) angle += Math.min((now - last) / 1000, 0.05) * 0.21;
    last = now;
    tilt += (target - tilt) * 0.055;
    sculpture.rotation.set(0.28, angle + tilt, -0.46);
    renderer.render(scene, camera);
  }
  function sync() {
    last = 0;
    renderer.setAnimationLoop(moving && onScreen && !document.hidden ? render : null);
    render();
    control.textContent = moving ? "Pause motion" : "Play motion";
  }
  function resize() {
    camera.aspect = frame.clientWidth / frame.clientHeight;
    camera.position.z = 6.65 / Math.min(1, camera.aspect);
    camera.updateProjectionMatrix();
    renderer.setSize(frame.clientWidth, frame.clientHeight, false);
    render();
  }
  resize();
  fallback.hidden = true;
  control.hidden = false;
  new ResizeObserver(resize).observe(frame);
  new IntersectionObserver(([entry]) => { onScreen = entry.isIntersecting; sync(); }).observe(frame);
  document.addEventListener("visibilitychange", sync);
  control.addEventListener("click", () => { moving = !moving; sync(); });
  preference.addEventListener("change", () => { moving = !preference.matches; sync(); });
  frame.addEventListener("pointermove", event => {
    if (event.pointerType === "mouse" && moving) target = (event.offsetX / frame.clientWidth - 0.5) * 0.7;
  });
  frame.addEventListener("pointerleave", () => { target = 0; });
  canvas.addEventListener("webglcontextlost", () => {
    renderer.setAnimationLoop(null);
    fallback.hidden = false;
    control.hidden = true;
  });
  sync();
}
mountSculpture().catch(() => { fallback.hidden = false; });
