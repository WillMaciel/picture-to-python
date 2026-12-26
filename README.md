# Picture to Python animation

Turn a picture into an animation made of moving letters, and get the Python code that plays it.

1. Open `index.html` in a browser.
2. Choose what the code makes, an animation (bloom, wave, rain or gather), letters, a message and a color.
3. Download `animation.py` and run it:
   - **A fine video:** up to 400 letters across, saved as `animation.mp4`. Set up once with `python3 -m pip install numpy pillow imageio-ffmpeg`.
   - **A terminal show:** plays in the terminal window. It needs Python 3 and nothing else.

Pictures are never uploaded: everything happens in the browser. The downloaded code contains a small copy of the picture.

## Test

`node test.mjs` checks that the generated Python draws the same frames as the preview. It needs Node, Python 3 and the three packages above.
