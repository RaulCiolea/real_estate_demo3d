# Grand Hotel Bucharest, 3D

A presentation website built around a 3D tour that runs in the browser: the tower on University Square in Bucharest, the city around it, and a two-bedroom apartment you can walk through at midday, at sunset or at night. It is a pitch demo for real-estate developers.

**Live demo:** https://raulciolea.github.io/real_estate_demo3d/

![The tower at sunset](assets/readme/exterior.jpg)
![The living room at sunset](assets/readme/living.jpg)

**This is a concept project.** It is not affiliated with the hotel or with the owner of the building. The apartment is fictional and is the same on every floor. There are no prices and no availability in it.

## What you can do

- Play the guided tour: the tower, the fly-in, living room, kitchen, master bedroom, balcony, the city from the air. Stop it anywhere, walk around, then carry on from where you left it.
- Walk freely through seven rooms and two balconies with mouse and keyboard, or with a finger and a joystick on a phone.
- Look around the natural way: drag right to look right. The help window has a switch for people who prefer the opposite.
- Choose any of the 17 floors above the podium (4 to 20) and see the city from that height.
- Move the light from midday to night. Sky, streets, windows and lamps change together.
- Open the apartment as a model without a ceiling, or see the tower and the city from above.
- Compare every room with its reference image, with a slider.
- Share a link to an exact place: `#etaj=18&ora=58&camera=living`. Rooms: `living, kitchen, bedroom1, bedroom2, bathroom1, bathroom2, hall, balcony1, balcony2`. Also `#turn`, `#oras`, `#plan` and `#tur` (guided tour). `ora` runs from 0 (midday) through 58 (sunset) to 100 (night).

The page is in Romanian, with an English switch. Phones get their own layout, controls and lighter pictures.

## What is measured and what is assumed

- **Tower.** Modelled in code from its map outline and from public photographs: three pylons, concave facades, white corner balconies, glazed band, crown and sign. Heights and details are estimates. From outside every floor keeps the building's own facade, because the tower has no terrace like the one in the apartment images: that terrace is there only for whoever is inside. `TERRACE_OUTSIDE` in `src/options.js` switches to the other version, in which the chosen floor opens and its terrace is visible from outside.
- **City.** Streets, parks and buildings come from open map data (Overture Maps, based on OpenStreetMap, licence ODbL). Where the data has no height, it is estimated. Facades are generated, so single buildings are not portraits.
- **Apartment.** Rooms and areas follow the floor plan. Furniture, colours and materials follow the ten reference images in `assets/photos`, which were made with AI image tools and do not agree with each other everywhere. Where they disagree, the plan decides the walls and doors, and the closest image of each room decides the furniture.

## How it works

- **Apartment model.** Blender, driven by Python scripts (`tools/apartment`). Bedding, throws and pillows are cloth simulations.
- **Interior light.** Computed beforehand by a small path tracer (`tools/apartment/bake.cpp`, Embree and Open Image Denoise). It stores four light maps: sky, midday sun, sunset sun and lamps. The browser blends them, so every hour in between is plausible too.
- **Reflections.** One reflection probe per room, corrected for the shape of the room, and planar mirrors in the bathrooms.
- **City.** About 1.3 MB of outlines, streets and trees. The browser builds the geometry from them when the page loads (`src/citygen.js`).
- **Surfaces and skies.** Wood, marble, terrazzo, fabrics (`tools/textures/tex.c`) and the three skies (`tools/city/sky.cpp`) are computed, not photographed.
- **Pictures of the page.** Taken from the tour itself (`tools/stills.mjs`).
- **Runtime.** Three.js, one page for every screen, resolution adapts to the speed of the device. On devices without WebGL 2 the page still works, without the tour.

Code, modelling scripts and the light baker were written with AI coding tools (ChatGPT for the first version, Claude for this one), from a brief, a floor plan and room references I provided.

## Put it online

The site is static. Copy the content of this folder to the repository that GitHub Pages serves, or to any web server. All paths are relative.

To look at it on your own computer you need a small web server, because browsers do not load 3D files straight from disk:

```
npx serve .
```

## Change it

```
npm install
npm run build                  # src/ -> app.js
npm run dev                    # the same, with a local server that rebuilds on every change
node tools/stills.mjs          # takes the pictures of the page again (needs Playwright)
node tools/standalone.mjs      # the whole site as one HTML file that opens with a double click
```

| Where | What |
|---|---|
| `index.html`, `style.css` | the page |
| `src/i18n.js` | every text, Romanian and English |
| `src/data.js` | rooms, areas, cameras of the reference images |
| `src/options.js` | one switch: whether the terrace is visible from outside |
| `src/film.js` | the path and the captions of the guided tour |
| `src/tour.js`, `walk.js`, `ui.js` | controls and interface |
| `src/engine.js`, `apartment.js`, `city.js`, `tower.js`, `theatre.js` | what is drawn |
| `src/traffic.js`, `cars.js` | the traffic: lanes, junctions and traffic lights, and the models of cars, vans and buses |
| `tools/` | the scripts that produced everything in `assets/` |

The scripts in `tools/apartment`, `tools/city` and `tools/textures` need Blender's Python module, Embree and Open Image Denoise. Environment variables name the folders they use: `RE_WORK` for the working files, `EMBREE` and `OIDN` for the two libraries, `PY` for the Python that has Blender's module (see the top of `tools/apartment/all.sh`).

## Next steps for a sales project

- Model the unit types of the project: today every floor shows the same apartment.
- Add prices and availability from the developer's own list.

## Credits

Three.js (MIT). Bodoni Moda and Hanken Grotesk (SIL Open Font License). Map data © OpenStreetMap contributors and Overture Maps Foundation (ODbL).

Built by Raul-Cristian Ciolea, first-year Dual Degree in Business Administration and Data & Business Analytics, IE University, Madrid.
