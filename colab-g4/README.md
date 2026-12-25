# Final renderings with Cycles on the Colab G4

**Status: not yet run on a G4.** The session that built the site had no access to Colab, so no file in this project comes from a G4. The notebook, the scene and the scripts were tried on an ordinary processor at small sizes.

What this gives you: a path-traced panorama for every room at midday, at sunset and at night (27 pictures, 8192 x 4096). In the tour, a room turns into its rendering as soon as the visitor stands still, and back into the live 3D scene with the first step. The view behind the windows stays live, on every floor.

The site is complete without this step. The renderings add cleaner glass, softer shadows and finer fabric for a visitor who stands still. They do not change the frames per second: those depend on the visitor's own device.

## Files

| File | What it is |
|---|---|
| `Interactive_3D_Tour_Cycles_G4.ipynb` | the notebook: 8 cells, run from top to bottom |
| `colab-kit.zip` | `scene.blend` (three scenes: Midday, Sunset, Night; textures inside), `render.py`, `look.py`, `views.json`, `backdrop/` |

## What goes in, what comes out, where it goes

| | |
|---|---|
| Input | the two files above, nothing else; no account keys, no data from a visitor |
| Proof of the card | cell 1 runs `nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv,noheader`; keep its output, it names the G4 |
| Commands | cell 4 `python render.py test`, cell 5 `python render.py panoramas --samples 512`, cell 6 (optional) `python render.py stills --samples 768` |
| Expected from cell 5 | 27 files `assets/pano/<room>_<hour>.webp` (8192 x 4096, laptop), 27 files `assets/pano/<room>_<hour>_m.webp` (4096 x 2048, phone) and `assets/pano/manifest.json`; rooms are living, kitchen, bedroom1, bedroom2, bathroom1, bathroom2, hall, balcony1, balcony2; hours are 0 (midday), 58 (sunset), 100 (night) |
| Expected from cell 7 | `cycles-renders.zip` with this `assets` folder |
| Where it goes | over the site folder; `src/pano.js` reads `assets/pano/manifest.json` and shows a panorama when the visitor stands still in that room at that hour |

The light maps of the rooms are not part of this notebook, because they are finished: `tools/apartment/bake.cpp` path-traces them on an ordinary processor in about eight minutes, and the results are in `assets/light`.

## Step by step

1. Open https://colab.research.google.com, then File > Upload notebook, and choose `Interactive_3D_Tour_Cycles_G4.ipynb`.
2. Runtime > Change runtime type > G4 GPU > Save.
3. Run cell 1. It must print the name of the card (NVIDIA RTX PRO 6000) and about 96 GB.
4. Run cell 2 and choose `colab-kit.zip` when it asks for a file.
5. Run cell 3. It installs Blender 5.3 as a Python module. Nothing changes on your own computer.
6. Run cell 4. It renders one test picture and prints how long the rest will take on this card. Look at the picture before you go on.
7. Run cell 5 (panoramas), then, only if you want single large pictures for yourself, cell 6: the page shows photos and does not need them. If the connection breaks, run cells 1 to 3 and then the same cell again: finished pictures are skipped as long as it is the same machine.
8. Run cell 7. It downloads `cycles-renders.zip`. Tick `TO_DRIVE` if you prefer Google Drive.
9. Run cell 8. It disconnects the G4, so that it stops using compute units.
10. Unzip `cycles-renders.zip` over the site folder. Its `assets` folder merges with the existing one: `assets/pano` is new. The tour finds the panoramas by their names (`src/pano.js`), nothing has to be changed in the code.
11. Look at the site with `npx serve .`, stand still in the living room and wait a second.

With the Colab MCP server you can ask your agent to do steps 1 to 9 with these two files. Tell it to stop after cell 4 and show you the test picture.

## Settings

| | Panoramas | Single pictures, optional |
|---|---|---|
| Size | 8192 x 4096, and 4096 x 2048 for phones | twice the size on the page (up to 3840 x 2000) |
| Samples | 512, adaptive, stops at noise 0.01 | 768, adaptive, stops at noise 0.006 |
| Denoiser | OpenImageDenoise, high quality, with albedo and normal, accurate prefilter | the same |
| Light paths | 16 bounces: 10 diffuse, 6 glossy, 8 transmission, 24 transparent; indirect light clamped at 8; caustics off | the same |
| Card | OptiX, or CUDA if OptiX is missing | the same |
| Written as | linear half-float EXR, then graded by `look.py` | the same |
| Colour | the tour's own curve (AgX with a little more contrast), same exposure and white balance per room, so rendering and live scene match | the same |
| Files | WebP, quality 90, transparent where the windows are | WebP 86 for the page, JPEG 95 at full size in `out/large` |

Inside Blender the three scenes are set to the AgX view transform, so `scene.blend` also looks right when you open it and press F12. It needs Blender 5.3 or newer.

`render.py` can also be used by hand:

```
python render.py test
python render.py panoramas --only living kitchen --hours sunset
python render.py stills --only home --samples 1536
python render.py panoramas --exr          # keeps the linear EXR files for grading elsewhere
```

## Good to know

- Colab counts compute units while the machine is connected. Users have measured about 10 units an hour for the G4; Google does not publish the rate. The test cell tells you the time, so you know the cost before you start.
- The tower and the city are not part of the Cycles scene. They stay live, because the view changes with the floor.
- If you change the furniture, run `tools/apartment/all.sh`, then `KIT=tools/cycles node tools/stills.mjs home room- light- night vs- plan`, then `tools/cycles/build_scene.py`. That makes a new kit.
