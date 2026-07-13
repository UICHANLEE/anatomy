export type ActivationRuntimeInput = {
  phase: number;
  load: number;
  lean: number;
  depth: number;
};

export type ActivationRuntimeOutput = Record<"quad" | "glute" | "ham" | "calf", number>;

let sessionPromise: Promise<import("onnxruntime-web").InferenceSession | null> | null = null;

async function loadSession() {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      try {
        const response = await fetch("/models/anatomy-load-int8.onnx", { method: "HEAD" });
        if (!response.ok) return null;
        const ort = await import("onnxruntime-web");
        ort.env.wasm.numThreads = Math.min(navigator.hardwareConcurrency || 1, 4);
        return ort.InferenceSession.create("/models/anatomy-load-int8.onnx", {
          executionProviders: ["wasm"],
          graphOptimizationLevel: "all",
        });
      } catch {
        return null;
      }
    })();
  }

  return sessionPromise;
}

export async function predictActivationWithOnnx(input: ActivationRuntimeInput): Promise<ActivationRuntimeOutput | null> {
  const session = await loadSession();
  if (!session) return null;

  const ort = await import("onnxruntime-web");
  const tensor = new ort.Tensor("float32", Float32Array.from([
    input.phase,
    input.load / 180,
    input.lean / 60,
    input.depth / 100,
  ]), [1, 4]);

  const inputName = session.inputNames[0];
  const outputName = session.outputNames[0];
  const result = await session.run({ [inputName]: tensor });
  const output = result[outputName].data;

  if (!(output instanceof Float32Array) || output.length < 4) return null;

  return {
    quad: Math.round(output[0] * 100),
    glute: Math.round(output[1] * 100),
    ham: Math.round(output[2] * 100),
    calf: Math.round(output[3] * 100),
  };
}
