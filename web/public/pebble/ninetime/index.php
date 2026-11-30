<?php
$classicShots = [
    '01.png' => 'Digital watchface',
    '02.png' => 'Alternative face',
    '03.png' => 'Custom colours and layout',
    '04.png' => 'Another NineTime configuration',
];
$galleries = [
    'emery' => ['Pebble Time 2', 200, 228, [
        '01-digital.png' => 'Rounded digital face with weather',
        '02-mr-robot.png' => 'Multicolour Mr. Robot digits',
        '03-analog.png' => 'Analog face with a weather row',
        '04-activity.png' => 'Digital face with steps and heart rate',
    ]],
    'gabbro' => ['Pebble Round 2', 260, 260, [
        '01-digital.png' => 'Digital face with red sidebars',
        '02-weather.png' => 'Digital face with weather',
        '03-date.png' => 'Multicolour face with a date row',
        '04-activity.png' => 'Digital face with step counts',
    ]],
    'aplite' => ['Pebble Classic and Steel', 144, 168, $classicShots],
    'basalt' => ['Pebble Time and Time Steel', 144, 168, $classicShots],
    'chalk' => ['Pebble Time Round', 180, 180, $classicShots],
    'diorite' => ['Pebble 2 and 2 SE', 144, 168, $classicShots],
];
?>
<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="NineTime is a free, customizable digital and analog watchface for Pebble, Time 2 and Round 2.">
  <title>NineTime for Pebble</title>
  <link rel="icon" type="image/png" href="app-icon.png">
  <style>
    :root {
      color-scheme: light;
      --paper: #faf7f4;
      --ink: #201c21;
      --muted: #575057;
      --line: #e5dcd7;
      --red: #8b3540;
      --red-dark: #692630;
      --card: #f3eeea;
    }
    * { box-sizing: border-box; }
    body {
      margin: 0;
      background: var(--paper);
      color: var(--ink);
      font: 1rem/1.6 system-ui, sans-serif;
    }
    a { color: var(--red-dark); text-underline-offset: .2em; }
    a:hover { text-decoration-thickness: .13em; }
    a:focus-visible { outline: 3px solid var(--red); outline-offset: 3px; }
    .wrap { width: min(100% - 2rem, 72rem); margin: 0 auto; }
    header { border-bottom: 1px solid var(--line); padding: .85rem 0; }
    header a { font-size: .95rem; }
    .hero {
      display: grid;
      grid-template-columns: 9rem 1fr;
      align-items: center;
      column-gap: 1.8rem;
      padding: clamp(2rem, 6vw, 4.5rem) 0 2.25rem;
    }
    .hero img { display: block; max-width: 100%; height: auto; }
    h1, h2, h3 { line-height: 1.12; margin: 0; }
    h1 { font-size: clamp(2.5rem, 7vw, 4.4rem); letter-spacing: -.045em; }
    h2 { font-size: clamp(1.65rem, 4vw, 2.2rem); letter-spacing: -.025em; }
    h3 { font-size: 1.2rem; }
    .intro { max-width: 37rem; margin: .85rem 0 1.25rem; color: var(--muted); }
    .actions { display: flex; align-items: center; flex-wrap: wrap; gap: .75rem 1rem; }
    .actions a {
      padding: .58rem .95rem;
      border: 1px solid var(--line);
      border-radius: .5rem;
      text-decoration: none;
      font-weight: 600;
    }
    .actions a:hover { border-color: var(--red); }
    .actions .store { background: var(--red); border-color: var(--red); color: white; }
    .actions .store:hover { background: var(--red-dark); border-color: var(--red-dark); }
    .features, #screenshots, footer { border-top: 1px solid var(--line); padding: 1.6rem 0; }
    .features ul {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: .7rem 1.8rem;
      padding: 0;
      margin: 1.1rem 0 0;
      list-style: none;
    }
    .features li { display: grid; grid-template-columns: 1.6rem 1fr; column-gap: .25rem; }
    .gallery { margin-top: 1.7rem; }
    .shots {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: .8rem;
      align-items: start;
      margin-top: .8rem;
    }
    .shot {
      display: grid;
      justify-items: center;
      align-items: center;
      border: 1px solid var(--line);
      border-radius: .45rem;
      background: var(--card);
      min-width: 0;
      min-height: 100%;
      padding: .4rem;
    }
    .shot img { display: block; max-width: 100%; height: auto; image-rendering: pixelated; }
    footer { display: flex; flex-wrap: wrap; gap: .7rem 1.6rem; color: var(--muted); }
    @media (max-width: 48rem) {
      .shots { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
    @media (max-width: 34rem) {
      .hero { grid-template-columns: 1fr; gap: 1rem; }
      .hero img { width: 4.5rem; }
      .features ul { grid-template-columns: 1fr; }
    }
  </style>
</head>
<body>
  <header><div class="wrap"><a href="/projects">← czandor.hu</a></div></header>
  <main class="wrap">
    <section class="hero" aria-labelledby="intro-title">
      <img src="app-icon.png" width="144" height="144" alt="">
      <div>
        <h1 id="intro-title">NineTime</h1>
        <p class="intro"><span aria-hidden="true">⌚</span> A free, customizable Pebble watchface by Andor Czafik. Its six original digital typefaces and three analog faces gave it its name.</p>
        <div class="actions">
          <a class="store" href="https://apps.repebble.com/59de171d461a8da6ca0025f9">Get NineTime</a>
          <a href="https://github.com/czandor/NineTime">GitHub</a>
        </div>
      </div>
    </section>

    <section class="features" aria-labelledby="features-title">
      <h2 id="features-title">Features</h2>
      <ul>
        <li><span aria-hidden="true">🎨</span><span>Set colors and digital typefaces by digit, number or hour. Choose where the sidebars and information rows go and what they show.</span></li>
        <li><span aria-hidden="true">🌤️</span><span>See the current weather and the next 24 hours' forecast with Open-Meteo or MET Norway. Pick a city or use your phone's location. No account or API key is needed.</span></li>
        <li><span aria-hidden="true">👟</span><span>Show steps and heart rate on watches that support them.</span></li>
        <li><span aria-hidden="true">📅</span><span>See upcoming holidays and show day and month names in your language.</span></li>
        <li><span aria-hidden="true">⏱️</span><span>Keep seconds visible or reveal them with a tap or shake.</span></li>
        <li><span aria-hidden="true">🛠️</span><span>Show your own text or data with a <a href="/pebble/info-help.php">custom info script</a>.</span></li>
        <li><span aria-hidden="true">📱</span><span>Customize your watchface from your phone and preview your settings.</span></li>
      </ul>
    </section>

    <section id="screenshots" aria-labelledby="screenshots-title">
      <h2 id="screenshots-title">Screenshots</h2>
      <?php foreach ($galleries as $platform => [$label, $width, $height, $shots]): ?>
        <section class="gallery" aria-labelledby="gallery-<?= $platform ?>">
          <h3 id="gallery-<?= $platform ?>"><?= htmlspecialchars($label, ENT_QUOTES, 'UTF-8') ?></h3>
          <div class="shots">
            <?php foreach ($shots as $file => $caption):
                $src = "screenshots/$platform/$file";
                $alt = htmlspecialchars("$label — $caption", ENT_QUOTES, 'UTF-8');
            ?>
              <a class="shot" href="<?= $src ?>">
                <img src="<?= $src ?>" width="<?= $width ?>" height="<?= $height ?>" alt="<?= $alt ?>" loading="lazy" decoding="async">
              </a>
            <?php endforeach; ?>
          </div>
        </section>
      <?php endforeach; ?>
    </section>

    <footer>
      <a href="https://czandor.hu/paypal/ninetime"><span aria-hidden="true">💙</span> Support NineTime on PayPal</a>
    </footer>
  </main>
</body>
</html>
