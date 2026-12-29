// Gives every source mesh a shared name, so that the same bone or organ can be found in every species.
// Result: { sys, key, side, mat } or null when the piece is left out.
export const MAT = { bone: 0, tooth: 1, cartilage: 2, muscle: 3, tendon: 4, heart: 5, lung: 6, liver: 7, stomach: 8, gut: 9, colon: 10, kidney: 11, spleen: 12, brain: 13, bladder: 14, gland: 15, trachea: 16, gullet: 17, artery: 18, vein: 19, horn: 20, gall: 21, tongue: 22, disc: 23, udder: 24, cloth: 25, rumen: 26, nerve: 27 };

const organMat = { heart: 'heart', lungs: 'lung', liver: 'liver', stomach: 'stomach', rumen: 'rumen', reticulum: 'stomach', omasum: 'stomach', abomasum: 'stomach', 'small-intestine': 'gut', 'large-intestine': 'colon', 'large-colon': 'colon', 'small-colon': 'colon', cecum: 'colon', kidneys: 'kidney', spleen: 'spleen', brain: 'brain', 'urinary-bladder': 'bladder', pancreas: 'gland', thyroid: 'gland', trachea: 'trachea', esophagus: 'gullet', aorta: 'artery', 'venae-cavae': 'vein', 'pulmonary-trunk': 'vein', 'pulmonary-veins': 'artery', 'great-vessels': 'artery' };
const organKey = { 'large-colon': 'large-intestine', 'small-colon': 'large-intestine', cecum: 'cecum', aorta: 'vessels', 'venae-cavae': 'vessels', 'pulmonary-trunk': 'vessels', 'pulmonary-veins': 'vessels', 'great-vessels': 'vessels' };

export function animalName(full) {
  const [, sys, ...rest] = full.split('_'); let side = ''; if (/^[LR]$/.test(rest.at(-1))) side = rest.pop(); let base = rest[0], sub = rest.slice(1).join('_');
  if (sys === 'skeletal') {
    if (/baculum|os-penis/.test(full)) return null;
    let key = base, mat = 'bone';
    if (/^vertebra-c/.test(base)) key = 'cervical'; else if (/^vertebra-l/.test(base)) key = 'lumbar'; else if (/^vertebra-t/.test(base)) key = 'thoracic'; else key = key.replace('vertebrae-', '');
    if (key === 'atlas' || key === 'axis') { sub = key; key = 'cervical'; }
    if (/manubrium|xiph|sternebra/.test(key) || key === 'sternum') key = 'sternum';
    if (/costal|cartilage/.test(full)) { key = /costal/.test(full) ? 'ribs' : key; mat = 'cartilage'; }
    if (/larynx|hyoid/.test(key)) key = 'hyoid';
    return { sys: 'bones', key, sub, side, mat };
  }
  if (sys === 'visceral') { if (/prostate|uterus|ovar/.test(base)) return null; return { sys: 'organs', key: organKey[base] || base, sub: sub || base, side, mat: organMat[base] || 'gland' }; }
  if (sys === 'muscular') return { sys: 'muscles', key: base, sub, side, mat: /check-lig|interosseus/.test(base) ? 'tendon' : 'muscle' };
  if (/skin/.test(base)) return { sys: 'skin', key: 'skin', side: '', mat: 'bone' };
  if (/eyes/.test(base)) return { sys: 'eyes', key: 'eye', side, mat: 'bone' };
  return { sys: 'horn', key: base, sub, side, mat: base === 'udder' ? 'udder' : 'horn' };
}

const has = (s, re) => re.test(s);
export function humanName(p) {
  const n = p.name, l = n.toLowerCase(), side = /\bleft\b/.test(l) ? 'L' : /\bright\b/.test(l) ? 'R' : '';
  const B = (key, sub = '', mat = 'bone') => ({ sys: 'bones', key, sub, side, mat }), O = (key, mat, sub = '') => ({ sys: 'organs', key, sub, side, mat });
  if (has(l, /penis|testi|epididym|deferent|seminal|prostat|pubic hair|scrot|pudend|cavernos|spongios/)) return null;
  if (has(l, /tooth/)) return B('teeth', '', 'tooth'); if (has(l, /gingiva/)) return null;
  if (p.system === 'skeletal' || has(l, /lacrimal bone|nasal concha/)) {
    if (has(l, /intervertebral disk/)) return B('discs', '', 'disc');
    if (has(l, /costal cartilage/)) return B('ribs', 'cartilage', 'cartilage'); if (has(l, /\brib\b/)) return B('ribs');
    if (has(l, /cervical vertebra|^atlas|^axis/)) return B('cervical', l); if (has(l, /thoracic vertebra/)) return B('thoracic', l); if (has(l, /lumbar vertebra/)) return B('lumbar', l);
    if (has(l, /sacrum/)) return B('sacrum'); if (has(l, /sternum|manubrium|xiphoid/)) return B('sternum');
    if (has(l, /clavicle/)) return B('clavicle'); if (has(l, /subscapularis/)) return M('subscapularis'); if (has(l, /levator scapulae/)) return M('levator-scapulae'); if (has(l, /scapula/)) return B('scapula');
    if (has(l, /humerus/)) return B('humerus'); if (has(l, /radius/)) return B('radius'); if (has(l, /ulna/)) return B('ulna');
    if (has(l, /metacarpal/)) return B('metacarpus'); if (has(l, /metatarsal|sesamoid/)) return B('metatarsus');
    if (has(l, /phalanx/)) return has(l, /toe/) ? B('phalanges-pelvic', l) : B('phalanges-thoracic', l);
    if (has(l, /scaphoid|lunate|triquetral|pisiform|trapezium|trapezoid|capitate|hamate/)) return B('carpus');
    if (has(l, /calcaneus|talus|cuboid|navicular|cuneiform bone/)) return B('tarsus');
    if (has(l, /hip bone/)) return B('os-coxae'); if (has(l, /femur/)) return B('femur'); if (has(l, /patella/)) return B('patella');
    if (has(l, /fibularis|tibialis|iliotibial/)) return M(l.replace(/^(left|right) /, '').replace(/ /g, '-'), has(l, /iliotibial/) ? 'tendon' : 'muscle');
    if (has(l, /tibia/)) return B('tibia'); if (has(l, /fibula/)) return B('fibula');
    if (has(l, /mandible/)) return B('mandible'); if (has(l, /hyoid/)) return B('hyoid');
    if (has(l, /thyroid cartilage|cricoid/)) return B('hyoid', 'larynx', 'cartilage'); if (has(l, /cartilage/)) return null;
    return B('skull', l);
  }
  function M(key, mat = 'muscle') { return { sys: 'muscles', key, sub: l, side, mat }; }
  if (p.system === 'muscular' || p.system === 'connective') {
    if (has(l, /intercostal/)) return has(l, /external/) ? M('intercostals') : null;
    if (has(l, /levatores|rotator|crico|aryten|ary-|vocal|aryep|palat|pharyn|pubo|coccyg|levator ani|genio|hyogloss|glossus|uvul|tympan|staped|rectus$|oblique$|palpebr|epiglot|thyrohy|thyro|elastic|check lig|trochlea|stylohyoid lig|raphe|trans?versus thoracis|urethr|sphincter|perine|bulbo|ischio|orbital|interspinal|intertransv|intermediate tendon|transversus menti|scalenus minimus|puborect/) && !has(l, /external oblique|internal oblique/)) return null;
    const conn = p.system === 'connective' || has(l, /tendon|fascia|ligament|membrane|linea/);
    if (has(l, /membrane/)) return null;
    if (has(l, /papillary/)) return null;
    return M(l.replace(/^(left|right) /, '').replace(/^.*(head|part|heads) of /, '').replace(/^(left|right) /, '').replace(/ of (left|right) (hand|foot)/, ' $2').replace(/^set of /, '').replace(/ muscle$/, '').trim().replace(/ /g, '-'), conn ? 'tendon' : 'muscle');
  }
  if (p.system === 'digestive' || p.system === 'respiratory' || p.system === 'urinary' || p.system === 'lymphatic' || p.system === 'endocrine') {
    if (has(l, /caudate lobe of liver/)) return O('liver', 'liver'); if (has(l, /gallbladder/)) return O('gallbladder', 'gall');
    if (has(l, /duct|biliary|meso|mesent|ileocecal|taenia|pharyn|nasal|urethra|pineal|pituit|concha/)) return null;
    if (has(l, /parenchyma of pancreas/)) return O('pancreas', 'gland'); if (has(l, /pancreas/)) return null;
    if (has(l, /esophagus/)) return O('esophagus', 'gullet'); if (has(l, /stomach/)) return O('stomach', 'stomach');
    if (has(l, /duodenum|ileum|jejunum/)) return O('small-intestine', 'gut'); if (has(l, /colon|rectum|appendix|cecum/)) return O('large-intestine', 'colon');
    if (has(l, /tongue/)) return O('tongue', 'tongue'); if (has(l, /salivary|sublingual|submandibular|parotid/)) return O('salivary', 'gland');
    if (has(l, /^trachea|main bronchus/)) return O('trachea', 'trachea'); if (has(l, /bronchial tree/)) return O('bronchi', 'trachea', l);
    if (has(l, /epiglottis/)) return null; if (has(l, /kidney/)) return O('kidneys', 'kidney'); if (has(l, /ureter/)) return O('urinary-bladder', 'bladder', 'ureter'); if (has(l, /bladder/)) return O('urinary-bladder', 'bladder');
    if (has(l, /spleen/)) return O('spleen', 'spleen'); if (has(l, /thymus/)) return O('thymus', 'gland'); if (has(l, /adrenal/)) return O('kidneys', 'gland', 'adrenal'); return null;
  }
  if (p.system === 'cardiac') return has(l, /^wall of/) ? O('heart', 'heart', l) : null;
  if (p.system === 'nervous') {
    if (has(l, /cerebellum/) && !has(l, /tentor/)) return O('brain', 'brain', 'cerebellum'); if (has(l, /^(left |right )?(pons|medulla|midbrain|peduncle)/)) return O('brain', 'brain', 'brainstem');
    if (has(l, /gyrus|lobule|occipital lobe|insula$|gyrus/)) return O('brain', 'brain', 'cerebrum'); return null;
  }
  if (p.system === 'arterial' || p.system === 'venous') {
    if (has(l, /hepatovenous segment/)) return O('liver', 'liver');
    const mat = p.system === 'arterial' ? 'artery' : 'vein';
    if (has(l, /coronary|cardiac vein|interventricular|ventricular branch|vein of (left|right)? ?ventricle|marginal branch/)) return { sys: 'organs', key: 'heart', sub: 'coronary', side, mat };
    if (has(l, /cerebr|cerebell|pontine|callos|front|pariet|occipito|occipital artery|temporal (branch|artery of)|choroid|ophthal|ethmoid|segment|bronch|thalam|sulcus|angular|insul|hepatic|portal|cystic|lobe|splenial|ciliary|retin|labyrin|basilar|communicating|spinal|perical|sinus|meningeal|orbit|supraren|renal artery$.*division|striate|precune|paracentral|polar|cuneal|intramural|vesic|rectal|uter|vagin|phrenic|central branch|lacrim|adren/)) return null;
    return { sys: 'vessels', key: mat === 'artery' ? 'arteries' : 'veins', sub: l, side, mat };
  }
  if (p.system === 'integumentary') { if (has(l, /^skin/)) return { sys: 'skin', key: 'skin', side: '', mat: 'bone' }; if (has(l, /hair of head/)) return { sys: 'scalp', key: 'hair', side: '', mat: 'bone' }; if (has(l, /eyebrow/)) return { sys: 'scalp', key: 'brow', side: '', mat: 'bone' }; if (has(l, /^lip/)) return { sys: 'lip', key: 'lip', side: '', mat: 'bone' }; return null; }
  if (p.system === 'sensory') { if (has(l, /external ear/)) return { sys: 'skin', key: 'ear', side: '', mat: 'bone' }; if (has(l, /sclera/)) return { sys: 'eyes', key: 'sclera', side, mat: 'bone' }; if (has(l, /iris/)) return { sys: 'eyes', key: 'iris', side, mat: 'bone' }; return null; }
  return null;
}
