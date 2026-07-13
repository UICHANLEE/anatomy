# Anatomy Load Lab

Interactive lower-body musculoskeletal load visualizer for a barbell squat.

The app renders an in-browser Three.js anatomy model, animates hip/knee/ankle
motion through a squat cycle, and maps live load estimates to highlighted muscle
meshes and analysis charts.

## Commands

```bash
npm install
npm run dev
npm run build
npm run test
```

- `npm run dev`: local Next.js development server
- `npm run build`: Vercel-compatible Next.js production build
- `npm run test`: build plus app-surface regression checks
- `npm run build:sites`: legacy Sites/Vinext build path

## 3D Runtime Optimization

The current runtime uses a few realtime safeguards:

- lazy-loads `three` only for the anatomy renderer
- shares repeated capsule/sphere geometry instances
- lowers mesh segment counts on low-power devices
- caps device pixel ratio and adapts it downward when frame time rises
- caches muscle activation outputs in quantized bins

This keeps the UI responsive while sliders and the timeline are changing.

## GLB Model Optimization

When replacing the procedural anatomy with real BodyParts3D or licensed GLB
assets, run the model through the optimization pipeline before committing it:

```bash
npm run optimize:glb:realtime -- ./source/lower-body.glb
npm run optimize:glb:small -- ./source/lower-body.glb
```

By default, optimized files are written to `public/models/`.

- `realtime`: meshopt compression, moderate simplification, WebP textures
- `small`: heavier quantization/simplification for low-bandwidth delivery

For production, prefer the `realtime` output first. Use `small` only when load
time is more important than anatomical detail.

## ONNX Plan

There is no neural model in the repo yet, so ONNX is not active in runtime.
When a trained model exists, use this boundary:

1. Export the model to ONNX.
2. Quantize it to int8 or dynamic quantized weights offline.
3. Serve it from `public/models/*.onnx`.
4. Lazy-load `onnxruntime-web` only when the simulation switches from the
   current analytical fallback to learned inference.

The current analytical `activationAt()` function is intentionally small and
deterministic. It should remain as the fallback for unsupported browsers,
missing model files, and test runs.

## Current Limits

The Three.js renderer uses anatomy-informed procedural meshes. It is not yet a
direct MRI-derived BodyParts3D mesh import. The next asset step is:

1. extract lower-body bone and muscle OBJ/GLB data,
2. convert and name individual parts,
3. run `npm run optimize:glb:realtime`,
4. replace the procedural meshes with loaded optimized GLB nodes.
