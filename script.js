// =====================================================
// SMOOTH SCROLL (Lenis)
// =====================================================
const lenis = new Lenis({ lerp: 0.08, smoothWheel: true });

lenis.on('scroll', () => {
  if (typeof ScrollTrigger !== 'undefined') ScrollTrigger.update();
});

function raf(time) {
  lenis.raf(time);
  requestAnimationFrame(raf);
}
requestAnimationFrame(raf);

// =====================================================
// CUSTOM CURSOR (lerped)
// =====================================================
const dot = document.querySelector('.cursor-dot');
const ring = document.querySelector('.cursor-ring');
let mx = -100, my = -100, rx = -100, ry = -100;
const prefersPointerFine = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

if (prefersPointerFine) {
  window.addEventListener('mousemove', (e) => {
    mx = e.clientX;
    my = e.clientY;
  });

  function cursorLoop() {
    rx += (mx - rx) * 0.15;
    ry += (my - ry) * 0.15;
    dot.style.transform = `translate3d(${mx - 3}px, ${my - 3}px, 0)`;
    ring.style.transform = `translate3d(${rx - 18}px, ${ry - 18}px, 0)`;
    requestAnimationFrame(cursorLoop);
  }
  cursorLoop();

  document.querySelectorAll('a, button, .project').forEach((el) => {
    el.addEventListener('mouseenter', () => ring.classList.add('is-hover'));
    el.addEventListener('mouseleave', () => ring.classList.remove('is-hover'));
  });
}

// =====================================================
// BACKGROUND 3D SCENE — floating sculptural objects
// =====================================================
const canvas = document.getElementById('bg3d');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
renderer.physicallyCorrectLights = true;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x05060a, 9, 22);

const camera = new THREE.PerspectiveCamera(
  40,
  window.innerWidth / window.innerHeight,
  0.1,
  50
);
camera.position.set(0, 0.4, 7);
camera.lookAt(0, 0, 0);

// Lighting
scene.add(new THREE.AmbientLight(0x3a3f55, 0.55));

const keyLight = new THREE.DirectionalLight(0xffe6c7, 2.1);
keyLight.position.set(4, 5, 3);
scene.add(keyLight);

const rimLight = new THREE.DirectionalLight(0x3df2ff, 1.4);
rimLight.position.set(-5, 1, -4);
scene.add(rimLight);

const fillLight = new THREE.DirectionalLight(0x9a6bff, 0.7);
fillLight.position.set(0, -3, 3);
scene.add(fillLight);

// PBR Materials
const goldMat = new THREE.MeshStandardMaterial({
  color: 0xe6b34c,
  metalness: 1.0,
  roughness: 0.28,
});

const darkMetalMat = new THREE.MeshStandardMaterial({
  color: 0x2a2e3a,
  metalness: 1.0,
  roughness: 0.35,
});

const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0xffffff,
  metalness: 0.0,
  roughness: 0.06,
  transparent: true,
  opacity: 0.32,
  clearcoat: 1.0,
});

const cyanGlowMat = new THREE.MeshStandardMaterial({
  color: 0x3df2ff,
  emissive: 0x3df2ff,
  emissiveIntensity: 0.5,
  metalness: 0.6,
  roughness: 0.25,
});

// Main sculptural piece: gold torus knot + glass icosahedron shell
const knot = new THREE.Mesh(
  new THREE.TorusKnotGeometry(0.9, 0.28, 220, 30),
  goldMat
);
knot.position.set(0, 0, 0);

const shell = new THREE.Mesh(
  new THREE.IcosahedronGeometry(1.9, 1),
  glassMat
);
shell.scale.set(1, 0.82, 1);

const mainGroup = new THREE.Group();
mainGroup.add(knot, shell);
mainGroup.position.set(0.4, 0.4, 0);
scene.add(mainGroup);

// Ring of floating orbs
const orbs = [];
const orbGeo = new THREE.IcosahedronGeometry(0.09, 1);

for (let i = 0; i < 12; i++) {
  const mat = i % 3 === 0 ? goldMat : i % 3 === 1 ? cyanGlowMat : darkMetalMat;
  const orb = new THREE.Mesh(orbGeo, mat);
  const angle = (i / 12) * Math.PI * 2;

  orb.position.set(
    Math.cos(angle) * 3.4,
    Math.sin(angle * 1.7) * 1.9,
    Math.sin(angle) * 2.4 - 1
  );

  orb.userData = {
    basePos: orb.position.clone(),
    speed: 0.5 + Math.random() * 1.2,
  };

  scene.add(orb);
  orbs.push(orb);
}

// Dust particles
const dustGeo = new THREE.BufferGeometry();
const dustCount = 600;
const dustPos = new Float32Array(dustCount * 3);

for (let i = 0; i < dustCount; i++) {
  dustPos[i * 3] = (Math.random() - 0.5) * 14;
  dustPos[i * 3 + 1] = (Math.random() - 0.5) * 9;
  dustPos[i * 3 + 2] = (Math.random() - 0.5) * 10 - 1;
}

dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));

const dustMat = new THREE.PointsMaterial({
  color: 0x9aa4bd,
  size: 0.02,
  transparent: true,
  opacity: 0.6,
});

const dustParticles = new THREE.Points(dustGeo, dustMat);
scene.add(dustParticles);

// Mouse parallax
let tx1 = 0, ty1 = 0, tx2 = 0, ty2 = 0;

window.addEventListener('pointermove', (e) => {
  tx1 = (e.clientX / window.innerWidth - 0.5) * 2;
  ty1 = (e.clientY / window.innerHeight - 0.5) * 2;
});

// Animation loop
const clock = new THREE.Clock();

function animate() {
  const dt = clock.getDelta();
  const t = clock.elapsedTime;

  // Smooth camera parallax
  tx2 += (tx1 - tx2) * 0.04;
  ty2 += (ty1 - ty2) * 0.04;
  camera.position.x += (tx2 * 0.9 - camera.position.x) * 0.05;
  camera.position.y += (-ty2 * 0.6 - camera.position.y) * 0.05;
  camera.lookAt(0, 0, 0);

  // Rotate main sculptural group
  knot.rotation.x += 0.2 * dt;
  knot.rotation.y += 0.13 * dt;
  shell.rotation.y -= 0.05 * dt;
  shell.rotation.z = Math.sin(t * 0.4) * 0.1;

  // Animate floating orbs
  orbs.forEach((o) => {
    const data = o.userData;
    o.position.y = data.basePos.y + Math.sin(t * data.speed) * 0.5;
    o.rotation.x += dt * 0.4;
    o.rotation.y += dt * 0.3;
  });

  dustParticles.rotation.y = t * 0.02;

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
}
animate();

// Scroll-linked camera Y
lenis.on('scroll', ({ scroll }) => {
  camera.position.y = 0.4 - scroll * 0.0012;
});

// Resize handler
window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

// =====================================================
// PROJECT THUMBNAIL MINI 3D SCENES
// =====================================================
function buildThumbnails() {
  const thumbCanvases = document.querySelectorAll('canvas.thumb');

  thumbCanvases.forEach((el, idx) => {
    if (!el) return;

    const thumbRenderer = new THREE.WebGLRenderer({ canvas: el, antialias: true, alpha: true });
    thumbRenderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.6));
    const w = el.clientWidth || 320;
    const h = el.clientHeight || 180;
    thumbRenderer.setSize(w, h);
    thumbRenderer.toneMapping = THREE.ACESFilmicToneMapping;

    const thumbScene = new THREE.Scene();
    const thumbCam = new THREE.PerspectiveCamera(42, w / h, 0.1, 20);
    thumbCam.position.set(1.4, 1, 2.2);
    thumbCam.lookAt(0, 0, 0);

    // Lights
    thumbScene.add(new THREE.AmbientLight(0x3a3f55, 0.9));
    const dl1 = new THREE.DirectionalLight(0xffe6c7, 2);
    dl1.position.set(2, 3, 2);
    thumbScene.add(dl1);
    const dl2 = new THREE.DirectionalLight(0x3df2ff, 1);
    dl2.position.set(-2, 0, -1);
    thumbScene.add(dl2);

    // Geometry based on index
    const thumbMat = new THREE.MeshStandardMaterial({
      metalness: 0.9,
      roughness: 0.2,
      color: 0x3df2ff,
    });

    let thumbMesh;

    if (idx === 0) {
      thumbMesh = new THREE.Mesh(new THREE.IcosahedronGeometry(0.85, 1), thumbMat);
    } else if (idx === 1) {
      thumbMesh = new THREE.Mesh(new THREE.OctahedronGeometry(0.9, 0), thumbMat);
    } else {
      // Procedural wave mesh
      const waveGeo = new THREE.BufferGeometry();
      const verts = [];
      const nv = 60;
      for (let i = 0; i < nv * nv; i++) {
        const x = (i % nv) / nv - 0.5;
        const y = Math.floor(i / nv) / nv - 0.5;
        const z = Math.sin(x * 12) * Math.cos(y * 12) * 0.12;
        verts.push(x * 3, y * 3, z);
      }
      waveGeo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
      thumbMesh = new THREE.Mesh(waveGeo, thumbMat);
      thumbCam.position.set(1.6, 0.4, 1.8);
    }

    thumbScene.add(thumbMesh);

    const thumbClock = new THREE.Clock();

    function thumbLoop() {
      if (!el.isConnected) return;
      thumbMesh.rotation.x += 0.008;
      thumbMesh.rotation.y += 0.012;
      thumbRenderer.render(thumbScene, thumbCam);
      requestAnimationFrame(thumbLoop);
    }
    thumbLoop();

    window.addEventListener('resize', () => {
      const newW = el.clientWidth;
      const newH = el.clientHeight;
      thumbCam.aspect = newW / newH;
      thumbCam.updateProjectionMatrix();
      thumbRenderer.setSize(newW, newH);
    });
  });
}

buildThumbnails();

// =====================================================
// SCROLL REVEALS + STAGGER (GSAP + ScrollTrigger)
// =====================================================
gsap.registerPlugin(ScrollTrigger);

// Hero entrance
gsap.from('.hero-title .line .in', {
  yPercent: 110,
  duration: 1.1,
  stagger: 0.1,
  ease: 'power4.out',
  delay: 0.25,
});

gsap.from('.hero .eyebrow', {
  y: 16,
  opacity: 0,
  duration: 0.7,
  ease: 'power2.out',
  delay: 0.35,
});

gsap.from('.hero .sub', {
  y: 20,
  opacity: 0,
  duration: 0.8,
  ease: 'power3.out',
  delay: 0.85,
});

gsap.from('.hero-links', {
  y: 20,
  opacity: 0,
  duration: 0.8,
  ease: 'power3.out',
  delay: 1.0,
});

// Scroll-triggered reveals
document.querySelectorAll('.reveal').forEach((el) => {
  ScrollTrigger.create({
    trigger: el,
    start: 'top 85%',
    onEnter: () => el.classList.add('in-view'),
  });
});

// Project card hover tilt (GSAP)
gsap.utils.toArray('.project').forEach((card) => {
  card.addEventListener('pointermove', (e) => {
    const rect = card.getBoundingClientRect();
    const px = (e.clientX - rect.left) / rect.width - 0.5;
    const py = (e.clientY - rect.top) / rect.height - 0.5;
    gsap.to(card, {
      rotateY: px * 4,
      rotateX: -py * 4,
      duration: 0.4,
      ease: 'power2.out',
    });
  });

  card.addEventListener('pointerleave', () => {
    gsap.to(card, {
      rotateY: 0,
      rotateX: 0,
      duration: 0.6,
      ease: 'elastic.out(1, 0.5)',
    });
  });
});

// Skill bars fill animation
gsap.utils.toArray('.skill-bar span').forEach((bar) => {
  const targetWidth = bar.dataset.w;
  ScrollTrigger.create({
    trigger: bar,
    start: 'top 90%',
    onEnter: () => {
      gsap.to(bar, {
        scaleX: targetWidth,
        duration: 1.2,
        ease: 'power3.out',
      });
    },
  });
});

// =====================================================
// NAV: hide on scroll down, show on scroll up
// =====================================================
let lastScroll = 0;

lenis.on('scroll', ({ scroll }) => {
  const nav = document.getElementById('nav');

  if (scroll < 80) {
    nav.classList.remove('hidden');
  } else if (scroll > lastScroll) {
    nav.classList.add('hidden');
  } else {
    nav.classList.remove('hidden');
  }

  lastScroll = scroll;
});

// =====================================================
// CONTACT FORM
// =====================================================
const contactForm = document.getElementById('contactForm');
const toast = document.getElementById('toast');

contactForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const btn = contactForm.querySelector('.submit');

  btn.textContent = 'Sent ✓';
  toast.classList.add('show');

  setTimeout(() => {
    toast.classList.remove('show');
  }, 4000);

  contactForm.reset();

  setTimeout(() => {
    btn.textContent = 'Send message';
  }, 2600);
});

// =====================================================
// ANCHOR LINKS → Lenis scroll
// =====================================================
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener('click', (e) => {
    const id = link.getAttribute('href');
    if (id.length > 1) {
      const target = document.querySelector(id);
      if (target) {
        e.preventDefault();
        lenis.scrollTo(target, { offset: -40 });
      }
    }
  });
});

// =====================================================
// REDUCED MOTION: kill all animation
// =====================================================
const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

if (prefersReducedMotion) {
  gsap.globalTimeline.clear();
  document.querySelectorAll('.reveal').forEach((el) => {
    el.classList.add('in-view');
  });
}