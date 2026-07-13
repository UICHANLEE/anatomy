# Anatomy Viewer

3D anatomy viewer using real BodyParts3D polygon OBJ assets for muscles,
ligaments/tendons, and bones.

The app lets a user:

- rotate the real OBJ anatomy model,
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

This is an educational anatomy viewer, not a medical diagnostic tool. The app
loads selected BodyParts3D OBJ meshes from `public/models/bodyparts3d/` with
Three.js `OBJLoader`.

BodyParts3D polygon data is provided by DBCLS and is licensed under Creative
Commons Attribution-Share Alike 2.1 Japan.
