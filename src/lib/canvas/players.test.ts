import { describe, expect, test } from "bun:test";
import { getPlayer } from "./players";

const src = (url: string) => getPlayer(url)?.src(true);
const YT = "https://www.youtube.com/embed/";
const ID = "aqz-KE-bpKQ";

describe("getPlayer", () => {
  test("finds YouTube videos in all their addresses", () => {
    for (const url of [
      `https://www.youtube.com/watch?v=${ID}`,
      `https://m.youtube.com/watch?app=desktop&v=${ID}&list=abc`,
      `https://youtu.be/${ID}?si=x`,
      `https://www.youtube.com/shorts/${ID}`,
      `https://www.youtube.com/live/${ID}`,
      `https://www.youtube.com/embed/${ID}`,
    ])
      expect(src(url)).toBe(`${YT}${ID}?enablejsapi=1`);
  });

  test("keeps the time, playlists and a short's shape", () => {
    expect(src(`https://youtu.be/${ID}?t=1m30s`)).toEndWith("&start=90");
    expect(src(`https://youtu.be/${ID}?t=42`)).toEndWith("&start=42");
    expect(src("https://www.youtube.com/playlist?list=PL_1-a")).toBe(
      `${YT}videoseries?list=PL_1-a&enablejsapi=1`,
    );
    const { size } = getPlayer(`https://youtube.com/shorts/${ID}`)!;
    expect(size.height).toBeGreaterThan(size.width);
  });

  test("finds posts on X", () => {
    for (const url of [
      "https://x.com/jack/status/20?s=20",
      "https://twitter.com/jack/status/20/video/1",
      "https://x.com/i/web/status/20",
    ])
      expect(src(url)).toContain("Tweet.html?id=20&");
  });

  test("leaves everything else a page", () => {
    for (const url of [
      "https://www.youtube.com/",
      "https://www.youtube.com/@blender",
      "https://www.youtube.com/watch?v=short",
      `https://notyoutube.com/watch?v=${ID}`,
      `https://youtube.com.evil.com/watch?v=${ID}`,
      "https://x.com/jack",
      "https://netflix.com/jack/status/20",
      "nonsense",
    ])
      expect(getPlayer(url)).toBeNull();
  });
});
