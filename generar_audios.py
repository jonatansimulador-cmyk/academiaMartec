# -*- coding: utf-8 -*-
"""
Genera las voces del cliente (Roberto) con voz neural en español, una por cada objeción.
Lee las frases y emociones directamente de objeciones.html y crea audio/obj_01.mp3 ... obj_20.mp3
(objeciones.html los reproduce solos; si falta uno, usa la voz del navegador).

USO (necesita internet solo una vez, para generar):
    pip install edge-tts
    python generar_audios.py

Pon este archivo en la misma carpeta que objeciones.html. Para cambiar una frase o emoción,
edita objeciones.html y vuelve a ejecutar.
"""
import asyncio, os, re, sys

try:
    import edge_tts
except ImportError:
    sys.exit("Falta la librería. Ejecuta primero:  pip install edge-tts")

# Voz masculina peruana. Alternativas: es-MX-JorgeNeural, es-CO-GonzaloNeural, es-US-AlonsoNeural
VOZ = "es-PE-AlexNeural"

# rate = velocidad, pitch = tono, volume = volumen (todos relativos a la voz normal)
EMOCIONES = {
    "neutral":     dict(rate="+0%",   pitch="+0Hz",   volume="+10%"),
    "alegre":      dict(rate="+12%",  pitch="+12Hz",  volume="+20%"),
    "triste":      dict(rate="-15%",  pitch="-10Hz",  volume="+10%"),
    "llorando":    dict(rate="-20%",  pitch="+8Hz",   volume="+10%"),
    "preocupado":  dict(rate="+8%",   pitch="+6Hz",   volume="+15%"),
    "asustado":    dict(rate="+20%",  pitch="+15Hz",  volume="+25%"),
    "molesto":     dict(rate="+8%",   pitch="-2Hz",   volume="+35%"),
    "fastidiado":  dict(rate="+0%",   pitch="-6Hz",   volume="+20%"),
    "furioso":     dict(rate="+15%",  pitch="+8Hz",   volume="+60%"),
    "gritando":    dict(rate="+20%",  pitch="+18Hz",  volume="+90%"),
    "desconfiado": dict(rate="-8%",   pitch="-8Hz",   volume="+15%"),
    "resentido":   dict(rate="+0%",   pitch="-4Hz",   volume="+30%"),
    "resignado":   dict(rate="-15%",  pitch="-8Hz",   volume="+10%"),
    "frio":        dict(rate="-5%",   pitch="-12Hz",  volume="+20%"),
}

def ajustar_texto(texto, emocion):
    """Pequeños retoques de puntuación para que la voz suene más natural."""
    t = texto.strip()
    if emocion in ("gritando", "furioso"):
        t = t.replace(".", "!").replace(",", ",") 
        if not t.endswith("!"): t += "!"
    if emocion == "llorando":
        t = "Ay... " + t.replace(", ", "... ")
    if emocion in ("triste", "resignado"):
        t = t.replace(", ", "... ")
    return t

def leer_objeciones(ruta_html):
    html = open(ruta_html, encoding="utf-8").read()
    patron = re.compile(r'\{\s*t:\s*"(.*?)",\s*e:\s*"(.*?)",\s*q:\s*"(.*?)"\s*,\s*a:', re.S)
    return patron.findall(html)

async def main():
    base = os.path.dirname(os.path.abspath(__file__))
    html = os.path.join(base, "objeciones.html")
    if not os.path.exists(html):
        sys.exit("No encuentro objeciones.html en esta carpeta.")
    items = leer_objeciones(html)
    if not items:
        sys.exit("No pude leer las objeciones de objeciones.html")
    salida = os.path.join(base, "audio")
    os.makedirs(salida, exist_ok=True)

    for i, (titulo, emocion, frase) in enumerate(items, 1):
        p = EMOCIONES.get(emocion, EMOCIONES["neutral"])
        archivo = os.path.join(salida, f"obj_{i:02d}.mp3")
        texto = ajustar_texto(frase, emocion)
        print(f"[{i:02d}/{len(items)}] {titulo} ({emocion}) -> {os.path.basename(archivo)}")
        com = edge_tts.Communicate(texto, VOZ, rate=p["rate"], pitch=p["pitch"], volume=p["volume"])
        await com.save(archivo)
    print("\nListo. Sube/copia la carpeta 'audio' junto a objeciones.html.")

if __name__ == "__main__":
    asyncio.run(main())
