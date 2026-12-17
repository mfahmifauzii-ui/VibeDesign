<!doctype html>
<html lang="{{LANG}}">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{{TITLE}}</title>
<meta name="description" content="{{DESCRIPTION}}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
{{FONT_LINKS}}
<link rel="stylesheet" href="css/tokens.css">
<link rel="stylesheet" href="css/base.css">
<link rel="stylesheet" href="css/site.css">
<script>document.documentElement.classList.add('js');setTimeout(function(){if(!document.documentElement.dataset.motionReady)document.documentElement.classList.add('js-failed')},4000)</script>
</head>
<body>
<header class="container site-header">
  <a class="brand" href="./">{{BRAND}}</a>
  <nav aria-label="Utama"><a href="#isi">[ISI tautan navigasi]</a></nav>
</header>
<main id="isi">
{{HERO}}
  <!-- Susun section sesuai macrostructure yang ditugaskan: {{MACRO_SHAPE}} -->
</main>
<footer class="container site-footer"><p>[ISI footer: alamat nyata, kontak, hak cipta]</p></footer>
{{SCRIPTS}}
</body>
</html>
