import struct, random, os

def var_length(value):
    buf = bytearray()
    buf.append(value & 0x7F)
    value >>= 7
    while value > 0:
        buf.insert(0, 0x80 | (value & 0x7F))
        value >>= 7
    return bytes(buf)

def midi_event(delta, status, data1, data2=0):
    return var_length(delta) + bytes([status, data1, data2])

def meta_event(delta, meta_type, data):
    return var_length(delta) + b'\xFF' + bytes([meta_type]) + var_length(len(data)) + data

TEMPO_BPM = 128
TICKS_PER_BEAT = 480
NOTES_C_MAJOR = [60, 62, 64, 65, 67, 69, 71, 72]
NOTES_HIGH = [72, 74, 76, 77, 79, 81, 83, 84]
CHORD_PROGRESSION = [[60,64,67],[67,71,74],[64,68,71],[65,69,72]]

random.seed(42)
melody_notes = []
current_time = 0

SECTIONS = [("intro",8),("chorus",8),("verse",8),("chorus",8)]

for section_name, bars in SECTIONS:
    for bar in range(bars):
        for beat in range(4):
            if section_name == "intro":
                note = random.choice([60,64,67])
                duration = TICKS_PER_BEAT
            elif section_name == "chorus":
                note = random.choice(NOTES_HIGH[:5])
                duration = random.choice([TICKS_PER_BEAT//2, TICKS_PER_BEAT])
            else:
                note = random.choice(NOTES_C_MAJOR[:6])
                duration = TICKS_PER_BEAT
            velocity = random.randint(80,110)
            melody_notes.append((current_time, note, duration, velocity))
            current_time += duration

chord_notes = []
chord_time = 0
for section_name, bars in SECTIONS:
    for bar in range(bars):
        chord = CHORD_PROGRESSION[bar % len(CHORD_PROGRESSION)]
        duration = TICKS_PER_BEAT * 4
        for note in chord:
            chord_notes.append((chord_time, note, duration, 70))
        chord_time += duration

drum_notes = []
drum_time = 0
for section_name, bars in SECTIONS:
    for bar in range(bars):
        for step in range(16):
            pos = drum_time + step * (TICKS_PER_BEAT // 4)
            if step % 4 == 0:
                drum_notes.append((pos, 36, TICKS_PER_BEAT//8, 100))
            if step % 4 == 2:
                drum_notes.append((pos, 38, TICKS_PER_BEAT//8, 90))
            if step % 2 == 0:
                drum_notes.append((pos, 42, TICKS_PER_BEAT//8, 60))
        drum_time += TICKS_PER_BEAT * 4

all_events = []
for t,n,d,v in melody_notes:
    all_events.append((t,'note_on',n,v)); all_events.append((t+d,'note_off',n,0))
for t,n,d,v in chord_notes:
    all_events.append((t,'note_on',n,v)); all_events.append((t+d,'note_off',n,0))
for t,n,d,v in drum_notes:
    all_events.append((t,'note_on',n,v)); all_events.append((t+d,'note_off',n,0))
all_events.sort(key=lambda x:x[0])

track_events = []
tempo_us = int(60_000_000 / TEMPO_BPM)
track_events.append((0,'meta_tempo',tempo_us))
track_events.append((0,'meta_track_name',b"Barbie Girls Meow - AI Generated"))
track_events.append((all_events[-1][0]+1000 if all_events else 1000,'meta_end_of_track',b''))
for t,typ,n,v in all_events:
    track_events.append((t,typ,n,v))
track_events.sort(key=lambda x:x[0])

midi_bytes = bytearray()
last_time = 0
for t,typ,*rest in track_events:
    delta = t - last_time
    last_time = t
    if typ=='meta_tempo':
        midi_bytes += meta_event(delta, 0x51, struct.pack('>I',rest[0])[1:])
    elif typ=='meta_track_name':
        midi_bytes += meta_event(delta, 0x03, rest[0])
    elif typ=='meta_end_of_track':
        midi_bytes += meta_event(delta, 0x2F, b'')
    elif typ=='note_on':
        midi_bytes += midi_event(delta, 0x90, rest[0], rest[1])
    elif typ=='note_off':
        midi_bytes += midi_event(delta, 0x80, rest[0], rest[1])

track_chunk = b'MTrk' + struct.pack('>I', len(midi_bytes)) + midi_bytes
header = b'MThd' + struct.pack('>IHHH', 6, 1, 1, TICKS_PER_BEAT)
midi_data = header + track_chunk

output_path = os.path.join(os.path.dirname(os.path.abspath(__file__)), "barbie_meow.mid")
with open(output_path,'wb') as f:
    f.write(midi_data)

print("Готово:", output_path)
print("Размер:", len(midi_data), "байт")
print("Темп:", TEMPO_BPM, "BPM")
print("Открыть в LMMS, FL Studio, Ableton или любом MIDI-плеере")