// Texts. English lives in index.html and in EN below; Romanian replaces it on request.
const RO = {
  living: 'Living', both: 'Living și bucătărie', bedShort: 'Dormitor', kitchen: 'Bucătărie', bedroom1: 'Dormitor principal', bedroom2: 'Dormitor secundar', bathroom1: 'Baie cu cadă', bathroom2: 'Baie cu duș', hall: 'Hol', balcony1: 'Terasă', balcony2: 'Balcon',
  tower: 'Turnul', city: 'Orașul', plan: 'Planul', apartment: 'Apartamentul',
  floor: (f) => `Etajul ${f}`, floorOf: (f, m) => `Etajul ${f}, la ${m} m deasupra străzii`, metres: (m) => `${m} m deasupra străzii`, area: (a, shared) => (shared ? `${a} m², living și bucătărie` : `${a} m²`),
  withKitchen: 'cu bucătăria', withLiving: 'deschisă spre living', welcome: 'Bine ai venit', towerSub: (n) => `17 etaje de ales, acum ${n}`, planSub: '88,45 m². Alege o cameră.', citySub: 'Piața Universității, văzută de sus',
  goOn: (r) => `Continuă: ${r}`, tour: 'Tur ghidat',
  day: 'Zi', sunset: 'Apus', night: 'Noapte',
  hintWalk: 'Trage ca să privești în jur. Apasă pe podea ca să mergi acolo.', hintWalkTouch: 'Trage cu degetul ca să privești. Atinge podeaua ca să mergi.', hintTower: 'Trage ca să rotești turnul. Apasă pe un etaj ca să-l alegi.', hintTowerTouch: 'Rotește turnul cu degetul. Atinge un etaj ca să-l alegi.', hintCity: 'Trage ca să rotești, folosește rotița ca să te apropii.', hintCityTouch: 'Rotește cu un deget, apropie cu două.', hintFilm: 'Trage oricând ca să privești în jur. Turul te așteaptă.',
  scene: (p) => `Se pregătește scena 3D, ${p}%`, load: (p) => `Se pregătește apartamentul, ${p}%`, scroll: 'Derulează', loadFail: 'Scena 3D nu s-a putut încărca. Verifică legătura la internet și reîncarcă pagina.', loadFile: 'Browserul nu poate citi fișierele 3D direct de pe disc. Deschide varianta într-un singur fișier sau pornește un server local.', noGl: 'Browserul nu poate afișa scena 3D. Pornește accelerarea grafică sau încearcă alt browser.', lost: 'Placa video a întrerupt scena. Reîncarcă pagina.',
  ref: 'Imagine de referință', live: 'Scena 3D', play: 'Pornește turul', resume: 'Continuă turul', pause: 'Pauză', lookA: 'privirea urmează mișcarea mâinii', lookB: 'mâna trage scena, ca pe o hartă',
  title: 'Interactive 3D Tour, Raul Ciolea', full: 'Ecran complet', unfull: 'Ieși din ecran complet', refsLong: 'Imaginile de referință', how: 'Cum te miști', home: 'Înapoi la pagină',
};
const EN = {
  living: 'Living room', both: 'Living room and kitchen', bedShort: 'Bedroom', kitchen: 'Kitchen', bedroom1: 'Master bedroom', bedroom2: 'Second bedroom', bathroom1: 'Bathroom', bathroom2: 'Shower room', hall: 'Hall', balcony1: 'Terrace', balcony2: 'Balcony',
  tower: 'Tower', city: 'City', plan: 'Plan', apartment: 'Apartment',
  floor: (f) => `Floor ${f}`, floorOf: (f, m) => `Floor ${f}, ${m} m above the street`, metres: (m) => `${m} m above the street`, area: (a, shared) => (shared ? `${a.replace(',', '.')} m², living room and kitchen` : `${a.replace(',', '.')} m²`),
  withKitchen: 'with the kitchen', withLiving: 'open to the living room', welcome: 'Welcome', towerSub: (n) => `17 floors to choose from, now on ${n}`, planSub: '88.45 m². Choose a room.', citySub: 'University Square from above',
  goOn: (r) => `Continue: ${r}`, tour: 'Guided tour',
  day: 'Day', sunset: 'Sunset', night: 'Night',
  hintWalk: 'Drag to look around. Click the floor to walk there.', hintWalkTouch: 'Drag to look around. Tap the floor to walk there.', hintTower: 'Drag to turn the tower. Click a floor to choose it.', hintTowerTouch: 'Turn the tower with a finger. Tap a floor to choose it.', hintCity: 'Drag to turn, use the wheel to come closer.', hintCityTouch: 'Turn with one finger, zoom with two.', hintFilm: 'Drag at any time to look around. The tour waits for you.',
  scene: (p) => `Preparing the 3D scene, ${p}%`, load: (p) => `Preparing the apartment, ${p}%`, scroll: 'Scroll down', loadFail: 'The 3D scene could not be loaded. Check the connection and reload the page.', loadFile: 'Browsers cannot read the 3D files straight from disk. Open the single-file version or start a local server.', noGl: 'This browser cannot show the 3D scene. Turn on graphics acceleration or try another browser.', lost: 'The graphics card interrupted the scene. Please reload the page.',
  ref: 'Reference image', live: '3D scene', play: 'Start the tour', resume: 'Resume the tour', pause: 'Pause', lookA: 'the view follows your hand', lookB: 'your hand drags the scene, like a map',
  title: 'Interactive 3D Tour, Raul Ciolea', full: 'Full screen', unfull: 'Exit full screen', refsLong: 'Reference images', how: 'How to move around', home: 'Back to the page',
};
// the static texts of index.html in Romanian, by their data-t key, and the labels by their data-l key
const PAGE = {
  skip: 'Sari la conținut', enter: 'Intră',
  h1: 'București, de la etajul 18', lead: 'Un apartament de 88 m² prin care te plimbi în 3D.',
  start: 'Pornește turul', free: 'Plimbă-te singur', note: 'Demo-concept neoficial, fără legătură cu hotelul din clădire.',
  s1h: 'La apus', s1: 'Piața Universității și orașul din jur, ridicate în 3D după harta reală.',
  s2h: 'Noaptea', s2: 'Alegi ora, iar lumina se schimbă în tot orașul și în fiecare cameră.', lineText: 'Etajul 18', lineOver: 'deasupra străzii',
  s3: 'Două dormitoare, două băi și o terasă de aproape șapte metri, spre piață.', s3b: '72,31 m² utili și 16,14 m² de balcoane',
  roomsHead: 'Alege o cameră', roomsText: 'Apasă pe ea și ești înăuntru.', lastHead: 'Intră și privește în jur',
  ft1: 'Demo-concept neoficial, făcut ca exemplu de prezentare imobiliară. Turnul este modelat după o clădire reală din Piața Universității, dar proiectul nu are legătură cu hotelul care funcționează în ea, cu marca lui sau cu proprietarul clădirii. Apartamentul este fictiv, iar nimic de aici nu este o ofertă.',
  ft2: 'Imaginile interiorului au fost făcute cu instrumente AI, iar turul 3D le urmează. Date de hartă: contribuitorii OpenStreetMap, prin Overture Maps Foundation; clădirile vecine sunt aproximative.',
  ft4: 'Realizat de Raul-Cristian Ciolea.', ftCode: 'Codul sursă', floorWord: 'Etajul',
  back: 'Închide', tour: 'Tur ghidat', mTower: 'Turnul', mApt: 'Apartamentul', mPlan: 'Planul', mCity: 'Orașul', day: 'Zi', sunset: 'Apus', night: 'Noapte', refs: 'Referință',
  dTour: 'Tur', dRooms: 'Camere', dLight: 'Lumină', dPlan: 'Plan 3D', outside: 'Afară', inside: 'Înăuntru', dMore: 'Meniu',
  endHead: 'Rămâi cât vrei', endFree: 'Plimbă-te singur', endAgain: 'Vezi din nou', endPlan: 'Vezi planul', endBack: 'Înapoi la pagină',
  hHead: 'Cum te miști', hLook: 'Privești în jur', hLookV: 'tragi cu mouse-ul', hLookT: 'tragi cu degetul', hGo: 'Mergi', hGoV: 'apeși pe podea sau folosești W A S D și săgețile', hGoT: 'atingi podeaua sau ții degetul pe cercul din stânga jos', hRoom: 'Schimbi camera', hRoomV: 'apeși un nume din imagine sau o cameră pe planul mic', hRoomT: 'atingi un nume din imagine sau alegi din lista camerelor', hTour: 'Turul ghidat', hTourV: 'bara de spațiu îl oprește, iar dacă tragi poți privi în jur', hTourT: 'te așteaptă cât timp tragi ca să privești în jur', hDir: 'Direcția privirii', close: 'Am înțeles', switchDir: 'Schimbă',
};
const LABEL = {
  aCanvas: 'Scena 3D. Trage ca să privești în jur.', aLang: 'Switch to English', aMap: 'Planul apartamentului', aDock: 'Comenzile turului', aPlay: 'Pornește sau oprește turul', aNext: 'Oprirea următoare', aLess: 'Un etaj mai jos', aMore: 'Un etaj mai sus', aLight: 'Ora din zi', aStick: 'Mergi', aWipe: 'Mută linia dintre imaginea de referință și scena 3D', aTime: 'Poziția în tur', aShots: 'Imagini de referință', help: 'Cum te miști', full: 'Ecran complet',
};
let lang = 'en'; const page = {}, label = {}, subs = new Set();
export const t = (k, ...a) => { const v = (lang === 'ro' ? RO : EN)[k]; return typeof v === 'function' ? v(...a) : v ?? k; };
export const language = () => lang;
export const num = (v) => (lang === 'ro' ? String(v) : String(v).replace(',', '.'));
export const onLanguage = (f) => { subs.add(f); };
export function setLanguage(l) {
  lang = l === 'ro' ? 'ro' : 'en'; document.documentElement.lang = lang; document.title = t('title');
  for (const e of document.querySelectorAll('[data-t]')) { const k = e.dataset.t; page[k] ??= e.textContent; e.textContent = lang === 'ro' ? PAGE[k] ?? page[k] : page[k]; }
  for (const e of document.querySelectorAll('[data-l]')) { const k = e.dataset.l; label[k] ??= e.getAttribute('aria-label'); e.setAttribute('aria-label', lang === 'ro' ? LABEL[k] ?? label[k] : label[k]); }
  for (const e of document.querySelectorAll('[data-num]')) e.textContent = num(e.dataset.num);
  for (const f of subs) f(lang);
}
// The site opens in English; only a visitor who has pressed the button for Romanian finds it in Romanian the next time
export const chosen = () => { try { return localStorage.getItem('language') === 'ro' ? 'ro' : 'en'; } catch { return 'en'; /* private window */ } };
export const switchLanguage = () => { setLanguage(lang === 'ro' ? 'en' : 'ro'); try { localStorage.setItem('language', lang); } catch { /* private window */ } };
