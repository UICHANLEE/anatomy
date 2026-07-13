# Anatomy Viewer

3D anatomy viewer focused on simple exploration of human muscles, ligaments,
and bones.

The app lets a user:

- rotate the anatomy model,
- toggle muscle, ligament, and bone layers,
- click a body part,
- read the Korean name, Latin/English name, region, and a short description.

## Commands

```bash
npm install
npm run dev
npm run build
npm run test
```

## Scope

This is an educational anatomy viewer, not a medical diagnostic tool. The
current model is an interactive Three.js anatomy diagram built from labeled
meshes. It is intentionally simple and stable, so the viewer focuses on names
and explanations rather than simulation, ONNX inference, or load analysis.
