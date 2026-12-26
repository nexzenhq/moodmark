// Mounts the dithered sky into every `[data-sky]` element (see Sky.astro).
// Skies marked `data-animate` drift; the rest render a single frame.
// `mountSkies` returns the cleanup that frees them before the next page.
import {
  DitheringShapes,
  DitheringTypes,
  ShaderFitOptions,
  ShaderMount,
  defaultPatternSizing,
  ditheringFragmentShader,
  getShaderColorFromString,
} from "@paper-design/shaders";

const MAX_FPS = 120;
const FRAME_MS = 1000 / MAX_FPS;
// Shader milliseconds per real millisecond: a slow drift, not a flicker.
const DRIFT = 0.35;
// A frame where the still skies look good.
const STILL_FRAME = 40_000;

const reducedMotionQuery = matchMedia("(prefers-reduced-motion: reduce)");

// The dot colour lives in global.css (`--sky-dots`) next to the gradient.
const dotColor = () => ({
  u_colorFront: getShaderColorFromString(
    getComputedStyle(document.documentElement)
      .getPropertyValue("--sky-dots")
      .trim(),
  ),
});

const skyUniforms = () => ({
  u_colorBack: getShaderColorFromString("#00000000"),
  ...dotColor(),
  u_shape: DitheringShapes.simplex,
  u_type: DitheringTypes["4x4"],
  u_pxSize: 3,
  u_fit: ShaderFitOptions[defaultPatternSizing.fit],
  u_scale: 0.55,
  u_rotation: 0,
  u_offsetX: 0,
  u_offsetY: 0,
  u_originX: 0.5,
  u_originY: 0.5,
  u_worldWidth: 0,
  u_worldHeight: 0,
});

/**
 * Plays a shader at most MAX_FPS frames a second, only while `element` is on
 * screen and the tab is visible. ShaderMount's own loop runs at the display's
 * full refresh rate, so this drives frames by hand instead.
 */
const animate = (shader: ShaderMount, element: HTMLElement) => {
  let onScreen = false;
  let raf = 0;
  let last = 0;
  let next = 0;

  const tick = (now: number) => {
    raf = requestAnimationFrame(tick);
    if (now + 1 < next) return;
    next = next + FRAME_MS > now ? next + FRAME_MS : now + FRAME_MS;
    const elapsed = last ? now - last : 0;
    shader.setFrame(shader.getCurrentFrame() + elapsed * DRIFT);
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

  const observer = new IntersectionObserver(([entry]) => {
    onScreen = entry?.isIntersecting ?? false;
    update();
  });
  observer.observe(element);
  document.addEventListener("visibilitychange", update);
  reducedMotionQuery.addEventListener("change", update);
  return () => {
    cancelAnimationFrame(raf);
    observer.disconnect();
    document.removeEventListener("visibilitychange", update);
    reducedMotionQuery.removeEventListener("change", update);
  };
};

const mountSky = (element: HTMLElement) => {
  const shader = new ShaderMount(
    element,
    ditheringFragmentShader,
    skyUniforms(),
    {},
    0,
    STILL_FRAME,
    1,
    1920 * 1080,
  );
  const stop = element.hasAttribute("data-animate")
    ? animate(shader, element)
    : undefined;
  element.classList.replace("opacity-0", "opacity-100");
  return () => {
    stop?.();
    shader.dispose();
  };
};

// Without WebGL the sky keeps its CSS gradient, which still reads fine.
export const mountSkies = () => {
  const unmounts = [
    ...document.querySelectorAll<HTMLElement>("[data-sky]"),
  ].flatMap((element) => {
    try {
      return [mountSky(element)];
    } catch (error) {
      console.warn("Dithered sky unavailable", error);
      return [];
    }
  });
  return () => unmounts.forEach((unmount) => unmount());
};
