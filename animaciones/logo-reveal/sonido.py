"""Efectos de sonido del logo reveal, sintetizados y sincronizados con index.html.

Uso: python3 animaciones/logo-reveal/sonido.py  → genera sonido.wav (48 kHz, estéreo, 5,2 s).
render.mjs lo mezcla en los MP4. Los tiempos salen de las mismas constantes que la animación:
  · la «r» sube (0,25–1,15 s): soplido suave que se abre de grave a agudo
  · el punto cae (0,95 s) y rebota: aire que se acerca y un «toc» por golpe, según la fuerza
  · despliegue (2,75–3,85 s): barrido que cruza de izquierda a derecha, siguiendo el texto
  · cierre (3,85 s): acorde breve tipo campana y un golpe grave suave, que se apaga solo
"""

import math
import os
import struct
import wave

import numpy as np

SR = 48000
DURACION = 5.2
N = int(SR * DURACION)
rng = np.random.default_rng(7)  # semilla fija: el sonido sale igual en cada render

# --- Tiempos (copiados de index.html) ---------------------------------------
R_INICIO, R_FIN = 0.25, 1.15
CAE = 0.95
DESPLIEGA, FIN_DESPLIEGUE = 2.75, 3.85


def golpes_del_punto():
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
                out.append((CAE + t, min(1.0, v / 3000)))
                v = -v * rebote
            else:
                v = 0
    return out


# --- Herramientas -----------------------------------------------------------
def tiempo(n):
    return np.arange(n) / SR


def ruido(n):
    # Ruido rosado aproximado (Voss sencillo con medias móviles) para que no suene áspero.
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


mezcla = np.zeros((N, 2))


def poner(señal, t0, ganancia=1.0, paneo=0.0):
    """Suma una señal mono (o un par L/R) en el tiempo t0. paneo: -1 izquierda, 1 derecha."""
    i = int(t0 * SR)
    if señal.ndim == 1:
        p = np.broadcast_to(np.asarray(paneo, dtype=float), señal.shape)
        ang = (p + 1) * np.pi / 4
        señal = np.stack([señal * np.cos(ang), señal * np.sin(ang)], axis=1)
    fin = min(N, i + len(señal))
    mezcla[i:fin] += señal[: fin - i] * ganancia


# --- 1. La «r» sube: soplido que se abre ------------------------------------
n = int((R_FIN - R_INICIO + 0.35) * SR)
x = tiempo(n) / (n / SR)
s = pasabanda(ruido(n), 250 + 2200 * x**1.6, 2.2)
s *= envolvente(n, 0.75, 0.45, 1.8)
poner(s, R_INICIO - 0.05, 0.85, paneo=0.08)

# --- 2. El punto cae y golpea ------------------------------------------------
golpes = golpes_del_punto()
t_primero = golpes[0][0]
n = int((t_primero - CAE) * SR)
x = tiempo(n) / (n / SR)
s = pasabanda(ruido(n), 900 + 2600 * x**2, 3.0) * x**2.5  # aire que se acerca
s[-int(0.01 * SR):] *= np.linspace(1, 0, int(0.01 * SR))  # sin corte seco
poner(s, CAE, 0.5, paneo=-0.18)

for k, (t, fuerza) in enumerate(golpes):
    n = int(0.45 * SR)
    tt = tiempo(n)
    # Cuerpo grave con caída de tono (el «tump»).
    frec = 70 + 130 * np.exp(-tt * 38)
    cuerpo = np.sin(2 * np.pi * np.cumsum(frec) / SR) * np.exp(-tt * (14 + 6 * k))
    # «Toc» de madera: un parcial medio que se apaga rápido; sube un poco en cada rebote.
    toc = np.sin(2 * np.pi * (780 + 140 * k) * tt) * np.exp(-tt * 55)
    # Chasquido inicial muy corto.
    click = pasaaltos(rng.standard_normal(n), 2500) * np.exp(-tt * 400)
    s = cuerpo * 0.9 + toc * 0.35 + click * 0.18
    poner(s, t - 0.002, 0.95 * fuerza**0.8, paneo=-0.18)

# --- 3. Despliegue: barrido de izquierda a derecha ---------------------------
n = int((FIN_DESPLIEGUE - DESPLIEGA + 0.5) * SR)
x = np.clip(tiempo(n) / (FIN_DESPLIEGUE - DESPLIEGA), 0, 1)
curva = np.where(x < 0.5, 8 * x**4, 1 - (-2 * x + 2) ** 4 / 2)  # la misma inOutQuart del movimiento
s = pasabanda(ruido(n), 350 + 3800 * curva, 1.8)
s *= np.sin(np.pi * np.clip(tiempo(n) / (FIN_DESPLIEGUE - DESPLIEGA + 0.15), 0, 1)) ** 1.5
poner(s, DESPLIEGA - 0.05, 0.95, paneo=-0.6 + 1.2 * curva)

# --- 4. Cierre: acorde tipo campana + golpe grave ----------------------------
t0 = FIN_DESPLIEGUE - 0.04
n = N - int(t0 * SR)
tt = tiempo(n)
campana = np.zeros(n)
# Mi mayor con novena (E5, G#5, B5, F#6): luminoso pero sobrio. Parciales inarmónicos suaves.
for frec, amp, dec in [(659.25, 1.0, 1.6), (830.6, 0.55, 1.9), (987.8, 0.7, 2.2), (1480.0, 0.25, 2.8), (2637.0, 0.12, 5.0)]:
    campana += amp * np.sin(2 * np.pi * frec * tt + rng.uniform(0, 6.28)) * np.exp(-tt * dec)
campana *= np.clip(tt / 0.006, 0, 1)  # ataque sin clic
# Leve ensanche estéreo: un canal llega 9 ms después.
retardo = int(0.009 * SR)
izq = campana
der = np.concatenate([np.zeros(retardo), campana[:-retardo]])
poner(np.stack([izq, der], axis=1) * 0.22, t0)
grave = np.sin(2 * np.pi * np.cumsum(55 + 40 * np.exp(-tt * 20)) / SR) * np.exp(-tt * 3.5)
poner(grave * np.clip(tt / 0.004, 0, 1), t0, 0.55)

# --- Final: normalizar y fundido -------------------------------------------
fundido = int(0.35 * SR)
mezcla[-fundido:] *= np.linspace(1, 0, fundido)[:, None] ** 2
mezcla /= np.max(np.abs(mezcla)) / 10 ** (-1 / 20)  # pico a −1 dBFS

salida = os.path.join(os.path.dirname(os.path.abspath(__file__)), "sonido.wav")
with wave.open(salida, "wb") as w:
    w.setnchannels(2)
    w.setsampwidth(2)
    w.setframerate(SR)
    w.writeframes((mezcla * 32767).astype("<i2").tobytes())
print("listo:", os.path.basename(salida), [round(t, 3) for t, _ in golpes])
