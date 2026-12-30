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

  // Continuous trefoil with a polished, directional finish.
  const geometry = new THREE.TorusKnotGeometry(0.92, 0.285, 420, 56, 2, 3);
  const material = new THREE.ShaderMaterial({
    vertexShader: `
      varying vec3 surface;
      varying vec2 strip;
      void main() {
        strip = uv;
        surface = normalMatrix * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      varying vec3 surface;
      varying vec2 strip;
      void main() {
        vec3 n = normalize(surface);
        float band = dot(n, normalize(vec3(-0.6, 0.85, 0.5)));
        vec3 color = mix(vec3(0.02, 0.06, 0.30), vec3(0.12, 0.38, 0.97), smoothstep(-0.9, 0.1, band));
        color = mix(color, vec3(0.72, 0.91, 1.0), smoothstep(0.15, 0.69, band));
        color += vec3(0.52, 0.65, 0.74) * pow(max(band, 0.0), 12.0);
        color += vec3(0.24, 0.17, 0.32) * pow(1.0 - abs(n.z), 3.0);
        // Narrow circumferential ridges pick up a second strip light.
        float groove = cos(strip.x * 6.283185 * 118.0);
        float rim = pow(1.0 - abs(n.z), 2.0);
        float light = max(0.0, dot(n, normalize(vec3(0.85, -0.35, 0.46))));
        color *= 0.86 + 0.12 * groove;
        color += vec3(0.61, 0.83, 1.0) * pow(light, 18.0);
        color += vec3(0.48, 0.57, 0.95) * rim;
        gl_FragColor = vec4(color, 1.0);
      }`
  });
  sculpture.add(new THREE.Mesh(geometry, material));

  let moving = !preference.matches;
  let onScreen = true;
  let angle = 0;
  let last = 0;
  let target = 0;
  let tilt = 0;
  let targetPitch = 0;
  let pitch = 0;
  function render(now = 0) {
    if (moving && last) angle += Math.min((now - last) / 1000, 0.05) * 0.21;
    last = now;
    tilt += (target - tilt) * 0.055;
    pitch += (targetPitch - pitch) * 0.055;
    sculpture.rotation.set(0.28 + pitch, 0.18 + Math.sin(angle) * 0.7 + tilt, -0.46 + angle * 0.34);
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
    if (event.pointerType !== "mouse" || !moving) return;
    const rect = frame.getBoundingClientRect();
    target = ((event.clientX - rect.left) / rect.width - 0.5) * 0.92;
    targetPitch = ((event.clientY - rect.top) / rect.height - 0.5) * 0.78;
  });
  frame.addEventListener("pointerleave", () => { target = targetPitch = 0; });
  canvas.addEventListener("webglcontextlost", () => {
    renderer.setAnimationLoop(null);
    fallback.hidden = false;
    control.hidden = true;
  });
  sync();
}
mountSculpture().catch(() => { fallback.hidden = false; });
