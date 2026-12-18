"""Make analysis/c28_kit_overlay.webp from kit-reference/C28.png.

Cuts kit part C28 out of the grey cutting mat (brightness threshold + morphology,
drops grid lines and specks), crops, halves the resolution and saves WebP with alpha.

Placement in Fig. 1 (patent-pixel units): uniform scale s and no rotation, least-squares
fit of photo top pins -> sheave pivots A, upper knee pins -> axle top, lower knee pins ->
axle heel (gear on the ground). With crop origin (150,1350), size 2300x2070:
    s=0.3572, x=-384.5, y=291.8, width=821.6, height=739.4

    cd ~/workspace-wildcat/grumman-f4f-4-wildcat && python3 analysis/make_kit_overlay.py
"""
import pathlib, cv2, numpy as np
root = pathlib.Path(__file__).resolve().parent.parent
im = cv2.imread(str(root / "kit-reference" / "C28.png"))
x0, y0, x1, y1 = 150, 1350, 2450, 3420
roi = im[y0:y1, x0:x1].copy()
g = cv2.GaussianBlur(cv2.cvtColor(roi, cv2.COLOR_BGR2GRAY), (5, 5), 0)
m = (g > 135).astype(np.uint8) * 255
seed = cv2.morphologyEx(m, cv2.MORPH_OPEN, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (19, 19)))
n, lab, st, _ = cv2.connectedComponentsWithStats(seed)
s2 = np.zeros_like(seed)
for i in range(1, n):
    w, h, a = st[i, 2], st[i, 3], st[i, 4]
    if a < 600 or ((w > 8 * h or h > 8 * w) and a / (w * h) > 0.6 and min(w, h) < 28):
        continue
    s2[lab == i] = 255
grow = cv2.dilate(s2, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (21, 21)))
mask = cv2.morphologyEx(cv2.bitwise_and(m, grow), cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (11, 11)))
n, lab, st, _ = cv2.connectedComponentsWithStats(mask)
keep = np.zeros_like(mask)
for i in range(1, n):
    if st[i, 4] < 5000:
        continue
    ys, xs = np.where(lab == i)
    (_, _), (w, h), _ = cv2.minAreaRect(np.column_stack([xs, ys]).astype(np.float32))
    if min(w, h) < 32 and st[i, 4] / (w * h + 1) > 0.5:
        continue
    keep[lab == i] = 255
keep = cv2.morphologyEx(keep, cv2.MORPH_CLOSE, cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (15, 15)))
rgba = cv2.cvtColor(roi, cv2.COLOR_BGR2BGRA)
rgba[:, :, 3] = cv2.GaussianBlur(keep, (7, 7), 0)
half = cv2.resize(rgba, (1150, 1035), interpolation=cv2.INTER_AREA)
half[95:155, 740:822, 3] = 0   # grid '+' mark beside the right top pin
half[0:450, 975:, 3] = 0       # speck at upper right
out = root / "analysis" / "c28_kit_overlay.webp"
cv2.imwrite(str(out), half, [cv2.IMWRITE_WEBP_QUALITY, 82])
print("wrote", out)
