"""Process the validation dataset through the real ML pipeline.

For every image in ../dataset/Images:
  1. MTCNN face detection (+ image-quality heuristics)
  2. FaceNet 512-d embedding extraction for the best face
  3. Save the embedding + a per-image report row

Outputs:
  ../dataset/embeddings/<name>.npy   — L2-normalised 512-d vectors
  ../dataset/dataset_report.csv      — detection/quality status per image
  ../dataset/similarity_report.txt   — pairwise cosine stats for threshold tuning

Usage (from backend/):
  .venv/Scripts/python.exe scripts/process_dataset.py
"""
import csv
import sys
from pathlib import Path

import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.ml.face_detection import detect_faces, load_image  # noqa: E402
from app.ml.face_embedding import extract_embedding  # noqa: E402

DATASET_DIR = Path(__file__).resolve().parents[2] / "dataset"
IMG_DIR = DATASET_DIR / "Images"
EMB_DIR = DATASET_DIR / "embeddings"


def main() -> int:
    EMB_DIR.mkdir(exist_ok=True)
    images = sorted(p for p in IMG_DIR.iterdir() if p.suffix.lower() in {".jpg", ".jpeg", ".png"})
    if not images:
        print(f"No images found in {IMG_DIR}")
        return 1

    rows = []
    vectors: dict[str, np.ndarray] = {}

    for i, path in enumerate(images, 1):
        name = path.stem
        img = load_image(path)
        det = detect_faces(img) if img is not None else None

        row = {
            "image": path.name,
            "faces": 0,
            "best_prob": "",
            "blur": "",
            "brightness": "",
            "quality_warnings": "",
            "embedding_dim": "",
            "status": "",
        }

        if det is None or det.error:
            row["status"] = det.error if det else "unreadable_image"
            if det and det.quality:
                row["blur"] = det.quality.blur_score
                row["brightness"] = det.quality.brightness
                row["quality_warnings"] = "; ".join(det.quality.warnings)
        else:
            row["faces"] = len(det.boxes)
            row["best_prob"] = round(max(det.probs), 4)
            q = det.quality
            row["blur"] = q.blur_score
            row["brightness"] = q.brightness
            row["quality_warnings"] = "; ".join(q.warnings)

            # Best face = highest detection probability
            best = int(np.argmax(det.probs))
            emb = extract_embedding(det.crops[best])
            if emb.error:
                row["status"] = emb.error
            else:
                vectors[name] = emb.embedding
                np.save(EMB_DIR / f"{name}.npy", emb.embedding)
                row["embedding_dim"] = emb.dim
                row["status"] = "ok"

        rows.append(row)
        print(f"[{i:>2}/{len(images)}] {path.name:<45} {row['status']}", flush=True)

    # ---- reports ----
    report_csv = DATASET_DIR / "dataset_report.csv"
    with report_csv.open("w", newline="", encoding="utf-8") as fh:
        w = csv.DictWriter(fh, fieldnames=list(rows[0].keys()))
        w.writeheader()
        w.writerows(rows)

    ok = [r for r in rows if r["status"] == "ok"]
    failed = [r for r in rows if r["status"] != "ok"]

    lines = [
        "FaceTrace dataset processing report",
        f"Images processed : {len(images)}",
        f"Embeddings OK    : {len(ok)}",
        f"Failed/skipped   : {len(failed)}",
        "",
        "Per-image similarity (cosine = dot product of L2-normalised vectors):",
    ]
    names = sorted(vectors)
    if len(names) >= 2:
        mat = np.stack([vectors[n] for n in names])
        sims = mat @ mat.T
        np.fill_diagonal(sims, -1)
        for n in names:
            row_sims = sorted(sims[names.index(n)], reverse=True)
            top = ", ".join(f"{s:.3f}" for s in row_sims[:3])
            lines.append(f"  {n:<28} top-3 similarities: {top}")
        off = sims[np.triu_indices(len(names), 1)]
        lines += [
            "",
            f"Pairwise cosine — min {off.min():.3f}, mean {off.mean():.3f}, max {off.max():.3f}",
            f"MATCH_THRESHOLD default is 0.5; genuine same-person pairs typically score >0.5.",
        ]
    else:
        lines.append("  (need >=2 successful embeddings for similarity stats)")

    (DATASET_DIR / "similarity_report.txt").write_text("\n".join(lines), encoding="utf-8")
    print("\n" + "\n".join(lines[:8]))
    print(f"\nReports written: {report_csv.name}, similarity_report.txt, embeddings/ ({len(vectors)} vectors)")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
