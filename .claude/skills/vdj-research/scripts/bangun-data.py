# Membangun data/*.csv dari UUPM (MIT) dan DK. Dijalankan sekali; hasil CSV yang dipakai skrip pencari.
# Kolom gaya/warna/font dari UUPM sengaja TIDAK dibawa: keputusan visual datang dari vdj-ui, bukan dari tabel industri.
import csv, os, sys
UUPM = sys.argv[1]            # .../ui-ux-pro-max/data
DK = sys.argv[2]              # .../dk-industry/data
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'data')
def rd(p): return list(csv.DictReader(open(p, encoding='utf-8')))
def wr(name, cols, rows):
    with open(os.path.join(OUT, name), 'w', encoding='utf-8', newline='') as f:
        w = csv.writer(f); w.writerow(cols)
        for r in rows: w.writerow([(r.get(c) or '').replace('\r', ' ').strip() for c in cols])
    print(name, len(rows))
rows = []
for r in rd(os.path.join(DK, 'products.csv')):
    rows.append(dict(sumber='dk', nama=r['name'], kategori=r['category'], kata_kunci=r['slug'].replace('-', ' '),
        tugas_pengguna=r['decision_profile'], pertanyaan_3_detik=r['three_second_question'], aksi_utama=r['primary_action'],
        isi_wajib=r['completeness_required'], kepercayaan=r['regulation_trust'], anti_pola=r['anti_patterns'], pola_landing='', aturan=''))
ur = {r['No']: r for r in rd(os.path.join(UUPM, 'ui-reasoning.csv'))}
for r in rd(os.path.join(UUPM, 'products.csv')):
    rs = ur.get(r['No'], {})
    rows.append(dict(sumber='uupm', nama=r['Product Type'], kategori='', kata_kunci=r['Keywords'],
        tugas_pengguna=r['Key Considerations'], pertanyaan_3_detik='', aksi_utama='', isi_wajib='', kepercayaan='',
        anti_pola=rs.get('Anti_Patterns', ''), pola_landing=r['Landing Page Pattern'], aturan=rs.get('Decision_Rules', '')))
wr('industri.csv', ['sumber', 'nama', 'kategori', 'kata_kunci', 'tugas_pengguna', 'pertanyaan_3_detik', 'aksi_utama', 'isi_wajib', 'kepercayaan', 'anti_pola', 'pola_landing', 'aturan'], rows)
b = rd(os.path.join(DK, 'benchmarks.csv'))
wr('referensi.csv', ['industry', 'brand', 'url', 'level', 'colors', 'nav', 'primary_cta', 'prices', 'section_order', 'layout', 'main_flow', 'content', 'ux'], b)
pl = []
for r in rd(os.path.join(DK, 'landing.csv')):
    pl.append(dict(sumber='dk', nama=r['name'], kata_kunci=(r['categories'] + ' ' + r['best_for']), urutan_section=r['section_order'], cta=r['cta_placement'], catatan=r['id_market_notes'] or r['conversion_notes']))
for r in rd(os.path.join(UUPM, 'landing.csv')):
    pl.append(dict(sumber='uupm', nama=r['Pattern Name'], kata_kunci=r['Keywords'], urutan_section=r['Section Order'], cta=r['Primary CTA Placement'], catatan=r['Conversion Optimization']))
wr('pola-landing.csv', ['sumber', 'nama', 'kata_kunci', 'urutan_section', 'cta', 'catatan'], pl)
