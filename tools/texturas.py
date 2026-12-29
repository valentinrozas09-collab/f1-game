"""Prepara las fotos de materiales del juego (carpeta texturas/) a partir de Poly Haven (CC0).

Uso: python3 tools/texturas.py CARPETA_TEMPORAL [nombres]   (necesita Pillow y numpy; sin nombres, hace todas)

Cada foto se guarda como variación alrededor de un gris fijo: el color de base lo sigue poniendo
cada circuito. También se le quitan las manchas grandes, que son las que delatan la repetición.
"""
import io, json, os, sys, urllib.request
import numpy as np
from PIL import Image

#        salida      material                 lado  croma  manchas que se quitan (fracción del lado; 0 = ninguna)
MAT = [('asfalto', 'asphalt_pit_lane', 1024, .5, .06),
       ('pasto', 'leafy_grass', 1024, .45, .08),
       ('leca', 'gravel_floor', 1024, .8, .08),
       ('arena', 'coast_sand_01', 1024, .6, .1),
       ('hormigon', 'concrete_wall_007', 512, .5, .2),
       ('revoque', 'painted_plaster_wall', 512, .3, .25),
       ('tejas', 'clay_roof_tiles_02', 512, .5, .25),
       ('seco', 'withered_grass', 512, .5, .08),
       ('baldosas', 'concrete_pavement_02', 512, .6, .3),
       ('chapa', 'box_profile_metal_sheet', 512, .1, .3),
       ('piedra', 'white_sandstone_blocks_02', 512, .6, .3),
       ('ladrillo', 'brick_wall_006', 512, .8, .3)]
MEDIO = .25   # valor lineal que en el sombreador equivale a "sin cambio"
RELIEVE = {'asfalto'}
tmp, sale = sys.argv[1], os.path.join(os.path.dirname(__file__), '..', 'texturas')


def baja(url, nombre):
    r = os.path.join(tmp, nombre)
    if not os.path.exists(r):
        q = urllib.request.Request(url, headers={'User-Agent': 'texturas'})
        with urllib.request.urlopen(q, timeout=60) as f, open(r, 'wb') as o:
            o.write(f.read())
    return Image.open(r)


def borroso(a, s):
    n = a.shape[0]
    f = np.fft.fftfreq(n)
    g = np.exp(-2 * (np.pi * s) ** 2 * (f[:, None] ** 2 + f[None] ** 2))
    return np.stack([np.fft.ifft2(np.fft.fft2(a[..., k]) * g).real for k in range(a.shape[2])], -1)


def lineal(i):
    v = np.asarray(i.convert('RGB'), float) / 255
    return np.where(v <= .04045, v / 12.92, ((v + .055) / 1.055) ** 2.4)


def srgb(v):
    v = np.clip(v, 0, 1)
    return np.where(v <= .0031308, v * 12.92, 1.055 * v ** (1 / 2.4) - .055)


def main():
    os.makedirs(sale, exist_ok=True)
    os.makedirs(tmp, exist_ok=True)
    for n, m, lado, croma, manchas in MAT:
        if len(sys.argv) > 2 and n not in sys.argv[2:]:
            continue
        q = urllib.request.Request(f'https://api.polyhaven.com/files/{m}', headers={'User-Agent': 'texturas'})
        F = json.load(urllib.request.urlopen(q, timeout=30))
        v = lineal(baja(F['Diffuse']['1k']['jpg']['url'], m + '.jpg').resize((lado, lado), Image.LANCZOS))
        v = v / (borroso(v, manchas * lado) if manchas else v.mean((0, 1)))
        luz = v @ [.2126, .7152, .0722]
        v = luz[..., None] + (v - luz[..., None]) * croma
        v = v / v.mean((0, 1)) * MEDIO
        Image.fromarray((srgb(v) * 255 + .5).astype('uint8')).save(f'{sale}/{n}.jpg', quality=80, optimize=True, progressive=True)
        if n in RELIEVE:  # rojo y verde: inclinación; azul: rugosidad
            a = np.asarray(baja(F['nor_gl']['1k']['jpg']['url'], m + '-n.jpg').convert('RGB').resize((lado, lado), Image.LANCZOS)).copy()
            a[..., 2] = np.asarray(baja(F['Rough']['1k']['jpg']['url'], m + '-r.jpg').convert('L').resize((lado, lado), Image.LANCZOS))
            Image.fromarray(a).save(f'{sale}/{n}-relieve.jpg', quality=78, optimize=True, subsampling=0)
            print(n, 'relieve: desvío', a.std((0, 1)).round(1), 'media', a.mean((0, 1)).round(1))
        print(n, m, 'contraste', round(float(luz.std()), 3))


main()
