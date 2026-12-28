"""Workforce denominators by state and year, 2020-2023 (post hoc, December 2026).

Writes 37_denominators_uf_year.csv from public files saved in one folder:

sidra_4191.json    https://apisidra.ibge.gov.br/values/t/4191/n1/all/n3/all/p/2020,2021,2022,2023/v/allxp/c12027/all
aeps2022_32_1.html, aeps2023_32_1.html, aeps2024_32_1.html
                   Table 32.1 (contributors) of the AEPS 2022, 2023 and 2024 online editions
aeps2022_33_2.html, aeps2023_33_2.html
                   Table 33.2 (employees, except domestic) of the AEPS 2022 and 2023 online editions
                   https://www.gov.br/previdencia/pt-br/assuntos/previdencia-social/arquivos/

Each year uses the most recent edition available on 28 December 2026. Employees in 2023 are preliminary.

Usage: python 05_workforce_denominators.py <folder with the files> <destination csv>
"""
import html
import json
import re
import sys
from pathlib import Path

import pandas as pd

NAMES = ("Rondônia|Acre|Amazonas|Roraima|Pará|Amapá|Tocantins|Maranhão|Piauí|Ceará|Rio Grande do Norte|Paraíba|"
         "Pernambuco|Alagoas|Sergipe|Bahia|Minas Gerais|Espírito Santo|Rio de Janeiro|São Paulo|Paraná|Santa Catarina|"
         "Rio Grande do Sul|Mato Grosso do Sul|Mato Grosso|Goiás|Distrito Federal|Brasil|BRASIL").split("|")
CODES = "RO AC AM RR PA AP TO MA PI CE RN PB PE AL SE BA MG ES RJ SP PR SC RS MS MT GO DF BR BR".split()
UF = dict(zip(NAMES, CODES))


def read_employed(path):
    """Employed people aged 14 years or older, annual estimate (table in thousands)."""
    return {(UF[r["D1N"]], int(r["D2C"])): int(r["V"]) * 1000
            for r in json.loads(path.read_text())[1:]
            if r["D3N"].startswith("Pessoas") and r["D4N"] == "Total"}


def read_aeps(path, years, column):
    """Monthly mean from an AEPS table; the state name appears only in the first of its rows."""
    page = re.sub(r"<(script|style).*?</\1>", "", path.read_text(encoding="utf-8"), flags=re.S)
    values, state = {}, None
    for line in re.findall(r"<tr[^>]*>((?:(?!<tr).)*?)</tr>", page, re.S):
        cells = re.findall(r"<t[dh][^>]*>(.*?)</t[dh]>", line, re.S)
        cells = [html.unescape(re.sub(r"<[^>]+>|\s+", " ", c)).strip() for c in cells]
        cells = [re.sub(r"\s+", " ", c) for c in cells if c]
        if len(cells) > 2 and re.fullmatch(r"20\d\d", cells[1]):
            state, cells = UF.get(cells[0]), cells[1:]
        if state and cells and re.fullmatch(r"20\d\d", cells[0]) and int(cells[0]) in years:
            values[state, int(cells[0])] = int(cells[column].replace(".", ""))
    return values


def main(folder, destination):
    folder = Path(folder)
    contributors = {**read_aeps(folder / "aeps2022_32_1.html", [2020], 3),
                    **read_aeps(folder / "aeps2023_32_1.html", [2021], 3),
                    **read_aeps(folder / "aeps2024_32_1.html", [2022, 2023], 3)}
    employees = {**read_aeps(folder / "aeps2022_33_2.html", [2020], 4),
                 **read_aeps(folder / "aeps2023_33_2.html", [2021, 2022, 2023], 4)}
    out = pd.DataFrame({"occupied_14plus": pd.Series(read_employed(folder / "sidra_4191.json")),
                        "contributors_monthly_mean": pd.Series(contributors),
                        "employees_monthly_mean": pd.Series(employees)})
    out.index.names = ["uf", "ano"]
    out = out.drop("BR").sort_index()
    assert len(out) == 108 and out.notna().all().all()
    out.astype(int).reset_index().to_csv(destination, index=False)


if __name__ == "__main__":
    main(*sys.argv[1:3])
