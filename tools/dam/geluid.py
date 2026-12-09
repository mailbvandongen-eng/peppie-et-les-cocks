# python -I tools/dam/geluid.py <werkmap>   (ffmpeg op het pad)
# Geluid van de stuw (R24): een echte opname van water dat over een stuw valt, als naadloze lus, mono en klein -> assets/geluid/stuw.mp3.
# Bron: "Tellisford Weir Dec 2017" van fromesound, Freesound #413737 (CC0), de voorbeeld-mp3 (128 kbit/s) van Freesound.
# Gekozen stuk: 69,1-82,1 s (het rustigste venster van 13 s: kleinste schommeling in luidheid, geen losse geluiden; gemeten met 0,1 s-blokjes).
# Lus: 12 s, de laatste seconde wordt over de eerste gelegd (gelijk-vermogen-overgang), zodat het eind naadloos in het begin overgaat.
# Lichte bewerking: onder 40 Hz weg (wind/trillen) en boven 9 kHz zachter (de opname is van dichtbij en erg scherp; een grote stuw op
# afstand klinkt voller), dan op -20 LUFS (het spel zet het volume op afstand zelf). Mono, 44,1 kHz, 64 kbit/s.
import sys, os, subprocess, wave, urllib.request
import numpy as np

ID, URL = 413737, 'https://cdn.freesound.org/previews/413/413737_5050122-hq.mp3'
BEGIN, LUS, OVER, SR = 69.1, 12.0, 1.0, 44100
W = sys.argv[1]; os.makedirs(W, exist_ok=True); UIT = os.path.join(os.path.dirname(__file__), '..', '..', 'assets', 'geluid', 'stuw.mp3')
mp3, wav, lus = os.path.join(W, f'{ID}.mp3'), os.path.join(W, f'{ID}.wav'), os.path.join(W, 'stuw-lus.wav')
if not os.path.exists(mp3):
    urllib.request.urlretrieve(URL, mp3)
subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', mp3, '-ac', '1', '-ar', str(SR), wav], check=True)
w = wave.open(wav); x = np.frombuffer(w.readframes(w.getnframes()), np.int16).astype(np.float32) / 32768
a, n, o = int(BEGIN * SR), int(LUS * SR), int(OVER * SR)
stuk = x[a:a + n + o].copy()
t = np.linspace(0, np.pi / 2, o)
uit = stuk[:n].copy(); uit[:o] = stuk[:o] * np.sin(t) + stuk[n:n + o] * np.cos(t)     # begin in, staart (na de lus) uit
with wave.open(lus, 'wb') as v:
    v.setnchannels(1); v.setsampwidth(2); v.setframerate(SR); v.writeframes((np.clip(uit, -1, 1) * 32767).astype(np.int16).tobytes())
flt = 'highpass=f=40,highshelf=f=9000:g=-6'
m = subprocess.run(['ffmpeg', '-hide_banner', '-i', lus, '-af', f'{flt},loudnorm=I=-20:TP=-2:LRA=7:print_format=summary', '-f', 'null', '-'], capture_output=True, text=True).stderr
gem = lambda k: m.split(k)[1].split()[0]
norm = f"loudnorm=I=-20:TP=-2:LRA=7:measured_I={gem('Input Integrated:')}:measured_TP={gem('Input True Peak:')}:measured_LRA={gem('Input LRA:')}:measured_thresh={gem('Input Threshold:')}:linear=true"
subprocess.run(['ffmpeg', '-hide_banner', '-loglevel', 'error', '-y', '-i', lus, '-af', f'{flt},{norm}', '-ac', '1', '-ar', str(SR), '-b:a', '64k', UIT], check=True)
print('stuw.mp3', os.path.getsize(UIT), 'bytes')
