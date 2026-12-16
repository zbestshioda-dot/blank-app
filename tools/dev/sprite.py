"""Pack same-sized PNG frames left to right and preview as GIF."""
import argparse
from pathlib import Path
from PIL import Image

parser = argparse.ArgumentParser()
parser.add_argument("output", type=Path)
parser.add_argument("frames", nargs="+", type=Path)
args = parser.parse_args()
sheet_path = args.output.with_suffix(".png")
preview = args.output.with_suffix(".gif")
if sheet_path.exists() or preview.exists():
    parser.error("Choose a new output name")
frames = [Image.open(path).convert("RGBA") for path in args.frames]
w, h = frames[0].size
sheet = Image.new("RGBA", (w * len(frames), h))
for i, frame in enumerate(frames):
    if frame.size != (w, h):
        parser.error("Frame dimensions differ")
    sheet.paste(frame, (i * w, 0))
sheet.save(sheet_path)
frames[0].save(preview, save_all=True, append_images=frames[1:], duration=120, disposal=2, loop=0)
