#!/usr/bin/env python3
"""Put the new character (tools/art_src/newchar/<id>.jpg + hair + face, see compose_newchar.py) into the game's
per-outfit sheets public/assets/pchar/<sheet>.webp, in the same layout as the old ones (8 walk frames, 5 layer columns:
base, shirt, pants, hair (grey, tinted per player), dye mask), so the drawing code stays the same.
The cell grows from 126x96 to 126x120 (new hats, ears and buns are taller): old sheets get 24 empty rows on top of each
frame once (index.json h 96 -> 120); the game scales characters by CH_REF (96), so nothing changes size on screen.
Outfits not drawn yet keep their old sheets. Run AFTER tools/split_pchar.py (which writes the old 96-high sheets).
Usage: python3 tools/build_newchar.py [id ...]   (no ids: every outfit below)"""
import sys, json, os
import numpy as np
from scipy import ndimage as nd
from PIL import Image
ARGS = sys.argv[1:]; sys.argv = ['x', 'x', 'x', 'x']
exec(open('tools/compose_newchar.py').read().split("if __name__")[0])
NOFACE = True   # faces are drawn by the game (players pick one): sheets get a 6th column = where the face is hidden
OUT = os.environ.get('PCHAR_OUT', 'public/assets/pchar'); W, HH, DY = 126, 120, 24; S = .235; FEET = (63.0, 118.83)
ROWS = [('down0', 1, 'front'), ('down1', 0, 'front'), ('down2', 2, 'front'), ('up0', 4, 'back'), ('up1', 3, 'back'), ('left0', 7, 'side'), ('left1', 6, 'side'), ('left2', 8, 'side')]
ROWS += [('r' + n, i + 9, v) for n, i, v in ROWS]   # 🙌 arms raised (carrying on the head): rows 4-6 of the art
STYLE = {'m': 'm_spiky', 'f': 'f_bob'}
if os.environ.get('HAIR'): STYLE = {'m': os.environ['HAIR'], 'f': os.environ['HAIR']}   # (one style on the plain body: tools/build_hairs.py)
# head flag per art sheet: - bald (hair + face added) · H hat (hair under it) · X hat taken off · G small headwear over hair/face
# K mask over the mouth · O hood (face, no hair) · M covers the whole head
FLAG = dict(admin='M', bball='X', bear='M', capyhood='O', sharkhood='O', sharkhood_f='O', lotto='X', hooded='O', cathood='O', catsuit='O', chicken='O', dino='O', duckhood='O', fbunny='O', foxhood='O',
  fphasin='G', froghood='O', hiphop='X', kitsune='G', martial='G', panda='O', penghood='O', photog='X', pigpj='O', raincoat='O', santa='H',
  scrubs='K', skater='X', surf='G', swim='G', thief='O', winter='X', police='H', captain='H',
  unihood='O', alien='M', alien2='M', angel='A', cowboy='H', cyber317='G', devil='G', dragonemp='G', fortune='O', knight='M', magician='H',
  maid='G', pharaoh='O', pirate='H', reaper='M', royalking='X', vampire='X', viking='H', windgod='G', witch='H', smilemask='M', bearkid='O', mnew='M', ajdang='M', jhong='M')
# game sheet -> (art sheet, hair style); men's sheet <id>, women's f<id>
ART = 'passjan autumnkim barista bball bear beggar bus99 captain capyhood sharkhood cathood catsuit chef chicken chinese coat denim detective dino doctor duckhood explorer farmer fireman fisher flightatt foxhood froghood gala hanbok harajuku hiphop hoodie idol kitsune kstreet lanna loykrathong lukthung martial mchef merchant muaythai office pajama panda passdec penghood photog pigpj pilot police racer raincoat rider rockstar sakurasam santa scout scrubs skater songkran student surf swim tanktop thai thairoyal thief tigerpj tracksuit tuxedo wedding winter admin unihood alien alien2 angel astronaut cowboy cyber317 darkknight devil dragonemp elf fortune knight magician maid pharaoh pirate reaper royalking starmage vampire viking windgod witch brahmin smilemask bearkid mintkid sailor redcoat ssummer frograin sautumn swinter kidstripe kinder mnew ajdang jhong'.split()
FEM_ART = {'passjan': 'fpassjan', 'wedding': 'bride', 'chinese': 'qipao', 'student': 'student_f', 'hanbok': 'fhanbok', 'sharkhood': 'sharkhood_f', 'vampire': 'fvampire', 'thai': 'fthai', 'idol': 'fidol'}   # women's own drawing
SHEETS = {}
for a in ART: SHEETS[a] = (a, 'm'); SHEETS['f' + a] = (FEM_ART.get(a, a), 'f')
OWN_F = ['lukthung', 'swim']   # the women's sheet is made by its own script (tools/lukthung_dress.py, tools/swim_dress.py: run them after this one): never the men's drawing again
for a in OWN_F: SHEETS.pop('f' + a, None)
for a in ('fbunny', 'fchakri', 'fphasin'): SHEETS[a] = (a, 'f')   # women-only outfits
for a in ('monk', 'lotto', 'hooded', 'shamanb'): SHEETS[a] = (a, 'm')   # NPCs only: no women's version (lotto: hat taken off, X; after a rebuild delete the brim specks <40 px in cols 0-3 of every row again)
SHEETS['_base'] = ('plain', 'm'); SHEETS['f'] = ('plain', 'f')   # everyday clothes: shirt + shorts tinted per player
KEY = {'_base': '', 'f': 'f:'}   # (their frames are named down0 / f:down0, not <sheet>:down0)

def skin_mask(a):   # the new body's pale peach skin (248,208,176 and its shading)
  r, g, b = [a[..., i].astype(float) for i in range(3)]; mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b)
  s = (mx - mn) / np.maximum(mx, 1); h = 60 * (g - b) / np.maximum(mx - mn, 1)
  return (r == mx) & (mx > 150) & (s > .19) & (s < .45) & (h > 10) & (h < 36)

OUTLINE = False
BGC = np.array([200., 20., 87.])   # the art's pink-red background
CRIMSON = {'redcoat', 'swinter', 'sautumn', 'kinder', 'ssummer', 'ajdang'}; RC = False   # dark crimson cloth is close to the bg's red: only its outermost edge and the near-black lines are cleaned
def despill(a, band=7, ref=150.):   # JPEG pink: the bg bleeds into outlines (dark pink lines) and edge pixels (pink fringe): take it back out
  op = a[..., 3] > 0; near = op & nd.binary_dilation(~op, iterations=3 if RC else band); a = a.copy()
  c = a[..., :3].astype(float); lum = c @ [.3, .59, .11]; d = np.sqrt(((c - BGC) ** 2).sum(-1))
  pink = (c[..., 0] > c[..., 1] + 25) & (c[..., 2] > c[..., 1] + 10)   # red + blue over green (bg tint); browns/skins have green over blue
  dk = op & (lum < (46 if RC else 95)) & pink   # outlines everywhere (also inside: hair over face, brim over hair): near-neutral dark
  c[dk] = lum[dk, None] + (c[dk] - lum[dk, None]) * .2
  m = near & ~dk & (d > 60) & (d < ref); k = (d[m] / ref)[:, None]; c[m] = np.clip((c[m] - (1 - k) * BGC) / k, 0, 255)
  c[~op] = (34, 26, 30)   # (resizing must not pull the bg colour into the edges)
  a[..., :3] = c.astype(np.uint8); return a
def frame(oim, ofg, i, view, style, flag, plain=False):
  compose(oim, ofg, i, view, style, 0, flag); L = LAST; full = despill(np.array(L['full'])); box = L['box']
  hair = np.zeros(full.shape[:2], float)
  if L['hair'] is not None:   # hair pixels still showing in the finished frame (not under the hat, face or arms)
    hl = np.array(L['hair']).astype(int); hair = ((hl[..., 3] > 40) & (np.abs(full[..., :3].astype(int) - hl[..., :3]).sum(-1) < 24)).astype(float)
  fm = L.get('face'); face = fm if fm is not None else np.zeros(hair.shape, bool)
  sc = S; x0, y0, x1, y1 = box; sw, sh = round((x1 - x0) * sc), round((y1 - y0) * sc)
  def rs(arr, mode):
    return np.array(Image.fromarray(arr).crop(box).resize((sw, sh), mode))
  skv = rs((L['bskin'] * 255).astype(np.uint8), Image.BILINEAR) if L.get('bskin') is not None else None; bsk = skv > 90 if skv is not None else None
  skb = rs((L['bskin_b'] * 255).astype(np.uint8), Image.BILINEAR); bald = rs(despill(np.array(L['bald'])), Image.LANCZOS)
  img = rs(full, Image.LANCZOS); hm = rs((hair * 255).astype(np.uint8), Image.BILINEAR).astype(float) / 255; fcm = rs((face * 255).astype(np.uint8), Image.BILINEAR) > 60
  ring = np.zeros(img.shape[:2], bool)
  if OUTLINE:   # thicker outline (user 20 Dec): one dark pixel round the whole figure, softly at the corners
    op = img[..., 3] > 100; ring = nd.binary_dilation(op, structure=np.ones((3, 3), bool)) & ~op; cross = nd.binary_dilation(op) & ~op
    img = img.copy(); img[ring, :3] = (38, 28, 34); img[ring, 3] = np.where(cross[ring], 255, 150)
  ox = round(FEET[0] - (L['cx'] - x0) * sc); oy = round(FEET[1] - sh + .4)
  global BOX, BSZ, OXY; BOX, BSZ, OXY = box, (sw, sh), (ox, oy)
  cell = np.zeros((HH, W * 8, 4), np.uint8)
  def put(col, arr):
    ys, xs = max(0, -oy), max(0, -ox); ye, xe = min(sh, HH - oy), min(sw, W - ox)
    cell[oy + ys:oy + ye, col * W + ox + xs:col * W + ox + xe] = arr[ys:ye, xs:xe]
  put(0, bald)   # col 0 = no hair: the game draws the hair (col 3, or the style the player picked) over the face
  sm = np.zeros(img.shape, np.uint8); sm[..., :3] = 255; sm[..., 3] = np.where(bald[..., 3] > 0, skb, 0); put(6, sm)   # col 6 = skin (soft at the edges), under any hair too: skin tones
  # col 7 = where a hair style may show (not under a hat, hood, halo, glasses or a swinging arm); the whole frame, not just this figure's box (long hair reaches past it)
  al = Image.fromarray((L['allow'] * 255).astype(np.uint8)); al = np.array(al.resize((round(al.size[0] * sc), round(al.size[1] * sc)), Image.BILINEAR)) > 127
  px_, py_ = round(ox - x0 * sc), round(oy - y0 * sc); am = np.zeros((HH, W, 4), np.uint8)
  ys0, xs0 = max(0, py_), max(0, px_); ys1, xs1 = min(HH, py_ + al.shape[0]), min(W, px_ + al.shape[1])
  if ys1 > ys0 and xs1 > xs0: am[ys0:ys1, xs0:xs1][al[ys0 - py_:ys1 - py_, xs0 - px_:xs1 - px_]] = 255
  cell[:, 7 * W:8 * W] = am
  lum = img[..., 0] * .3 + img[..., 1] * .59 + img[..., 2] * .11; hv = hm > .05
  if hv.any():   # grey hair layer: brightness kept, scaled to the old layers' level (mean ~195) so the tints match
    k = 195 / max(1, lum[hv & (hm > .5)].mean() if (hv & (hm > .5)).any() else lum[hv].mean()); g = np.clip(lum * k, 0, 255).astype(np.uint8)
    hl = np.dstack([g, g, g, (hm * img[..., 3]).astype(np.uint8)]); hl[..., 3][~hv] = 0; put(3, hl)
  dye = (img[..., 3] > 40) & ~ring & (hm < .3) & ~fcm & ~(skin_mask(img) & (bsk if bsk is not None else True))   # skin = skin-coloured AND the bare body showing there
  if plain:   # shirt (white) and shorts (light grey) as grey layers, tinted by the player's colours; no dye mask
    r, g, b = [img[..., i].astype(float) for i in range(3)]; mx = np.maximum(np.maximum(r, g), b); mn = np.minimum(np.minimum(r, g), b)
    grey = (img[..., 3] > 40) & (hm < .3) & ~fcm & ~skin_mask(img) & ((mx - mn) < 28) & (lum > 120)
    for col, m in ((1, grey & (lum >= 198)), (2, grey & (lum < 198))):
      if not m.any(): continue
      k = 233 / lum[m].mean(); gv = np.clip(lum * k, 0, 255).astype(np.uint8); L2 = np.dstack([gv, gv, gv, img[..., 3]]); L2[..., 3][~m] = 0; put(col, L2)
    return cell
  dm = np.zeros(img.shape, np.uint8); dm[dye] = 255; put(4, dm)
  return cell

def face_bits(cell):   # col 5 = face hidden (fringe, brim, glasses); returns [x, y, w, h] of the face in the cell, or 0
  if FACE_AT is None: return 0
  px, py, w2, h2, blk = FACE_AT; x0, y0 = BOX[0], BOX[1]; sc = S
  b = np.array(Image.fromarray((blk * 255).astype(np.uint8)).crop(BOX).resize(BSZ, Image.BILINEAR)) > 100
  ys, xs = max(0, -OXY[1]), max(0, -OXY[0]); ye, xe = min(BSZ[1], HH - OXY[1]), min(BSZ[0], W - OXY[0])
  cell[OXY[1] + ys:OXY[1] + ye, 5 * W + OXY[0] + xs:5 * W + OXY[0] + xe][b[ys:ye, xs:xe]] = 255
  return [round(OXY[0] + (px - x0) * sc, 1), round(OXY[1] + (py - y0) * sc, 1), round(w2 * sc, 1), round(h2 * sc, 1)]

# 🗣️ whole characters, hoods and helmets have no hair standing over the head, so they came out a head shorter than everyone: only their head is drawn bigger
# (user, 25 Dec), the body and the shoulders stay as wide as everybody's. The head is taken from the art at that size (sharp), about the chin.
HEAD = dict(mnew=1.28, jhong=1.25, ajdang=1.22, **{k: 1.25 for k in 'sharkhood_f fortune penghood pharaoh pigpj raincoat thief admin bear reaper smilemask hooded cathood panda bearkid catsuit knight froghood alien dino duckhood foxhood alien2 chicken fbunny sharkhood capyhood unihood'.split()})
FEET_X = 63; CHIN, HALF = 88, {'reaper': 27, 'ajdang': 28}   # the row of the chin; half the widest head where something that is not head stands beside it (a scythe, the neck of a guitar)
def below(c, art, rows):   # long hair under the chin: it grows with the head
  r, g, b = [c[..., i].astype(int) for i in range(3)]; mx, mn = np.maximum(np.maximum(r, g), b), np.minimum(np.minimum(r, g), b); op = c[..., 3] > 100
  if art == 'jhong': m = op & (r - g >= 14) & (r - b >= 6) & (mx < 140); m[CHIN + 9:, 48:79] = False   # (not her skirt)
  elif art == 'ajdang': m = op & (mx - mn < 40) & (mx > 75) & (b >= r - 12); m[CHIN + 8:] = False   # (his hair stops at the shoulders; the white trousers and the guitar's plate are lower)
  else: return np.zeros(op.shape, bool)
  m[:CHIN - 2] = False; m[CHIN + rows:] = False; return m
def big_only(m, n, near=None):   # without loose bits under n pixels (near: only what touches it)
  lb, k = nd.label(m, np.ones((3, 3))); z = nd.sum(m, lb, range(1, k + 1)); ok = 1 + np.where(z >= n)[0]
  if near is not None: ok = np.intersect1d(ok, np.unique(lb[nd.binary_dilation(near)]))
  return np.isin(lb, ok) & m
def head_of(c, k, art, walk=None):   # the head's pixels in a cell drawn k times as big (chin on the same row); walk = the same head with the arms down
  op = c[..., 3] > 0; m = op.copy(); m[CHIN:] = False; w = HALF.get(art, 45) * k; m[:, :max(0, round(FEET[0] - w))] = False; m[:, round(FEET[0] + w) + 1:] = False
  if walk is not None: m &= nd.binary_dilation(walk, iterations=1)
  return m
def hands(A, B):   # the raised hands and sleeves beside the head = what is not there while the arms hang down (B)
  df = np.abs(A.astype(int) - B.astype(int)); m = (A[..., 3] > 100) & ((df[..., :3].sum(2) > 70) | (B[..., 3] < 100)); m[:CHIN - 32] = False; m[CHIN:] = False; m[:, FEET_X - 15:FEET_X + 16] = False
  m &= nd.binary_dilation(nd.binary_opening(m, np.ones((4, 4))), np.ones((3, 3))); low = m.copy(); low[:CHIN - 5] = False   # (an arm reaches down to the shoulder; a hair drawn a little differently does not)
  return big_only(m, 20, low)
def big_head(oim, ofg, i, v, st, fl, art, walk):
  global S; k = HEAD[art]; a = frame(oim, ofg, i, v, st, fl); a_fp = face_bits(a); s0 = S; S = s0 * k
  try: q = frame(oim, ofg, i, v, st, fl); fp = face_bits(q)
  finally: S = s0
  d = round((k - 1) * (FEET[1] - CHIN)); q = np.concatenate([np.zeros((d,) + q.shape[1:], q.dtype), q[:HH - d]]); A, Q = a[:, :W], q[:, :W]
  wa, wq = walk[:2] if walk else (None, None); ha, hq = head_of(A, 1, art, wa), head_of(Q, k, art, wq); own = (ha, hq, A.copy(), q, fp, d) if walk is None else walk
  if walk is not None and art != 'reaper' and v != 'side': q, fp, d = walk[3:]; Q = q[:, :W]; hq = wq.copy()   # arms up: the very same head as with the arms down, no bits of the bigger hands beside it
  arms = (A[..., 3] > 0) & ~nd.binary_dilation(ha, iterations=1); arms[CHIN:] = False; arms = big_only(nd.binary_opening(arms, np.ones((2, 2))), 12)   # hands up beside the head, a scythe: over it
  if walk is None and art not in ('reaper', 'admin'): arms[:] = False
  if walk is not None and art != 'reaper' and v != 'side': arms |= hands(A, walk[2])
  lng = big_only(nd.binary_opening(below(Q, art, 18), np.ones((3, 2) if art == 'jhong' else (2, 2))), 10 if art == 'jhong' else 4, hq); hq |= lng | nd.binary_dilation(lng) & (Q[..., 3] > 0) & (Q[..., :3].max(2) < 62); hq &= ~arms; out = a.copy()
  gone = (A[..., 3] > 0) & ~arms; gone[CHIN - 1:] = False   # (loose bits of the old head's edge)
  if art in HALF and walk is None: gone &= nd.binary_dilation(ha, iterations=1)
  for col in range(8):
    x, y = out[:, col * W:col * W + W], q[:, col * W:col * W + W]; x[(ha | gone) & ~arms] = 0; x[hq] = y[hq]
  return out, ([fp[0], round(fp[1] + d, 1), fp[2], fp[3]] if fp else a_fp), own

def build(sheet):
  global RC; art, g = SHEETS[sheet]; RC = art in CRIMSON; oim, ofg = load(art); fl = FLAG.get(art, '-'); st = STYLE[g]
  cells = []; fp = []; walk = []
  for n, (_, i, v) in enumerate(ROWS):
    if art in HEAD: c, f, w = big_head(oim, ofg, i, v, st, fl, art, walk[n - 8] if n > 7 else None); walk.append(w)
    else: c = frame(oim, ofg, i, v, st, fl, art == 'plain'); f = face_bits(c)
    fp.append(f); cells.append(c)
  FP[sheet] = fp; out = np.concatenate(cells)
  Image.fromarray(out, 'RGBA').save(f'{OUT}/{sheet}.webp', 'WEBP', lossless=True, method=6)

FP = {}
def main():
  J = json.load(open(f'{OUT}/index.json'))
  if J['h'] == 96:   # old sheets: 24 empty rows above each frame, once
    for fn in sorted(os.listdir(OUT)):
      if not fn.endswith('.webp'): continue
      im = Image.open(f'{OUT}/{fn}').convert('RGBA'); n = im.size[1] // 96; o = Image.new('RGBA', (im.size[0], n * HH))
      for r in range(n): o.paste(im.crop((0, r * 96, im.size[0], r * 96 + 96)), (0, r * HH + DY))
      o.save(f'{OUT}/{fn}', 'WEBP', lossless=True, method=6)
    J['h'] = HH; J['feet'] = [J['feet'][0], J['feet'][1] + DY]
  todo = ARGS or list(SHEETS)
  for s in todo: build(s); print(s, flush=True)
  if J['h'] == HH and ARGS:   # several builds at once (xargs -P): write the index one after the other, on top of what the others wrote
    import fcntl; lock = open(__file__); fcntl.flock(lock, fcntl.LOCK_EX); K = json.load(open(f'{OUT}/index.json'))
    if K['h'] == HH: J = K
  J['at'] = {k: v for k, v in J['at'].items() if v[0] not in todo}
  for s in todo:
    for r, (n, _, _) in enumerate(ROWS): J['at'][KEY.get(s, s + ':') + n] = [s, r]
  J['fp'] = {**J.get('fp', {}), **FP}   # per sheet: face [x, y, w, h] in each of the 8 frames (0 = none)
  J['nw'] = sorted(set(J.get('nw', [])) | set(todo))
  J['hs'] = {**J.get('hs', {}), **{s: STYLE[SHEETS[s][1]] for s in todo}}   # each sheet's own hair style (col 3)   # sheets of the new body (pale skin, own faces)
  tmp = f'{OUT}/index.json.{os.getpid()}'
  with open(tmp, 'w') as f: json.dump(J, f, ensure_ascii=False, separators=(',', ':'))
  os.replace(tmp, f'{OUT}/index.json')   # never half written for another build

if __name__ == '__main__': main()
