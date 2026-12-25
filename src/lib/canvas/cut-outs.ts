/**
 * Puts the sites in the same stack as the drawings.
 *
 * Sites are under the canvas, so everything drawn would cover them whatever
 * their layer. Instead, when Excalidraw reaches a site's placeholder, its
 * area is erased from the canvas: what is layered below it goes, the site
 * shows through, and what is layered above is drawn after.
 *
 * Excalidraw paints every element on a canvas of its own, then copies those
 * onto the board in order. The only hook for that is `drawImage`, so it is
 * wrapped: a placeholder is painted solid on its own canvas, and copies of
 * that canvas erase. Exports never hold a placeholder, so they are untouched.
 */
import { PLACEHOLDER_FILE } from "@/lib/canvas/files";

/** Matches the rounded corners of a site (`canvas-item.tsx`). */
const CORNER_RADIUS = 6;

const installed = Symbol.for("moodmark.canvas-cut-outs");

const isPlaceholder = (source: CanvasImageSource) =>
  source instanceof HTMLImageElement && source.src === PLACEHOLDER_FILE.dataURL;

type DrawImage = (
  this: CanvasRenderingContext2D,
  source: CanvasImageSource,
  ...box: number[]
) => void;

const installCutOuts = () => {
  const prototype = CanvasRenderingContext2D.prototype;
  // Once per page, also when this module is reloaded in development.
  if (installed in prototype) return;
  Object.defineProperty(prototype, installed, { value: true });

  const drawImage = Reflect.get(prototype, "drawImage") as DrawImage;
  const cutOuts = new WeakSet<object>();

  const drawWithCutOuts: DrawImage = function (source, ...box) {
    if (isPlaceholder(source)) {
      const [x = 0, y = 0, width = 0, height = 0] = box.slice(-4);
      cutOuts.add(this.canvas);
      this.save();
      this.globalAlpha = 1;
      this.fillStyle = "#000";
      this.beginPath();
      this.roundRect(x, y, width, height, CORNER_RADIUS);
      this.fill();
      this.restore();
      return;
    }
    if (!cutOuts.has(source)) {
      drawImage.call(this, source, ...box);
      return;
    }
    this.save();
    this.globalCompositeOperation = "destination-out";
    this.globalAlpha = 1;
    drawImage.call(this, source, ...box);
    this.restore();
  };
  prototype.drawImage = drawWithCutOuts as typeof prototype.drawImage;
};

installCutOuts();
