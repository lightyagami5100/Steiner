#!/usr/bin/env python3
"""
Download verified CC0 / open-source 3D assets (VRM anime characters, CC0 city & vehicle GLBs,
Poly Haven photogrammetry glTF props, 1K PBR texture maps, and 1K HDRI sky domes)
into public/assets/ for STEINS;GATE — Akihabara Divergence.
"""
import json
import os
import urllib.request
from concurrent.futures import ThreadPoolExecutor, as_completed

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
ASSETS = os.path.join(ROOT, "public", "assets")
HEADERS = {"User-Agent": "SteinsGateAkihabaraGame/1.0"}


def download_file(url: str, dest: str) -> tuple[str, int]:
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    if os.path.exists(dest) and os.path.getsize(dest) > 0:
        return (dest, os.path.getsize(dest))
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=45) as resp:
        data = resp.read()
    if len(data) == 0:
        raise RuntimeError(f"Empty download from {url}")
    with open(dest, "wb") as f:
        f.write(data)
    return (dest, len(data))


def fetch_json(url: str) -> dict:
    req = urllib.request.Request(url, headers=HEADERS)
    with urllib.request.urlopen(req, timeout=20) as resp:
        return json.loads(resp.read().decode("utf-8"))


def queue_vrm_models(tasks: list[tuple[str, str]]):
    vrm_dir = os.path.join(ASSETS, "models", "vrm")
    vrms = {
        "masc_vroid.vrm": "https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/masc_vroid.vrm",
        "fem_vroid.vrm": "https://raw.githubusercontent.com/madjin/vrm-samples/master/vroid/fem_vroid.vrm",
        "seed_san.vrm": "https://raw.githubusercontent.com/madjin/vrm-samples/master/Seed-san/vrm/Seed-san.vrm",
    }
    for fname, url in vrms.items():
        tasks.append((url, os.path.join(vrm_dir, fname)))


def queue_city_glbs(tasks: list[tuple[str, str]]):
    city_dir = os.path.join(ASSETS, "models", "city")
    kit_base = "https://raw.githubusercontent.com/kayquer/kit-cidade-lowpoly/main/"
    kit_map = {
        "taxi.glb": "models/veiculos/taxi.glb",
        "sedan.glb": "models/veiculos/carro.glb",
        "coupe.glb": "models/veiculos/carro_eletrico.glb",
        "bus.glb": "models/veiculos/onibus.glb",
        "bicycle.glb": "models/veiculos/bicicleta.glb",
        "bench.glb": "models/mobiliario/banco_praca.glb",
        "recycling_bin.glb": "models/mobiliario/lixeira_seletiva.glb",
        "bus_stop.glb": "models/mobiliario/ponto_onibus.glb",
        "street_lamp.glb": "models/mobiliario/poste_luz.glb",
        "trees.glb": "models/terreno/arvores_mata.glb",
    }
    for dst, rel in kit_map.items():
        tasks.append((kit_base + rel, os.path.join(city_dir, dst)))

    retro_base = "https://raw.githubusercontent.com/kayquer/retro-town-buildings-low-poly-3d/main/"
    retro_map = {
        "parked_car.glb": "models/parked_car.glb",
        "water_tower.glb": "models/cup_shaped_water_tower.glb",
        "cell_tower.glb": "models/cell_tower.glb",
        "workbench.glb": "models/workbench.glb",
        "tool_cart.glb": "models/tool_cart.glb",
    }
    for dst, rel in retro_map.items():
        tasks.append((retro_base + rel, os.path.join(city_dir, dst)))


def queue_polyhaven_models(tasks: list[tuple[str, str]]):
    ids = [
        "Television_01",
        "Sofa_01",
        "WoodenTable_01",
        "Shelf_01",
        "classic_laptop",
        "chemistry_set",
        "circuit_board",
        "desk_lamp_arm_01",
        "alarm_clock_01",
        "coffee_table_round_01",
        "WoodenChair_01",
        "Lantern_01",
    ]
    for aid in ids:
        files = fetch_json(f"https://api.polyhaven.com/files/{aid}")
        gltf_tree = files.get("gltf", {})
        res = "1k" if "1k" in gltf_tree else sorted(gltf_tree.keys())[0]
        entry = gltf_tree[res]["gltf"]
        base_dir = os.path.join(ASSETS, "models", "polyhaven", aid)
        tasks.append((entry["url"], os.path.join(base_dir, f"{aid}.gltf")))
        for rel_path, inc in entry.get("include", {}).items():
            tasks.append((inc["url"], os.path.join(base_dir, rel_path)))


def pick_url(fmt_dict: dict, preferred_res=("1k", "2k")) -> str:
    res = next((r for r in preferred_res if r in fmt_dict), sorted(fmt_dict.keys())[0])
    ext = "jpg" if "jpg" in fmt_dict[res] else sorted(fmt_dict[res].keys())[0]
    return fmt_dict[res][ext]["url"]


def queue_polyhaven_textures(tasks: list[tuple[str, str]]):
    ids = [
        "asphalt_02",
        "concrete_pavers_02",
        "red_brick_03",
        "wood_floor_worn",
        "old_wood_floor",
        "grey_roof_tiles",
        "bicolour_gravel",
        "clay_plaster",
        "checkered_pavement_tiles",
    ]
    for aid in ids:
        files = fetch_json(f"https://api.polyhaven.com/files/{aid}")
        tdir = os.path.join(ASSETS, "textures", "polyhaven", aid)
        diff_key = "Diffuse" if "Diffuse" in files else ("col" if "col" in files else None)
        nor_key = "nor_gl" if "nor_gl" in files else ("Nor_gl" if "Nor_gl" in files else None)
        rough_key = "Rough" if "Rough" in files else ("rough" if "rough" in files else None)
        if not (diff_key and nor_key and rough_key):
            raise RuntimeError(f"Missing PBR keys for {aid}: {list(files.keys())}")
        tasks.append((pick_url(files[diff_key]), os.path.join(tdir, "diff.jpg")))
        tasks.append((pick_url(files[nor_key]), os.path.join(tdir, "nor_gl.jpg")))
        tasks.append((pick_url(files[rough_key]), os.path.join(tdir, "rough.jpg")))


def queue_polyhaven_hdris(tasks: list[tuple[str, str]]):
    hdr_dir = os.path.join(ASSETS, "hdri")
    hdris = {
        "sunset.hdr": "belfast_sunset_puresky",
        "night.hdr": "blue_lagoon_night",
    }
    for fname, aid in hdris.items():
        files = fetch_json(f"https://api.polyhaven.com/files/{aid}")
        hdri_tree = files["hdri"]
        res = "1k" if "1k" in hdri_tree else sorted(hdri_tree.keys())[0]
        url = hdri_tree[res]["hdr"]["url"]
        tasks.append((url, os.path.join(hdr_dir, fname)))


def main():
    tasks: list[tuple[str, str]] = []
    print("Querying Poly Haven & GitHub manifests...")
    queue_vrm_models(tasks)
    queue_city_glbs(tasks)
    queue_polyhaven_models(tasks)
    queue_polyhaven_textures(tasks)
    queue_polyhaven_hdris(tasks)
    print(f"Prepared {len(tasks)} downloads. Downloading concurrently...")

    total_bytes = 0
    failures = []
    with ThreadPoolExecutor(max_workers=10) as pool:
        fut_map = {pool.submit(download_file, url, dst): (url, dst) for url, dst in tasks}
        for fut in as_completed(fut_map):
            url, dst = fut_map[fut]
            try:
                path, sz = fut.result()
                total_bytes += sz
            except Exception as exc:
                failures.append((url, dst, str(exc)))

    print(f"Completed {len(tasks) - len(failures)}/{len(tasks)} downloads ({total_bytes / 1e6:.2f} MB total).")
    if failures:
        for url, dst, err in failures:
            print(f"FAILED: {url} -> {dst}: {err}")
        raise SystemExit(1)


if __name__ == "__main__":
    main()
