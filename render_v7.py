"""
v7: Cocking motion is HORIZONTAL (X-axis translation) — like a gun slide.

Phase 1 (no rotation): flat head-on view at angle 0°. P translates horizontally.
  - Phase A (0% → 27%): P slides left from natural position to -2D (cock back), ease-out
  - Phase B (27% → 40%): P snaps right back to natural position with spring (ease-out-back)

Phase 2 overlaps the snap by 400ms: full 360° rotation around Y axis starts
  before the cockback snap fully completes. P still finishes its horizontal snap
  on the original timing, then remains at natural [0, +D] extrusion while
  rotation continues. L stays at [-D, 0] — opposite-directions setup preserved.

L stays put throughout — only P moves during the cocking sequence.
"""
import cairosvg
from PIL import Image
import numpy as np
import io
import math

SVG_TOP = '''<svg width="320" height="320" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M5.34277 0.0118323L8.70599 0.00369896C10.4162 0.00166601 12.0442 -0.0969639 13.5401 0.872753C15.1241 1.89959 15.9207 3.44948 15.9749 5.3215C15.8663 8.39158 13.7167 10.5226 10.6517 10.6685L10.6544 5.32459C8.91847 5.32675 7.07498 5.35961 5.34749 5.32177L5.34277 0.0118323Z" fill="#5F6563"/>
</svg>'''

SVG_BOT = '''<svg width="320" height="320" viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
<path d="M0.0275621 5.32519L5.34766 5.32178L5.34589 10.6582C6.20268 10.6642 7.16827 10.6887 8.01561 10.6566C7.96433 12.3468 8.0042 14.2806 8.00827 15.9918C6.29246 15.9643 4.5053 15.9919 2.78424 15.9954L0.0244141 16L0.0275621 5.32519Z" fill="#5F6563"/>
</svg>'''

CANVAS_W, CANVAS_H = 600, 480
SIZE = 320
DEPTH = 80
NUM_FRAMES = 75
FRAME_MS = 50
START_DELAY_MS = 250
START_DELAY_FRAMES = round(START_DELAY_MS / FRAME_MS)
TOTAL_FRAMES = NUM_FRAMES + START_DELAY_FRAMES

T_PHASE_A_END = 0.27
T_ANIM1_END = 0.40
T_ROTATION_START_SHIFT_MS = 400
ROTATION_SPEED_MULTIPLIER = 1.25
T_ROTATION_START = T_ANIM1_END - (T_ROTATION_START_SHIFT_MS / (NUM_FRAMES * FRAME_MS))

# Horizontal cock-back amount (in pixels)
COCK_DISTANCE = DEPTH  # 80px to the left

LOGO_RGB = np.array([95, 101, 99], dtype=np.float32)


def render_svg(svg):
    png = cairosvg.svg2png(bytestring=svg.encode(), output_width=SIZE, output_height=SIZE)
    return np.array(Image.open(io.BytesIO(png)).convert("RGBA"))


top_arr = render_svg(SVG_TOP)
bot_arr = render_svg(SVG_BOT)


def ease_out_cubic(x):
    x = max(0.0, min(1.0, x))
    return 1 - (1 - x) ** 3


def ease_out_back(x):
    x = max(0.0, min(1.0, x))
    c1 = 1.70158
    c3 = c1 + 1
    return 1 + c3 * (x - 1) ** 3 + c1 * (x - 1) ** 2


def get_state(t):
    """Returns (p_x_offset, rotation_deg) for normalized time t."""
    if t < T_PHASE_A_END:
        # Phase A: cock back (slide left), 0 → -COCK_DISTANCE
        progress = t / T_PHASE_A_END
        x_offset = -ease_out_cubic(progress) * COCK_DISTANCE
    elif t < T_ANIM1_END:
        # Phase B: snap forward (slide right), -COCK_DISTANCE → 0 with spring
        progress = (t - T_PHASE_A_END) / (T_ANIM1_END - T_PHASE_A_END)
        x_offset = -COCK_DISTANCE + ease_out_back(progress) * COCK_DISTANCE
    else:
        # After snap completes, P stays at natural position.
        x_offset = 0.0

    if t < T_ROTATION_START:
        rotation = 0.0
    else:
        # Rotation overlaps the final snap and completes faster than the base timeline.
        progress = min(
            ((t - T_ROTATION_START) / (1 - T_ROTATION_START)) * ROTATION_SPEED_MULTIPLIER,
            1.0,
        )
        rotation = ease_out_cubic(progress) * 360.0

    return x_offset, rotation


def render_prism(shape_arr, z_min, z_max, cos_a, sin_a):
    H, W = shape_arr.shape[:2]
    mask = shape_arr[:, :, 3] > 30
    ys, xs = np.where(mask)
    if len(ys) == 0:
        return None, 0, 0
    xs_c = xs.astype(np.float32) - W / 2.0
    
    proj_a = xs_c * cos_a + z_min * sin_a
    proj_b = xs_c * cos_a + z_max * sin_a
    sx_lo = np.minimum(proj_a, proj_b)
    sx_hi = np.maximum(proj_a, proj_b)
    
    g_min = float(sx_lo.min())
    g_max = float(sx_hi.max())
    canvas_w_local = int(np.ceil(g_max - g_min)) + 2
    
    x_lo_local = np.floor(sx_lo - g_min).astype(np.int32)
    x_hi_local = np.ceil(sx_hi - g_min).astype(np.int32) + 1
    np.clip(x_lo_local, 0, canvas_w_local, out=x_lo_local)
    np.clip(x_hi_local, 0, canvas_w_local, out=x_hi_local)
    
    delta_arr = np.zeros((H, canvas_w_local + 1), dtype=np.int32)
    np.add.at(delta_arr, (ys, x_lo_local), 1)
    np.add.at(delta_arr, (ys, x_hi_local), -1)
    side_filled = delta_arr.cumsum(axis=1)[:, :canvas_w_local] > 0
    
    side_bright = 0.45 + 0.20 * (1.0 - abs(cos_a))
    rgba = np.zeros((H, canvas_w_local, 4), dtype=np.float32)
    rgba[side_filled, :3] = LOGO_RGB * side_bright
    rgba[side_filled, 3] = 255
    
    front_z = z_max if cos_a >= 0 else z_min
    new_w = max(2, int(round(W * abs(cos_a))))
    src = shape_arr if cos_a >= 0 else shape_arr[:, ::-1, :].copy()
    face_img = Image.fromarray(src)
    face = np.array(face_img.resize((new_w, H), Image.LANCZOS)).astype(np.float32)
    face_bright = 0.70 + 0.30 * abs(cos_a)
    face[:, :, :3] *= face_bright
    np.clip(face, 0, 255, out=face)
    
    face_center_local = front_z * sin_a - g_min
    face_x_left = int(round(face_center_local - new_w / 2.0))
    
    x0 = max(0, face_x_left)
    x1 = min(canvas_w_local, face_x_left + new_w)
    if x1 > x0:
        sx0 = x0 - face_x_left
        sx1 = sx0 + (x1 - x0)
        face_a = face[:, sx0:sx1, 3:4] / 255.0
        face_rgb = face[:, sx0:sx1, :3]
        base_rgb = rgba[:, x0:x1, :3]
        base_a = rgba[:, x0:x1, 3:4] / 255.0
        out_a = face_a + base_a * (1 - face_a)
        out_rgb = np.where(
            out_a > 1e-6,
            (face_rgb * face_a + base_rgb * base_a * (1 - face_a)) / np.maximum(out_a, 1e-6),
            0,
        )
        rgba[:, x0:x1, :3] = out_rgb
        rgba[:, x0:x1, 3:4] = out_a * 255
    
    canvas_x_left = int(round(CANVAS_W / 2 + g_min))
    avg_z_screen = (z_min + z_max) / 2.0 * cos_a
    return rgba, canvas_x_left, avg_z_screen


def composite(canvas, prism_rgba, x_left):
    if prism_rgba is None:
        return
    h, w = prism_rgba.shape[:2]
    cy = (CANVAS_H - h) // 2
    x0 = max(0, x_left); x1 = min(CANVAS_W, x_left + w)
    if x1 <= x0: return
    sx0 = x0 - x_left; sx1 = sx0 + (x1 - x0)
    y0 = max(0, cy); y1 = min(CANVAS_H, cy + h)
    if y1 <= y0: return
    sy0 = y0 - cy; sy1 = sy0 + (y1 - y0)
    src = prism_rgba[sy0:sy1, sx0:sx1, :]
    a = src[:, :, 3:4] / 255.0
    rgb = src[:, :, :3]
    cs = canvas[y0:y1, x0:x1, :].astype(np.float32)
    out = a * rgb + (1 - a) * cs
    canvas[y0:y1, x0:x1, :] = np.clip(out, 0, 255).astype(np.uint8)


def render_frame(t):
    p_x_offset, angle_deg = get_state(t)
    angle = math.radians(angle_deg)
    cos_a, sin_a = math.cos(angle), math.sin(angle)
    
    canvas = np.full((CANVAS_H, CANVAS_W, 3), 245, dtype=np.uint8)
    
    # P always at natural z range [0, +D] (extruded forward, opposite to L)
    top_p, top_x, top_screen_z = render_prism(top_arr, 0, DEPTH, cos_a, sin_a)
    bot_p, bot_x, bot_screen_z = render_prism(bot_arr, -DEPTH, 0, cos_a, sin_a)
    
    # Apply horizontal offset to P only
    top_x_shifted = top_x + int(round(p_x_offset))
    
    items = [(top_screen_z, top_p, top_x_shifted),
             (bot_screen_z, bot_p, bot_x)]
    items.sort(key=lambda u: u[0])
    
    for _, prism, x_left in items:
        composite(canvas, prism, x_left)
    
    return Image.fromarray(canvas)


print(f"Rendering {TOTAL_FRAMES} frames…")
frames = []
for i in range(TOTAL_FRAMES):
    if i < START_DELAY_FRAMES:
        t = 0.0
    else:
        t = (i - START_DELAY_FRAMES) / NUM_FRAMES
    frames.append(render_frame(t))
    if i % 8 == 0:
        x_off, rot = get_state(t)
        phase = "delay" if i < START_DELAY_FRAMES else ("A" if t < T_PHASE_A_END else ("B+rot" if t >= T_ROTATION_START and t < T_ANIM1_END else ("B" if t < T_ANIM1_END else "rot")))
        print(f"  f{i:2d}  t={t:.2f}  [{phase}]  rot={rot:6.1f}°  P x_offset={x_off:+5.0f}px")

out_path = "/mnt/user-data/outputs/logo_extruded_spin.gif"
frames[0].save(
    out_path, save_all=True, append_images=frames[1:],
    loop=0, duration=FRAME_MS, optimize=True, disposal=2,
)
import os
print(f"Saved: {out_path} ({os.path.getsize(out_path)/1024:.0f} KB)")

for t_pct in [0, 13, 27, 33, 40, 60, 80]:
    idx = min(START_DELAY_FRAMES + int(t_pct / 100 * NUM_FRAMES), len(frames) - 1)
    frames[idx].save(f"/home/claude/work/v7_t{t_pct:02d}.png")
print("Saved preview PNGs.")
