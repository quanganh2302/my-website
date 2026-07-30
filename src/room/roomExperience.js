// ---------------------------------------------------------------------------
// room/roomExperience.js
// Port imperative của scene "Sooah's Room" (vanilla Three.js) sang dạng
// init(container, callbacks) -> api, theo đúng pattern imperative của repo
// (giống src/three/app.js). Mọi thứ phụ thuộc model nằm ở ./config.js.
//
// Callbacks (do React cung cấp):
//   onLoaded()          - gọi khi model tải xong (React bật nút "Enter")
//   onOpenModal(type)   - gọi khi bấm nút 3D (type: 'work'|'about'|'contact')
//
// API trả về (React điều khiển scene qua đây):
//   dispose()           - dọn dẹp toàn bộ khi rời trang
//   enter(withSound)    - user bấm Enter: chạy intro + audio
//   toggleTheme()       - đổi day/night, trả về isNightMode
//   toggleMute()        - bật/tắt tiếng, trả về isMuted
//   closeModal()        - React báo modal đã đóng -> bật lại controls
//   playClick()         - phát sfx click (dùng cho nút thoát modal ở React)
// ---------------------------------------------------------------------------

import gsap from "gsap";
import { Howl } from "howler";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { DRACOLoader } from "three/addons/loaders/DRACOLoader.js";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

import smokeVertexShader from "./shaders/smoke/vertex.glsl";
import smokeFragmentShader from "./shaders/smoke/fragment.glsl";
import themeVertexShader from "./shaders/theme/vertex.glsl";
import themeFragmentShader from "./shaders/theme/fragment.glsl";

import {
  MODEL_PATH,
  DRACO_PATH,
  CAMERA,
  CONTROLS,
  SKYBOX,
  SCREEN_VIDEO,
  PERLIN_TEXTURE,
  TEXTURE_MAP,
  PIANO_KEY_MAP,
  PIANO_KEY_ORDER,
  SOCIAL_LINKS,
  BUTTON_MODAL_MAP,
  USE_ORIGINAL_MESH_OBJECTS,
  OBJECTS_WITH_INTRO_ANIMATIONS,
} from "./config.js";

export function initRoom(container, callbacks = {}) {
  const onLoaded = callbacks.onLoaded || (() => {});
  const onOpenModal = callbacks.onOpenModal || (() => {});

  /** -------------------------- Audio setup -------------------------- */
  let pianoDebounceTimer = null;
  let isMusicFaded = false;
  const MUSIC_FADE_TIME = 500;
  const PIANO_TIMEOUT = 2000;
  const BACKGROUND_MUSIC_VOLUME = 1;
  const FADED_VOLUME = 0;
  let isMuted = false;

  const backgroundMusic = new Howl({
    src: ["/audio/music/cosmic_candy.ogg"],
    loop: true,
    volume: 1,
  });

  const fadeOutBackgroundMusic = () => {
    if (!isMuted && !isMusicFaded) {
      backgroundMusic.fade(backgroundMusic.volume(), FADED_VOLUME, MUSIC_FADE_TIME);
      isMusicFaded = true;
    }
  };

  const fadeInBackgroundMusic = () => {
    if (!isMuted && isMusicFaded) {
      backgroundMusic.fade(FADED_VOLUME, BACKGROUND_MUSIC_VOLUME, MUSIC_FADE_TIME);
      isMusicFaded = false;
    }
  };

  const pianoSounds = {};
  Object.values(PIANO_KEY_MAP).forEach((soundKey) => {
    pianoSounds[soundKey] = new Howl({
      src: [`/audio/sfx/piano/${soundKey}.ogg`],
      preload: true,
      volume: 0.5,
    });
  });

  const buttonSounds = {
    click: new Howl({
      src: ["/audio/sfx/click/bubble.ogg"],
      preload: true,
      volume: 0.5,
    }),
  };

  /** -------------------------- Scene setup -------------------------- */
  const canvas = document.createElement("canvas");
  canvas.className = "experience-canvas";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.display = "block";
  container.appendChild(canvas);

  const sizes = {
    width: container.clientWidth || window.innerWidth,
    height: container.clientHeight || window.innerHeight,
  };

  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#D9CAD1");

  const camera = new THREE.PerspectiveCamera(35, sizes.width / sizes.height, 0.1, 200);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setSize(sizes.width, sizes.height);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

  const controls = new OrbitControls(camera, renderer.domElement);
  controls.minDistance = CONTROLS.minDistance;
  controls.maxDistance = CONTROLS.maxDistance;
  controls.minPolarAngle = CONTROLS.minPolarAngle;
  controls.maxPolarAngle = CONTROLS.maxPolarAngle;
  controls.minAzimuthAngle = CONTROLS.minAzimuthAngle;
  controls.maxAzimuthAngle = CONTROLS.maxAzimuthAngle;
  controls.enableDamping = true;
  controls.dampingFactor = CONTROLS.dampingFactor;
  controls.update();

  const isMobile = window.innerWidth < 768;
  const camConf = isMobile ? CAMERA.mobile : CAMERA.desktop;
  camera.position.set(...camConf.position);
  controls.target.set(...camConf.target);

  const onResize = () => {
    sizes.width = container.clientWidth || window.innerWidth;
    sizes.height = container.clientHeight || window.innerHeight;
    camera.aspect = sizes.width / sizes.height;
    camera.updateProjectionMatrix();
    renderer.setSize(sizes.width, sizes.height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  };
  window.addEventListener("resize", onResize);

  /** -------------------------- Modal state -------------------------- */
  // isModalOpen = true khi loading screen còn hiển thị hoặc 1 modal đang mở.
  // Bắt đầu true để khoá raycaster tới khi user bấm Enter.
  let isModalOpen = true;
  let touchHappened = false;

  const showModal = (type) => {
    isModalOpen = true;
    controls.enabled = false;
    if (currentHoveredObject) {
      playHoverAnimation(currentHoveredObject, false);
      currentHoveredObject = null;
    }
    container.style.cursor = "default";
    currentIntersects = [];
    onOpenModal(type);
  };

  const closeModal = () => {
    isModalOpen = false;
    controls.enabled = true;
  };

  /** ---------------- Loading + Intro Animation ---------------- */
  const manager = new THREE.LoadingManager();
  manager.onLoad = () => {
    onLoaded();
  };

  // React gọi khi user bấm "Enter"
  const enter = (withSound = true) => {
    if (withSound) {
      backgroundMusic.play();
    } else {
      isMuted = true;
      updateMuteState(true);
    }
    isModalOpen = false;
    playIntroAnimation();
  };

  function playIntroAnimation() {
    const mk = (extra = {}) =>
      gsap.timeline({ defaults: { duration: 0.8, ease: "back.out(1.8)", ...extra } });

    const t1 = mk();
    t1.timeScale(0.8);
    t1.to(plank1.scale, { x: 1, y: 1 })
      .to(plank2.scale, { x: 1, y: 1, z: 1 }, "-=0.5")
      .to(workBtn.scale, { x: 1, y: 1, z: 1 }, "-=0.6")
      .to(aboutBtn.scale, { x: 1, y: 1, z: 1 }, "-=0.6")
      .to(contactBtn.scale, { x: 1, y: 1, z: 1 }, "-=0.6");

    const tFrames = mk();
    tFrames.timeScale(0.8);
    tFrames
      .to(frame1.scale, { x: 1, y: 1, z: 1 })
      .to(frame2.scale, { x: 1, y: 1, z: 1 }, "-=0.5")
      .to(frame3.scale, { x: 1, y: 1, z: 1 }, "-=0.5");

    const t2 = mk();
    t2.timeScale(0.8);
    t2.to(boba.scale, { z: 1, y: 1, x: 1, delay: 0.4 })
      .to(github.scale, { x: 1, y: 1, z: 1 }, "-=0.5")
      .to(youtube.scale, { x: 1, y: 1, z: 1 }, "-=0.6")
      .to(twitter.scale, { x: 1, y: 1, z: 1 }, "-=0.6");

    const tFlowers = mk();
    tFlowers.timeScale(0.8);
    tFlowers
      .to(flower5.scale, { x: 1, y: 1, z: 1 })
      .to(flower4.scale, { x: 1, y: 1, z: 1 }, "-=0.5")
      .to(flower3.scale, { x: 1, y: 1, z: 1 }, "-=0.5")
      .to(flower2.scale, { x: 1, y: 1, z: 1 }, "-=0.5")
      .to(flower1.scale, { x: 1, y: 1, z: 1 }, "-=0.5");

    const tBoxes = mk();
    tBoxes.timeScale(0.8);
    tBoxes
      .to(box1.scale, { x: 1, y: 1, z: 1 })
      .to(box2.scale, { x: 1, y: 1, z: 1 }, "-=0.5")
      .to(box3.scale, { x: 1, y: 1, z: 1 }, "-=0.5");

    const tLamp = mk({ delay: 0.2 });
    tLamp.timeScale(0.8);
    tLamp.to(lamp.scale, { x: 1, y: 1, z: 1 });

    const tSlippers = mk();
    tSlippers.timeScale(0.8);
    tSlippers
      .to(slippers1.scale, { x: 1, y: 1, z: 1, delay: 0.5 })
      .to(slippers2.scale, { x: 1, y: 1, z: 1 }, "-=0.5");

    const tEggs = mk();
    tEggs.timeScale(0.8);
    tEggs
      .to(egg1.scale, { x: 1, y: 1, z: 1 })
      .to(egg2.scale, { x: 1, y: 1, z: 1 }, "-=0.5")
      .to(egg3.scale, { x: 1, y: 1, z: 1 }, "-=0.5");

    const tFish = mk({ delay: 0.8 });
    tFish.timeScale(0.8);
    tFish.to(fish.scale, { x: 1, y: 1, z: 1 });

    // Chữ tên nảy lên lần lượt
    const letters = [letter1, letter2, letter3, letter4, letter5, letter6, letter7, letter8];
    const lettersTl = gsap.timeline({ defaults: { duration: 0.8, ease: "back.out(1.7)" } });
    lettersTl.timeScale(0.8);
    letters.forEach((letter, i) => {
      const initY = letter.userData.initialPosition.y;
      lettersTl
        .to(
          letter.position,
          { y: initY + 0.3, duration: 0.4, ease: "back.out(1.8)", delay: i === 0 ? 0.25 : 0 },
          i === 0 ? undefined : "-=0.5"
        )
        .to(letter.scale, { x: 1, y: 1, z: 1, duration: 0.4, ease: "back.out(1.8)" }, "<")
        .to(letter.position, { y: initY, duration: 0.4, ease: "back.out(1.8)" }, ">-0.2");
    });

    // Phím piano nảy lên, tạo hitbox sau khi xong
    const pianoKeys = PIANO_KEY_ORDER.map((n) => pianoKeyMeshes[n]).filter(Boolean);
    const pianoKeysTl = gsap.timeline({
      defaults: {
        duration: 0.4,
        ease: "back.out(1.7)",
        onComplete: () => {
          const id = setTimeout(() => createDelayedHitboxes(), 1950);
          timeouts.push(id);
        },
      },
    });
    pianoKeysTl.timeScale(1.2);
    pianoKeys.forEach((key, index) => {
      const initY = key.userData.initialPosition.y;
      pianoKeysTl
        .to(key.position, { y: initY + 0.2, duration: 0.4, ease: "back.out(1.8)" }, index * 0.1)
        .to(key.scale, { x: 1, y: 1, z: 1, duration: 0.4, ease: "back.out(1.8)" }, "<")
        .to(key.position, { y: initY, duration: 0.4, ease: "back.out(1.8)" }, ">-0.2");
    });
  }

  /** -------------------------- Loaders & Textures -------------------------- */
  const textureLoader = new THREE.TextureLoader();
  const dracoLoader = new DRACOLoader();
  dracoLoader.setDecoderPath(DRACO_PATH);
  const loader = new GLTFLoader(manager);
  loader.setDRACOLoader(dracoLoader);

  const environmentMap = new THREE.CubeTextureLoader().setPath(SKYBOX.path).load(SKYBOX.files);

  const loadedTextures = { day: {}, night: {} };
  Object.entries(TEXTURE_MAP).forEach(([key, paths]) => {
    const dayTexture = textureLoader.load(paths.day);
    dayTexture.flipY = false;
    dayTexture.colorSpace = THREE.SRGBColorSpace;
    dayTexture.minFilter = THREE.LinearFilter;
    dayTexture.magFilter = THREE.LinearFilter;
    loadedTextures.day[key] = dayTexture;

    const nightTexture = textureLoader.load(paths.night);
    nightTexture.flipY = false;
    nightTexture.colorSpace = THREE.SRGBColorSpace;
    nightTexture.minFilter = THREE.LinearFilter;
    nightTexture.magFilter = THREE.LinearFilter;
    loadedTextures.night[key] = nightTexture;
  });

  const glassMaterial = new THREE.MeshPhysicalMaterial({
    transmission: 1,
    opacity: 1,
    color: 0xfbfbfb,
    metalness: 0,
    roughness: 0,
    ior: 3,
    thickness: 0.01,
    specularIntensity: 1,
    envMap: environmentMap,
    envMapIntensity: 1,
    depthWrite: false,
    specularColor: 0xfbfbfb,
  });

  const whiteMaterial = new THREE.MeshBasicMaterial({ color: 0xffffff });

  const createMaterialForTextureSet = (textureSet) => {
    const material = new THREE.ShaderMaterial({
      uniforms: {
        uDayTexture1: { value: loadedTextures.day.First },
        uNightTexture1: { value: loadedTextures.night.First },
        uDayTexture2: { value: loadedTextures.day.Second },
        uNightTexture2: { value: loadedTextures.night.Second },
        uDayTexture3: { value: loadedTextures.day.Third },
        uNightTexture3: { value: loadedTextures.night.Third },
        uDayTexture4: { value: loadedTextures.day.Fourth },
        uNightTexture4: { value: loadedTextures.night.Fourth },
        uMixRatio: { value: 0 },
        uTextureSet: { value: textureSet },
      },
      vertexShader: themeVertexShader,
      fragmentShader: themeFragmentShader,
    });
    Object.values(material.uniforms).forEach((uniform) => {
      if (uniform.value instanceof THREE.Texture) {
        uniform.value.minFilter = THREE.LinearFilter;
        uniform.value.magFilter = THREE.LinearFilter;
      }
    });
    return material;
  };

  const roomMaterials = {
    First: createMaterialForTextureSet(1),
    Second: createMaterialForTextureSet(2),
    Third: createMaterialForTextureSet(3),
    Fourth: createMaterialForTextureSet(4),
  };

  // Smoke shader (khói cà phê)
  const smokeGeometry = new THREE.PlaneGeometry(1, 1, 16, 64);
  smokeGeometry.translate(0, 0.5, 0);
  smokeGeometry.scale(0.33, 1, 0.33);

  const perlinTexture = textureLoader.load(PERLIN_TEXTURE);
  perlinTexture.wrapS = THREE.RepeatWrapping;
  perlinTexture.wrapT = THREE.RepeatWrapping;

  const smokeMaterial = new THREE.ShaderMaterial({
    vertexShader: smokeVertexShader,
    fragmentShader: smokeFragmentShader,
    uniforms: {
      uTime: new THREE.Uniform(0),
      uPerlinTexture: new THREE.Uniform(perlinTexture),
    },
    side: THREE.DoubleSide,
    transparent: true,
    depthWrite: false,
  });

  const smoke = new THREE.Mesh(smokeGeometry, smokeMaterial);
  smoke.position.y = 1.83;
  scene.add(smoke);

  // Video texture cho màn hình
  const videoElement = document.createElement("video");
  videoElement.src = SCREEN_VIDEO;
  videoElement.loop = true;
  videoElement.muted = true;
  videoElement.playsInline = true;
  videoElement.autoplay = true;
  videoElement.play().catch(() => {});

  const videoTexture = new THREE.VideoTexture(videoElement);
  videoTexture.colorSpace = THREE.SRGBColorSpace;
  videoTexture.flipY = false;

  /** -------------------------- Model & Mesh Setup -------------------------- */
  let fish, coffeePosition, hourHand, minuteHand, chairTop;
  const xAxisFans = [];
  const yAxisFans = [];
  let plank1, plank2, workBtn, aboutBtn, contactBtn, boba, github, youtube, twitter;
  let letter1, letter2, letter3, letter4, letter5, letter6, letter7, letter8;
  let flower1, flower2, flower3, flower4, flower5;
  let box1, box2, box3, lamp, slippers1, slippers2, egg1, egg2, egg3;
  let frame1, frame2, frame3;
  const pianoKeyMeshes = {};

  const objectsNeedingHitboxes = [];

  function hasIntroAnimation(objectName) {
    return OBJECTS_WITH_INTRO_ANIMATIONS.some((n) => objectName.includes(n));
  }

  let loadedGlbScene = null;

  loader.load(MODEL_PATH, (glb) => {
    loadedGlbScene = glb.scene;
    glb.scene.traverse((child) => {
      if (!child.isMesh) return;

      if (child.name.includes("Fish_Fourth")) {
        fish = child;
        child.position.x += 0.04;
        child.position.z -= 0.03;
        child.userData.initialPosition = new THREE.Vector3().copy(child.position);
      }
      if (child.name.includes("Chair_Top")) {
        chairTop = child;
        child.userData.initialRotation = new THREE.Euler().copy(child.rotation);
      }
      if (child.name.includes("Hour_Hand")) {
        hourHand = child;
        child.userData.initialRotation = new THREE.Euler().copy(child.rotation);
      }
      if (child.name.includes("Minute_Hand")) {
        minuteHand = child;
        child.userData.initialRotation = new THREE.Euler().copy(child.rotation);
      }
      if (child.name.includes("Coffee")) {
        coffeePosition = child.position.clone();
      }
      if (child.name.includes("Hover") || child.name.includes("Key")) {
        child.userData.initialScale = new THREE.Vector3().copy(child.scale);
        child.userData.initialPosition = new THREE.Vector3().copy(child.position);
        child.userData.initialRotation = new THREE.Euler().copy(child.rotation);
      }

      if (child.name.includes("Hanging_Plank_1")) {
        plank1 = child;
        child.scale.set(0, 0, 1);
      } else if (child.name.includes("Hanging_Plank_2")) {
        plank2 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("My_Work_Button")) {
        workBtn = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("About_Button")) {
        aboutBtn = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Contact_Button")) {
        contactBtn = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Boba")) {
        boba = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("GitHub")) {
        github = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("YouTube")) {
        youtube = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Twitter")) {
        twitter = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Name_Letter_1")) {
        letter1 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Name_Letter_2")) {
        letter2 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Name_Letter_3")) {
        letter3 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Name_Letter_4")) {
        letter4 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Name_Letter_5")) {
        letter5 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Name_Letter_6")) {
        letter6 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Name_Letter_7")) {
        letter7 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Name_Letter_8")) {
        letter8 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Flower_1")) {
        flower1 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Flower_2")) {
        flower2 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Flower_3")) {
        flower3 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Flower_4")) {
        flower4 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Flower_5")) {
        flower5 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Box_1")) {
        box1 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Box_2")) {
        box2 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Box_3")) {
        box3 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Lamp")) {
        lamp = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Slipper_1")) {
        slippers1 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Slipper_2")) {
        slippers2 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Fish_Fourth")) {
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Egg_1")) {
        egg1 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Egg_2")) {
        egg2 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Egg_3")) {
        egg3 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Frame_1")) {
        frame1 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Frame_2")) {
        frame2 = child;
        child.scale.set(0, 0, 0);
      } else if (child.name.includes("Frame_3")) {
        frame3 = child;
        child.scale.set(0, 0, 0);
      }

      Object.keys(PIANO_KEY_MAP).forEach((keyName) => {
        if (child.name.includes(keyName)) {
          const varName = keyName.replace("#", "s").split("_")[0] + "_Key";
          pianoKeyMeshes[varName] = child;
          child.scale.set(0, 0, 0);
          child.userData.initialPosition = new THREE.Vector3().copy(child.position);
        }
      });

      if (child.name.includes("Water")) {
        child.material = new THREE.MeshBasicMaterial({
          color: 0x558bc8,
          transparent: true,
          opacity: 0.4,
          depthWrite: false,
        });
      } else if (child.name.includes("Glass")) {
        child.material = glassMaterial;
      } else if (child.name.includes("Bubble")) {
        child.material = whiteMaterial;
      } else if (child.name.includes("Screen")) {
        child.material = new THREE.MeshBasicMaterial({
          map: videoTexture,
          transparent: true,
          opacity: 0.9,
        });
      } else {
        Object.keys(TEXTURE_MAP).forEach((key) => {
          if (child.name.includes(key)) {
            child.material = roomMaterials[key];
            if (child.name.includes("Fan")) {
              if (child.name.includes("Fan_2") || child.name.includes("Fan_4")) {
                xAxisFans.push(child);
              } else {
                yAxisFans.push(child);
              }
            }
          }
        });
      }

      if (child.name.includes("Raycaster")) {
        if (hasIntroAnimation(child.name)) {
          child.userData.originalScale = new THREE.Vector3(1, 1, 1);
          objectsNeedingHitboxes.push(child);
        } else {
          const raycastObject = createStaticHitbox(child);
          if (raycastObject !== child) scene.add(raycastObject);
          raycasterObjects.push(raycastObject);
          hitboxToObjectMap.set(raycastObject, child);
        }
      }
    });

    if (coffeePosition) {
      smoke.position.set(coffeePosition.x, coffeePosition.y + 0.2, coffeePosition.z);
    }

    scene.add(glb.scene);
  });

  /** -------------------------- Raycaster -------------------------- */
  const raycasterObjects = [];
  let currentIntersects = [];
  let currentHoveredObject = null;
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const hitboxToObjectMap = new Map();

  function shouldUseOriginalMesh(objectName) {
    return USE_ORIGINAL_MESH_OBJECTS.some((n) => objectName.includes(n));
  }

  function createStaticHitbox(originalObject) {
    if (shouldUseOriginalMesh(originalObject.name)) {
      if (!originalObject.userData.initialScale)
        originalObject.userData.initialScale = new THREE.Vector3().copy(originalObject.scale);
      if (!originalObject.userData.initialPosition)
        originalObject.userData.initialPosition = new THREE.Vector3().copy(originalObject.position);
      if (!originalObject.userData.initialRotation)
        originalObject.userData.initialRotation = new THREE.Euler().copy(originalObject.rotation);
      originalObject.userData.originalObject = originalObject;
      return originalObject;
    }

    if (!originalObject.userData.initialScale)
      originalObject.userData.initialScale = new THREE.Vector3().copy(originalObject.scale);
    if (!originalObject.userData.initialPosition)
      originalObject.userData.initialPosition = new THREE.Vector3().copy(originalObject.position);
    if (!originalObject.userData.initialRotation)
      originalObject.userData.initialRotation = new THREE.Euler().copy(originalObject.rotation);

    const currentScale = originalObject.scale.clone();
    const hasZeroScale =
      currentScale.x === 0 || currentScale.y === 0 || currentScale.z === 0;
    if (hasZeroScale && originalObject.userData.originalScale) {
      originalObject.scale.copy(originalObject.userData.originalScale);
    }

    const box = new THREE.Box3().setFromObject(originalObject);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());

    if (hasZeroScale) originalObject.scale.copy(currentScale);

    const sizeMultiplier = { x: 1.1, y: 1.75, z: 1.1 };
    const hitboxGeometry = new THREE.BoxGeometry(
      size.x * sizeMultiplier.x,
      size.y * sizeMultiplier.y,
      size.z * sizeMultiplier.z
    );
    const hitboxMaterial = new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      visible: false,
    });
    const hitbox = new THREE.Mesh(hitboxGeometry, hitboxMaterial);
    hitbox.position.copy(center);
    hitbox.name = originalObject.name + "_Hitbox";
    hitbox.userData.originalObject = originalObject;

    if (originalObject.name.includes("Headphones")) {
      hitbox.rotation.x = 0;
      hitbox.rotation.y = Math.PI / 4;
      hitbox.rotation.z = 0;
    }
    return hitbox;
  }

  function createDelayedHitboxes() {
    objectsNeedingHitboxes.forEach((child) => {
      const raycastObject = createStaticHitbox(child);
      if (raycastObject !== child) scene.add(raycastObject);
      raycasterObjects.push(raycastObject);
      hitboxToObjectMap.set(raycastObject, child);
    });
    objectsNeedingHitboxes.length = 0;
  }

  function handleRaycasterInteraction() {
    if (currentIntersects.length === 0) return;
    const hitbox = currentIntersects[0].object;
    const object = hitboxToObjectMap.get(hitbox);
    if (!object) return;

    if (object.name.includes("Button")) {
      buttonSounds.click.play();
    }

    Object.entries(PIANO_KEY_MAP).forEach(([keyName, soundKey]) => {
      if (object.name.includes(keyName)) {
        if (pianoDebounceTimer) clearTimeout(pianoDebounceTimer);
        fadeOutBackgroundMusic();
        pianoSounds[soundKey].play();
        pianoDebounceTimer = setTimeout(() => fadeInBackgroundMusic(), PIANO_TIMEOUT);
        gsap.to(object.rotation, {
          x: object.userData.initialRotation.x + Math.PI / 42,
          duration: 0.4,
          ease: "back.out(2)",
          onComplete: () => {
            gsap.to(object.rotation, {
              x: object.userData.initialRotation.x,
              duration: 0.25,
              ease: "back.out(2)",
            });
          },
        });
      }
    });

    Object.entries(SOCIAL_LINKS).forEach(([key, url]) => {
      if (object.name.includes(key)) {
        const newWindow = window.open();
        if (newWindow) {
          newWindow.opener = null;
          newWindow.location = url;
        }
      }
    });

    for (const { match, modal } of BUTTON_MODAL_MAP) {
      if (object.name.includes(match)) {
        showModal(modal);
        break;
      }
    }
  }

  function playHoverAnimation(objectHitbox, isHovering) {
    let scale = 1.4;
    const object = hitboxToObjectMap.get(objectHitbox);
    if (!object) return;
    gsap.killTweensOf(object.scale);
    gsap.killTweensOf(object.rotation);
    gsap.killTweensOf(object.position);

    if (object.name.includes("Coffee")) {
      gsap.killTweensOf(smoke.scale);
      gsap.to(smoke.scale, {
        x: isHovering ? 1.4 : 1,
        y: isHovering ? 1.4 : 1,
        z: isHovering ? 1.4 : 1,
        duration: isHovering ? 0.5 : 0.3,
        ease: "back.out(2)",
      });
    }

    if (object.name.includes("Fish")) scale = 1.2;

    if (isHovering) {
      gsap.to(object.scale, {
        x: object.userData.initialScale.x * scale,
        y: object.userData.initialScale.y * scale,
        z: object.userData.initialScale.z * scale,
        duration: 0.5,
        ease: "back.out(2)",
      });

      if (object.name.includes("About_Button")) {
        gsap.to(object.rotation, {
          x: object.userData.initialRotation.x - Math.PI / 10,
          duration: 0.5,
          ease: "back.out(2)",
        });
      } else if (
        object.name.includes("Contact_Button") ||
        object.name.includes("My_Work_Button") ||
        object.name.includes("GitHub") ||
        object.name.includes("YouTube") ||
        object.name.includes("Twitter")
      ) {
        gsap.to(object.rotation, {
          x: object.userData.initialRotation.x + Math.PI / 10,
          duration: 0.5,
          ease: "back.out(2)",
        });
      }

      if (object.name.includes("Boba") || object.name.includes("Name_Letter")) {
        gsap.to(object.position, {
          y: object.userData.initialPosition.y + 0.2,
          duration: 0.5,
          ease: "back.out(2)",
        });
      }
    } else {
      gsap.to(object.scale, {
        x: object.userData.initialScale.x,
        y: object.userData.initialScale.y,
        z: object.userData.initialScale.z,
        duration: 0.3,
        ease: "back.out(2)",
      });

      if (
        object.name.includes("About_Button") ||
        object.name.includes("Contact_Button") ||
        object.name.includes("My_Work_Button") ||
        object.name.includes("GitHub") ||
        object.name.includes("YouTube") ||
        object.name.includes("Twitter")
      ) {
        gsap.to(object.rotation, {
          x: object.userData.initialRotation.x,
          duration: 0.3,
          ease: "back.out(2)",
        });
      }

      if (object.name.includes("Boba") || object.name.includes("Name_Letter")) {
        gsap.to(object.position, {
          y: object.userData.initialPosition.y,
          duration: 0.3,
          ease: "back.out(2)",
        });
      }
    }
  }

  /** -------------------------- Pointer events -------------------------- */
  const setPointerFromEvent = (clientX, clientY) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  };

  const onMouseMove = (e) => {
    touchHappened = false;
    setPointerFromEvent(e.clientX, e.clientY);
  };
  const onTouchStart = (e) => {
    if (isModalOpen) return;
    e.preventDefault();
    setPointerFromEvent(e.touches[0].clientX, e.touches[0].clientY);
  };
  const onTouchEnd = (e) => {
    if (isModalOpen) return;
    e.preventDefault();
    touchHappened = true;
    handleRaycasterInteraction();
  };
  const onClick = () => {
    if (touchHappened) return;
    handleRaycasterInteraction();
  };

  window.addEventListener("mousemove", onMouseMove);
  window.addEventListener("touchstart", onTouchStart, { passive: false });
  window.addEventListener("touchend", onTouchEnd, { passive: false });
  window.addEventListener("click", onClick);

  /** -------------------------- Theme & Mute (React-driven) -------------------------- */
  const updateMuteState = (muted) => {
    backgroundMusic.volume(muted ? 0 : BACKGROUND_MUSIC_VOLUME);
    buttonSounds.click.mute(muted);
    Object.values(pianoSounds).forEach((sound) => sound.mute(muted));
  };

  const toggleMute = () => {
    isMuted = !isMuted;
    updateMuteState(isMuted);
    buttonSounds.click.play();
    if (!backgroundMusic.playing()) backgroundMusic.play();
    return isMuted;
  };

  let isNightMode = false;
  const toggleTheme = () => {
    isNightMode = !isNightMode;
    buttonSounds.click.play();
    Object.values(roomMaterials).forEach((material) => {
      gsap.to(material.uniforms.uMixRatio, {
        value: isNightMode ? 1 : 0,
        duration: 1.5,
        ease: "power2.inOut",
      });
    });
    return isNightMode;
  };

  const playClick = () => buttonSounds.click.play();

  /** -------------------------- Render loop -------------------------- */
  const clock = new THREE.Clock();
  const timeouts = [];
  let rafId = null;

  const updateClockHands = () => {
    if (!hourHand || !minuteHand) return;
    const now = new Date();
    const hours = now.getHours() % 12;
    const minutes = now.getMinutes();
    const seconds = now.getSeconds();
    const minuteAngle = (minutes + seconds / 60) * ((Math.PI * 2) / 60);
    const hourAngle = (hours + minutes / 60) * ((Math.PI * 2) / 12);
    minuteHand.rotation.x = -minuteAngle;
    hourHand.rotation.x = -hourAngle;
  };

  const render = (timestamp) => {
    const elapsedTime = clock.getElapsedTime();
    smokeMaterial.uniforms.uTime.value = elapsedTime;
    controls.update();
    updateClockHands();

    xAxisFans.forEach((fan) => (fan.rotation.x -= 0.04));
    yAxisFans.forEach((fan) => (fan.rotation.y -= 0.04));

    if (chairTop) {
      const time = timestamp * 0.001;
      const baseAmplitude = Math.PI / 8;
      const rotationOffset =
        baseAmplitude * Math.sin(time * 0.5) * (1 - Math.abs(Math.sin(time * 0.5)) * 0.3);
      chairTop.rotation.y = chairTop.userData.initialRotation.y + rotationOffset;
    }

    if (fish) {
      const time = timestamp * 0.0015;
      const amplitude = 0.12;
      const position = amplitude * Math.sin(time) * (1 - Math.abs(Math.sin(time)) * 0.1);
      fish.position.y = fish.userData.initialPosition.y + position;
    }

    if (!isModalOpen) {
      raycaster.setFromCamera(pointer, camera);
      currentIntersects = raycaster.intersectObjects(raycasterObjects);

      if (currentIntersects.length > 0) {
        const currentIntersectObject = currentIntersects[0].object;
        if (currentIntersectObject.name.includes("Hover")) {
          if (currentIntersectObject !== currentHoveredObject) {
            if (currentHoveredObject) playHoverAnimation(currentHoveredObject, false);
            currentHoveredObject = currentIntersectObject;
            playHoverAnimation(currentIntersectObject, true);
          }
        }
        container.style.cursor = currentIntersectObject.name.includes("Pointer")
          ? "pointer"
          : "default";
      } else {
        if (currentHoveredObject) {
          playHoverAnimation(currentHoveredObject, false);
          currentHoveredObject = null;
        }
        container.style.cursor = "default";
      }
    }

    renderer.render(scene, camera);
    rafId = window.requestAnimationFrame(render);
  };
  rafId = window.requestAnimationFrame(render);

  /** -------------------------- Dispose -------------------------- */
  const dispose = () => {
    if (rafId) cancelAnimationFrame(rafId);
    timeouts.forEach((id) => clearTimeout(id));
    if (pianoDebounceTimer) clearTimeout(pianoDebounceTimer);

    window.removeEventListener("resize", onResize);
    window.removeEventListener("mousemove", onMouseMove);
    window.removeEventListener("touchstart", onTouchStart);
    window.removeEventListener("touchend", onTouchEnd);
    window.removeEventListener("click", onClick);

    gsap.globalTimeline.clear();

    try {
      backgroundMusic.stop();
      backgroundMusic.unload();
      buttonSounds.click.unload();
      Object.values(pianoSounds).forEach((s) => s.unload());
    } catch (e) {
      // ignore audio cleanup errors
    }

    videoElement.pause();
    videoElement.src = "";

    controls.dispose();
    scene.traverse((child) => {
      if (child.isMesh) {
        child.geometry?.dispose?.();
        const mats = Array.isArray(child.material) ? child.material : [child.material];
        mats.forEach((m) => m?.dispose?.());
      }
    });
    dracoLoader.dispose();
    renderer.dispose();
    if (canvas.parentNode === container) container.removeChild(canvas);
  };

  return { dispose, enter, toggleTheme, toggleMute, closeModal, playClick };
}
