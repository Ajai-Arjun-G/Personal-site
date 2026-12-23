# Gallery paintings

The oil paintings on `/v/gallery` are generated. The finished files are in `public/gallery`, so you only need this to change one.

    pip install numpy scipy opencv-python-headless
    node tools/gallery/sketch.cjs /tmp/sketches                    # flat drawings (needs Playwright), edit sketch.js
    python3 tools/gallery/oil.py /tmp/sketches public/gallery      # brush strokes; add names at the end to redo only some
    python3 tools/gallery/frames.py public/gallery                 # frames, wall and floor
