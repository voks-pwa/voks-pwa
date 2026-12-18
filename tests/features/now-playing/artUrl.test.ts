import { describe, it, expect } from "vitest";
import { getDisplayTrack, toSecureArtUrl } from "@/lib/now-playing";

describe("toSecureArtUrl", () => {
  it("upgrades http to https and drops the plain-http port", () => {
    expect(
      toSecureArtUrl("http://a7.alhastream.com:81/static/uploads/station_50/album_art.jpg"),
    ).toBe("https://a7.alhastream.com/static/uploads/station_50/album_art.jpg");
  });

  it("keeps https urls untouched", () => {
    const url = "https://a7.alhastream.com/static/uploads/station_50/album_art.jpg";
    expect(toSecureArtUrl(url)).toBe(url);
  });

  it("handles null and unparsable input", () => {
    expect(toSecureArtUrl(null)).toBeNull();
    expect(toSecureArtUrl(undefined)).toBeNull();
  });
});

describe("getDisplayTrack", () => {
  it("does not treat a missing live payload as live", () => {
    const track = getDisplayTrack(null, null);
    expect(track.isLive).toBe(false);
  });
});
