// Mounts the dithered shaders on the landing page: the animated grain
// gradient and dithered sphere in the hero, and a still dither behind the
// closing call to action. Elements opt in with `data-shader="<name>"`.
import {
  DitheringShapes,
  DitheringTypes,
  GrainGradientShapes,
  ShaderFitOptions,
  ShaderMount,
  defaultObjectSizing,
  defaultPatternSizing,
  ditheringFragmentShader,
  getShaderColorFromString,
  getShaderNoiseTexture,
  grainGradientFragmentShader,
  type ShaderMountUniforms,
} from "@paper-design/shaders";

const MAX_FPS = 120;
const FRAME_MS = 1000 / MAX_FPS;
// The dithered sphere is still, so pick a frame where it looks good.
const SPHERE_FRAME = 5000 * 120;

const darkQuery = matchMedia("(prefers-color-scheme: dark)");
const reducedMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");

const color = (value: string) => getShaderColorFromString(value);

const sizing = (base = defaultPatternSizing, scale = base.scale) => ({
  u_fit: ShaderFitOptions[base.fit],
  u_scale: scale,
  u_rotation: base.rotation,
  u_offsetX: base.offsetX,
  u_offsetY: base.offsetY,
  u_originX: base.originX,
  u_originY: base.originY,
  u_worldWidth: base.worldWidth,
  u_worldHeight: base.worldHeight,
});

const grainColors = (dark: boolean) => {
  const colors = dark
    ? ["#39BE1C", "#9c2f05", "#7A2A0000"]
    : ["#fcfc51", "#ffa057", "#7A2A0020"];
  return { u_colors: colors.map(color), u_colorsCount: colors.length };
};

const sphereColor = (dark: boolean) => ({
  u_colorFront: color(dark ? "#DF3F00" : "#fa8023"),
});

const noiseTexture = async () => {
  const image = getShaderNoiseTexture();
  if (!image) return undefined;
  // The shader errors if its texture isn't decoded yet.
  await image.decode().catch(() => undefined);
  return image;
};

const mount = (
  element: HTMLElement,
  shader: string,
  uniforms: ShaderMountUniforms,
  frame = 0,
  maxPixelCount?: number,
) => new ShaderMount(element, shader, uniforms, {}, 0, frame, 1, maxPixelCount);

/**
 * Plays a shader at most MAX_FPS frames a second, only while `area` is on
 * screen and the tab is visible. ShaderMount's own loop runs at the display's
 * full refresh rate, so this drives frames by hand instead.
 */
const animate = (shader: ShaderMount, area: HTMLElement) => {
  let onScreen = false;
  let raf = 0;
  let last = 0;
  let next = 0;

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    if (now + 1 < next) return;
    next = next + FRAME_MS > now ? next + FRAME_MS : now + FRAME_MS;
    shader.setFrame(shader.getCurrentFrame() + (last ? now - last : 0));
    last = now;
  };

  const update = () => {
    const shouldRun =
      onScreen && !document.hidden && !reducedMotionQuery.matches;
    if (shouldRun === (raf !== 0)) return;
    if (!shouldRun) {
      cancelAnimationFrame(raf);
      raf = 0;
      return;
    }
    last = 0;
    next = 0;
    raf = requestAnimationFrame(tick);
  };

  new IntersectionObserver(([entry]) => {
    onScreen = entry?.isIntersecting ?? false;
    update();
  }).observe(area);
  document.addEventListener("visibilitychange", update);
  reducedMotionQuery.addEventListener("change", update);
};

const fadeIn = (element: HTMLElement) =>
  element.classList.replace("opacity-0", "opacity-100");

const mountHero = async (hero: HTMLElement) => {
  const grainElement = hero.querySelector<HTMLElement>('[data-shader="grain"]');
  const sphereElement = hero.querySelector<HTMLElement>(
    '[data-shader="sphere"]',
  );
  if (!grainElement || !sphereElement) return;

  const dark = darkQuery.matches;
  const grain = mount(
    grainElement,
    grainGradientFragmentShader,
    {
      u_colorBack: color("#00000000"),
      ...grainColors(dark),
      u_softness: 1,
      u_intensity: 0.9,
      u_noise: 0.5,
      u_shape: GrainGradientShapes.corners,
      u_noiseTexture: await noiseTexture(),
      ...sizing(defaultObjectSizing),
    },
    0,
    1920 * 1080,
  );
  const sphere = mount(
    sphereElement,
    ditheringFragmentShader,
    {
      u_colorBack: color("#00000000"),
      ...sphereColor(dark),
      u_shape: DitheringShapes.sphere,
      u_type: DitheringTypes["4x4"],
      u_pxSize: 3,
      ...sizing(defaultPatternSizing, 0.5),
    },
    SPHERE_FRAME,
  );

  darkQuery.addEventListener("change", ({ matches }) => {
    grain.setUniforms(grainColors(matches));
    sphere.setUniforms(sphereColor(matches));
  });
  animate(grain, hero);
  fadeIn(grainElement);
  fadeIn(sphereElement);
};

const mountWarp = (element: HTMLElement) => {
  mount(element, ditheringFragmentShader, {
    u_colorBack: color("#00000000"),
    u_colorFront: color("#c6bb58"),
    u_shape: DitheringShapes.warp,
    u_type: DitheringTypes["4x4"],
    u_pxSize: 2,
    ...sizing(),
  });
  fadeIn(element);
};

const start = async () => {
  const hero = document.querySelector<HTMLElement>("[data-hero]");
  if (hero) await mountHero(hero);
  const warp = document.querySelector<HTMLElement>('[data-shader="warp"]');
  if (warp) mountWarp(warp);
};

// Without WebGL the cards stay plain, which still reads fine.
start().catch((error: unknown) => console.warn("Shaders unavailable", error));
