"""Download official FICM syllabus PDF, HiLLO mapping Excel, and sample SBA PDF."""
import os
import requests

RAW_DIR = os.path.join(os.path.dirname(__file__), "raw")
os.makedirs(RAW_DIR, exist_ok=True)

HEADERS = {
    "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
}

FILES = {
    "fficm_exam_syllabus_2022.pdf": "https://www.ficm.ac.uk/sites/ficm/files/documents/2022-03/FFICM%20Exam%20Syllabus%20v1.0%20March%202022.pdf",
    "icm_hillo_mapping.xlsx": "https://www.ficm.ac.uk/sites/ficm/files/documents/2021-11/icm_hillo_competency_mapping_from_2010_curriculum.xlsx",
    "fficm_sba_samples_2022.pdf": "https://www.ficm.ac.uk/sites/ficm/files/documents/2022-03/FFICM%20SBA%20sample%20questions%20March%202022_0.pdf",
}


def main() -> None:
    for fname, url in FILES.items():
        out_path = os.path.join(RAW_DIR, fname)
        print(f"Fetching {url} -> {out_path}")
        resp = requests.get(url, headers=HEADERS, timeout=45)
        resp.raise_for_status()
        with open(out_path, "wb") as f:
            f.write(resp.content)
        print(f"  Saved {len(resp.content)} bytes")


if __name__ == "__main__":
    main()
