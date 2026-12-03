import {
  AI_MODELS, DEFAULT_MODEL_ID, LOW_RAM_MODEL_ID,
  clampModelToDevice, defaultModelId, modelFits, resolveModel, verdictsAfterSwap,
  type ModelFitReport,
} from "../aiModels";

const GB = 1024 * 1024 * 1024;

describe("aiModels registry", () => {
  it("contains the default and low-RAM ids", () => {
    const ids = AI_MODELS.map((m) => m.id);
    expect(ids).toContain(DEFAULT_MODEL_ID);
    expect(ids).toContain(LOW_RAM_MODEL_ID);
    expect(AI_MODELS).toHaveLength(4);
  });

  it("resolveModel returns the matching entry for a known id", () => {
    expect(resolveModel("QWEN3_600M_INST_Q4").id).toBe("QWEN3_600M_INST_Q4");
  });

  it("resolveModel falls back to the default for unknown or missing ids", () => {
    expect(resolveModel("SOME_REMOVED_MODEL").id).toBe(DEFAULT_MODEL_ID);
    expect(resolveModel(null).id).toBe(DEFAULT_MODEL_ID);
    expect(resolveModel(undefined).id).toBe(DEFAULT_MODEL_ID);
  });
});

describe("defaultModelId (RAM floor)", () => {
  it("picks the featherweight below 4 GB", () => {
    expect(defaultModelId(3 * GB)).toBe(LOW_RAM_MODEL_ID);
    expect(defaultModelId(3.9 * GB)).toBe(LOW_RAM_MODEL_ID);
  });

  it("picks the default at or above 4 GB", () => {
    expect(defaultModelId(4 * GB)).toBe(DEFAULT_MODEL_ID);
    expect(defaultModelId(8 * GB)).toBe(DEFAULT_MODEL_ID);
  });

  it("picks the default when memory is unknown", () => {
    expect(defaultModelId(null)).toBe(DEFAULT_MODEL_ID);
  });
});

describe("modelFits (device fitness)", () => {
  it("rejects the 4B on an 8 GB device (known OOM) but accepts the 1.7B", () => {
    expect(modelFits(resolveModel("QWEN3_4B_INST_Q4_K_M"), 8 * GB)).toBe(false);
    expect(modelFits(resolveModel("QWEN3_1_7B_INST_Q4"), 8 * GB)).toBe(true);
  });

  it("rejects the 1.7B below its 4 GB floor, keeps the featherweight everywhere", () => {
    expect(modelFits(resolveModel("QWEN3_1_7B_INST_Q4"), 3 * GB)).toBe(false);
    expect(modelFits(resolveModel("QWEN3_600M_INST_Q4"), 2 * GB)).toBe(true);
  });

  it("never locks out a device with unknown memory", () => {
    for (const m of AI_MODELS) expect(modelFits(m, null)).toBe(true);
  });
});

describe("clampModelToDevice", () => {
  it("keeps a stored model that fits", () => {
    expect(clampModelToDevice("QWEN3_1_7B_INST_Q4", 8 * GB)).toBe("QWEN3_1_7B_INST_Q4");
  });

  it("clamps a too-big stored model to the device default", () => {
    expect(clampModelToDevice("QWEN3_4B_INST_Q4_K_M", 8 * GB)).toBe(DEFAULT_MODEL_ID);
    expect(clampModelToDevice("QWEN3_1_7B_INST_Q4", 3 * GB)).toBe(LOW_RAM_MODEL_ID);
  });

  it("resolves unknown ids before clamping", () => {
    expect(clampModelToDevice("SOME_REMOVED_MODEL", 3 * GB)).toBe(LOW_RAM_MODEL_ID);
    expect(clampModelToDevice(null, 8 * GB)).toBe(DEFAULT_MODEL_ID);
  });
});

describe("modelFits with a live verdict", () => {
  const m17 = resolveModel("QWEN3_1_7B_INST_Q4");
  it("a does-not-fit verdict disables a model the floor would allow", () => {
    expect(modelFits(m17, 8 * GB, "does-not-fit")).toBe(false);
    expect(modelFits(m17, null, "does-not-fit")).toBe(false);
  });
  it("fits or unknown never overrides the floor", () => {
    expect(modelFits(resolveModel("QWEN3_4B_INST_Q4_K_M"), 8 * GB, "fits")).toBe(false);
    expect(modelFits(m17, 8 * GB, "unknown")).toBe(true);
  });
});

describe("verdictsAfterSwap", () => {
  const keys = ["SMALL", "MID", "BIG"];
  // One unified phone pool with 1.5 GB free; each model splits its load GPU + CPU.
  const phone = (gpu: number, cpu: number, status: ModelFitReport["status"], free = 1.5 * GB): ModelFitReport => ({
    status,
    devices: [
      { id: "gpu0", unified: true, usedBytes: gpu, freeBytes: free },
      { id: "cpu", unified: true, usedBytes: cpu, freeBytes: free },
    ],
  });

  it("keeps the SDK verdicts when nothing is resident", () => {
    const reports = [phone(0.3 * GB, 0.1 * GB, "fits"), phone(1 * GB, 0.2 * GB, "fits"), phone(2 * GB, 0.5 * GB, "does-not-fit")];
    expect(verdictsAfterSwap(keys, reports, null)).toEqual({ SMALL: "fits", MID: "fits", BIG: "does-not-fit" });
  });

  it("credits the resident model back: a swap frees what it holds", () => {
    // MID (1.2 GB) is loaded, leaving 0.5 GB free: the SDK says neither SMALL nor BIG fits.
    // Unloading MID first gives 1.7 GB, enough for a 1.6 GB candidate, not for a 2.5 GB one.
    const reports = [
      phone(1.2 * GB, 0.4 * GB, "does-not-fit", 0.5 * GB),
      phone(1 * GB, 0.2 * GB, "fits", 0.5 * GB),
      phone(2 * GB, 0.5 * GB, "does-not-fit", 0.5 * GB),
    ];
    expect(verdictsAfterSwap(keys, reports, "MID")).toEqual({ SMALL: "fits", MID: "fits", BIG: "does-not-fit" });
  });

  it("sums unified rows: GPU and CPU slices draw on the same RAM", () => {
    // Each slice alone (0.9 GB) is under the 1.5 GB free, together (1.8 GB) they are not.
    const reports = [phone(0.1 * GB, 0.1 * GB, "fits"), phone(0.9 * GB, 0.9 * GB, "fits"), phone(0, 0, "fits")];
    expect(verdictsAfterSwap(keys, reports, "SMALL").MID).toBe("does-not-fit");
  });

  it("keeps discrete devices as separate pools", () => {
    const gpuBox = (gpu: number, cpu: number): ModelFitReport => ({
      status: "fits",
      devices: [
        { id: "cuda0", unified: false, usedBytes: gpu, freeBytes: 4 * GB },
        { id: "cpu", unified: false, usedBytes: cpu, freeBytes: 4 * GB },
      ],
    });
    // 3 GB on each device fits under 4 GB per device, though 6 GB in total would not.
    expect(verdictsAfterSwap(keys, [gpuBox(1 * GB, 1 * GB), gpuBox(3 * GB, 3 * GB), gpuBox(0, 0)], "SMALL").MID).toBe("fits");
  });

  it("passes unknown through and keeps the SDK verdict when free memory is unreported", () => {
    const noFree: ModelFitReport = { status: "does-not-fit", devices: [{ id: "cpu", unified: true, usedBytes: 9 * GB }] };
    const reports = [phone(0.3 * GB, 0.1 * GB, "fits"), { status: "unknown" as const, devices: [] }, noFree];
    expect(verdictsAfterSwap(keys, reports, "SMALL")).toEqual({ SMALL: "fits", MID: "unknown", BIG: "does-not-fit" });
  });
});
