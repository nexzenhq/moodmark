export const IMAGE_EXTENSION = /\.(avif|bmp|gif|jpe?g|png|svg|webp)(?:[?#]|$)/i;

/** Whether an address is named like an image file. */
export const isImageLink = (url: string) =>
  URL.canParse(url) && IMAGE_EXTENSION.test(new URL(url).pathname);
