# Interactive 3D Tour / Raul Ciolea

A presentation website built around a 3D tour that runs in the browser: a hotel tower on University Square in Bucharest, the city around it, and a two-bedroom apartment on the eighteenth floor that you can walk through at midday, in the golden hour or at night.

**Live demo:** https://raulciolea.github.io/real_estate_demo3d/

![The tower in the golden hour](assets/readme/exterior.jpg)
![The living room in the golden hour](assets/readme/living.jpg)

**This is an unofficial demo concept.** It is not a hotel website and it is not affiliated with the hotel in the building, its brand or the owner of the building. The sign on the tower carries the name of this project. The apartment is fictional and the same on every floor. There are no prices and no availability in it.

## What changed in this version

**The first scroll runs like every later one.** The page used to prepare the city and the apartment while somebody was already scrolling, so the first way down stuttered and lost sharpness. Now that work gives way to the picture. What was wrong, the repairs and the numbers are under [First scroll](#first-scroll).

**A sharp picture in motion.** Phones drew the moving scene with too few pixels. Now a phone starts with two pixels for every one of the page, goes up to 2.5 and does not fall below 1.75 at the full rate.

**English first.** The site opens in English. The button in the bar switches to Romanian, and the choice is kept.

**The page is a film.** Scrolling winds it: the tower alone on black, the city around it at sunset, the night with the light line of the eighteenth floor, the apartment without its ceiling, then the photos of the rooms and the tower at night once more. It is the live 3D scene and not a video, so nothing extra is downloaded for it. Every place has one title and one sentence.

**A plan that can be read.** The 3D plan carries only small numbers. The names and areas stand beside it, or below it on a phone. A number and its line light up together, and both lead into the room.

**A quieter tour.** Smaller names in the picture, a lighter thumb control, nothing over the plan.

**Speed.** The tour no longer stops to prepare things while you move. The causes, the repairs and the numbers are under [Speed](#speed).

**Photos on the page.** The pictures on the presentation page are photos, not renderings. The list, also of what is missing, is under [Pictures on the page](#pictures-on-the-page).

**Three corrections in the rooms.** The thermostat in the hall shows 23°. The light switches are 1.06 m above the floor like the door handles, 8 to 14 cm clear of the frames, on the side where the door opens. In the shower bathroom the marble tiles go on over the corner of the shower and up to the ceiling, without an empty strip.

**Name.** Interactive 3D Tour / Raul Ciolea replaces the hotel name on the tower, on the page, in the shared picture and in the texts.

**Light.** The 3D model opens in the light that looks best over everything: tower, city, rooms, terraces and plan. Eight views were compared at up to eleven hours. Midday was flat, night only suits the tower, and the old sunset left the front of the tower in shade. So the middle stop became a golden hour with the sun 16 degrees high, and its sky, light maps and exposures were computed again. The opening picture on black has a side lamp that shows the volume of the tower.

**Rooms, corrected against the photos** ([photo, before and now, side by side](docs/photo-check.jpg)):

| Room | Corrected |
|---|---|
| Kitchen | worktop 38 mm thick instead of 22, with a steel rim around the sink; dark steel oven with a framed black door, two chrome-ringed knobs, clock and flat bar handle; walnut fronts without the filler strip, black grip channel; cooker hood under the cabinets; straight 30 cm steel tap; no sockets on the stone; tall cabinet in taupe on every side; kettle, bottle, jars, wooden spoons and board as in the photo |
| Living room | sofa on slim blade legs, with box cushions, a clean back and an arm at the window end; a folded throw instead of a crumpled one; armchair with bent arms, slatted sides and box cushions; curtains gathered finely under the ceiling that fall in uneven folds; larger framed prints; worn rug without the thick border |
| Master bedroom | headboard with shaped wings down to the floor; herringbone wool throw with thick tassels over the corner of the bed; crumpled linen that covers the foot of the bed with rounded corners; pillows in plain cases with a stitched hem at both ends; round night tables, a drum with a thin top on a pedestal; wardrobe moved back into its niche, with taupe upper doors instead of a black slab |
| Second bedroom | bed, desk and chair built again; thirteen frames with the sizes and places measured in the photo, each print drawn in the proportions of its frame; folded herringbone blanket; wardrobe up to the ceiling, without the black gap |
| Bathrooms | marble with soft clouds and stronger veins, joints where the photo has them; vanities, tub and floor drain built again; tub mixer with a curved spout, on the correct side; towel folded over the tub; thin toilet lids; flat folded towels; lit mirrors that show the room |
| Hall and doors | walnut base under the wardrobe, which no longer comes through the wall of the second bathroom; the bedroom door opens fully and no longer cuts into the view; the bathroom doors fill their frames, without a line of light around them |
| Terrace | stone slabs of 90 by 60 cm; low table with a cord base; lounge chair with cushions and a throw; an upright palm in a planter; concrete ceiling up to the edge of the slab, round spots |
| Surfaces | oak floor with visible grain, knots and darker joints; walnut, stone and wool drawn again, all compared with the photos in brightness, colour and contrast |

The page: a black page with one accent colour, one display face drawn for this site, and one interface for laptop, tablet and phone, upright or on its side. The tour has a room list, floors, light, plan, comparison with the photos and a guided film. When you stand still, the picture sharpens to the quality of a still.

## How it was checked

The site was built in a loop: change, run the tests, look at pictures from seven screens, correct, repeat. Everything can be run again:

```
npm install
npm install --no-save playwright && npx playwright install chromium
SHOTS=shots node tests/page.mjs
SHOTS=shots node tests/tour.mjs laptop phone small mini tablet side wide
SHOTS=shots node tests/visit.mjs
SHOTS=shots node tests/photos.mjs
SEED=1 node tests/random.mjs
node tests/sharp.mjs
node tests/pace.mjs
```

| Test | What it measures |
|---|---|
| `tests/page.mjs`, seven screens from 360 to 1920 px, English and Romanian | the page in steps of a third of a screen: no sideways scrolling; one text at a time, not over another, not cut off, not smaller than 14 px; contrast at least 4.5, measured on the live picture behind the words (large titles 3); a press on a control lands on it, with at least 40 px for a finger; pictures loaded, sharp enough and all of them from `assets/photos`; one h1; no console errors |
| `tests/tour.mjs`, the same seven screens | the light starts in the golden hour on floor 18; the way into the apartment and between all nine places never crosses a wall or jumps; the tower stays whole while the city lights up around it; the tour can be closed at any moment and leads back to the tower on black; the name of the room follows the visitor; light, floors, plan, comparison, lists, help, keys, the wheel of the mouse and the whole film; the plan carries nine numbers and nothing else, and lies free beside its list; nothing in the interface overlaps or leaves the screen; no console errors |
| `tests/visit.mjs`, laptop and phone, in real time | only the tower is seen while the page loads; no flight stops to prepare reflections; reflections and the view through the windows belong to the hour, also at night; going in from the top, the middle and the end of the page, through a photo, twice in a row and before everything is loaded, also after closing the tour while it is still being prepared; after leaving, the page and its scene stand where they were |
| `tests/random.mjs`, laptop and phone | hundreds of random presses, taps, drags, walks, hours, floors, openings and closings from any place of the page; after every pause the visitor stands in a room and not in a wall, under the right name, with a picture, and nothing hangs |
| `tests/photos.mjs` | the nine reference photos beside the live scene, from the same camera and in the same light: colour of 30 surfaces (walls, oak, walnut, marble, terrazzo, stone, fabric). On average they are 8 of 255 away from the photo, at most 22. At the same places the previous version was 17 and 90 away |
| `tests/sharp.mjs`, laptop and phone, in real time | the first scroll, right after opening: while the film of the page moves, no picture is late and none loses pixels; nothing holds up scrolling; the first picture waits for the city and the night for the apartment; all programs of the graphics card are asked for ahead; on a phone without any graphics card the picture stays clear; the site opens in English and remembers the other choice |
| `tests/pace.mjs` | the control of sharpness and rate on 17 imagined devices, strong, weak, disturbed and hot, five minutes each |

Pictures from the last run: [laptop](docs/laptop.jpg), [phone](docs/phone.jpg), [rooms against photos](docs/photo-check.jpg).

## Speed

The tour stuttered. A profile of one fixed route (flight from the tower, every room, sunset to night and back, the tower, another floor, the city, the plan, a minute of film; 7,700 pictures) showed why, and each cause is repaired in the code that runs in the browser:

- The light of the rooms was mixed anew from four large maps in every picture while the hour changed. Now three hours are prepared once while the page loads.
- Reflections, city shadows and the view behind the windows were all renewed in the same picture. Now they take turns, one side a picture. A mirror is painted only when its glass is in view.
- Turning the picture of a large room into its reflections took more than 100 million readings in one go, after every change of light or floor. Now it takes a quarter of them, in six steps, one a picture; the rooms look the same (average difference below 0.04 of 255).
- Shaders and drawing states were created in the middle of a walk. Now everything is drawn once while the page loads.
- A change of sharpness allocated all picture memory again. Now it is allocated once and only a part of it is used.
- The picture was resolved several times. Now it is resolved once.
- Indoors a laptop starts with a lighter picture: while the camera moves, the city behind the windows is the picture that the reflections use. At rest the live city is there. A card with room to spare gets the live city in motion too, after a few seconds.
- A device that is still too slow gives up a few pixels, as far as the picture stays clear, and then keeps an even 30 instead of an uneven 45. Only a device that cannot keep 30 draws a softer picture, and there is a limit for that too. A step that brings nothing is taken back, and so is every step when there is room again. Stops that have other causes, like loading, no longer count as a slow graphics card. As soon as the visitor stands still the picture is sharp again.

**Counted**, the same on every device (the previous version and this one on the same route, 1440 x 900 at twice the pixels for the laptop, 390 x 844 at three times for the phone; script times on the processor of the test machine):

| | Laptop, before | now, as it starts | now, all of it | Phone, before | now |
|---|---|---|---|---|---|
| Draw calls a picture, average / p95 | 202 / 530 | 118 / 289 | 164 / 310 | 96 / 239 | 78 / 175 |
| Triangles a picture, average / p95 | 1,068k / 2,061k | 530k / 1,239k | 901k / 1,659k | 326k / 672k | 264k / 650k |
| Shaders linked while moving | 4 | 0 | 0 | 2 | 0 |
| Drawing states first used while moving (each can stop a picture) | 75 | 0 | 0 | 50 | 0 |
| Picture memory allocated while moving, MB | 422 | 0 | 0 | 19 | 0 |
| Script time a picture, average / p95 / p99, ms | 2.9 / 8.2 / 13.3 | 2.2 / 4.0 / 5.5 | 2.6 / 4.6 / 6.5 | 1.3 / 3.0 / 7.8 | 1.5 / 3.0 / 4.3 |
| Longest script time of one picture, ms | 194.9 | 24.3 | 27.3 | 17.5 | 31.9 |
| Graphics memory at the end of the route, MB (from sizes and formats) | 2,044 | 1,698 | 1,698 | 591 | 548 |
| Draw calls p95: hall to bathroom | 836 | 379 | 508 | 254 | 247 |
| Draw calls p95: sunset to night | 1,437 | 489 | 489 | 1,131 | 370 |
| Draw calls p95: another floor | 654 | 327 | 327 | 618 | 268 |

**Timed in software.** The test machine has no graphics card, so the processor drew these pictures (SwiftShader, two cores for each run, small pictures). Only the ratio between the two versions means something here, not the frames per second:

| Flight in, hall, bathroom, sunset to night, tower | | FPS | p95, ms | longest, ms |
|---|---|---|---|---|
| Laptop quality, 480 x 300 | before | 1.4 | 5474 | 6280 |
| Laptop quality, 480 x 300 | now, as it starts | 5.5 | 420 | 624 |
| Laptop quality, 480 x 300 | now, all of it | 4.1 | 436 | 846 |
| Phone quality, 195 x 422 | before | 3.3 | 1082 | 4166 |
| Phone quality, 195 x 422 | now | 8.0 | 265 | 728 |

### First scroll

The whole apartment used to be unpacked, handed to the graphics card and drawn once for practice while the page was already being scrolled. And the control of sharpness took those stops for a slow graphics card and drew with fewer pixels. Now:

- The page opens with the tower alone. Its film can be wound as soon as the city stands; the apartment follows while the page is in use. Whoever is faster waits at the night picture.
- Pictures and the model are unpacked beside the page, in a worker, and handed over in strips of at most a million pixels, a little with each picture on screen.
- Every program of the graphics card is asked for ahead and used only when the driver has it ready.
- Each step is measured, script and graphics card together. One that would be felt waits for a pause between two moves.
- Whoever presses "Start the tour" meanwhile goes first. Then nothing waits for the moving picture any more, and a slow graphics card spends most of its time on the preparation.
- Scrolling itself no longer waits for the script: on the page nothing listens to the wheel or the finger in a way that could hold it up.

The same visit in both versions: scroll at once after opening, there and back, for nine seconds. The drawing itself is left out, because the test machine has no graphics card, so the numbers show only what the page adds to it. Before, the city stayed dark until the apartment had been prepared too. Now the apartment takes longer while somebody keeps scrolling, because its preparation gives way. Each number is the middle one of three visits:

| | | the city is there after | the apartment after | pictures more than one beat late while the film moves | longest wait for a picture |
|---|---|---|---|---|---|
| Laptop, 1440 x 900, 100 Mbit/s | before | 4.4 s | 4.4 s | 11 | 433 ms |
| | now | 2.5 s | 7.7 s | 0 | 17 ms |
| Phone, 402 x 700, 50 Mbit/s | before | 4.4 s | 4.4 s | 6 | 150 ms |
| | now | 2.0 s | 6.8 s | 0 | 17 ms |

The new way of loading does not change the picture: twelve views of the page and the rooms, laptop and phone, are the same with the old and the new loading, in every pixel.

The clearer picture on phones needs more graphics memory: 518 MB instead of 455 at 402 x 700, from sizes and formats. The graphics memory in the first table under [Speed](#speed) was counted before that change.

### Not measured, not done

**Not measured.** Frames per second on a real laptop or phone. To see them, open the site with `?fps` at the end of the address (`index.html?fps`; it works in the one-file version too). A panel shows FPS, average, p95 and longest time of a picture, draw calls, triangles, resolution and the name of the graphics card; a click starts it anew. The control that keeps 60, or else an even 30, was tried on imagined devices (strong, weak and busy laptops and phones) and in software, not on real graphics cards.

**Not done.** KTX2 textures: they would save about 355 MB of graphics memory on a laptop (calculated), but the download would grow two to three times.

## Pictures on the page

All pictures on the presentation page are photos from `assets/photos`. The 3D scene appears only as itself, running:

| Place | What stands there |
|---|---|
| Opening, sunset, night, apartment from above, end of the page | the live 3D scene. A browser without 3D shows the photo `living_1` |
| Rooms | `living_1`, `kitchen_1`, `bedroom1_1`, `bathroom1_1`, `bedroom2_1`, `bathroom2_1`, `hall_1`, `balcony1_1`; the balcony of the bedroom has no photo, so it is left to the tour |
| Shared picture | cut of `living_1` |

**Photos that are missing:** the building from outside and the balcony of the bedroom.

The ten files in `assets/photos` were made with AI tools, as the footer of the page says. To show camera photographs of a real flat, put them there under the same names (WebP, 1400 x 1050).

## Final renderings on the Colab G4

**Status: not yet run on a G4.** The session that built this version had no access to Colab. The package was tried on an ordinary processor at small sizes.

The site is complete without this step. It adds path-traced panoramas: when a visitor stands still, the room turns into its rendering, and back into the live scene with the first step.

The same Blender scene in Cycles, as a small preview rendered on an ordinary processor:

![Five rooms in Cycles, preview quality](docs/cycles-preview.jpg)

1. Open [Colab](https://colab.research.google.com), File > Upload notebook, and choose `colab-g4/Interactive_3D_Tour_Cycles_G4.ipynb`.
2. Runtime > Change runtime type > G4 GPU > Save.
3. Run the cells from top to bottom. Cell 2 asks for `colab-g4/colab-kit.zip`: the Blender scene, the scripts and the cameras.
4. Cell 4 renders a test picture and prints how long the rest takes. Look at it before you go on.
5. Cell 5 renders the panoramas (cell 6 is optional), cell 7 downloads `cycles-renders.zip`, cell 8 releases the G4.
6. Unzip `cycles-renders.zip` over this folder. The site finds the pictures by itself.

Settings: Cycles on OptiX, 512 samples for the panoramas (8192 x 4096) and 768 for single pictures, adaptive, OpenImageDenoise with albedo and normal, AgX, the same exposure as the tour. All details are in [colab-g4/README.md](colab-g4/README.md).

## What is measured and what is assumed

- **Tower.** Modelled in code from its map outline and from public photographs. Heights and details are estimates. From outside every floor keeps the building's own facade; the terrace of the apartment is there only for whoever is inside. `TERRACE_OUTSIDE` in `src/options.js` switches to the other version.
- **City.** Streets, parks and buildings come from open map data (Overture Maps, based on OpenStreetMap). Where the data has no height, it is estimated. Facades are generated, so single buildings are not portraits.
- **Apartment.** Rooms and areas follow the floor plan. Furniture, colours and materials follow the reference images in `assets/photos`. These were made with AI image tools and do not agree with each other everywhere. Where they disagree, the plan decides the walls and doors, and the closest image of each room decides the furniture.

## Links to a place

`#etaj=18&ora=58&camera=living` opens floor, hour and room. Rooms: `living, kitchen, bedroom1, bedroom2, bathroom1, bathroom2, hall, balcony1, balcony2`. Also `#turn`, `#oras`, `#plan` and `#tur` (guided film). `ora` runs from 0 (midday) through 58 (golden hour) to 100 (night).

## Put it online

The site is static and all paths are relative, so it runs from any web server. To look at it on your own computer, use a small one, because browsers do not load 3D files straight from disk:

```
npx serve .
```

To replace the version on GitHub, unzip this folder next to a fresh copy of the repository and let git swap all files, also the ones that are no longer needed:

```
git clone https://github.com/raulciolea/real_estate_demo3d.git
cd real_estate_demo3d
git rm -r -q .
cp -r ../real_estate_demo3d-main/. .
git add -A
git commit -m "Interactive 3D Tour / Raul Ciolea"
git push
```

Uploading in the browser works too. GitHub takes 100 files at a time there and keeps old files, so upload folder by folder. No file is larger than 25 MB, the limit for the browser.

## Change it

```
npm install
npm run build                  # src/ -> app.js, and a new version mark for the files in index.html
npm run dev                    # the same, with a local server that rebuilds on every change
node tools/standalone.mjs      # the whole site as one HTML file that opens with a double click
```

| Where | What |
|---|---|
| `index.html`, `style.css` | the page |
| `src/i18n.js` | every text, English and Romanian; English stands in `index.html` too |
| `src/data.js` | rooms, areas, viewpoints, cameras of the reference images |
| `src/env.js` | the light of every hour: sun, sky, lamps, exposure |
| `src/story.js`, `site.js` | the page: what the scene shows at every place of it, the photos, the buttons |
| `src/film.js` | the path and the captions of the guided film |
| `src/tour.js`, `walk.js`, `ui.js` | controls and interface |
| `src/engine.js`, `apartment.js`, `post.js`, `pano.js` | how the picture is drawn, and the order in which it is prepared |
| `src/pictures.js` | unpacks the pictures beside the page and hands them to the graphics card in strips |
| `src/pace.js` | how sharp and how often the scene is drawn |
| `src/city.js`, `tower.js`, `theatre.js`, `traffic.js`, `cars.js` | the city, the tower and the traffic |
| `tools/` | the scripts that produced everything in `assets/` |

How it is made: Blender, driven by Python (`tools/apartment`), models the apartment. A small path tracer (`tools/apartment/bake.cpp`, Embree and Open Image Denoise) computes the light of sky, midday sun, golden-hour sun and lamps, and the browser blends them. Surfaces and skies are computed too (`tools/textures`, `tools/city`). The scripts need Blender's Python module, Embree and Open Image Denoise; `RE_WORK`, `EMBREE`, `OIDN` and `PY` name their folders (see the top of `tools/apartment/all.sh`).

Code, modelling scripts and the light baker were written with AI coding tools (ChatGPT for the first version, Claude for this one), from a brief, a floor plan and room references I provided.

## Next steps for a sales project

- Model the unit types of the project: today every floor shows the same apartment.
- Add prices and availability from the developer's own list.

## Credits

Three.js (MIT). Display face RC Display, drawn from Marcellus, and Hanken Grotesk (SIL Open Font License). Map data © OpenStreetMap contributors and Overture Maps Foundation (ODbL).

Built by Raul-Cristian Ciolea, first-year Dual Degree in Business Administration and Data & Business Analytics, IE University, Madrid.
