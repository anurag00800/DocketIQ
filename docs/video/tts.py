# tts.py — make one MP3 per narration line with edge-tts, plus word timings (words.json).
import asyncio, json, os, sys
import edge_tts

HERE = os.path.dirname(os.path.abspath(__file__))
S = json.load(open(os.path.join(HERE, "script.json"), encoding="utf8"))
os.makedirs(os.path.join(HERE, "audio"), exist_ok=True)

async def one(text, path):
    c = edge_tts.Communicate(text, S["voice"], rate=S["rate"], boundary="WordBoundary")
    words, audio = [], bytearray()
    async for ch in c.stream():
        if ch["type"] == "audio":
            audio += ch["data"]
        elif ch["type"] == "WordBoundary":
            words.append({"w": ch["text"], "t": ch["offset"] / 1e7, "d": ch["duration"] / 1e7})
    open(path, "wb").write(audio)
    return words

async def main():
    out = {}
    for si, sc in enumerate(S["scenes"]):
        for li, text in enumerate(sc["lines"]):
            key = f"s{si}_{li}"
            out[key] = await one(text, os.path.join(HERE, "audio", key + ".mp3"))
            print(key, round(out[key][-1]["t"] + out[key][-1]["d"], 2), "s")
    json.dump(out, open(os.path.join(HERE, "words.json"), "w", encoding="utf8"), indent=0)

asyncio.run(main())
