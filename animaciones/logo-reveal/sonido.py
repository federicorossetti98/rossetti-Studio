"""Efectos de sonido sintetizados para las animaciones de Rossetti Studio.

Uso:
  python3 sonido.py
      → sonido.wav del logo reveal (5,2 s), con los tiempos de logo-reveal/index.html.
  python3 sonido.py --eventos eventos.json --salida sonido.wav
      → sonoriza la lista de eventos que publica una página (window.EVENTOS), como
        animaciones/agenda-abierta. render.mjs de cada carpeta lo llama solo.

eventos.json: {"duracion": 12, "eventos": [{"tipo": "golpe", "t": 1.43, "fuerza": 0.8}, ...]}
Tipos: soplido (t, fin, ganancia, desde, hasta, paneo) · aire (t, fin, ganancia, paneo)
       golpe (t, fuerza, n, paneo) · barrido (t, fin, ganancia, paneoDesde, paneoHasta)
       campana (t, ganancia) · grave (t, ganancia) · tic (t, ganancia, frec, paneo) · pop (t, ganancia)
"""

import argparse
import json
import math
import os
import wave

import numpy as np

SR = 48000
AQUI = os.path.dirname(os.path.abspath(__file__))
rng = np.random.default_rng(7)  # semilla fija: el sonido sale igual en cada render


# --- Herramientas -----------------------------------------------------------
def tiempo(n):
    return np.arange(n) / SR


def ruido(n):
    # Ruido rosado aproximado (suma de medias móviles) para que no suene áspero.
    blanco = rng.standard_normal(n)
    rosa = np.zeros(n)
    for ancho in (1, 3, 9, 27, 81):
        rosa += np.convolve(blanco, np.ones(ancho) / math.sqrt(ancho), mode="same")
    return rosa / np.max(np.abs(rosa))


def pasabanda(x, frec, q):
    """Filtro de estado variable (Chamberlin) con frecuencia que puede variar por muestra."""
    frec = np.broadcast_to(np.asarray(frec, dtype=float), x.shape)
    f = 2 * np.sin(np.pi * np.minimum(frec, SR / 6) / SR)
    amort = 1 / q
    bajo = banda = 0.0
    out = np.empty_like(x)
    for i in range(len(x)):
        alto = x[i] - bajo - amort * banda
        banda += f[i] * alto
        bajo += f[i] * banda
        out[i] = banda
    return out


def pasaaltos(x, corte):
    a = math.exp(-2 * math.pi * corte / SR)
    out = np.empty_like(x)
    previo_x = previo_y = 0.0
    for i in range(len(x)):
        previo_y = a * (previo_y + x[i] - previo_x)
        previo_x = x[i]
        out[i] = previo_y
    return out


def envolvente(n, ataque, caida, forma=2.0):
    """Sube en `ataque` s y baja en `caida` s (curvas suaves)."""
    t = tiempo(n)
    sube = np.clip(t / max(ataque, 1e-4), 0, 1) ** forma
    baja = np.clip(1 - (t - ataque) / max(caida, 1e-4), 0, 1) ** forma
    return np.where(t < ataque, sube, baja)


def inout(x):
    return np.where(x < 0.5, 8 * x**4, 1 - (-2 * x + 2) ** 4 / 2)


class Mezcla:
    def __init__(self, duracion):
        self.n = int(SR * duracion)
        self.buf = np.zeros((self.n, 2))

    def poner(self, señal, t0, ganancia=1.0, paneo=0.0):
        """Suma una señal mono (o un par L/R) en t0. paneo: -1 izquierda, 1 derecha."""
        i = int(t0 * SR)
        if señal.ndim == 1:
            p = np.broadcast_to(np.asarray(paneo, dtype=float), señal.shape)
            ang = (p + 1) * np.pi / 4
            señal = np.stack([señal * np.cos(ang), señal * np.sin(ang)], axis=1)
        if i < 0:
            señal, i = señal[-i:], 0
        fin = min(self.n, i + len(señal))
        if fin > i:
            self.buf[i:fin] += señal[: fin - i] * ganancia

    # --- Sonidos ---------------------------------------------------------------
    def soplido(self, t, fin, ganancia=0.85, desde=250, hasta=2450, paneo=0.08):
        """Soplido que se abre de grave a agudo (la «r» que sube, un texto que entra)."""
        dur = fin - t
        n = int((dur + 0.35) * SR)
        x = tiempo(n) / (n / SR)
        s = pasabanda(ruido(n), desde + (hasta - desde) * x**1.6, 2.2)
        s *= envolvente(n, dur * 0.83, 0.45, 1.8)
        self.poner(s, t - 0.05, ganancia, paneo)

    def aire(self, t, fin, ganancia=0.5, paneo=-0.18):
        """Aire que se acerca hasta un golpe (algo que cae)."""
        n = int((fin - t) * SR)
        if n <= 0:
            return
        x = tiempo(n) / (n / SR)
        s = pasabanda(ruido(n), 900 + 2600 * x**2, 3.0) * x**2.5
        corte = min(n, int(0.01 * SR))
        s[-corte:] *= np.linspace(1, 0, corte)
        self.poner(s, t, ganancia, paneo)

    def golpe(self, t, fuerza=1.0, n_rebote=0, paneo=-0.18, ganancia=0.95):
        """«Tump» grave + «toc» de madera + chasquido. Sube un poco de tono en cada rebote."""
        n = int(0.45 * SR)
        tt = tiempo(n)
        frec = 70 + 130 * np.exp(-tt * 38)
        cuerpo = np.sin(2 * np.pi * np.cumsum(frec) / SR) * np.exp(-tt * (14 + 6 * n_rebote))
        toc = np.sin(2 * np.pi * (780 + 140 * n_rebote) * tt) * np.exp(-tt * 55)
        click = pasaaltos(rng.standard_normal(n), 2500) * np.exp(-tt * 400)
        s = cuerpo * 0.9 + toc * 0.35 + click * 0.18
        self.poner(s, t - 0.002, ganancia * fuerza**0.8, paneo)

    def barrido(self, t, fin, ganancia=0.95, paneo_desde=-0.6, paneo_hasta=0.6):
        """Barrido que cruza el estéreo con la misma curva inOutQuart del movimiento."""
        dur = fin - t
        n = int((dur + 0.5) * SR)
        x = np.clip(tiempo(n) / dur, 0, 1)
        curva = inout(x)
        s = pasabanda(ruido(n), 350 + 3800 * curva, 1.8)
        s *= np.sin(np.pi * np.clip(tiempo(n) / (dur + 0.15), 0, 1)) ** 1.5
        self.poner(s, t - 0.05, ganancia, paneo_desde + (paneo_hasta - paneo_desde) * curva)

    def campana(self, t, ganancia=0.22, largo=None):
        """Acorde tipo campana (E5, G#5, B5, F#6 + brillo), con un canal 9 ms después."""
        n = int((largo or 4.0) * SR)
        tt = tiempo(n)
        s = np.zeros(n)
        for frec, amp, dec in [(659.25, 1.0, 1.6), (830.6, 0.55, 1.9), (987.8, 0.7, 2.2), (1480.0, 0.25, 2.8), (2637.0, 0.12, 5.0)]:
            s += amp * np.sin(2 * np.pi * frec * tt + rng.uniform(0, 6.28)) * np.exp(-tt * dec)
        s *= np.clip(tt / 0.006, 0, 1)
        retardo = int(0.009 * SR)
        der = np.concatenate([np.zeros(retardo), s[:-retardo]])
        self.poner(np.stack([s, der], axis=1), t, ganancia)

    def grave(self, t, ganancia=0.55):
        n = int(2.5 * SR)
        tt = tiempo(n)
        s = np.sin(2 * np.pi * np.cumsum(55 + 40 * np.exp(-tt * 20)) / SR) * np.exp(-tt * 3.5)
        self.poner(s * np.clip(tt / 0.004, 0, 1), t, ganancia)

    def tic(self, t, ganancia=0.18, frec=1900, paneo=0.0):
        """Tic corto y seco (cada servicio que aparece)."""
        n = int(0.12 * SR)
        tt = tiempo(n)
        s = np.sin(2 * np.pi * frec * tt) * np.exp(-tt * 90) + 0.3 * pasaaltos(rng.standard_normal(n), 4000) * np.exp(-tt * 600)
        self.poner(s, t, ganancia, paneo)

    def pop(self, t, ganancia=0.5):
        """«Pop» redondo con el tono que sube (un botón que aparece)."""
        n = int(0.3 * SR)
        tt = tiempo(n)
        frec = 260 + 420 * (1 - np.exp(-tt * 60))
        s = np.sin(2 * np.pi * np.cumsum(frec) / SR) * np.exp(-tt * 22) * np.clip(tt / 0.003, 0, 1)
        self.poner(s, t, ganancia)

    def guardar(self, salida, fundido=0.35):
        f = int(fundido * SR)
        self.buf[-f:] *= np.linspace(1, 0, f)[:, None] ** 2
        self.buf /= np.max(np.abs(self.buf)) / 10 ** (-1 / 20)  # pico a −1 dBFS
        with wave.open(salida, "wb") as w:
            w.setnchannels(2)
            w.setsampwidth(2)
            w.setframerate(SR)
            w.writeframes((self.buf * 32767).astype("<i2").tobytes())


def sonar(m, eventos):
    for e in eventos:
        e = dict(e)
        tipo = e.pop("tipo")
        if tipo == "barrido":
            e = {"t": e["t"], "fin": e["fin"], "ganancia": e.get("ganancia", 0.95),
                 "paneo_desde": e.get("paneoDesde", -0.6), "paneo_hasta": e.get("paneoHasta", 0.6)}
        if tipo == "golpe" and "n" in e:
            e["n_rebote"] = e.pop("n")
        getattr(m, tipo)(**e)


# --- El logo reveal (tiempos copiados de logo-reveal/index.html) ------------
def golpes_del_punto(cae=0.95):
    """Misma física que la página (paso de 1/600 s): devuelve [(t, fuerza)]."""
    altura, g, rebote = -620.0, 5200.0, 0.42
    y, v, t, dt = altura, 0.0, 0.0, 1 / 600
    out = []
    while t < 3:
        v += g * dt
        y += v * dt
        t += dt
        if y >= 0:
            y = 0
            if abs(v) > 260:
                out.append((cae + t, min(1.0, v / 3000)))
                v = -v * rebote
            else:
                v = 0
    return out


def eventos_reveal():
    golpes = golpes_del_punto()
    ev = [{"tipo": "soplido", "t": 0.25, "fin": 1.15},
          {"tipo": "aire", "t": 0.95, "fin": golpes[0][0]}]
    ev += [{"tipo": "golpe", "t": t, "fuerza": f, "n": k} for k, (t, f) in enumerate(golpes)]
    ev += [{"tipo": "barrido", "t": 2.75, "fin": 3.85},
           {"tipo": "campana", "t": 3.81},
           {"tipo": "grave", "t": 3.81}]
    return ev


if __name__ == "__main__":
    a = argparse.ArgumentParser()
    a.add_argument("--eventos")
    a.add_argument("--salida", default=os.path.join(AQUI, "sonido.wav"))
    args = a.parse_args()
    if args.eventos:
        datos = json.load(open(args.eventos))
        m = Mezcla(datos["duracion"])
        sonar(m, datos["eventos"])
    else:
        m = Mezcla(5.2)
        sonar(m, eventos_reveal())
    m.guardar(args.salida)
    print("listo:", os.path.basename(args.salida))
