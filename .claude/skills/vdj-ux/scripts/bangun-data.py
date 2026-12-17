# Menggabungkan aturan UX UUPM (MIT; ux-guidelines + app-interface) dan DK (dk-ux) ke data/ux-aturan.csv. Dijalankan sekali.
import csv, os, sys
UUPM, DK = sys.argv[1], sys.argv[2]
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data', 'ux-aturan.csv')
rows = []
def rd(p): return list(csv.DictReader(open(p, encoding='utf-8')))
for r in rd(os.path.join(UUPM, 'ux-guidelines.csv')):
    rows.append(['uupm', r['Category'], r['Issue'], r['Platform'], r['Description'], r['Do'], r["Don't"], r['Severity']])
for r in rd(os.path.join(UUPM, 'app-interface.csv')):
    rows.append(['uupm-app', r['Category'], r['Issue'], r['Platform'], r['Description'], r['Do'], r["Don't"], r['Severity']])
for r in rd(os.path.join(DK, 'ux-guidelines.csv')):
    rows.append(['dk', r['category'], r['issue'], r['platform'], r['description'], r['do'], r['dont'], r['severity']])
with open(OUT, 'w', encoding='utf-8', newline='') as f:
    w = csv.writer(f); w.writerow(['sumber', 'kategori', 'isu', 'platform', 'deskripsi', 'lakukan', 'jangan', 'tingkat'])
    for r in rows: w.writerow([(c or '').replace('\r', ' ').strip() for c in r])
print(len(rows))
