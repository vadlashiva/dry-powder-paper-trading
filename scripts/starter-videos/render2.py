import subprocess, sys, os
from playwright.sync_api import sync_playwright
vid = int(sys.argv[1]); langs = sys.argv[2].split(","); FPS = 30
with sync_playwright() as p:
    b = p.chromium.launch(executable_path="/usr/bin/google-chrome")
    pg = b.new_page(viewport={"width": 540, "height": 960}, device_scale_factor=4/3)
    pg.goto("http://localhost:8766/series.html"); pg.wait_for_timeout(500)
    for lang in langs:
        final = f"final/v{vid}_{lang}.mp4"
        if os.path.exists(final): continue
        d = f"work/v{vid}_{lang}"; os.makedirs(d, exist_ok=True)
        SC = pg.evaluate(f"setup('{lang}',{vid})"); pg.evaluate("document.fonts.ready"); pg.evaluate("render(0)"); pg.wait_for_timeout(300)
        start = 0
        for i, dur in enumerate(SC):
            fin = f"{d}/s{i}.mp4"
            if not os.path.exists(fin):
                tmp = f"{d}/s{i}.tmp.mp4"
                ff = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "image2pipe", "-framerate", str(FPS), "-c:v", "mjpeg", "-i", "-",
                    "-c:v", "libx264", "-preset", "veryfast", "-crf", "26", "-pix_fmt", "yuv420p", "-r", str(FPS), tmp], stdin=subprocess.PIPE)
                prev, img = None, None
                for f in range(dur * FPS):
                    h = pg.evaluate(f"render({start + f / FPS})")
                    if h != prev: img = pg.screenshot(type="jpeg", quality=92); prev = h
                    ff.stdin.write(img)
                ff.stdin.close()
                if ff.wait() == 0: os.replace(tmp, fin)
            start += dur
        with open(f"{d}/list.txt", "w") as fh: fh.writelines(f"file 's{i}.mp4'\n" for i in range(len(SC)))
        total = sum(SC)
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", f"{d}/list.txt", "-i", "music.m4a", "-map", "0:v", "-map", "1:a",
            "-c:v", "copy", "-af", f"afade=t=out:st={total-3}:d=3,loudnorm=I=-16:TP=-1.5:LRA=11", "-c:a", "aac", "-b:a", "96k", "-t", str(total), "-movflags", "+faststart", final + ".tmp.mp4"], check=True)
        os.replace(final + ".tmp.mp4", final)
        print("done", vid, lang, flush=True)
    b.close()
