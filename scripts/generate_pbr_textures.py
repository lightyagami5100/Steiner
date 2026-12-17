#!/usr/bin/env python3
"""
Generate seamless 512x512 multi-channel PBR texture sets (albedo, tangent-space normal,
calibrated roughness, and optional nighttime emissive masks) for STEINS;GATE — Akihabara Divergence.
"""
import os
import numpy as np
from PIL import Image, ImageDraw, ImageFilter

OUT_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), "public", "assets", "textures", "pbr")
SIZE = 512
RNG = np.random.default_rng(20100728)


def ensure_dir():
    os.makedirs(OUT_DIR, exist_ok=True)


def height_to_normal(height: np.ndarray, strength: float = 4.0) -> Image.Image:
    """Convert a float32 [0..1] tileable heightmap into a tangent-space RGB normal map using wrapped Sobel."""
    h = height.astype(np.float32)
    # Wrapped finite differences / Sobel for seamless tiling
    gx = (
        np.roll(h, -1, axis=1) * 2.0
        + np.roll(np.roll(h, -1, axis=1), -1, axis=0)
        + np.roll(np.roll(h, -1, axis=1), 1, axis=0)
        - np.roll(h, 1, axis=1) * 2.0
        - np.roll(np.roll(h, 1, axis=1), -1, axis=0)
        - np.roll(np.roll(h, 1, axis=1), 1, axis=0)
    ) / 8.0
    gy = (
        np.roll(h, -1, axis=0) * 2.0
        + np.roll(np.roll(h, -1, axis=0), -1, axis=1)
        + np.roll(np.roll(h, -1, axis=0), 1, axis=1)
        - np.roll(h, 1, axis=0) * 2.0
        - np.roll(np.roll(h, 1, axis=0), -1, axis=1)
        - np.roll(np.roll(h, 1, axis=0), 1, axis=1)
    ) / 8.0

    nx = -gx * strength
    ny = -gy * strength
    nz = np.ones_like(h)
    length = np.sqrt(nx * nx + ny * ny + nz * nz) + 1e-8
    nx /= length
    ny /= length
    nz /= length

    rgb = np.stack(
        [
            np.clip((nx * 0.5 + 0.5) * 255.0, 0, 255),
            np.clip((ny * 0.5 + 0.5) * 255.0, 0, 255),
            np.clip((nz * 0.5 + 0.5) * 255.0, 0, 255),
        ],
        axis=-1,
    ).astype(np.uint8)
    return Image.fromarray(rgb, mode="RGB")


def fbm_noise(size: int = SIZE, octaves=(4, 8, 16, 32, 64)) -> np.ndarray:
    """Periodic tileable FBM noise field in [0, 1]."""
    acc = np.zeros((size, size), dtype=np.float32)
    amp = 1.0
    total_amp = 0.0
    for grid in octaves:
        low = RNG.uniform(0.0, 1.0, (grid, grid)).astype(np.float32)
        up = np.array(Image.fromarray((low * 255).astype(np.uint8)).resize((size, size), Image.Resampling.BILINEAR), dtype=np.float32) / 255.0
        acc += up * amp
        total_amp += amp
        amp *= 0.55
    return acc / total_amp


def save_set(
    name: str,
    albedo: np.ndarray,
    height: np.ndarray,
    roughness: np.ndarray,
    emissive: np.ndarray | None = None,
    normal_strength: float = 4.5,
):
    Image.fromarray(np.clip(albedo, 0, 255).astype(np.uint8), mode="RGB").save(
        os.path.join(OUT_DIR, f"{name}_albedo.jpg"), quality=90
    )
    height_to_normal(height, strength=normal_strength).save(
        os.path.join(OUT_DIR, f"{name}_normal.png")
    )
    r_uint8 = np.clip(roughness * 255.0, 0, 255).astype(np.uint8)
    Image.fromarray(r_uint8, mode="L").save(
        os.path.join(OUT_DIR, f"{name}_roughness.jpg"), quality=88
    )
    if emissive is not None:
        Image.fromarray(np.clip(emissive, 0, 255).astype(np.uint8), mode="RGB").save(
            os.path.join(OUT_DIR, f"{name}_emissive.jpg"), quality=88
        )


def gen_akiba_electric():
    noise = fbm_noise()
    albedo = np.zeros((SIZE, SIZE, 3), dtype=np.float32)
    albedo[..., 0] = 68 + noise * 22
    albedo[..., 1] = 72 + noise * 22
    albedo[..., 2] = 82 + noise * 24

    height = 0.65 + noise * 0.14
    roughness = 0.72 + noise * 0.14
    emissive = np.zeros((SIZE, SIZE, 3), dtype=np.float32)

    img = Image.fromarray(albedo.astype(np.uint8))
    em_img = Image.fromarray(emissive.astype(np.uint8))
    d = ImageDraw.Draw(img)
    ed = ImageDraw.Draw(em_img)

    floors = 4
    cols = 4
    fh = SIZE // floors
    cw = SIZE // cols

    neon_colors = [
        (55, 195, 255),
        (255, 118, 178),
        (255, 210, 96),
        (92, 236, 185),
    ]

    for r in range(floors):
        y0 = r * fh
        # Concrete floor spandrel & recessed groove
        d.rectangle([0, y0, SIZE, y0 + 18], fill=(52, 56, 65))
        height[y0 : y0 + 18, :] = 0.78
        height[y0 + 18 : y0 + 21, :] = 0.42

        # Bright retail awning / neon fascia strip on ground & mid floors
        if r in (1, 3):
            ncol = neon_colors[(r * 2) % len(neon_colors)]
            d.rectangle([8, y0 + 4, SIZE - 8, y0 + 16], fill=ncol)
            ed.rectangle([8, y0 + 4, SIZE - 8, y0 + 16], fill=(int(ncol[0] * 0.75), int(ncol[1] * 0.75), int(ncol[2] * 0.75)))
            roughness[y0 + 4 : y0 + 16, 8 : SIZE - 8] = 0.25

        for c in range(cols):
            x0 = c * cw + 14
            x1 = (c + 1) * cw - 14
            wy0 = y0 + 28
            wy1 = y0 + fh - 16
            lit = ((r * 5 + c * 3) % 4) != 0
            # Recessed glass pane
            height[wy0:wy1, x0:x1] = 0.28
            roughness[wy0:wy1, x0:x1] = 0.14
            if lit:
                if (r + c) % 3 == 0:
                    wcol = (145, 222, 255)
                    ecol = (95, 185, 235)
                else:
                    wcol = (255, 228, 175)
                    ecol = (225, 182, 110)
            else:
                wcol = (34, 42, 54)
                ecol = (0, 0, 0)
            d.rectangle([x0, wy0, x1, wy1], fill=wcol, outline=(24, 27, 32), width=4)
            ed.rectangle([x0 + 4, wy0 + 4, x1 - 4, wy1 - 4], fill=ecol)

            # Mullion + AC louver below window
            mx = (x0 + x1) // 2
            d.line([(mx, wy0), (mx, wy1)], fill=(28, 30, 36), width=3)
            ed.line([(mx, wy0), (mx, wy1)], fill=(0, 0, 0), width=3)
            height[wy0:wy1, mx - 1 : mx + 2] = 0.62

            # Mini AC unit / louver vent beside every other bay
            if (r + c) % 2 == 1:
                ax0, ay0, ax1, ay1 = x1 - 24, wy1 + 3, x1 - 4, y0 + fh - 3
                d.rectangle([ax0, ay0, ax1, ay1], fill=(140, 144, 150), outline=(45, 48, 54))
                height[ay0:ay1, ax0:ax1] = 0.85

    save_set("akiba_electric", np.array(img), height, roughness, np.array(em_img), normal_strength=5.0)


def gen_akiba_glass_tower():
    noise = fbm_noise()
    albedo = np.zeros((SIZE, SIZE, 3), dtype=np.float32)
    albedo[..., 0] = 44 + noise * 16
    albedo[..., 1] = 66 + noise * 18
    albedo[..., 2] = 94 + noise * 22
    height = np.full((SIZE, SIZE), 0.35, dtype=np.float32) + noise * 0.04
    roughness = np.full((SIZE, SIZE), 0.14, dtype=np.float32) + noise * 0.06
    emissive = np.zeros((SIZE, SIZE, 3), dtype=np.float32)

    img = Image.fromarray(albedo.astype(np.uint8))
    em_img = Image.fromarray(emissive.astype(np.uint8))
    d = ImageDraw.Draw(img)
    ed = ImageDraw.Draw(em_img)

    rows, cols = 8, 8
    rh, cw = SIZE // rows, SIZE // cols
    for r in range(rows):
        y0 = r * rh
        for c in range(cols):
            x0 = c * cw
            lit = ((r * 7 + c * 11) % 3) != 0
            if lit:
                ecol = (110, 175, 220) if (r + c) % 2 == 0 else (210, 200, 165)
                d.rectangle([x0 + 4, y0 + 5, x0 + cw - 4, y0 + rh - 5], fill=(95, 138, 175))
                ed.rectangle([x0 + 6, y0 + 7, x0 + cw - 6, y0 + rh - 7], fill=ecol)
        # Sleek brushed-steel floor beam
        d.rectangle([0, y0, SIZE, y0 + 7], fill=(108, 120, 136))
        height[y0 : y0 + 7, :] = 0.78
        roughness[y0 : y0 + 7, :] = 0.38

    for c in range(cols):
        x0 = c * cw
        d.rectangle([x0, 0, x0 + 5, SIZE], fill=(92, 104, 120))
        height[:, x0 : x0 + 5] = 0.72
        roughness[:, x0 : x0 + 5] = 0.38

    save_set("akiba_glass_tower", np.array(img), height, roughness, np.array(em_img), normal_strength=4.5)


def gen_akiba_brick_midrise():
    noise = fbm_noise()
    albedo = np.zeros((SIZE, SIZE, 3), dtype=np.float32)
    # Warm Showa tan-terracotta ceramic tiles
    albedo[..., 0] = 178 + noise * 28
    albedo[..., 1] = 152 + noise * 24
    albedo[..., 2] = 132 + noise * 20
    height = 0.68 + noise * 0.12
    roughness = 0.76 + noise * 0.12

    # Fine Japanese exterior tile grid
    tile_h, tile_w = 16, 32
    for y in range(0, SIZE, tile_h):
        albedo[y : y + 2, :, :] *= 0.72
        height[y : y + 2, :] = 0.48
        roughness[y : y + 2, :] = 0.92
    for r in range(SIZE // tile_h):
        off = 16 if r % 2 else 0
        for x in range(off, SIZE, tile_w):
            albedo[r * tile_h : (r + 1) * tile_h, x : min(SIZE, x + 2), :] *= 0.72
            height[r * tile_h : (r + 1) * tile_h, x : min(SIZE, x + 2)] = 0.48

    img = Image.fromarray(np.clip(albedo, 0, 255).astype(np.uint8))
    em_img = Image.new("RGB", (SIZE, SIZE), (0, 0, 0))
    d = ImageDraw.Draw(img)
    ed = ImageDraw.Draw(em_img)

    floors, cols = 4, 4
    fh, cw = SIZE // floors, SIZE // cols
    for r in range(floors):
        y0 = r * fh
        d.rectangle([0, y0, SIZE, y0 + 12], fill=(138, 128, 118))
        height[y0 : y0 + 12, :] = 0.85
        for c in range(cols):
            x0, x1 = c * cw + 18, (c + 1) * cw - 18
            wy0, wy1 = y0 + 26, y0 + fh - 18
            lit = (r * 3 + c * 5) % 3 != 1
            height[wy0:wy1, x0:x1] = 0.25
            roughness[wy0:wy1, x0:x1] = 0.16
            d.rectangle([x0, wy0, x1, wy1], fill=(245, 214, 152) if lit else (42, 46, 54), outline=(42, 36, 34), width=4)
            if lit:
                ed.rectangle([x0 + 5, wy0 + 5, x1 - 5, wy1 - 5], fill=(210, 162, 92))
            # Balcony/sill ledge
            d.rectangle([x0 - 4, wy1, x1 + 4, wy1 + 8], fill=(120, 112, 104))
            height[wy1 : wy1 + 8, x0 - 4 : x1 + 4] = 0.92

    save_set("akiba_brick_midrise", np.array(img), height, roughness, np.array(em_img), normal_strength=5.2)


def gen_akiba_asphalt():
    coarse = fbm_noise()
    fine = fbm_noise(octaves=(16, 32, 64, 128))
    albedo = np.zeros((SIZE, SIZE, 3), dtype=np.float32)
    base = 44 + coarse * 18 + fine * 14
    albedo[..., 0] = base
    albedo[..., 1] = base + 2
    albedo[..., 2] = base + 6

    height = 0.48 + coarse * 0.24 + fine * 0.28
    # Worn tire tracks (lower roughness vertical bands around u=0.28 & u=0.72)
    xs = np.linspace(0, 1, SIZE)[None, :]
    tire = np.exp(-((xs - 0.30) ** 2) / 0.004) + np.exp(-((xs - 0.70) ** 2) / 0.004)
    albedo -= tire[..., None] * 6.0
    roughness = 0.78 - tire * 0.26 + fine * 0.12

    # Crisp Japanese dashed white center line
    img = Image.fromarray(np.clip(albedo, 0, 255).astype(np.uint8))
    d = ImageDraw.Draw(img)
    for y in range(24, SIZE, 128):
        d.rectangle([250, y, 262, y + 72], fill=(232, 234, 230))
        height[y : y + 72, 250:262] = 0.62
        roughness[y : y + 72, 250:262] = 0.55

    save_set("akiba_asphalt", np.array(img), height, roughness, normal_strength=4.0)


def gen_akiba_sidewalk():
    noise = fbm_noise()
    albedo = np.zeros((SIZE, SIZE, 3), dtype=np.float32)
    albedo[..., 0] = 152 + noise * 24
    albedo[..., 1] = 148 + noise * 22
    albedo[..., 2] = 140 + noise * 20
    height = 0.68 + noise * 0.14
    roughness = 0.80 + noise * 0.12

    step = 64
    for i in range(0, SIZE, step):
        albedo[i : i + 3, :, :] *= 0.72
        albedo[:, i : i + 3, :] *= 0.72
        height[i : i + 3, :] = 0.28
        height[:, i : i + 3] = 0.28
        roughness[i : i + 3, :] = 0.94
        roughness[:, i : i + 3] = 0.94

    # Iconic Tokyo yellow tactile braille strip along one band
    bx0, bx1 = 384, 416
    albedo[:, bx0:bx1, 0] = 224 + noise[:, bx0:bx1] * 14
    albedo[:, bx0:bx1, 1] = 186 + noise[:, bx0:bx1] * 12
    albedo[:, bx0:bx1, 2] = 48 + noise[:, bx0:bx1] * 8
    for y in range(8, SIZE, 16):
        for x in range(bx0 + 6, bx1 - 2, 10):
            height[y : y + 5, x : x + 5] = 0.95
            roughness[y : y + 5, x : x + 5] = 0.52

    save_set("akiba_sidewalk", albedo, height, roughness, normal_strength=5.2)


def gen_shrine_wood():
    noise = fbm_noise()
    # Elongated vertical cedar wood grain
    grain = np.array(
        Image.fromarray((noise * 255).astype(np.uint8)).resize((SIZE, SIZE * 4), Image.Resampling.BILINEAR)
    )[:SIZE, :SIZE].astype(np.float32) / 255.0
    albedo = np.zeros((SIZE, SIZE, 3), dtype=np.float32)
    albedo[..., 0] = 92 + grain * 42
    albedo[..., 1] = 58 + grain * 28
    albedo[..., 2] = 38 + grain * 20
    height = 0.55 + grain * 0.25
    roughness = 0.78 + (1.0 - grain) * 0.14

    for x in range(0, SIZE, 64):
        albedo[:, x : x + 3, :] *= 0.58
        height[:, x : x + 3] = 0.22
    save_set("shrine_wood", albedo, height, roughness, normal_strength=4.8)


def gen_shrine_roof():
    noise = fbm_noise()
    ys, xs = np.meshgrid(np.arange(SIZE), np.arange(SIZE), indexing="ij")
    wave = np.sin((xs / 32.0) * 2.0 * np.pi) * 0.5 + 0.5
    row_phase = (ys % 48) / 48.0
    tile_step = 1.0 - row_phase * 0.45
    height = 0.35 + wave * 0.35 + tile_step * 0.28 + noise * 0.06
    albedo = np.zeros((SIZE, SIZE, 3), dtype=np.float32)
    shade = 0.65 + wave * 0.22 + tile_step * 0.18
    albedo[..., 0] = 52 * shade + noise * 12
    albedo[..., 1] = 58 * shade + noise * 12
    albedo[..., 2] = 66 * shade + noise * 14
    roughness = 0.55 + (1.0 - wave) * 0.25
    save_set("shrine_roof", albedo, height, roughness, normal_strength=5.8)


def gen_shrine_gravel():
    fine = fbm_noise(octaves=(16, 32, 64, 128))
    ys = np.arange(SIZE)[:, None]
    rake = (np.sin((ys / 24.0) * 2.0 * np.pi) * 0.5 + 0.5)
    height = rake * 0.45 + fine * 0.55
    albedo = np.zeros((SIZE, SIZE, 3), dtype=np.float32)
    v = 148 + fine * 44 + rake * 20
    albedo[..., 0] = v
    albedo[..., 1] = v - 6
    albedo[..., 2] = v - 18
    roughness = 0.88 + fine * 0.1
    save_set("shrine_gravel", albedo, height, roughness, normal_strength=5.5)


def gen_interior_floors_and_walls():
    noise = fbm_noise()
    grain = np.array(
        Image.fromarray((noise * 255).astype(np.uint8)).resize((SIZE * 3, SIZE), Image.Resampling.BILINEAR)
    )[:SIZE, :SIZE].astype(np.float32) / 255.0

    # Lab 2F aged honey hardwood planks
    albedo = np.zeros((SIZE, SIZE, 3), dtype=np.float32)
    albedo[..., 0] = 138 + grain * 44
    albedo[..., 1] = 108 + grain * 34
    albedo[..., 2] = 74 + grain * 24
    height = 0.6 + grain * 0.2
    roughness = 0.58 + (1.0 - grain) * 0.2
    for y in range(0, SIZE, 42):
        albedo[y : y + 2, :, :] *= 0.62
        height[y : y + 2, :] = 0.25
        roughness[y : y + 2, :] = 0.85
    save_set("interior_lab_floor", albedo, height, roughness, normal_strength=4.2)

    # Lab 2F White Fox sage-olive plaster wall (#8a9184) + dark wood dado trim
    wall = np.zeros((SIZE, SIZE, 3), dtype=np.float32)
    wall[..., 0] = 132 + noise * 18
    wall[..., 1] = 142 + noise * 18
    wall[..., 2] = 128 + noise * 16
    w_h = 0.62 + noise * 0.16
    w_r = 0.82 + noise * 0.12
    wall[450:, :, 0] = 68 + grain[450:, :] * 18
    wall[450:, :, 1] = 52 + grain[450:, :] * 14
    wall[450:, :, 2] = 40 + grain[450:, :] * 12
    w_h[444:454, :] = 0.92
    w_r[450:, :] = 0.55
    save_set("interior_lab_wall", wall, w_h, w_r, normal_strength=3.6)

    # Braun 1F dark oiled workshop timber
    braun = np.zeros((SIZE, SIZE, 3), dtype=np.float32)
    braun[..., 0] = 88 + grain * 32
    braun[..., 1] = 72 + grain * 26
    braun[..., 2] = 60 + grain * 22
    b_h = 0.58 + grain * 0.22
    b_r = 0.64 + (1.0 - grain) * 0.22
    for y in range(0, SIZE, 64):
        braun[y : y + 2, :, :] *= 0.6
        b_h[y : y + 2, :] = 0.24
    save_set("interior_braun_floor", braun, b_h, b_r, normal_strength=4.5)

    # MayQueen+Nyan2 glossy blush/cream cafe checkerboard tiles
    mq = np.zeros((SIZE, SIZE, 3), dtype=np.float32)
    mq_h = np.full((SIZE, SIZE), 0.72, dtype=np.float32) + noise * 0.04
    mq_r = np.full((SIZE, SIZE), 0.22, dtype=np.float32) + noise * 0.08
    step = 64
    for r in range(SIZE // step):
        for c in range(SIZE // step):
            y0, y1 = r * step, (r + 1) * step
            x0, x1 = c * step, (c + 1) * step
            if (r + c) % 2 == 0:
                mq[y0:y1, x0:x1] = (248, 240, 244)
            else:
                mq[y0:y1, x0:x1] = (238, 198, 220)
            mq[y0 : y0 + 2, x0:x1] *= 0.78
            mq[y0:y1, x0 : x0 + 2] *= 0.78
            mq_h[y0 : y0 + 2, x0:x1] = 0.32
            mq_h[y0:y1, x0 : x0 + 2] = 0.32
            mq_r[y0 : y0 + 2, x0:x1] = 0.8
            mq_r[y0:y1, x0 : x0 + 2] = 0.8
    save_set("interior_mayqueen_floor", mq, mq_h, mq_r, normal_strength=4.0)


def gen_water_and_fabric():
    # Kanda River gentle ripple normal map
    n1 = fbm_noise(octaves=(8, 16, 32))
    ys, xs = np.meshgrid(np.arange(SIZE), np.arange(SIZE), indexing="ij")
    ripple = n1 * 0.55 + np.sin(xs * 0.147 + ys * 0.073) * 0.22 + np.cos(ys * 0.196 - xs * 0.049) * 0.23
    height_to_normal(ripple, strength=3.2).save(os.path.join(OUT_DIR, "water_normal.png"))

    # Fine woven cloth micro-texture for 3D character outfits
    ys, xs = np.meshgrid(np.arange(SIZE), np.arange(SIZE), indexing="ij")
    warp = np.sin(xs * (2.0 * np.pi / 8.0)) * 0.5 + 0.5
    weft = np.sin(ys * (2.0 * np.pi / 8.0)) * 0.5 + 0.5
    weave_h = (warp * 0.5 + weft * 0.5) * 0.65 + fbm_noise(octaves=(16, 32)) * 0.35
    height_to_normal(weave_h, strength=2.6).save(os.path.join(OUT_DIR, "fabric_weave_normal.png"))
    rough = np.clip((0.76 + (1.0 - weave_h) * 0.18) * 255.0, 0, 255).astype(np.uint8)
    Image.fromarray(rough, mode="L").save(os.path.join(OUT_DIR, "fabric_weave_roughness.jpg"), quality=85)


def main():
    ensure_dir()
    gen_akiba_electric()
    gen_akiba_glass_tower()
    gen_akiba_brick_midrise()
    gen_akiba_asphalt()
    gen_akiba_sidewalk()
    gen_shrine_wood()
    gen_shrine_roof()
    gen_shrine_gravel()
    gen_interior_floors_and_walls()
    gen_water_and_fabric()
    files = sorted(os.listdir(OUT_DIR))
    print(f"Generated {len(files)} PBR texture files in {OUT_DIR}")


if __name__ == "__main__":
    main()
