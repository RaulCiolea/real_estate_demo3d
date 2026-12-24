// Texts. Romanian lives in index.html and in RO below; English replaces it on request.
const RO = {
  living: 'Living', both: 'Living și bucătărie', bedShort: 'Dormitor', kitchen: 'Bucătărie', bedroom1: 'Dormitor principal', bedroom2: 'Dormitor secundar', bathroom1: 'Baie cu cadă', bathroom2: 'Baie cu duș', hall: 'Hol', balcony1: 'Terasă', balcony2: 'Balconul dormitorului',
  tower: 'Turnul', city: 'Orașul', plan: 'Planul', apartment: 'Apartamentul',
  floor: (f) => `Etajul ${f}`, floorOf: (f, m) => `Etajul ${f}, la ${m} m deasupra străzii`, metres: (m) => `${m} m deasupra străzii`, area: (a, shared) => (shared ? `${a} m², living și bucătărie` : `${a} m²`),
  withKitchen: 'cu bucătăria', withLiving: 'deschisă spre living', welcome: (f) => `Bine ai venit la etajul ${f}`, towerSub: (n) => `17 etaje de ales, acum ${n}`, planSub: '88,45 m² în total', citySub: 'Piața Universității, văzută de sus',
  goOn: (r) => `Continuă: ${r}`, enter: 'Intră în apartament', enterFloor: (f) => `Intră la etajul ${f}`, seeFloor: (f) => `Vezi orașul de la etajul ${f}`,
  day: 'Zi', sunset: 'Apus', night: 'Noapte',
  hintWalk: 'Trage ca să privești în jur. Apasă pe podea ca să mergi acolo.', hintWalkTouch: 'Trage cu degetul ca să privești. Atinge podeaua ca să mergi.', hintTower: 'Trage ca să rotești turnul. Apasă pe un etaj ca să-l alegi.', hintTowerTouch: 'Rotește turnul cu degetul. Atinge un etaj ca să-l alegi.', hintCity: 'Trage ca să rotești, folosește rotița ca să te apropii.', hintCityTouch: 'Rotește cu un deget, apropie cu două.', hintPlan: 'Apasă pe o cameră ca să intri în ea.', hintFilm: 'Trage oricând ca să privești în jur. Turul te așteaptă.',
  load: (p) => `Se pregătește apartamentul, ${p}%`, loadFail: 'Scena 3D nu s-a putut încărca. Verifică legătura la internet și reîncarcă pagina.', loadFile: 'Browserul nu poate citi fișierele 3D direct de pe disc. Deschide varianta într-un singur fișier sau pornește un server local.', noGl: 'Browserul nu poate afișa scena 3D. Pornește accelerarea grafică sau încearcă alt browser.', lost: 'Placa video a întrerupt scena. Reîncarcă pagina.',
  ref: 'Imagine de referință', live: 'Scena 3D', play: 'Pornește turul', resume: 'Continuă turul', pause: 'Pauză', lookA: 'privirea urmează mișcarea mâinii', lookB: 'mâna trage scena, ca pe o hartă',
  title: 'Grand Hotel Bucharest, 3D', full: 'Ecran complet', unfull: 'Ieși din ecran complet', refsLong: 'Imaginile de referință', how: 'Cum te miști', home: 'Înapoi la pagină',
};
const EN = {
  living: 'Living room', both: 'Living room and kitchen', bedShort: 'Bedroom', kitchen: 'Kitchen', bedroom1: 'Master bedroom', bedroom2: 'Second bedroom', bathroom1: 'Bathroom with tub', bathroom2: 'Shower bathroom', hall: 'Hall', balcony1: 'Terrace', balcony2: 'Bedroom balcony',
  tower: 'Tower', city: 'City', plan: 'Plan', apartment: 'Apartment',
  floor: (f) => `Floor ${f}`, floorOf: (f, m) => `Floor ${f}, ${m} m above the street`, metres: (m) => `${m} m above the street`, area: (a, shared) => (shared ? `${a.replace(',', '.')} m², living room and kitchen` : `${a.replace(',', '.')} m²`),
  withKitchen: 'with the kitchen', withLiving: 'open to the living room', welcome: (f) => `Welcome to floor ${f}`, towerSub: (n) => `17 floors to choose from, now ${n}`, planSub: '88.45 m² in total', citySub: 'University Square from above',
  goOn: (r) => `Continue: ${r}`, enter: 'Enter the apartment', enterFloor: (f) => `Enter on floor ${f}`, seeFloor: (f) => `See the city from floor ${f}`,
  day: 'Day', sunset: 'Sunset', night: 'Night',
  hintWalk: 'Drag to look around. Click the floor to walk there.', hintWalkTouch: 'Drag to look around. Tap the floor to walk there.', hintTower: 'Drag to turn the tower. Click a floor to choose it.', hintTowerTouch: 'Turn the tower with a finger. Tap a floor to choose it.', hintCity: 'Drag to turn, use the wheel to come closer.', hintCityTouch: 'Turn with one finger, zoom with two.', hintPlan: 'Press a room to walk into it.', hintFilm: 'Drag at any time to look around. The tour waits for you.',
  load: (p) => `Preparing the apartment, ${p}%`, loadFail: 'The 3D scene could not be loaded. Check the connection and reload the page.', loadFile: 'Browsers cannot read the 3D files straight from disk. Open the single-file version or start a local server.', noGl: 'This browser cannot show the 3D scene. Turn on graphics acceleration or try another browser.', lost: 'The graphics card interrupted the scene. Please reload the page.',
  ref: 'Reference image', live: '3D scene', play: 'Start the tour', resume: 'Resume the tour', pause: 'Pause', lookA: 'the view follows your hand', lookB: 'your hand drags the scene, like a map',
  title: 'Grand Hotel Bucharest, 3D', full: 'Full screen', unfull: 'Leave full screen', refsLong: 'Reference images', how: 'How you move', home: 'Back to the page',
};
// static texts of index.html, by their data-t key
const PAGE = {
  skip: 'Skip to content',
  nRooms: 'Rooms', nLight: 'Light', nFloors: 'Floors', nPlan: 'Plan',
  lead: 'A two-bedroom apartment high in the tower. Walk through the rooms, step out onto the terrace and choose the hour at which you see the city.',
  start: 'Start the tour', free: 'Walk around freely', note: '3D demonstration, not affiliated with the hotel or with the owner of the building.',
  aptHead: 'Two bedrooms, two bathrooms and a terrace almost seven metres wide, facing the square.',
  fUse: 'Usable area', fBal: 'Balconies', fAll: 'Total area', fBed: 'Bedrooms', fBath: 'Bathrooms', fDir: 'Orientation', fDirV: 'South-south-west', fPrice: 'Price', fPriceV: 'on request',
  aptText: 'You can start in any room. The door opens in 3D, exactly there.',
  lightHead: 'The living room at three hours of the day', lightText: 'Light was calculated separately for midday, sunset and night, together with the shadows and the lamps. Choose one and walk in.',
  floorsHead: 'Choose the floor', floorsText: 'The view changes with every step up. Heights are measured in the 3D model.', floorWord: 'Floor',
  vsHead: 'Built after the reference images', vsText: 'Both pictures are taken from the same spot. Drag the line and compare.',
  planHead: 'Plan', planText: 'Take the ceiling off and look inside. Every room can be entered from here.',
  lastHead: 'The terrace door is open.',
  ft1: 'Demonstration project for the presentation of a residential apartment. It is not affiliated with the hotel or with the owner of the building, and nothing here is an offer.',
  ft2: 'The reference images of the interior were made with AI image tools. The 3D scene follows them and the floor plan.',
  ft3: 'Map data: OpenStreetMap contributors, through Overture Maps Foundation. Heights and façades of the neighbouring buildings are approximate.',
  ft4: 'Made by Raul-Cristian Ciolea.', ftCode: 'Source code',
  back: 'Close', tour: 'Guided tour', mTower: 'Tower', mApt: 'Apartment', mPlan: 'Plan', mCity: 'City', day: 'Day', sunset: 'Sunset', night: 'Night', refs: 'Reference', refsLong: 'Reference images', help: 'How it works', full: 'Full screen',
  dTour: 'Tour', dRooms: 'Rooms', dLight: 'Light', dFloor: 'Floor', dMore: 'More', views: 'Views',
  endHead: 'Stay as long as you like.', endFree: 'Walk around freely', endAgain: 'Watch again', endPlan: 'See the plan', endBack: 'Back to the page',
  hHead: 'How you move', hLook: 'Look around', hLookV: 'drag with the mouse or with a finger', hGo: 'Walk', hGoV: 'click the floor, or use W A S D and the arrow keys; on a phone, the round control on the left', hRoom: 'Change rooms', hRoomV: 'press a name in the picture, a room on the small plan or the list of rooms', hLight: 'Change the hour', hLightV: 'choose day, sunset or night', hFloor: 'Change the floor', hFloorV: 'the view behind the windows changes with it', hTour: 'Guided tour', hTourV: 'space pauses it, dragging lets you look around', hDir: 'Direction of view', close: 'Got it', switchDir: 'Switch',
};
const LABEL = {
  aCanvas: '3D scene. Drag to look around.', aLang: 'Schimbă limba în română', aMap: 'Plan of the apartment', aDock: 'Tour controls', aPlay: 'Start or pause the tour', aNext: 'Next stop', aLess: 'One floor down', aMore: 'One floor up', aFloors: 'Choose the floor', aLight: 'Hour of the day', aStick: 'Walk', aWipe: 'Move the line between the reference image and the 3D scene', aClose: 'Close', aTime: 'Position in the tour', aSee: 'Sections', help: 'How it works', full: 'Full screen',
};
let lang = 'ro'; const page = {}, label = {}, subs = new Set();
export const t = (k, ...a) => { const v = (lang === 'en' ? EN : RO)[k]; return typeof v === 'function' ? v(...a) : v ?? k; };
export const language = () => lang;
export const num = (v) => (lang === 'en' ? String(v).replace(',', '.') : String(v));
export const onLanguage = (f) => { subs.add(f); };
export function setLanguage(l) {
  lang = l === 'en' ? 'en' : 'ro'; document.documentElement.lang = lang; document.title = t('title');
  for (const e of document.querySelectorAll('[data-t]')) { const k = e.dataset.t; page[k] ??= e.textContent; e.textContent = lang === 'en' ? PAGE[k] ?? page[k] : page[k]; }
  for (const e of document.querySelectorAll('[data-l]')) { const k = e.dataset.l; label[k] ??= e.getAttribute('aria-label'); e.setAttribute('aria-label', lang === 'en' ? LABEL[k] ?? label[k] : label[k]); }
  for (const e of document.querySelectorAll('[data-num]')) e.textContent = num(e.dataset.num);
  try { localStorage.setItem('lang', lang); } catch { /* private window */ } for (const f of subs) f(lang);
}
