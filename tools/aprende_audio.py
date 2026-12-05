"""Audios de la pantalla Aprende (pizarrón) con Kokoro, gratis y local.

Lee de vesper_lessons.js las frases en inglés que el pizarrón deja escuchar
(el "en" de cada escena de explanation.demo, o los 3 primeros ejemplos si no
hay demo, más las 6 primeras palabras de vocab y las 4 primeras expresiones)
y escribe assets/audio/aprende/<fnv1a>.mp3. vesper_aprende_pizarron.js calcula
el mismo nombre y, si el archivo no existe, usa la voz del navegador.

Correr con el Python del entorno de Kokoro (fuera del repo):
  C:/Users/josue/Vesper/tts-kokoro/Scripts/python tools/aprende_audio.py
Solo genera los que faltan; --todo los rehace. Voz elegida por Josue: af_heart.
"""
import json, subprocess, sys, tempfile
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
SAL = RAIZ / "assets/audio/aprende"
KOKORO = Path("C:/Users/josue/Vesper/tts-kokoro")
VOZ, VEL = "af_heart", 0.92

JS = r"""
global.window = global; require(process.argv[2]);
const out = new Set();
for (const l of Object.values(window.VESPER_LESSONS)) {
  const ex = l.explanation || {}, secs = ex.sections || [];
  if (!secs.length) continue;
  const sec = k => secs.find(s => s.kind === k) || {};
  if (Array.isArray(ex.demo) && ex.demo.length) ex.demo.forEach(s => s.en && out.add(s.en));
  else (sec("ejemplos").items || []).filter(e => e && e.en).slice(0, 3).forEach(e => out.add(e.en));
  (sec("vocab").items || []).filter(w => w && w.en).slice(0, 6).forEach(w => out.add(w.en));
  (sec("expresiones").items || []).filter(e => e && e.en).slice(0, 4).forEach(e => out.add(e.en));
}
console.log(JSON.stringify([...out]));
"""


def norm(t):
    return " ".join(str(t).split())


def fnv1a(t):
    """El mismo hash que audioName() en vesper_aprende_pizarron.js (sobre UTF-16)."""
    h = 0x811C9DC5
    b = t.encode("utf-16-le")
    for i in range(0, len(b), 2):
        h ^= b[i] | (b[i + 1] << 8)
        h = (h * 0x01000193) & 0xFFFFFFFF
    return format(h, "08x")


def main():
    todo = "--todo" in sys.argv
    with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as f:
        f.write(JS)
    textos = json.loads(subprocess.check_output(["node", f.name, str(RAIZ / "vesper_lessons.js")], text=True, encoding="utf-8"))
    Path(f.name).unlink()
    SAL.mkdir(parents=True, exist_ok=True)
    faltan = [t for t in map(norm, textos) if todo or not (SAL / f"{fnv1a(t)}.mp3").exists()]
    print(f"{len(textos)} frases, {len(faltan)} por generar")
    if not faltan:
        return
    import soundfile as sf
    from kokoro_onnx import Kokoro
    k = Kokoro(str(KOKORO / "modelo/kokoro-v1.0.onnx"), str(KOKORO / "modelo/voices-v1.0.bin"))
    for t in faltan:
        audio, sr = k.create(t, voice=VOZ, speed=VEL, lang="en-us")
        wav = SAL / "_tmp.wav"
        sf.write(wav, audio, sr)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", str(wav), "-ac", "1", "-b:a", "40k",
                        str(SAL / f"{fnv1a(t)}.mp3")], check=True)
        wav.unlink()
    tot = sum(p.stat().st_size for p in SAL.glob("*.mp3"))
    print(f"listo: {len(list(SAL.glob('*.mp3')))} archivos, {tot // 1024} KB")


if __name__ == "__main__":
    main()
