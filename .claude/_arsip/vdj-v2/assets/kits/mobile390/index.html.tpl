<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta name="theme-color" content="{{THEME}}">
<title>{{TITLE}}</title>
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
{{FONT_LINKS}}
<link rel="stylesheet" href="css/tokens.css">
<link rel="stylesheet" href="css/base.css">
<link rel="stylesheet" href="css/app.css">
</head>
<body>
<div class="phone">
  <header class="appbar">
    <h1>[ISI judul layar]</h1>
    <button class="icon-btn" type="button" aria-label="[ISI aksi bilah atas]" data-open-sheet="sheet-a">[ISI]</button>
  </header>

  <section class="screen" id="screen-1" data-screen aria-label="[ISI nama layar 1]">
    <!-- Layar 1. Susun menurut macrostructure: {{MACRO_SHAPE}} -->
    <ul class="rows" aria-label="[ISI nama daftar]">
      <li class="row"><div><p class="row__title">[ISI judul baris]</p><p class="row__meta">[ISI keterangan]</p></div><span class="row__end">[ISI nilai]</span></li>
    </ul>
    <div class="empty" hidden><p>[ISI keadaan kosong: apa yang bisa dilakukan pengguna]</p><button class="btn" type="button">[ISI aksi]</button></div>
  </section>

  <section class="screen" id="screen-2" data-screen hidden aria-label="[ISI nama layar 2]">
    <p>[ISI layar 2]</p>
  </section>

  <nav class="tabbar" role="tablist" aria-label="Utama">
    <button role="tab" type="button" aria-selected="true" aria-controls="screen-1" data-tab="screen-1">[ISI tab 1]</button>
    <button role="tab" type="button" aria-selected="false" aria-controls="screen-2" data-tab="screen-2">[ISI tab 2]</button>
  </nav>

  <div class="scrim" hidden data-close-sheet></div>
  <div class="sheet" id="sheet-a" role="dialog" aria-modal="true" aria-labelledby="sheet-a-title" hidden>
    <div class="sheet__grip" aria-hidden="true"></div>
    <h2 id="sheet-a-title">[ISI judul sheet]</h2>
    <p>[ISI isi sheet]</p>
    <button class="btn" type="button" data-close-sheet>[ISI aksi utama sheet]</button>
  </div>
</div>
<script defer src="js/app.js"></script>
</body>
</html>
