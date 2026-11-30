# NineTime

Pebble óraszámlap, telefonos JavaScript kísérőkóddal és PHP beállítóoldallal.
A rendezett órás forrás alapja az **1.92-es verzió**; a webes rész az utólag letöltött
`www` szervermentésből származik.

A jelenlegi **2.04** új beállítófelületet, GPS-es városnevet és mentéskori automatikus időjárás/info-frissítést ad.
A **2.00** cserélte az időjárás-szolgáltatókat és takarította a régi kulcskezelést.
A Pebble Time 2-port a **3.xx** verzióhoz készül majd.

## Hol mit találsz?

| Mappa | Tartalom |
| --- | --- |
| `watchface/src/c/` | Az órán futó C-kód, elrendezés és rajzolás |
| `watchface/src/pkjs/` | A telefonon futó JavaScript: beállítások, időjárás, információk |
| `watchface/resources/images/` | A fordításhoz szükséges PNG-k, köztük a számjegykészletek |
| `watchface/package.json` | Pebble projektleíró, erőforrások és célplatformok |
| `web/public/pebble/ninetime/` | Beállítóoldal, előnézet, kliensoldali JavaScript és képek |
| `web/public/pebble/` | Időjárás- és információs végpontok |
| `web/config/` | Nyilvános konfigurációs minta és a Gitből kizárt helyi konfiguráció |
| `web/bootstrap.php` | Közös konfigurációkezelés és adatbázis-kapcsolat |
| `database/schema.sql` | Üres adatbázisséma; éles adatok nélkül |
| `tools/` | Konfigurálás, ellenőrzés, Git-hook és forrásexport |
| `docs/` | Működés, beállítás, ismert korlátok |
| `local-only/` | Kizárólag helyi mentések, grafikai források és régi anyagok; nincs a Gitben |

## Helyi konfiguráció

Ezen a gépen a korábbi adatokat már átemeltük a két kizárt helyi fájlba.
Egy új klónozás után a mintákat kell lemásolni:

~~~powershell
Copy-Item web/config/config.example.php web/config/config.local.php
Copy-Item watchface/config.example.json watchface/config.local.json
~~~

A `web/config/config.local.php` fájlba kerül az adatbázis elérése.
Az időjáráshoz nem kell kulcs vagy regisztráció. A `watchface/config.local.json` **csak a nyilvános szervercímet**
tartalmazza, például a beállítóoldalt kiszolgáló webhely `/pebble` útvonalát.
A két helyen megadott cím legyen azonos, és telefonról is elérhető.
Adatbázis-jelszó nem kerülhet az órás/telefonos csomagba.

~~~powershell
node tools/configure-watchface.cjs
node tools/verify.cjs
~~~

A konfigurálás létrehozza a Gitből kizárt `watchface/src/pkjs/site-config.json` fájlt.
PHP-hoz `mysqli`, `curl`, a dinamikus képekhez pedig `gd` kiterjesztés szükséges.
Az ellenőrzéshez Node.js és PHP kell; npm-csomag telepítése nem szükséges.

## Webes rész indítása

Importáld a `database/schema.sql` sémát egy üres MySQL/MariaDB adatbázisba,
és töltsd ki a helyi konfigurációt. A webszerver dokumentumgyökere kizárólag
**`web/public`** legyen:

~~~powershell
php -S 127.0.0.1:8000 -t web/public
~~~

A nyitóoldal: `http://127.0.0.1:8000/pebble/ninetime/`.
Adatbázis nélkül az előnézet és az időjárás is működik. A mentés/betöltés és az egyéni
információs kérések adatbázist használnak. A régi webes kód éles üzembe helyezése
előtt lásd a `SECURITY.md` és a `docs/SETUP.md` megjegyzéseit.

## Órás rész fordítása

A Pebble SDK telepítése és a fenti konfigurálás után:

~~~powershell
Set-Location watchface
pebble build
~~~

A build célplatformjai `aplite`, `basalt`, `chalk`, `diorite`, `emery` és `gabbro`.

Minden kiadáshoz a lefordított PBW-t is publikálni kell, két helyre:

- a weboldal állandó letöltési címére: `https://czandor.hu/pebble/NineTime.pbw`;
- a megfelelő verziójú GitHub Release mellékleteként, például `NineTime-2.04.pbw` néven.

A kiadás címkéje a forrás megfelelő commitjára mutasson. Mindkét letöltés SHA-256
ellenőrző összege egyezzen a kiadott builddel. Csak a forrás vagy a settings
feltöltése nem teljes kiadás.

## Time 2 és Round 2 szövegméretezése

Az Emery és a Gabbro vízszintes sávjának dinamikus felirata Gothic Bold 28-ról
indul, és szükség szerint 24-re, 18-ra vagy 14-re vált. Az ikonok mellett és
alatt is nagyobb mérettel próbálkozik. Ellenőrző példa az alsó `PEBBLE`
felirat, egy hosszabb felirat, valamint az akkumulátor és az időjárás értékei.

## Ikonok platformonként

- Ahol a Time 2 kézi pixelrajzot kapott, a Pebble Time az eredeti ikont
  használja. A Time 2 kézi rajzai a `watchface/artwork/status-pixels.json`
  fájlban vannak. A hangszóró 15×20-as, fehér szegélye a második ikonszínt használja.
- A Time 2 „Nincs kapcsolat” ikonja kézi pixelrajz. A telefon külön gombja 3×3
  pixel. A Time 2 pulzusikonjai vektorosak. A Pebble 2 az eredeti pixelrajzokat
  használja.
- A zivatarikon villámának belseje átlátszó.
- A Gabbro az Emery ikonfájljait használja azonos pixelméretben. A kerek
  kijelző nagyobb helyet ad az ikonok körül.

## Helyi emulátor Windows alatt

Ezen a gépen a külön `NineTimeSDK` WSL2-környezetben van az Ubuntu 24.04 és a
Pebble SDK. A korábbi Debian környezetet nem használja. A Linux fájlrendszere és a
letöltések a projektek közös `../local-only/emulator/` mappájában vannak. A NineTime
projekt a `C:\andor\Pebble\NineTime\` könyvtárba került; a regisztrált WSL-lemez
eredeti helye változatlan maradt.

Indítás a projekt gyökeréből (fordítással együtt):

~~~powershell
pwsh -File tools/start-emulator.ps1 -Platform basalt
~~~

A `basalt` a Pebble Time; `aplite`, `chalk` és `diorite` is választható.
WSLg mellett az emulátor saját ablakban jelenik meg. Grafikus munkamenet nélküli
Linuxon a segéd Xvfb-t, x11vnc-t és noVNC-t használ, kizárólag a helyi gépen;
ilyenkor kiírja a megnyitható helyi címet. A parancs maga nem nyit böngészőt.

Új gépen előbb a [hivatalos SDK-útmutató](https://developer.repebble.com/sdk/)
szerint kell telepíteni a WSL2/Ubuntu környezetet és a Pebble SDK-t.
A `-Distro` paraméterrel más WSL-disztribúció is megadható.

## GitHubra szánt fájlok ellenőrzése

~~~powershell
node tools/check-secrets.cjs
git status --short
~~~

A helyi repository a https://github.com/czandor/NineTime nyilvános repositoryhoz tartozik.
Új klónban a commit előtti ellenőrzés bekapcsolása:

~~~powershell
git config core.hooksPath tools/git-hooks
~~~

A hook a **Git indexébe tett tartalmat** vizsgálja. A helyi ellenőrzés az eredeti
forrásokból kigyűjtött titkokra is keres; ezek listája kizárólag helyben marad.
Az ellenőrző a talált értékeket nem írja ki.

Tisztított, kizárólag feltölthető forrásokat tartalmazó ZIP készítése:

~~~powershell
pwsh -File tools/export-source.ps1
~~~

Az eredeti, tisztítás előtti ZIP a `local-only/backups/` mappában van.
**Az eredeti mentést és a `local-only` mappát ne töltsd fel GitHubra.**

## Eredet és grafikai források

A korábbi szerzői és fontkészítői megjelölések megmaradtak a beállítóoldalon.
A PSD-k és a fontfájlok a `local-only/design/` mappába kerültek; a fordítás a
projektben lévő PNG-ket használja. A rendezés nem változtat a források és a
harmadik féltől származó grafikai elemek felhasználási feltételein.
