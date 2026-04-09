// Array of image paths for the photos to be used in the collage
const imagePaths = [
  'assets/IMG_0340.JPG', // wide street shot, arch centered, small
  'assets/IMG_0342.JPG', // wide shot, arch slightly larger, more centered
  'assets/IMG_0345.JPG', // closer shot, arch fills more of frame
  'assets/IMG_0347.JPG', // similar to 0345, slightly different angle
  'assets/IMG_0348.JPG', // very close up, looking up, arch fills frame
  'assets/IMG_0349.JPG', // close up, looking up, traffic light top-left
  'assets/IMG_0350.JPG', // slightly less close, see base of arch
  'assets/IMG_0351.JPG', // extreme close-up, only top portion visible
  'assets/IMG_0358.JPG', // close-up, left side dominant, looking up
  'assets/IMG_0362.JPG', // low angle, both pillars, looking through arch
  'assets/IMG_0363.JPG', // medium close front view, both pillars clear
  'assets/IMG_0364.JPG', // very wide from inside park, arch small left side
  'assets/IMG_0367.JPG', // wide from inside park, arch small upper-left
  'assets/IMG_0379.JPG', // wide from park, arch right of center
  'assets/IMG_0380.JPG', // wide from park, arch center-right
  'assets/IMG_0381.JPG', // very wide, arch small and centered
  'assets/IMG_0388.JPG', // wide from plaza, arch right of center
  'assets/IMG_0392.JPG', // wide from plaza, arch center-right, lamppost left
  'assets/IMG_0393.JPG', // wide from park, arch center, trees foreground
  'assets/IMG_0397.JPG', // wide from park, arch center-right, larger trees
  'assets/IMG_0398.JPG', // wide from plaza/fountain area, arch center-right
];

// Arch bounding boxes
// archPos[i] = [[topLeftX, topLeftY], [bottomRightX, bottomRightY]]

const archPos = [
  [[210, 100], [455, 375]], // 0340
  [[230, 95], [475, 370]], // 0342
  [[ 150, 85], [440, 390]], // 0345
  [[ 300, 90], [580, 400]], // 0347
  [[ 60, 110], [430, 440]], // 0348
  [[ 255, 115], [615, 440]], // 0349
  [[ 205, -25], [590, 340]], // 0350
  [[150, 135], [720, 440]], // 0351 — extreme close-up, adjust top-left if needed
  [[ 100, 60], [570, 440]], // 0358 — left side dominant, adjust top-left if needed
  [[ 50, -75], [575, 370]], // 0362
  [[ 155, -55], [630, 440]], // 0363 — medium close front view
  [[115, 100], [315, 355]], // 0364 — very wide, arch small on left
  [[ 75, 40], [285, 290]], // 0367 — wide, arch small upper-left
  [[450, 195], [580, 335]], // 0379 — wide, arch right of center
  [[340, 195], [460, 325]], // 0380 — wide, arch center-right
  [[320, 220], [445, 350]], // 0381 — very wide, arch small centered
  [[440, 190], [615, 350]], // 0388 — wide from plaza, arch right
  [[385, 145], [530, 305]], // 0392 — wide from plaza, arch center-right
  [[340, 175], [500, 340]], // 0393 — wide, arch center, trees fore
  [[360, 205], [525, 355]], // 0397 — wide, larger trees foreground
  [[390, 90], [545, 260]], // 0398 — fountain area, arch center-right
];

// Cache for lazily loaded p5.Image objects
let photos = new Array(imagePaths.length).fill(null);

// Accumulated collage: each entry records which photo was placed and where
// { photoIndex, rx, ry, rw, rh }
let placements = [];

// Keeps track of photo to place
let currentIndex = 0;

// Drag state
let isDragging = false;
let rectX = 0, rectY = 0, rectW = 0, rectH = 0;

function setup() {
  createCanvas(720, 440);
}

function draw() {
  background(200);

  // Redraw every committed placement so the collage persists across frames
  for (let p of placements) {
    drawPlacement(p);
  }

  // While the user is dragging, show a solid black preview rectangle
  if (isDragging) {
    let [rx, ry, rw, rh] = normalizeRect(rectX, rectY, rectW, rectH);
    fill(0);
    noStroke();
    rect(rx, ry, rw, rh);
  }
}

// Render a single placement
function drawPlacement(p) {
  let img = photos[p.photoIndex];
  if (!img) return; // if image still loading, skip this frame, will appear soon

  let [[ax1, ay1], [ax2, ay2]] = archPos[p.photoIndex];
  let archW = ax2 - ax1;
  let archH = ay2 - ay1;
  if (archW <= 0 || archH <= 0) return; // safety guard against bad archPos values

  // Scale so the arch's bounding box matches the rect sizee
  let sx = p.rw / archW;
  let sy = p.rh / archH;

  // Translate so the arch's top-left corner aligns with the rectangle's top-left
  let tx = p.rx - ax1 * sx;
  let ty = p.ry - ay1 * sy;

  push();
  translate(tx, ty);
  scale(sx, sy);
  image(img, 0, 0, 720, 440); // draw image at canvas dimensions
  pop();

  // TEST
  // noFill();
  // stroke(255, 0, 0);
  // strokeWeight(1.5);
  // rect(p.rx, p.ry, p.rw, p.rh);
}

// Normalizes a rect defined by origin + signed width/height into
// top-left corner + positive width/height (handles dragging up or left)
function normalizeRect(x, y, w, h) {
  return [
    w >= 0 ? x : x + w,
    h >= 0 ? y : y + h,
    abs(w),
    abs(h),
  ];
}

function mousePressed() {
  // Begin new drag from the current cursor position
  rectX = mouseX;
  rectY = mouseY;
  rectW = 0;
  rectH = 0;
  isDragging = true;
}

function mouseDragged() {
  // Grow the rectangle as the cursor moves
  rectW = mouseX - rectX;
  rectH = mouseY - rectY;
}

function mouseReleased() {
  isDragging = false;
  let [rx, ry, rw, rh] = normalizeRect(rectX, rectY, rectW, rectH);

  // Only commit placements large enough
  if (rw > 2 && rh > 2) {
    // Lazily load the image the first time this index is needed
    if (!photos[currentIndex]) {
      photos[currentIndex] = loadImage(imagePaths[currentIndex]);
    }

    // Record the placement and advance to the next photo in the cycle
    placements.push({ photoIndex: currentIndex, rx, ry, rw, rh });
    currentIndex = (currentIndex + 1) % imagePaths.length;
  }

  // Reset drag dimensions (origin kept in case it's useful for debugging)
  rectW = 0;
  rectH = 0;
}
