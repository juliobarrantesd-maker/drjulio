#!/usr/bin/env python3
"""
Organizador de biblioteca multimedia — Mi Multimedia
=====================================================

Detecta películas, series, música y videos; propone nombres ordenados;
crea la estructura de carpetas que usan Jellyfin, Plex o Infuse; encuentra
duplicados y puede vigilar las carpetas para mantener todo al día.

NUNCA BORRA NADA:
  * Sin --aplicar solo muestra lo que haría (simulación).
  * Con --aplicar COPIA los archivos (modo por defecto). Tus originales quedan intactos.
  * Los duplicados solo se reportan en duplicados.csv; tú decides qué hacer.
  * Si un archivo ya existe en el destino, no se sobrescribe.

Uso:
  python organizador.py ORIGEN [ORIGEN ...] DESTINO [--aplicar] [--modo copiar|enlazar|mover]
                        [--vigilar MINUTOS]

  --modo enlazar  crea enlaces duros (no ocupa espacio extra; ORIGEN y DESTINO en el mismo disco).
  --modo mover    mueve en vez de copiar (tampoco borra: el archivo sigue existiendo en su nuevo lugar).
                  Todo queda en registro.csv por si quieres revertirlo con --deshacer.
  --deshacer registro.csv   devuelve los archivos movidos a su lugar original.

Opcional: `pip install mutagen` para leer artista, álbum y número de pista de la música.
Las portadas y sinopsis las descarga Jellyfin automáticamente desde fuentes abiertas
(TheMovieDB, MusicBrainz) cuando la carpeta queda organizada así.

Requiere Python 3.8+ y no necesita internet.
"""
import argparse
import csv
import hashlib
import os
import re
import shutil
import sys
import time
from datetime import datetime
from pathlib import Path

VIDEO = {'.mp4', '.m4v', '.mov', '.webm', '.mkv', '.avi', '.wmv', '.flv', '.mpg', '.mpeg', '.3gp', '.ts', '.ogv'}
AUDIO = {'.mp3', '.m4a', '.aac', '.wav', '.flac', '.ogg', '.oga', '.opus', '.wma', '.aif', '.aiff', '.m4b'}
SUBS = {'.srt', '.vtt', '.ass', '.ssa', '.sub'}
JUNK = re.compile(r'\b(2160p|1080p|720p|480p|4k|uhd|hdr|x26[45]|h\.?26[45]|hevc|bluray|blu-ray|brrip|bdrip|webrip|web-?dl|hdtv|dvdrip|xvid|aac|ac3|dts|proper|repack|extended|latino|castellano|dual|multi)\b.*$', re.I)
SERIE1 = re.compile(r'^(.*?)[\s._-]*[Ss](\d{1,2})[\s._-]*[Ee](\d{1,3})')
SERIE2 = re.compile(r'^(.*?)[\s._-]+(\d{1,2})x(\d{2,3})\b')
PELI = re.compile(r'^(.*?)[\s._(\[-]+((?:19|20)\d{2})(?:[\s._)\]-]|$)')
PROHIBIDOS = re.compile(r'[<>:"/\\|?*\x00-\x1f]')


def limpiar(s):
    s = re.sub(r'[._]+', ' ', s)
    s = re.sub(r'\[[^\]]*\]', ' ', s)
    s = JUNK.sub('', s)
    s = re.sub(r'\s+', ' ', s).strip(' -')
    return s


def seguro(s):
    """Nombre válido para Windows, macOS y Linux."""
    s = PROHIBIDOS.sub('', s).strip(' .')
    return s or 'Sin nombre'


def titulo(s):
    return ' '.join(w[:1].upper() + w[1:] for w in s.split())


def etiquetas_audio(ruta):
    try:
        from mutagen import File as MFile  # opcional
        m = MFile(str(ruta), easy=True)
        if not m:
            return {}
        g = lambda k: (m.get(k) or [''])[0].strip()
        pista = re.match(r'\d+', g('tracknumber') or '')
        return {'artista': g('albumartist') or g('artist'), 'album': g('album'),
                'titulo': g('title'), 'pista': int(pista.group()) if pista else 0}
    except Exception:
        return {}


def clasificar(ruta: Path):
    """Devuelve (tipo, ruta_relativa_destino) o None si no es multimedia."""
    ext = ruta.suffix.lower()
    base = ruta.stem
    if ext in AUDIO:
        t = etiquetas_audio(ruta)
        m = re.match(r'^(?:(\d{1,3})\s*[-.]?\s+)?(.+?)\s+-\s+(.+)$', limpiar(base))
        artista = t.get('artista') or (m.group(2) if m else '') or 'Artista desconocido'
        nombre = t.get('titulo') or (m.group(3) if m else re.sub(r'^\d{1,3}\s*[-.]\s*', '', limpiar(base)))
        album = t.get('album') or 'Sin álbum'
        pista = t.get('pista') or (int(m.group(1)) if m and m.group(1) else 0)
        archivo = (f'{pista:02d} ' if pista else '') + seguro(nombre) + ext
        return 'música', Path('Música', seguro(artista), seguro(album), archivo)
    if ext not in VIDEO:
        return None
    m = SERIE1.match(base) or SERIE2.match(base)
    if m:
        serie = titulo(limpiar(m.group(1))) or 'Serie sin nombre'
        t, e = int(m.group(2)), int(m.group(3))
        resto = limpiar(base[m.end():])
        nombre = f'{seguro(serie)} S{t:02d}E{e:02d}' + (f' - {seguro(resto)}' if resto else '') + ext
        return 'serie', Path('Series', seguro(serie), f'Season {t:02d}', nombre)
    m = PELI.match(base)
    if m and m.group(1).strip():
        peli = f'{seguro(limpiar(m.group(1)))} ({m.group(2)})'
        return 'película', Path('Películas', peli, peli + ext)
    return 'video', Path('Videos', seguro(limpiar(base) or base) + ext)


def subtitulos_de(ruta: Path):
    """Subtítulos junto al video con el mismo nombre (p. ej. Peli.es.srt)."""
    out = []
    for s in ruta.parent.glob(glob_escape(ruta.stem) + '*'):
        if s.suffix.lower() in SUBS and s != ruta:
            sufijo = s.name[len(ruta.stem):]  # ".es.srt"
            out.append((s, sufijo))
    return out


def glob_escape(s):
    return re.sub(r'([\[\]*?])', r'[\1]', s)


def libre(destino: Path, tam: int):
    """No sobrescribir: si existe y es igual (mismo tamaño) se omite; si no, se numera."""
    if not destino.exists():
        return destino, False
    if destino.stat().st_size == tam:
        return destino, True
    n = 2
    while True:
        alt = destino.with_name(f'{destino.stem} ({n}){destino.suffix}')
        if not alt.exists():
            return alt, False
        if alt.stat().st_size == tam:
            return alt, True
        n += 1


def huella(ruta: Path, tam: int):
    """Huella rápida: tamaño + primer y último MB."""
    h = hashlib.sha1(str(tam).encode())
    with open(ruta, 'rb') as f:
        h.update(f.read(1 << 20))
        if tam > 2 << 20:
            f.seek(-(1 << 20), os.SEEK_END)
            h.update(f.read(1 << 20))
    return h.hexdigest()


def transferir(origen: Path, destino: Path, modo: str):
    destino.parent.mkdir(parents=True, exist_ok=True)
    if modo == 'copiar':
        shutil.copy2(origen, destino)
    elif modo == 'enlazar':
        os.link(origen, destino)
    elif modo == 'mover':
        shutil.move(str(origen), str(destino))


def recorrer(origenes, destino: Path):
    destino = destino.resolve()
    for o in origenes:
        for raiz, carpetas, archivos in os.walk(o):
            r = Path(raiz).resolve()
            if r == destino or destino in r.parents:
                carpetas[:] = []
                continue
            carpetas[:] = [c for c in carpetas if not c.startswith('.')]
            for a in archivos:
                if not a.startswith('.'):
                    yield Path(raiz) / a


def una_pasada(args, ya_hechos):
    destino = Path(args.destino)
    plan, por_tam = [], {}
    for ruta in recorrer(args.origen, destino):
        try:
            tam = ruta.stat().st_size
        except OSError:
            continue
        c = clasificar(ruta)
        if not c:
            continue
        por_tam.setdefault(tam, []).append(ruta)
        if str(ruta) in ya_hechos:
            continue
        plan.append((ruta, tam) + c)

    # Duplicados (mismo tamaño y misma huella) — solo se reportan
    dups = []
    for tam, rutas in por_tam.items():
        if len(rutas) < 2 or tam == 0:
            continue
        grupos = {}
        for r in rutas:
            try:
                grupos.setdefault(huella(r, tam), []).append(r)
            except OSError:
                pass
        dups += [g for g in grupos.values() if len(g) > 1]

    conteo, filas = {}, []
    for ruta, tam, tipo, rel in sorted(plan, key=lambda x: str(x[3])):
        final, igual = libre(destino / rel, tam)
        accion = 'ya existe (omitido)' if igual else args.modo if args.aplicar else f'simulación: {args.modo}'
        print(f'[{tipo:8}] {ruta}\n           -> {final}  ({accion})')
        filas.append((datetime.now().isoformat(timespec='seconds'), tipo, str(ruta), str(final), accion))
        conteo[tipo] = conteo.get(tipo, 0) + 1
        if args.aplicar and not igual:
            try:
                subs = subtitulos_de(ruta)  # se buscan antes de mover el video
                transferir(ruta, final, args.modo)
                for s, sufijo in subs:
                    sd, si = libre(final.with_name(final.stem + sufijo), s.stat().st_size)
                    if not si:
                        transferir(s, sd, args.modo)
                        filas.append((filas[-1][0], 'subtítulo', str(s), str(sd), args.modo))
                ya_hechos.add(str(ruta))
            except OSError as e:
                print(f'           ERROR: {e}')
                filas[-1] = filas[-1][:4] + (f'error: {e}',)

    if filas and args.aplicar:
        destino.mkdir(parents=True, exist_ok=True)
        nuevo = not (destino / 'registro.csv').exists()
        with open(destino / 'registro.csv', 'a', newline='', encoding='utf-8-sig') as f:
            w = csv.writer(f)
            if nuevo:
                w.writerow(['fecha', 'tipo', 'origen', 'destino', 'accion'])
            w.writerows(filas)
    if dups:
        destino.mkdir(parents=True, exist_ok=True)
        with open(destino / 'duplicados.csv', 'w', newline='', encoding='utf-8-sig') as f:
            w = csv.writer(f)
            w.writerow(['grupo', 'archivo', 'tamaño (MB)'])
            for i, g in enumerate(dups, 1):
                for r in g:
                    w.writerow([i, str(r), round(r.stat().st_size / 1048576, 1)])

    print('\nResumen:', ', '.join(f'{v} {k}' for k, v in conteo.items()) or 'no hay archivos nuevos')
    if dups:
        print(f'Duplicados: {len(dups)} grupos -> {destino / "duplicados.csv"} (no se borró nada)')
    if not args.aplicar and plan:
        print('Esto fue una SIMULACIÓN. Agrega --aplicar para hacerlo de verdad.')


def deshacer(registro):
    with open(registro, newline='', encoding='utf-8-sig') as f:
        filas = [r for r in csv.DictReader(f) if r['accion'] == 'mover']
    for r in reversed(filas):
        o, d = Path(r['origen']), Path(r['destino'])
        if d.exists() and not o.exists():
            o.parent.mkdir(parents=True, exist_ok=True)
            shutil.move(str(d), str(o))
            print(f'Devuelto: {d} -> {o}')


def main():
    p = argparse.ArgumentParser(description='Organiza tu biblioteca multimedia sin borrar nada.')
    p.add_argument('rutas', nargs='*', help='Una o más carpetas de origen y, al final, la carpeta destino')
    p.add_argument('--aplicar', action='store_true', help='Hacer los cambios (sin esto solo simula)')
    p.add_argument('--modo', choices=['copiar', 'enlazar', 'mover'], default='copiar')
    p.add_argument('--vigilar', type=float, metavar='MINUTOS', help='Repetir cada N minutos para mantener la biblioteca al día')
    p.add_argument('--deshacer', metavar='REGISTRO_CSV', help='Revertir los archivos movidos según registro.csv')
    a = p.parse_args()
    if a.deshacer:
        deshacer(a.deshacer)
        return
    if len(a.rutas) < 2:
        p.error('indica al menos una carpeta de origen y la carpeta destino')
    a.origen, a.destino = a.rutas[:-1], a.rutas[-1]
    for o in a.origen:
        if not Path(o).is_dir():
            p.error(f'no existe la carpeta: {o}')
    hechos = set()
    while True:
        una_pasada(a, hechos)
        if not a.vigilar:
            break
        print(f'\nVigilando… próxima revisión en {a.vigilar:g} min (Ctrl+C para salir)\n')
        try:
            time.sleep(a.vigilar * 60)
        except KeyboardInterrupt:
            break


if __name__ == '__main__':
    main()
