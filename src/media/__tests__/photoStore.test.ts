// A tiny in-memory filesystem whose copy/move settle on a later tick, as the native
// expo-file-system (v58+) does: a caller that doesn't await them races its own next step.
const mockFiles = new Set<string>();
const mockTick = (): Promise<void> => require("node:timers/promises").setImmediate();

jest.mock("expo-file-system", () => {
  const uriOf = (part: string | { uri: string }) => (typeof part === "string" ? part : part.uri);
  class File {
    uri: string;
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = parts.map(uriOf).join("/");
    }
    get exists() {
      return mockFiles.has(this.uri);
    }
    delete() {
      if (!mockFiles.delete(this.uri)) throw new Error(`No file at ${this.uri}`);
    }
    async copy(dest: File) {
      await mockTick();
      if (!mockFiles.has(this.uri)) throw new Error(`Copy source vanished: ${this.uri}`);
      mockFiles.add(dest.uri);
    }
    async move(dest: File) {
      await mockTick();
      if (!mockFiles.delete(this.uri)) throw new Error(`Move source vanished: ${this.uri}`);
      mockFiles.add(dest.uri);
      this.uri = dest.uri;
    }
  }
  class Directory {
    uri: string;
    exists = true;
    constructor(...parts: (string | { uri: string })[]) {
      this.uri = parts.map(uriOf).join("/");
    }
    create() {}
  }
  return { File, Directory, Paths: { document: { uri: "file:///doc" } } };
});

// The manipulator writes its resized JPEG to the cache dir, like the native module.
jest.mock("expo-image-manipulator", () => {
  let n = 0;
  const ref = {
    saveAsync: async () => {
      const uri = `file:///cache/ImageManipulator/out-${n++}.jpg`;
      mockFiles.add(uri);
      return { uri };
    },
  };
  const context = { resize: () => context, renderAsync: async () => ref };
  return { ImageManipulator: { manipulate: () => context }, SaveFormat: { JPEG: "jpeg" } };
});

jest.mock("expo-image-picker", () => ({
  requestCameraPermissionsAsync: async () => ({ granted: true }),
  launchCameraAsync: async () => ({ canceled: false, assets: [{ uri: "content://camera/1" }] }),
  launchImageLibraryAsync: async () => ({
    canceled: false,
    assets: [{ uri: "content://media/1" }, { uri: "content://media/2" }],
  }),
}));

import { pickFromGallery, takePhoto } from "../photoStore";

beforeEach(() => mockFiles.clear());

describe("photoStore", () => {
  test("a photo picked from the gallery is on disk when it's returned", async () => {
    const saved = await pickFromGallery(3);
    expect(saved).toHaveLength(2);
    for (const p of saved) {
      expect(p.uri).toMatch(/^file:\/\/\/doc\/coffee-photos\/.+\.jpg$/);
      expect(mockFiles.has(p.uri)).toBe(true);
    }
  });

  test("a camera photo is on disk when it's returned, and the cache copy is gone", async () => {
    const saved = await takePhoto();
    if (!saved || saved === "denied") throw new Error("expected a saved photo");
    expect([...mockFiles]).toEqual([saved.uri]);
  });
});
