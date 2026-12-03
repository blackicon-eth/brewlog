// The assistant's model shelf: display metadata for every model the picker offers, plus the
// pure decisions built on it (fallback for stale stored ids, RAM-floor default, device
// fitness). Ids are the @qvac/sdk constant names on purpose — src/qvac/modelConfig.ts maps
// them to the real SDK assets. No SDK import here so this stays unit-testable under jest.

export type AiModel = {
  id: string;
  name: string;
  size: string;
  // Minimum device RAM this model is trusted on. The GPU pins the whole weight file plus
  // context, and the OS + app need their share: the 4B (2.5 GB) OOM-killed an 8 GB Galaxy
  // S23, the 1.7B (1.1 GB) runs comfortably there. These floors are deliberately cautious.
  minRamBytes: number;
};

const GB = 1024 * 1024 * 1024;

// Display note per model (locale-independent English fallback and dictionary key) lives in
// src/lib/i18n/{en,it}.ts under `aiModels`, resolved via `aiModelNote(dict, id)` in labels.ts
// — name/size stay here as proper nouns and units.
export const AI_MODELS: AiModel[] = [
  { id: "QWEN3_600M_INST_Q4", name: "Qwen3 0.6B", size: "0.4 GB", minRamBytes: 0 },
  { id: "LLAMA_3_2_1B_INST_Q4_0", name: "Llama 3.2 1B", size: "0.8 GB", minRamBytes: 3 * GB },
  { id: "QWEN3_1_7B_INST_Q4", name: "Qwen3 1.7B", size: "1.1 GB", minRamBytes: 4 * GB },
  { id: "QWEN3_4B_INST_Q4_K_M", name: "Qwen3 4B", size: "2.5 GB", minRamBytes: 12 * GB },
];

export const DEFAULT_MODEL_ID = "QWEN3_1_7B_INST_Q4";
export const LOW_RAM_MODEL_ID = "QWEN3_600M_INST_Q4";

// A stored id that no longer exists in the shelf falls back to the default entry.
export function resolveModel(id: string | null | undefined): AiModel {
  return AI_MODELS.find((m) => m.id === id) ?? AI_MODELS.find((m) => m.id === DEFAULT_MODEL_ID)!;
}

// Whether a model is offered on this device. Two gates, both must pass:
// - the RAM floor: unknown memory (expo-device returns null on some platforms) never locks
//   anyone out — it only restricts when the device has told us it's small;
// - the live verdict from the SDK's fit check (see verdictsAfterSwap), when the picker has
//   one: "does-not-fit" disables the row, "unknown" or no verdict yet defers to the floor.
export function modelFits(model: AiModel, totalMemoryBytes: number | null, verdict?: FitStatus): boolean {
  const floorOk = totalMemoryBytes == null || totalMemoryBytes >= model.minRamBytes;
  return floorOk && verdict !== "does-not-fit";
}

// --- Live fit verdicts -------------------------------------------------------------------
// Mirrors the per-model part of @qvac/sdk's assessModelFit result (kept structural so this
// file stays SDK-free). Each device row is one memory pool slice the load would take.
export type FitStatus = "fits" | "does-not-fit" | "unknown";
export type FitDeviceRow = { id: string; unified: boolean; usedBytes: number; freeBytes?: number };
export type ModelFitReport = { status: FitStatus; devices: FitDeviceRow[] };

// The SDK judges every model against memory that is free *now*, but the app runs one model
// at a time: switching unloads the resident one first. So a candidate's verdict is
// re-judged with the resident model's footprint credited back to the pools it occupies.
// Unified rows (a phone GPU sharing RAM with the CPU) draw on one pool, so they are summed.
// `reports` is index-aligned with `keys`; with nothing resident the SDK verdicts stand.
export function verdictsAfterSwap(
  keys: string[],
  reports: ModelFitReport[],
  residentKey: string | null,
): Record<string, FitStatus> {
  const residentIdx = residentKey == null ? -1 : keys.indexOf(residentKey);
  const resident = residentIdx >= 0 ? reports[residentIdx] : undefined;
  const out: Record<string, FitStatus> = {};
  keys.forEach((key, i) => {
    const report = reports[i];
    if (i === residentIdx) out[key] = "fits"; // it is loaded and running right now
    else if (!report || report.status === "unknown") out[key] = "unknown";
    else if (!resident) out[key] = report.status;
    else out[key] = rejudge(report.devices, resident.devices) ?? report.status;
  });
  return out;
}

// Pool key: every unified row shares one pool; discrete devices are their own pool.
const poolOf = (row: FitDeviceRow) => (row.unified ? "unified" : row.id);

function rejudge(candidate: FitDeviceRow[], resident: FitDeviceRow[]): FitStatus | null {
  const need = new Map<string, number>();
  const free = new Map<string, number>();
  for (const row of candidate) {
    if (row.freeBytes == null) return null; // a pool reported no free memory: keep the SDK verdict
    const pool = poolOf(row);
    need.set(pool, (need.get(pool) ?? 0) + row.usedBytes);
    free.set(pool, row.freeBytes); // rows of one pool report the same free figure
  }
  for (const row of resident) {
    const pool = poolOf(row);
    if (free.has(pool)) free.set(pool, free.get(pool)! + row.usedBytes);
  }
  for (const [pool, bytes] of need) if (bytes > free.get(pool)!) return "does-not-fit";
  return "fits";
}

// First-enable default: featherweight on low-RAM devices, the sweet spot otherwise.
export function defaultModelId(totalMemoryBytes: number | null): string {
  return modelFits(resolveModel(DEFAULT_MODEL_ID), totalMemoryBytes) ? DEFAULT_MODEL_ID : LOW_RAM_MODEL_ID;
}

// The id actually handed to the loader: whatever is stored, unless it doesn't fit the
// device — then the device's own default. Guards every enable path (Settings toggle, chat
// off-state, advisor gates), not just the onboarding sheet's suggestion.
export function clampModelToDevice(id: string | null | undefined, totalMemoryBytes: number | null): string {
  const model = resolveModel(id);
  return modelFits(model, totalMemoryBytes) ? model.id : defaultModelId(totalMemoryBytes);
}
