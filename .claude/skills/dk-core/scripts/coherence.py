"""Skor koherensi gaya x palet x suara tipe.

Variasi dipilih dengan seed, tetapi seed hanya boleh berputar di antara kombinasi yang cocok satu sama lain.
Tanpa skor ini seed bisa memasangkan gaya hangat (warm-organic) dengan palet biru malam, atau palet "riang,
untuk keluarga dan pelajar" dengan produk SaaS B2B. Fungsi utama: score(prod, style, pal, voice) -> (angka, alasan).
"""
import colorsys

# Gaya yang membawa suhu atau latar tertentu. Gaya lain dianggap netral.
WARM_STYLES = {"warm-organic", "organic-biophilic", "tactile-craft", "retro-print", "vintage-analog-retro-film", "scandinavian"}
DARK_STYLES = {"luxury-dark", "dark-mode-oled", "dark-terminal", "linear-dark", "spotify-dark", "cyberpunk-ui", "hud-sci-fi-fui",
               "retro-futurism"}
LIGHT_STYLES = {"claymorphism", "neumorphism", "soft-ui-evolution", "japanese-minimal", "airbnb-cereal", "notion-minimal",
                "e-ink-paper", "scandinavian", "duolingo-playful", "material-3", "minimal", "accessible-and-ethical"}
PLAYFUL_STYLES = {"playful-3d", "claymorphism", "duolingo-playful", "memphis-design", "gen-z-chaos-maximalism", "pixel-art",
                  "vibrant-and-block-based", "neo-brutalist-soft"}
SERIOUS_STYLES = {"swiss-grid", "data-dense-dashboard", "executive-dashboard", "financial-dashboard", "stripe-clean", "ramp-fintech",
                  "fluent", "accessible-and-ethical", "ina-digital", "neo-grotesque", "real-time-monitoring"}

SERIOUS_CATS = {"Fintech", "Legal", "Healthcare", "SaaS", "Public Service", "Logistics", "Manufacturing"}
PLAYFUL_CATS = {"Gaming", "Consumer App", "Events"}

PLAYFUL_WORDS = ("riang", "anak muda", "energik", "lantang", "personal", "keluarga", "pelajar", "poster")
SERIOUS_WORDS = ("tepercaya", "amanah", "korporat", "teknis", "presisi", "tenang", "serius", "klinis", "rapi", "kepercayaan",
                 "berkelas", "jujur", "produktif")
LUXE_WORDS = ("mewah", "premium", "berkelas")

HUE_WORDS = {
    "blue": ("navy", "blue", "biru", "cobalt", "sky", "denim", "indigo", "ocean"),
    "green": ("green", "hijau", "emerald", "mint", "sage", "forest", "moss", "olive", "zaitun"),
    "teal": ("teal", "aqua", "cyan", "tosca", "turquoise"),
    "red": ("red", "merah", "coral", "crimson", "tomato", "burgundy", "wine", "maroon", "vermilion"),
    "orange": ("orange", "jingga", "oranye", "terracotta", "terakota", "amber", "rust", "saffron", "kunyit"),
    "yellow": ("yellow", "kuning", "gold", "emas", "mustard", "lime", "butter"),
    "pink": ("pink", "magenta", "rose", "fuchsia", "blush"),
    "purple": ("purple", "ungu", "violet", "lilac", "lavender", "plum"),
    "brown": ("brown", "coklat", "cokelat", "earth", "tanah", "coffee", "kopi", "wood", "kayu", "ochre", "oker"),
}


def _rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def hue_family(hexv):
    r, g, b = _rgb(hexv)
    hh, ll, ss = colorsys.rgb_to_hls(r, g, b)
    if ss < 0.18 or ll < 0.08 or ll > 0.96:
        return "neutral"
    d = hh * 360
    if ll < 0.35 and 15 <= d < 50:
        return "brown"
    for lo, hi, fam in ((0, 12, "red"), (12, 40, "orange"), (40, 70, "yellow"), (70, 160, "green"), (160, 195, "teal"),
                        (195, 255, "blue"), (255, 290, "purple"), (290, 340, "pink"), (340, 361, "red")):
        if lo <= d < hi:
            return fam
    return "neutral"


def warmth(pal):
    """> 0 hangat, < 0 dingin. Dari latar dan warna CTA."""
    r, _, b = _rgb(pal["background"])
    w = (r - b) * 12
    fam = hue_family(pal["cta"])
    w += 1 if fam in ("red", "orange", "yellow", "brown", "pink") else -1 if fam in ("blue", "teal", "purple") else 0
    if pal.get("ground") in ("warm", "warm-bright"):
        w += 1
    return w


def _words(text, words):
    t = (text or "").lower()
    return sum(1 for w in words if w in t)


def mood_families(text):
    t = (text or "").lower()
    return {fam for fam, ws in HUE_WORDS.items() if any(w in t for w in ws)}


def lead_family(text):
    """Keluarga warna yang disebut pertama di color_mood: biasanya warna utama brand."""
    t = (text or "").lower()
    pos = [(min(t.find(w) for w in ws if w in t), fam) for fam, ws in HUE_WORDS.items() if any(w in t for w in ws)]
    return min(pos)[1] if pos else None


def _split(v):
    return [x.strip() for x in (v or "").split(";") if x.strip()]


def score(prod, style, pal, voice):
    """Kembalikan (skor, [alasan]). Skor < 0 berarti kombinasi saling bertabrakan."""
    s, why = 0, []
    cat = prod.get("category", "")
    sid = (style or {}).get("id", "")
    ground = pal.get("ground", "light")
    dark = ground == "dark" or (ground == "saturated" and _rgb(pal["background"])[0] + _rgb(pal["background"])[2] < 0.6)
    w = warmth(pal)
    # 1. palet x industri
    if cat in _split(pal.get("fits")):
        s += 2
    if cat in _split(pal.get("avoid")):
        s -= 6
        why.append(f"palet {pal['id']} dihindari untuk {cat}")
    # 2. palet x color_mood produk
    want = mood_families(prod.get("color_mood", ""))
    got_cta, got_pri = hue_family(pal["cta"]), hue_family(pal["primary"])
    if want:
        if got_cta in want:
            s += 2
            why.append(f"aksen {got_cta} sesuai color_mood")
        elif got_pri in want:
            s += 1
            why.append(f"warna utama {got_pri} sesuai color_mood")
        else:
            s -= 1
            why.append(f"aksen {got_cta} tidak disebut di color_mood ({', '.join(sorted(want))})")
        lead = lead_family(prod.get("color_mood", ""))
        if lead and lead in (got_cta, got_pri):
            s += 1
            why.append(f"warna utama {lead} dari color_mood terpakai")
    mood = (prod.get("color_mood") or "").lower()
    if any(k in mood for k in ("dark", "gelap", "night", "malam")) and dark:
        s += 1
    if any(k in mood for k in ("bright", "terang", "clean", "bersih", "white", "putih")) and dark:
        s -= 1
    # 3. nada palet x keseriusan produk
    pm = pal.get("mood", "")
    playful, serious, luxe = _words(pm, PLAYFUL_WORDS), _words(pm, SERIOUS_WORDS), _words(pm, LUXE_WORDS)
    if cat in SERIOUS_CATS and playful > serious:
        s -= 3
        why.append(f"palet {pal['id']} bernada riang untuk produk {cat} yang butuh kepercayaan")
    if cat in PLAYFUL_CATS and serious > playful and not luxe:
        s -= 1
    # 4. gaya x palet (suhu dan latar)
    if sid in WARM_STYLES:
        if dark and w < 0:
            s -= 5
            why.append(f"gaya hangat {sid} dengan palet gelap-dingin {pal['id']}")
        elif w > 0:
            s += 2
    if sid in DARK_STYLES:
        s += 2 if dark else -3
        if not dark:
            why.append(f"gaya {sid} butuh latar gelap, palet {pal['id']} terang")
    if sid in LIGHT_STYLES and dark:
        s -= 3
        why.append(f"gaya {sid} dirancang untuk latar terang, palet {pal['id']} gelap")
    if sid in SERIOUS_STYLES and playful > serious:
        s -= 2
        why.append(f"gaya {sid} presisi dengan palet riang {pal['id']}")
    if sid in PLAYFUL_STYLES and serious > playful and not luxe:
        s -= 1
    # 5. suara tipe x gaya / industri / palet
    if voice:
        if sid and sid in _split(voice.get("styles")):
            s += 2
            why.append(f"suara {voice['id']} memang untuk gaya {sid}")
        if cat in _split(voice.get("avoid")):
            s -= 6
            why.append(f"suara {voice['id']} dihindari untuk {cat}")
        vt = set(_split(voice.get("tone")))
        if "mewah" in vt and playful > serious:
            s -= 2
            why.append(f"suara mewah {voice['id']} dengan palet riang")
        if "playful" in vt and cat in SERIOUS_CATS:
            s -= 1
        if ground in ("warm", "warm-bright") and voice.get("voice") == "serif":
            s -= 10
            why.append("latar hangat + serif = tampilan default AI")
    return s, why


def rank_pairs(prod, style, pals, voices):
    """Semua pasangan (palet, suara) diurutkan dari paling koheren."""
    out = []
    for vi, v in enumerate(voices):
        for p in pals:
            sc, why = score(prod, style, p, v)
            out.append((sc, -vi, p, v, why))  # -vi: suara peringkat fontpick lebih tinggi menang saat seri
    out.sort(key=lambda x: (-x[0], -x[1]))
    return [(sc, p, v, why) for sc, _, p, v, why in out]
