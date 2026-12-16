# Aísla las vetas en capturas renderizadas (diferencia con la misma toma sin vetas) y mide el ancho de sus manchas en pantalla. Pulido-08.
# Uso: python3 scripts/medir-vetas-pantalla.py <dir_sin_vetas> <dir_antes> <dir_despues> [salida_dir]
import sys, os, numpy as np
from PIL import Image
A, C, B = sys.argv[1:4]; out = sys.argv[4] if len(sys.argv) > 4 else None
def lum(p): return np.asarray(Image.open(p).convert("RGB"), dtype=np.int16).sum(axis=2)
def runs(mask):
    L = []
    for row in mask:
        d = np.diff(np.concatenate(([0], row.astype(np.int8), [0])))
        s = np.where(d == 1)[0]; e = np.where(d == -1)[0]
        L.extend((e - s).tolist())
    return np.array(L) if L else np.array([0])
for t in ["c-curva-valla", "d-laguna", "d-eje", "g-derrape-cerca"]:
    base = lum(f"{A}/{t}.png"); r = {}
    for n, d in (("antes", C), ("despues", B)):
        diff = lum(f"{d}/{t}.png") - base
        m = diff > 6
        m[:1000] = False  # solo calzada cercana (mitad inferior; HUD fuera: se excluye el 12 % inferior)
        m[1480:] = False
        R = runs(m); lit = m.sum()
        r[n] = (lit / m[1000:1480].size * 100, np.percentile(R[R > 0], 90) if lit else 0, R.max(), (R[R > 60] * 1.0).sum() / max(1, R.sum()) * 100)
        if out:
            os.makedirs(out, exist_ok=True); Image.fromarray((m * 255).astype(np.uint8)).save(f"{out}/{t}-{n}.png")
    print(f"{t}: antes  luz {r['antes'][0]:.1f}% p90 racha {r['antes'][1]:.0f}px max {r['antes'][2]} px, área en rachas>60px {r['antes'][3]:.1f}%")
    print(f"{' '*len(t)}  despues luz {r['despues'][0]:.1f}% p90 racha {r['despues'][1]:.0f}px max {r['despues'][2]} px, área en rachas>60px {r['despues'][3]:.1f}%")
