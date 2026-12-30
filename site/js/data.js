// Structure and numbers of the site. All words live in js/text/<language>.js; use() puts the chosen language in.
export const ORDER = ['cat', 'dog', 'horse', 'cow', 'human'], LANGS = { de: 'Deutsch', en: 'English', uk: 'Українська' };
export let T = null, FACTS = {};
export const SP = { cat: { lat: 'Felis catus' }, dog: { lat: 'Canis familiaris' }, horse: { lat: 'Equus caballus' }, cow: { lat: 'Bos taurus' }, human: { lat: 'Homo sapiens' } };
export function use(text, facts) { T = text; FACTS = facts; for (const s of ORDER) SP[s].n = T.sp[s].n; for (const t of TOPICS) { const x = T.topics[t.id]; t.n = x.n; t.tx = x.tx; t.note = x.note; t.rows = t.nums.map((r, i) => [x.rows[i], ...r]); t.lab = t.at?.map((k, i) => [k, x.lab[i]]); } }
export const num = (v) => v.toLocaleString(T.loc), amount = (v, u) => u === 'g' && v >= 1000 ? `${num(v / 1000)} ${T.units.kg}` : num(v) + (u === 'deg' ? '°' : u ? ' ' + T.units[u] : '');

// ---------------- parts of the body: Latin name, topic to compare, other Latin names ----------------
const P = {
  eye: ['Oculus', 'skull'], ear: ['Auris', ''], nose: ['Nasus', ''], whiskers: ['Vibrissae', ''], mane: ['Juba', ''],
  tail: ['Cauda', 'spine'], forepaw: ['Manus', 'arm'], hindpaw: ['Pes', 'leg'], body: ['Pili', '', {human: 'Cutis'}], head: ['Caput', 'skull'],
  neck: ['Collum', 'spine'], foreleg: ['Membrum thoracicum', 'arm'], hindleg: ['Membrum pelvinum', 'leg'], hand: ['Manus', 'arm'], arm: ['Brachium', 'arm'],
  leg: ['Crus', 'leg'], foot: ['Pes', 'leg'], hair: ['Capilli', ''], brow: ['Supercilium', ''], belly: ['Abdomen', 'belly'],
  shorts: ['', ''], claws: ['Unguiculae', 'arm'], hooves: ['Ungula', 'arm'], horns: ['Cornua', ''], udder: ['Uber', ''],
  skull: ['Cranium', 'skull'], mandible: ['Mandibula', 'skull'], teeth: ['Dentes', 'skull'], hyoid: ['Os hyoideum', ''], cervical: ['Vertebrae cervicales', 'spine'],
  thoracic: ['Vertebrae thoracicae', 'spine'], lumbar: ['Vertebrae lumbales', 'spine'], sacrum: ['Os sacrum', 'spine'], caudal: ['Vertebrae caudales', 'spine'], discs: ['Disci intervertebrales', 'spine'],
  sternum: ['Sternum', 'ribs'], ribs: ['Costae', 'ribs'], clavicle: ['Clavicula', 'arm'], scapula: ['Scapula', 'arm'], humerus: ['Humerus', 'arm'],
  radius: ['Radius', 'arm'], ulna: ['Ulna', 'arm'], carpus: ['Carpus', 'arm'], metacarpus: ['Metacarpus', 'arm'], 'phalanges-thoracic': ['Phalanges', 'arm'],
  'os-coxae': ['Os coxae', 'leg'], femur: ['Femur', 'leg'], patella: ['Patella', 'leg'], tibia: ['Tibia', 'leg'], fibula: ['Fibula', 'leg'],
  tarsus: ['Tarsus', 'leg'], metatarsus: ['Metatarsus', 'leg'], 'phalanges-pelvic': ['Phalanges', 'leg'], brain: ['Encephalon', 'brain'], heart: ['Cor', 'heart'],
  vessels: ['Aorta et venae cavae', 'heart'], arteries: ['Arteriae', ''], veins: ['Venae', ''], lungs: ['Pulmones', 'ribs'], bronchi: ['Bronchi', ''],
  trachea: ['Trachea', ''], esophagus: ['Oesophagus', 'belly'], stomach: ['Gaster', 'belly'], rumen: ['Rumen', 'belly'], reticulum: ['Reticulum', 'belly'],
  omasum: ['Omasum', 'belly'], abomasum: ['Abomasum', 'belly'], liver: ['Hepar', 'belly'], gallbladder: ['Vesica biliaris', ''], pancreas: ['Pancreas', ''],
  spleen: ['Lien', ''], 'small-intestine': ['Intestinum tenue', 'belly'], 'large-intestine': ['Intestinum crassum', 'belly'], cecum: ['Caecum', 'belly'], kidneys: ['Renes', ''],
  'urinary-bladder': ['Vesica urinaria', ''], thyroid: ['Glandula thyroidea', ''], thymus: ['Thymus', ''], salivary: ['Glandula salivaria', ''], tongue: ['Lingua', ''],
};
// ---------------- muscles: which group each one belongs to ----------------
const M = {
  masseter: 'chew', temporalis: 'chew', trapezius: 'neck', 'latissimus-dorsi': 'pull', deltoideus: 'arm', deltoid: 'arm', 'triceps-brachii': 'arm2', 'biceps-brachii': 'arm1',
  brachialis: 'arm1', pectorales: 'chest', 'pectoralis-major': 'chest', 'pectoralis-minor': 'chest', 'rectus-abdominis': 'abs', 'obliquus-externus-abdominis': 'abs', 'external-oblique': 'abs', 'obliquus-internus-abdominis': 'abs',
  'gluteus-maximus': 'glut', 'gluteus-superficialis': 'glut', 'gluteus-medius': 'glut', 'gluteus-minimus': 'glut', 'biceps-femoris': 'ham', semitendinosus: 'ham', semimembranosus: 'ham', 'quadriceps-femoris': 'quad',
  'rectus-femoris': 'quad', 'vastus-lateralis': 'quad', 'vastus-medialis': 'quad', 'vastus-intermedius': 'quad', sartorius: 'quad', gracilis: 'thigh', gastrocnemius: 'calf', soleus: 'calf',
  'calcaneal-tendon': 'tendon', 'tibialis-anterior': 'shin', 'tibialis-cranialis': 'shin', brachiocephalicus: 'step', sternocephalicus: 'neck', sternocleidomastoid: 'neck', 'serratus-ventralis': 'sling', 'serratus-anterior': 'arm',
  epaxial: 'back', infraspinatus: 'arm', supraspinatus: 'arm', 'teres-major': 'arm', 'teres-minor': 'arm', diaphragm: 'breath', intercostals: 'breath', 'tensor-fasciae-latae': 'thigh',
  'iliotibial-tract': 'tendon', brachioradialis: 'fore', omotransversarius: 'step', 'linea-alba': 'tendon', caudofemoralis: 'ham', 'interosseus-medius': 'spring', 'check-ligaments': 'spring',
};
const cap = (s) => s[0].toUpperCase() + s.slice(1), latin = (k) => cap(k.replace(/-(thoracic|pelvic|hand|foot)$/, '').replace(/-/g, ' '));
// Muscles without an own name get the name of their region.
const REST = [[/^extensor.*carpi/, 'extWrist', 'fore'], [/^extensor/, 'extToes', 'fore'], [/^flexor.*carpi/, 'flexWrist', 'fore'], [/^flexor.accessorius/, 'foot', 'fore'], [/^flexor/, 'flexToes', 'fore'], [/^adductor-(hallucis|pollicis)/, 'hand', 'fore'], [/^adductor|pectineus/, 'adductor', 'thigh'], [/fibularis|peroneus|tibialis|plantaris|popliteus/, 'shin', 'shin'], [/foot|hallucis|plantar/, 'foot', 'fore'], [/interosse|lumbrical|pollicis|digiti/, 'hand', 'fore'], [/scalenus|hyoid|splenius|capitis|cervicis|colli|digastric|platysma|levator/, 'neck', 'neck'], [/spinalis|iliocostalis|longissimus|serratus|rhomboid|sacrocaud/, 'back', 'back'], [/pronator|supinator|palmaris|anconeus|coraco|subscap|subclav/, 'arm', 'arm'], [/gluteus|gemell|obturator|piriform|quadratus|ilio|iliacus|psoas/, 'hip', 'glut']];
function kind(k) { if (M[k]) return [T.muscles[k], M[k]]; if (k === 'adductor-hallucis') return [T.rest.foot, 'fore']; const r = REST.find(([re]) => re.test(k)); return r ? [T.rest[r[1]], r[2]] : [T.rest.any, 'any']; }
export const groupOf = (k) => kind(k)[1];
export function info(sp, part) {
  if (part.y === 'muscles') { const [n, g] = kind(part.k); return { n, lat: latin(part.k), ...T.groups[g], key: part.k }; }
  const p = P[part.k], w = T.parts[part.k]; if (!p || !w) return null; const s = { ...(w.all || {}), ...(w[sp] || {}) };
  return { n: s.n || w.n, lat: p[2]?.[sp] || p[0], k: s.k || '', a: s.a, t: p[1], key: part.k };
}
// Interesting facts for a part: first the ones about this very animal, then the general ones.
export function factsOf(sp, part) {
  const lists = part.y === 'muscles' ? [FACTS[part.k], FACTS['@' + groupOf(part.k)]] : [FACTS[part.k]], own = [], all = [];
  for (const l of lists) for (const [who, t] of l || []) if (who === 'all') all.push(t); else if (who.split(',').includes(sp)) own.push(t);
  return [...new Set([...own, ...all])];
}

// Labels shown on every layer. A string is a body part, an array adds a landmark on the skin.
export const PINS = {
  cat: [[['eye', 'eye'], ['ear', 'ear'], ['whiskers', 'nose'], ['body', 'back'], ['tail', 'tail'], ['forepaw', 'forepaw']], ['masseter', 'trapezius', 'latissimus-dorsi', 'triceps-brachii', 'biceps-femoris', 'gastrocnemius'], ['brain', 'heart', 'lungs', 'liver', 'stomach', 'small-intestine', 'kidneys'], ['skull', 'cervical', 'ribs', 'caudal', 'femur', 'tarsus', 'phalanges-thoracic']],
  dog: [[['nose', 'nose'], ['ear', 'ear'], ['eye', 'eye'], ['body', 'back'], ['tail', 'tail'], ['forepaw', 'forepaw']], ['temporalis', 'brachiocephalicus', 'latissimus-dorsi', 'triceps-brachii', 'biceps-femoris', 'gastrocnemius'], ['brain', 'heart', 'lungs', 'liver', 'spleen', 'small-intestine', 'kidneys'], ['skull', 'cervical', 'ribs', 'caudal', 'femur', 'tarsus', 'phalanges-thoracic']],
  horse: [[['eye', 'eye'], ['ear', 'ear'], ['nose', 'nose'], ['mane', 'neck'], ['tail', 'tail'], ['forepaw', 'forepaw']], ['masseter', 'brachiocephalicus', 'latissimus-dorsi', 'triceps-brachii', 'biceps-femoris', 'gastrocnemius'], ['brain', 'heart', 'lungs', 'liver', 'cecum', 'large-intestine', 'spleen'], ['skull', 'thoracic', 'ribs', 'carpus', 'metacarpus', 'tarsus', 'phalanges-pelvic']],
  cow: [[['eye', 'eye'], ['nose', 'nose'], ['horns', null], ['body', 'back'], ['udder', null], ['forepaw', 'forepaw']], ['masseter', 'brachiocephalicus', 'latissimus-dorsi', 'triceps-brachii', 'biceps-femoris'], ['brain', 'heart', 'lungs', 'rumen', 'reticulum', 'omasum', 'abomasum', 'small-intestine'], ['skull', 'horns', 'ribs', 'carpus', 'metacarpus', 'tarsus', 'os-coxae']],
  human: [[['eye', 'eye'], ['ear', 'ear'], ['hair', 'hair'], ['arm', 'arm'], ['hand', 'hand'], ['belly', 'belly'], ['foot', 'foot']], ['deltoid', 'pectoralis-major', 'biceps-brachii', 'external-oblique', 'vastus-lateralis', 'tibialis-anterior'], ['brain', 'heart', 'lungs', 'liver', 'stomach', 'small-intestine', 'arteries'], ['skull', 'clavicle', 'ribs', 'humerus', 'os-coxae', 'femur', 'patella', 'phalanges-thoracic']],
};

// ---------------- comparison ----------------
const LIMB = ['#ff6a55', '#ffb21c', '#35c98a', '#2f9bff', '#ff62a5'];
const armC = { humerus: 0, radius: 1, ulna: 1, carpus: 2, metacarpus: 3, 'phalanges-thoracic': 4 }, legC = { femur: 0, patella: 0, tibia: 1, fibula: 1, tarsus: 2, metatarsus: 3, 'phalanges-pelvic': 4 }, spC = { cervical: 0, thoracic: 1, lumbar: 2, sacrum: 3, caudal: 4 };
export const TOPICS = [
  { id: 'body', az: { q: -1.15, h: -0.25 }, el: 0.1, nums: [['', { cat: 240, dog: 320, horse: 205, cow: 207, human: 206 }, '≈'], ['kmh', { cat: 48, dog: 48, horse: 70, cow: 40, human: 44 }, 'upTo']] },
  { id: 'skull', keys: ['skull', 'mandible', 'teeth', 'horns'], az: { q: -1.05, h: -1.05 }, el: 0.1, nums: [['', { cat: 30, dog: 42, horse: 40, cow: 32, human: 32 }], ['deg', { cat: 200, dog: 240, horse: 350, cow: 330, human: 180 }, '≈']] },
  { id: 'arm', keys: Object.keys(armC), side: 'L', paint: (p) => LIMB[armC[p.k]], az: { q: -1.35, h: -0.35 }, el: 0.04, at: ['humerus', 'radius', 'carpus', 'metacarpus', 'phalanges-thoracic'], nums: [['', { cat: 5, dog: 5, horse: 1, cow: 2, human: 5 }]] },
  { id: 'leg', keys: Object.keys(legC), side: 'L', paint: (p) => LIMB[legC[p.k]], az: { q: -1.4, h: -1.2 }, el: 0.04, at: ['femur', 'tibia', 'tarsus', 'metatarsus', 'phalanges-pelvic'], nums: [['', { cat: 4, dog: 4, horse: 1, cow: 2, human: 5 }]] },
  { id: 'spine', keys: Object.keys(spC), paint: (p) => LIMB[spC[p.k]], az: { q: -1.4, h: -1.2 }, el: 0.08, at: ['cervical', 'thoracic', 'lumbar', 'sacrum', 'caudal'], nums: [['', { cat: 7, dog: 7, horse: 7, cow: 7, human: 7 }], ['', { cat: 21, dog: 20, horse: 18, cow: 19, human: 4 }, '≈']] },
  { id: 'ribs', keys: ['ribs', 'sternum', 'thoracic', 'lungs'], az: { q: -1, h: -0.5 }, el: 0.1, nums: [['', { cat: 13, dog: 13, horse: 18, cow: 13, human: 12 }]] },
  { id: 'heart', keys: ['heart', 'vessels'], az: { q: -1, h: -0.35 }, el: 0.12, beat: true, nums: [['', { cat: 130, dog: 95, horse: 34, cow: 66, human: 70 }, '≈'], ['g', { cat: 20, dog: 250, horse: 4500, cow: 2500, human: 300 }, '≈']] },
  { id: 'brain', keys: ['brain'], az: { q: -1.2, h: -1.2 }, el: 0.3, nums: [['g', { cat: 30, dog: 72, horse: 600, cow: 420, human: 1350 }, '≈']] },
  { id: 'belly', keys: ['stomach', 'rumen', 'reticulum', 'omasum', 'abomasum', 'small-intestine', 'large-intestine', 'cecum', 'esophagus'], az: { q: -1.2, h: -0.2 }, el: 0.06, nums: [['m', { cat: 1.5, dog: 4, horse: 22, cow: 40, human: 6 }, '≈'], ['', { cat: 1, dog: 1, horse: 1, cow: 4, human: 1 }]] },
];

// ---------------- sounds ----------------
export const SOUNDS = { cat: ['meow', 'purr'], dog: ['bark', 'howl'], horse: ['neigh', 'snort'], cow: ['moo', 'moo2'], human: ['speak'] };
export const HEAR = { cat: [45, 64000], dog: [67, 45000], horse: [55, 33500], cow: [23, 35000], human: [20, 20000] };
export const BPM = { cat: 130, dog: 95, horse: 34, cow: 66, human: 70 };
// How much bigger a grown animal is than its model. The cow skeleton belongs to a young heifer.
export const REAL = { cat: 1, dog: 1.2, horse: 1, cow: 1.5, human: 1 };

// ---------------- guided tour: the words are in T.tour ----------------
export const TOUR = {
  cat: [{ p: 0, az: -0.7 }, { p: 0, at: 'eye', s: 0.16, az: -0.55, key: 'eye' }, { p: 1, az: -1 }, { p: 1, az: -1.9, key: 'biceps-femoris' }, { p: 2, az: -1.25, key: 'heart' }, { p: 3, az: -1.35, key: 'caudal' }, { p: 3, az: -1.3, key: 'tarsus' }],
  dog: [{ p: 0, az: -0.7 }, { p: 0, at: 'nose', s: 0.26, az: -0.6, key: 'nose' }, { p: 1, az: -1 }, { p: 2, az: -1.25, key: 'lungs' }, { p: 2, az: -1.25, key: 'heart' }, { p: 3, az: -1, key: 'skull' }, { p: 3, az: -1.35, key: 'phalanges-thoracic' }],
  horse: [{ p: 0, az: -0.75 }, { p: 0, at: 'eye', s: 0.55, az: -1, key: 'eye' }, { p: 1, az: -1.15 }, { p: 2, az: -1.3, key: 'heart' }, { p: 2, az: -1.3, key: 'cecum' }, { p: 3, az: -1.35, key: 'carpus' }, { p: 3, az: -1.2, key: 'phalanges-thoracic' }],
  cow: [{ p: 0, az: -0.75 }, { p: 0, at: 'nose', s: 0.4, az: -0.6, key: 'nose' }, { p: 1, az: -1.15 }, { p: 2, az: -1.35, key: 'rumen' }, { p: 2, az: -1.35, keys: ['rumen', 'reticulum', 'omasum', 'abomasum'] }, { p: 3, az: -1, key: 'skull' }, { p: 3, az: -1.2, key: 'phalanges-thoracic' }],
  human: [{ p: 0, az: -0.3 }, { p: 0, at: 'hand', s: 0.3, az: -0.5, key: 'hand' }, { p: 1, az: -0.25 }, { p: 2, az: -0.2, key: 'heart' }, { p: 2, az: -0.8, key: 'brain' }, { p: 3, az: -0.35 }, { p: 3, az: -1.35, keys: ['cervical', 'thoracic', 'lumbar', 'sacrum'] }],
};

// The right answers for T.quiz.
export const QUIZ = ['cat', 'horse', 'cow', 'horse', 'dog', 'horse', 'human', 'cat', 'human'];

// ---------------- credits ----------------
export const RECORDINGS = [['meow', 'Kinoton', 'CC0', 'https://freesound.org/people/Kinoton/sounds/584895'], ['purr', 'blukotek', 'CC0', 'https://freesound.org/people/blukotek/sounds/326296'], ['bark', 'felix.blume', 'CC0', 'https://freesound.org/people/felix.blume/sounds/199261'], ['howl', 'Latranz', 'CC0', 'https://freesound.org/people/Latranz/sounds/518566'], ['neigh', 'foxen10', 'CC0', 'https://freesound.org/people/foxen10/sounds/149024'], ['snort', 'ERH', 'CC BY 4.0', 'https://freesound.org/people/ERH/sounds/32043'], ['moo', 'JarredGibb', 'CC0', 'https://freesound.org/people/JarredGibb/sounds/233134'], ['moo2', 'JarredGibb', 'CC0', 'https://freesound.org/people/JarredGibb/sounds/233129'], ['heart', 'Benboncan', 'CC BY 4.0', 'https://freesound.org/people/Benboncan/sounds/108207']];
export const LINKS = {
  human: [['=BodyParts3D', 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/download.html'], ['article', 'https://doi.org/10.1093/nar/gkn613'], ['=Human Atlas', 'https://github.com/ashemag/human-atlas'], ['brain', 'https://sketchfab.com/3d-models/0aa0e33c5c854d1bab7bac9e1c7acaec'], ['gut', 'https://sketchfab.com/3d-models/8a1ca8e3ca224cdeb9264674416bde38'], ['heart', 'https://sketchfab.com/3d-models/3342c8c438904ee2b3b6b68fedf30531'], ['=Human Reference Atlas', 'https://humanatlas.io']],
  all: [['=Vet Atlas', 'https://github.com/ketbome/vet-atlas'], ['terms', 'https://creativecommons.org/licenses/by-sa/4.0/']],
  cat: [['skeleton', 'https://sketchfab.com/3d-models/feline-skeleton-dec-a5d0bb8f55dc4f49b103cd20d65e0b17'], ['muscles', 'https://sketchfab.com/3d-models/feline-ecorche-dec-4c08824eb4914ff4b6e71b4dc2ba080e'], ['skull', 'https://sketchfab.com/risdnaturelab'], ['body', 'https://sketchfab.com/3d-models/cat-model-f79fccece2d2403586ac7407c4fe582b'], ['belly', 'https://sketchfab.com/3d-models/normal-feline-anatomy-digestive-system-ab92a2a9d9024447b0ed4c080ad17106'], ['brain', 'https://doi.org/10.7298/X48W3BHQ.2'], ['coat', 'https://sketchfab.com/3d-models/0ab14bf98e754f8d90fe1bf1c84ca66c']],
  dog: [['bones', 'https://sketchfab.com/3d-models/3d-dog-bone-project-partial-dog-skeleton-65a6c5db1c4c477aba475af5d86d59a5'], ['forepaw', 'https://zenodo.org/records/21487908'], ['hindleg', 'https://figshare.com/articles/dataset/greyhound_pelvic_limb_CT_scan/7240520'], ['legMuscles', 'https://doi.org/10.6084/m9.figshare.7240529.v2'], ['hyoid', 'https://sketchfab.com/VASAnatomy'], ['sternum', 'https://sketchfab.com/vetanatMunich'], ['body', 'https://sketchfab.com/3d-models/canine-model-5e9bd77e509c4b58aebab6385feae68c'], ['belly', 'https://sketchfab.com/3d-models/3d-canine-anatomy-normal-abdomen-962de878d2e94b75b10075931f0edaa3'], ['heart', 'https://sketchfab.com/3d-models/normal-canine-heart-anatomy-5b4dec17040248948059e998b46f0b86'], ['brain', 'https://doi.org/10.7298/4t8z-aw34'], ['coat', 'https://sketchfab.com/3d-models/2f9986e6ba4345fdabf71ed43c1086dd']],
  horse: [['skeleton', 'https://sketchfab.com/3d-models/horse-skeleton-eaca504567604e879b8ab2cf2763025e'], ['skull', 'https://sketchfab.com/3d-models/horse-equus-ferus-caballus-ea9a974658fc4cab9860b75024f51791'], ['body', 'https://sketchfab.com/3d-models/equine-model-06efca4a943b48fdaa99973c674c8aa3'], ['heart', 'https://sketchfab.com/3d-models/heart-horse-plastinated-fce338c614f44b5aae3ddd38226b97b7'], ['gut', 'https://sketchfab.com/3d-models/equine-colon-b89f51941d4e4b67a73639f3c810ad96'], ['stomach', 'https://sketchfab.com/3d-models/horse-stomach-4-f0be7126022941999d4232e27bcbf477'], ['coat', 'https://sketchfab.com/3d-models/9589c8dad61841e4ab409695288a9518']],
  cow: [['skeleton', 'https://sketchfab.com/3d-models/skelet-jonge-koe-skeleton-young-cow-800-1000-f35da42a9d0243d483b437646985f757'], ['carpus', 'https://sketchfab.com/wesUdigital'], ['metacarpus', 'https://sketchfab.com/3d-models/metacarpo-de-vacabuey-virtarmed-3ca7725a74d349d5bdc585c5fdf6075e'], ['body', 'https://sketchfab.com/3d-models/cow-1e35eed0788649228388b39b8ea2da13'], ['stomach', 'https://sketchfab.com/3d-models/bovine-rumen-ec58bb93101448349c4551c89a41429c'], ['heart', 'https://sketchfab.com/3d-models/whole-cow-heart-fixed-c49f873ba4be4193b880bdf624957dc4'], ['coat', 'https://sketchfab.com/3d-models/dfa314a5b6bb4ec6b3fdbdc2ab59cbad']],
  earth: [['=NASA GIBS', 'https://earthdata.nasa.gov/gibs']],
  numbers: [['pulse', 'https://www.msdvetmanual.com/multimedia/table/resting-heart-rates'], ['teeth', 'https://www.msdvetmanual.com/multimedia/table/dental-formulas-of-various-animal-species'], ['hearing', 'https://www.lsu.edu/deafness/HearingRange.html'], ['brainWeight', 'https://staff.washington.edu/chudler/brainsize.html'], ['speed', 'https://guinnessworldrecords.com/world-records/fastest-speed-for-a-race-horse']],
  facts: [['heartBone', 'https://www.ncbi.nlm.nih.gov/pmc/articles/PMC9826330/'], ['bajau', 'https://www.npr.org/sections/goatsandsoda/2018/04/24/604059598/the-secret-to-deep-diving-may-lie-in-the-spleen'], ['pee', 'https://www.arxiv.org/abs/1310.3737v3'], ['wombat', 'https://www.rsc.org/news-events/articles/2021/jan/wombat-poo/'], ['horseFaces', 'https://www.nature.com/articles/s41598-020-62940-w'], ['neurons', 'https://pmc.ncbi.nlm.nih.gov/articles/PMC5733047'], ['methane', 'https://pubmed.ncbi.nlm.nih.gov/8567486/']],
  code: [['=three.js', 'https://threejs.org'], ['=meshoptimizer', 'https://github.com/zeux/meshoptimizer']],
};
