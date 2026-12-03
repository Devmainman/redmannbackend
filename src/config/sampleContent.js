/**
 * PLACEHOLDER imagery used until REDmann uploads its own work.
 *
 * Photos are from Unsplash (https://unsplash.com/license): free for commercial use,
 * no attribution required. They are NOT REDmann's work: replace every sample
 * project through Admin → Portfolio before the site goes public, and swap the
 * hero / about / service images in Admin → Site settings and Admin → Services.
 */

/** Unsplash image object in the same shape as uploaded images (src + responsive srcSet). */
export function unsplash(id, { w = 1200, h = 1500, alt = '' } = {}) {
  const url = (width) =>
    `https://images.unsplash.com/photo-${id}?w=${width}&h=${Math.round((width * h) / w)}&fit=crop&crop=faces&auto=format&q=80`;
  return {
    src: url(1600),
    srcSet: [480, 960, 1600].map((x) => `${url(x)} ${x}w`).join(', '),
    width: w,
    height: h,
    alt,
  };
}

const P = (id, alt) => unsplash(id, { w: 1200, h: 1500, alt }); // portrait 4:5
const L = (id, alt) => unsplash(id, { w: 1500, h: 1000, alt }); // landscape 3:2

export const IMG = {
  // portraits
  collarRed: P('1531123897727-8f129e1688ce', 'Portrait of a woman against a warm red backdrop'),
  headwrapSmile: P('1530785602389-07594beb8b73', 'Smiling woman in a patterned head wrap'),
  pinkWall: P('1523824921871-d6f1a15151f1', 'Woman in an ankara skirt against a pink wall'),
  manBurgundy: P('1565884280295-98eb83e41c65', 'Studio portrait of a man in burgundy'),
  flowerCrown: P('1527201987695-67c06571957e', 'Woman with a red flower crown, laughing'),
  manChair: P('1554718805-358afbe1dfd5', 'Relaxed portrait of a man in a striped shirt'),
  geleGlasses: P('1532076904124-d4e8fe7fbbec', 'Close portrait in a woven head wrap and glasses'),
  // weddings
  brideBouquet: P('1645827042168-4fb0cdd0bf7e', 'Bride holding a red bouquet'),
  tradCouple: P('1661332306744-70f9ed1a7f40', 'Couple in traditional wedding attire'),
  blackGoldCouple: P('1790563378465-572d52edf0b1', 'Couple in black and gold traditional attire walking together'),
  kissTree: P('1695281536457-01f9a07c575b', 'Bride and groom kissing beneath flowers'),
  handsVeil: P('1730321885391-74a0c04ef211', 'Bride and groom holding hands at the ceremony'),
  coralBride: P('1618999114008-fbf937170cdb', 'Bride in coral beads and gold'),
  ringHands: P('1520860134489-e8b59e20e0e5', 'Close-up of hands with wedding rings'),
  // family
  familyThree: P('1577897113176-6888367369bf', 'Family of three studio portrait'),
  familyGarden: P('1643818657367-491080baeece', 'Family playing together in a garden'),
  familyWhite: L('1627007410492-f410bb5ae2d6', 'Family dressed in white, laughing together'),
  // fashion
  noirSilhouette: P('1603189343302-e603f7add05a', 'Fashion silhouette in a wide-sleeved black jacket'),
  monoBlazer: P('1613915617430-8ab0fd7c6baf', 'Black and white fashion portrait in a blazer'),
  afroPearls: P('1712821125604-4ca6b1f86488', 'Portrait with afro and pearl earrings'),
  blackCoat: P('1683642766177-8ae7c4be03cb', 'Model in a long black coat against a dark wall'),
  desertGown: P('1595882669314-919b3d51f2c7', 'Model in a black gown in the desert'),
  // events
  festivalCrowd: P('1505147634308-9b83c4cb46b4', 'Crowd celebrating with drums'),
  outdoorParty: L('1660675133902-acd1b057f75d', 'Guests in traditional dress at an outdoor celebration'),
  goldTops: L('1789589725470-f6debd76335a', 'Women in matching outfits at a celebration'),
  gathering: L('1515658323406-25d61c141a6e', 'Colourful gathering of guests'),
  // commercial
  suitWatch: P('1645736593932-2c877741fd6c', 'Executive portrait in a tailored suit'),
  suitGlasses: P('1645736593731-4eef033ac37a', 'Corporate headshot with glasses'),
  watch: P('1749831754129-3a84b9fdeb87', 'Luxury watch on black'),
  // film
  cinemaRig: P('1759417501248-0aa9489dab3f', 'Cinema camera rig on set'),
  cameraBlue: P('1612548403247-aa2873e9422d', 'Video camera on a tripod'),
  clapper: P('1723723467478-eb4667116137', 'Clapperboard on a film set'),
};

export const SAMPLE_PROJECTS = [
  { title: 'Crown & Colour', category: 'portrait-lifestyle', featured: true, cover: IMG.geleGlasses, images: [IMG.geleGlasses, IMG.headwrapSmile, IMG.collarRed] },
  { title: 'Coral & Gold', category: 'weddings', featured: true, cover: IMG.coralBride, images: [IMG.coralBride, IMG.tradCouple, IMG.ringHands] },
  { title: 'Noir', category: 'fashion-editorial', featured: true, cover: IMG.noirSilhouette, images: [IMG.noirSilhouette, IMG.monoBlazer, IMG.blackCoat] },
  { title: 'Afternoon in White', category: 'portrait-lifestyle', featured: true, cover: IMG.familyWhite, images: [IMG.familyWhite, IMG.familyGarden, IMG.familyThree] },
  { title: 'Festival of Colour', category: 'events', featured: true, cover: IMG.festivalCrowd, images: [IMG.festivalCrowd, IMG.outdoorParty, IMG.goldTops, IMG.gathering] },
  { title: 'Vows in Bloom', category: 'weddings', featured: true, cover: IMG.kissTree, images: [IMG.kissTree, IMG.brideBouquet, IMG.handsVeil] },
  { title: 'The Executive Edit', category: 'commercial-corporate', featured: true, cover: IMG.suitWatch, images: [IMG.suitWatch, IMG.suitGlasses, IMG.watch] },
  { title: 'Behind the Lens', category: 'cinematography', featured: true, cover: IMG.cinemaRig, images: [IMG.cinemaRig, IMG.cameraBlue, IMG.clapper] },
  { title: 'Studio Light', category: 'portrait-lifestyle', featured: false, cover: IMG.manBurgundy, images: [IMG.manBurgundy, IMG.flowerCrown, IMG.manChair] },
  { title: 'Black & Gold', category: 'weddings', featured: false, cover: IMG.blackGoldCouple, images: [IMG.blackGoldCouple, IMG.tradCouple] },
  { title: 'Desert Couture', category: 'fashion-editorial', featured: false, cover: IMG.desertGown, images: [IMG.desertGown, IMG.afroPearls] },
  { title: 'Pink Hour', category: 'portrait-lifestyle', featured: false, cover: IMG.pinkWall, images: [IMG.pinkWall, IMG.flowerCrown] },
  { title: 'Pearls', category: 'fashion-editorial', featured: false, cover: IMG.afroPearls, images: [IMG.afroPearls, IMG.blackCoat] },
  { title: 'Celebration in Gold', category: 'events', featured: false, cover: IMG.goldTops, images: [IMG.goldTops, IMG.gathering] },
];

export const SERVICE_IMAGES = {
  'portrait-lifestyle': IMG.flowerCrown,
  'fashion-editorial': IMG.noirSilhouette,
  weddings: IMG.kissTree,
  events: IMG.festivalCrowd,
  'commercial-corporate': IMG.suitWatch,
  cinematography: IMG.cinemaRig,
};
