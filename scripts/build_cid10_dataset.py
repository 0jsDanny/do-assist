"""Build compact offline CID-10 JSON dataset from official DATASUS CID10CSV.zip
plus the MS/SVSA 2019/COVID-19 official mortality coding updates.

Source: http://www2.datasus.gov.br/cid10/V2008/downloads/CID10CSV.zip
References:
  - Lista de códigos novos e/ou com alteração na descrição - CID 10 versão 2019 (MS/SVSA)
  - Protocolos de codificações especiais em mortalidade (MS)
Uses Python 3 standard library only.

The ZIP is used instead of the cid10.htm page: that is static HTML over plain HTTP without
CORS, so an HTTPS app cannot query it at run time.

Run with --from-existing to reapply the updates to the committed dataset without downloading.
"""

from __future__ import annotations

import csv
import io
import json
import sys
import urllib.request
import zipfile
from pathlib import Path

SOURCE_URL = "http://www2.datasus.gov.br/cid10/V2008/downloads/CID10CSV.zip"
OUTPUT_PATH = Path(__file__).resolve().parent.parent / "public" / "data" / "cid10.json"
# Codes added and excluded by the official 2019 list (the rest of it is in the tables below)
LIST_2019_PATH = Path(__file__).resolve().parent / "cid10_2019.json"

# Official MS/SVSA CID-10 2019 & WHO COVID-19 additions / description updates
UPDATES_2019: dict[str, dict[str, str]] = {
    "A09.0": {"d": "Outras gastroenterites e colites não especificadas de origem infecciosa", "s": "", "o": ""},
    "A09.9": {"d": "Gastroenterite e colite de origem não especificada", "s": "", "o": ""},
    "A41.9": {"d": "Sepse, septicemia não especificada", "s": "", "o": ""},
    "A92.5": {"d": "Doença pelo Zika vírus", "s": "", "o": ""},
    "A97.0": {"d": "Dengue sem sinais de alerta", "s": "", "o": ""},
    "A97.1": {"d": "Dengue com sinais de alerta", "s": "", "o": ""},
    "A97.2": {"d": "Dengue grave", "s": "", "o": ""},
    "A97.9": {"d": "Dengue, não especificada", "s": "", "o": ""},
    "B48.5": {"d": "Pneumocistose", "s": "", "o": ""},
    "C80.0": {"d": "Neoplasia maligna de localização primária desconhecida, assim descrita", "s": "", "o": ""},
    "C80.9": {"d": "Neoplasia maligna de localização primária não especificada", "s": "", "o": ""},
    "I48.0": {"d": "Fibrilação atrial paroxística", "s": "", "o": ""},
    "I48.1": {"d": "Fibrilação atrial persistente", "s": "", "o": ""},
    "I48.2": {"d": "Fibrilação atrial crônica", "s": "", "o": ""},
    "I48.3": {"d": "Flutter atrial típico", "s": "", "o": ""},
    "I48.4": {"d": "Flutter atrial atípico", "s": "", "o": ""},
    "I48.9": {"d": "Flutter e fibrilação atrial não especificados", "s": "", "o": ""},
    "L89.0": {"d": "Úlcera de decúbito e área de pressão, estádio I", "s": "", "o": ""},
    "L89.1": {"d": "Úlcera de decúbito, estádio II", "s": "", "o": ""},
    "L89.2": {"d": "Úlcera de decúbito, estádio III", "s": "", "o": ""},
    "L89.3": {"d": "Úlcera de decúbito, estádio IV", "s": "", "o": ""},
    "L89.9": {"d": "Úlcera de decúbito e área de pressão, não especificada", "s": "", "o": ""},
    "O14.2": {"d": "Síndrome HELLP", "s": "F", "o": ""},
    "O43.2": {"d": "Aderência mórbida da placenta", "s": "F", "o": ""},
    "O60.3": {"d": "Parto prematuro sem trabalho de parto espontâneo", "s": "F", "o": ""},
    "O96.0": {"d": "Morte materna após 42 dias até 1 ano do parto, causa obstétrica direta", "s": "F", "o": ""},
    "O96.1": {"d": "Morte materna após 42 dias até 1 ano do parto, causa obstétrica indireta", "s": "F", "o": ""},
    "O96.9": {"d": "Morte materna após 42 dias até 1 ano do parto, causa obstétrica não especificada", "s": "F", "o": ""},
    "O97.0": {"d": "Morte materna por sequelas de causa obstétrica direta", "s": "F", "o": ""},
    "O97.1": {"d": "Morte materna por sequelas de causa obstétrica indireta", "s": "F", "o": ""},
    "O97.9": {"d": "Morte materna por sequelas de causa obstétrica não especificada", "s": "F", "o": ""},
    "O98.7": {"d": "Doença pelo HIV complicando a gravidez, parto e puerpério", "s": "F", "o": ""},
    "R17.0": {"d": "Hiperbilirrubinemia com menção de icterícia NCOP", "s": "", "o": ""},
    "R17.9": {"d": "Hiperbilirrubinemia sem menção de icterícia NCOP", "s": "", "o": ""},
    "R95.0": {"d": "Síndrome da morte súbita na infância, com menção de autópsia", "s": "", "o": ""},
    "R95.9": {"d": "Síndrome da morte súbita na infância, sem menção de autópsia", "s": "", "o": ""},
    "U07.1": {"d": "COVID-19, vírus identificado", "s": "", "o": ""},
    "U07.2": {"d": "COVID-19, vírus não identificado", "s": "", "o": ""},
}

# Key codes excluded/replaced in CID-10 2019 (hint stored in `dep`)
DEPRECATED_2019: dict[str, str] = {
    "A90": "A97.0–A97.9",
    "A91": "A97.2",
    "B59": "B48.5",
    "N18.0": "N18.5",
    "N18.8": "N18.1–N18.4",
}


def format_cid_code(raw: str) -> str:
    code = raw.strip().upper()
    if len(code) == 4 and "." not in code:
        return f"{code[:3]}.{code[3]}"
    return code


def restricted_sex(code: str) -> str:
    if code.startswith("O"):
        return "F"
    return "M" if "N40" <= code[:3] <= "N51" else ""


def download_subcategories() -> dict[str, dict[str, str]]:
    print(f"Downloading {SOURCE_URL} ...")
    req = urllib.request.Request(SOURCE_URL, headers={"User-Agent": "do-assist-dataset-builder/0.1"})
    with urllib.request.urlopen(req, timeout=30) as resp:
        raw_bytes = resp.read()
    print(f"Downloaded {len(raw_bytes):,} bytes")

    by_code: dict[str, dict[str, str]] = {}

    with zipfile.ZipFile(io.BytesIO(raw_bytes)) as zf:
        names = zf.namelist()
        subcat_name = next((n for n in names if n.upper().endswith("SUBCATEGORIAS.CSV")), None)
        if not subcat_name:
            raise RuntimeError(f"CID-10-SUBCATEGORIAS.CSV not found in archive: {names}")

        print(f"Reading {subcat_name} ...")
        with zf.open(subcat_name) as fp:
            text = fp.read().decode("latin-1")
            reader = csv.DictReader(io.StringIO(text), delimiter=";")
            for row in reader:
                raw_code = (row.get("SUBCAT") or "").strip()
                desc = (row.get("DESCRICAO") or row.get("DESCRABREV") or "").strip()
                if not raw_code or not desc:
                    continue
                code = format_cid_code(raw_code)
                if code in by_code:
                    continue
                restr_sexo = (row.get("RESTRSEXO") or "").strip().upper()
                if restr_sexo not in {"F", "M"}:
                    restr_sexo = ""
                causa_obito = (row.get("CAUSAOBITO") or "").strip().upper()
                if causa_obito != "N":
                    causa_obito = ""
                by_code[code] = {
                    "c": code,
                    "d": desc,
                    "s": restr_sexo,
                    "o": causa_obito,
                }

    return by_code


def apply_updates(by_code: dict[str, dict[str, str]]) -> None:
    # Apply official MS/SVSA 2019 & COVID-19 updates
    for code, meta in UPDATES_2019.items():
        by_code[code] = {
            "c": code,
            "d": meta["d"],
            "s": meta["s"],
            "o": meta["o"],
        }

    official = json.loads(LIST_2019_PATH.read_text(encoding="utf-8"))
    existing = list(by_code.values())
    for code, desc in official["added"].items():
        # Inherit CAUSAOBITO=N when every existing subcategory of the category has it
        siblings = [e["o"] for e in existing if e["c"][:3] == code[:3] and e["c"] not in official["added"]]
        flag = "N" if siblings and all(f == "N" for f in siblings) else ""
        by_code.setdefault(code, {"c": code, "d": desc, "s": restricted_sex(code), "o": flag})

    # Mark excluded codes; an empty hint means there is no direct replacement
    for code, replacement in {**official["excluded"], **DEPRECATED_2019}.items():
        if code in by_code:
            by_code[code]["dep"] = replacement


def main() -> None:
    if "--from-existing" in sys.argv:
        current = json.loads(OUTPUT_PATH.read_text(encoding="utf-8"))
        by_code = {item["c"]: item for item in current["items"]}
    else:
        by_code = download_subcategories()
    apply_updates(by_code)

    items = sorted(by_code.values(), key=lambda x: x["c"])

    payload = {
        "version": "DATASUS CID-10 V2008 + Atualização MS/SVSA 2019/COVID",
        "source": SOURCE_URL,
        "count": len(items),
        "items": items,
    }

    OUTPUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    with OUTPUT_PATH.open("w", encoding="utf-8") as fp:
        json.dump(payload, fp, ensure_ascii=False, separators=(",", ":"))

    size_kb = OUTPUT_PATH.stat().st_size / 1024
    print(f"Wrote {len(items):,} CID-10 entries to {OUTPUT_PATH} ({size_kb:,.1f} KB)")


if __name__ == "__main__":
    main()
