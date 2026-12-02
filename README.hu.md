# 📼 DIYoutube recap

**Nincs YouTube Recap az országodban? Csináld magad!**

*(English: [README.md](README.md) 🇬🇧)*

A DIYoutube recap **egyetlen HTML-fájl**, ami a Google Takeoutból kapott megtekintési előzményeidből szórakoztató, egyáltalán nem komoly éves összefoglalót csinál. Bedobod a `watch-history.json`-t, kiválasztasz egy évet, és kiderül, kit nézel *valójában* hajnali háromkor.

**▶ Próbáld ki:** <https://fecikes.github.io/DIYoutube-recap/> · vagy töltsd le az [`index.html`](index.html)-t, és kattints rá duplán.

> 🔒 **Semmi sem töltődik fel. Soha.** A fájlt a saját böngésződ olvassa be és elemzi, a te gépeden. Az oldalba még egy Content-Security-Policy is be van építve, ami miatt a böngésző *megtagad* minden hálózati kérést, szóval ha akarna, sem tudna hazatelefonálni.

## Mit kapsz

- 📅 **Évválasztó** (teljes időszak vagy egy konkrét év), ami követi az időzónádat: automatikusan felismeri, de átállítható
- 📈 **„Legtöbbet újranézett” stílusú grafikon** a nézéseidről az idő függvényében: egy évnél hetekre, teljes időszaknál hónapokra bontva, hónapok/évek szerinti fejezetekkel
- 🏆 **Top csatornák**: alapból top 10, bővíthető, kereshető; bármelyikre kattintva megnyílik a csatorna saját sztorija (mikor nézed, melyik napokon, rekordnap, legtöbbször megnyitott videók…)
- 🕰️ **Mikor nézel**: óránként, napszakonként (éjjel / délelőtt / délután / este), nap × óra hőtérkép, évszakok, és hogy *kit* nézel a nap melyik részében
- 🟩 **Naptár-hőtérkép**, leghosszabb sorozat, rekordnap
- 👑 **Minden év bajnoka**, plusz *új szerelmek* és *régi lángok* (kit fedeztél fel, kit hagytál el)
- 🔁 **Újranézett videók** és a **reklámok, amik a legtöbbször üldöztek**
- 🎛️ **Szűrők**: reklámok, YouTube Music (alapból rejtve, most a videókra vagyunk kíváncsiak), hosszú videó vs. Shorts (tipp, lásd lent; bármelyik csatornát kézzel is átállíthatod), napszak, évszak, hétköznap vs. hétvége
- 🖼️ **Megosztható sztori-kártya** (PNG), „csatornanevek elrejtése” kapcsolóval, arra az esetre, ha a számokkal lehet villogni, az ízléssel viszont nem
- 🎨 **Válassz színt** (8 előre beállított + egy árnyalatcsúszka), és élvezd a kis animációkat (a `prefers-reduced-motion` beállítást tiszteletben tartjuk)
- 🌍 **Magyar + angol** felület. A Takeout-fájl lehet *bármilyen* nyelvű, az elemzőt ez nem zavarja

## Hogyan szerzed meg a fájlt?

1. Menj a [takeout.google.com](https://takeout.google.com/) oldalra.
2. Töröld az összes kijelölést (**Deselect all**), majd csak a **YouTube és YouTube Music** legyen bepipálva.
3. Nyisd le az **All YouTube data included** (az összes YouTube-adat) listát, vedd ki az összes pipát, és csak az **előzmények (history)** maradjon.
4. A **Multiple formats** (több formátum) résznél az **előzmények formátuma legyen JSON** (alapból HTML, az itt nem működik).
5. Exportáld, töltsd le a `.zip`-et, csomagold ki, és keresd meg a megtekintési előzmények fájlt (`watch-history.json`; a neve le lehet fordítva a te nyelvedre). Húzd rá az oldalra.

Nincs kéznél fájl? A kezdőoldalon a **Próbáld ki kamu adatokkal** gombbal kipróbálhatod.

## Őszinte korlátok

- **Nincs nézési idő.** A Takeout azt írja, hogy *megnyitottál* egy videót, azt nem, hogy *mennyi ideig* néztél. Minden „mennyit” itt valójában „hányszor”-t jelent.
- **A Shortsokat nem jelöli semmi** az exportban. A Shorts-szűrő rétegekből épülő tipp: `#shorts` a címben vagy `/shorts/` link (biztos jel); a következő megnyitás 60 másodpercen belül, vagy legfeljebb 2 percenként követő megnyitások láncolata (görgettél); végül a csatorna egésze (ha egy csatornának legalább 12 megnyitása van, és legalább a fele Shortsnak tűnik, Shorts-csatorna; ha legfeljebb 15%-a, hosszú videós; ami a kettő között van, azt videónként ítéljük meg). Vedd hangulatnak, ne ténynek. A csatorna infóablakában kézzel is beállíthatod: *Auto / Shorts / Hosszú videók*.
- **Az előzmények csak addig nyúlnak vissza, amíg a Google-fiókod megőrizte őket.** A szüneteltetett vagy törölt rész egyszerűen hiányzik.
- Az eltávolított videókat és a közösségi posztokat figyelmen kívül hagyjuk; a YouTube Music és a reklámok alapból rejtve vannak, amíg be nem kapcsolod őket.
- **Csak kicsit van terepen tesztelve.** Az elemzőt egy kis valódi magyar exportra, meg generált magyar és angol adatokra építettük. A `Megtekintette a következőt: …` jellegű körítést szólisták helyett statisztikailag ismeri fel, így más nyelveknek is működniük *kell*, de egy nagy, valódi fájl még tartogathat meglepetést. Ha valami fura, nyiss egy hibajegyet (és az előzményeidet **ne** csatold hozzá).

## Adatvédelem, a gyanakvóknak (jól teszed!)

- Egyetlen statikus fájl: nincs szerver, nincs analitika, nincsenek sütik, nincsenek külső betűtípusok, szkriptek vagy képek.
- Az `index.html` tetején lévő `Content-Security-Policy` `connect-src 'none'` beállítása miatt maga a böngésző blokkolja a `fetch`-et, az XHR-t, a WebSocketet és a többit.
- A fájlt a böngésző File API-ja olvassa be, és egy memóriában létrehozott blobból indított Web Workerben dolgozza fel (ha worker nem elérhető, a főszálon fut tovább).
- Minden, ami az oldalon megjelenik, `textContent`-tel készül, soha nem `innerHTML`-lel, így egy fura videócím sem tud semmit beinjektálni.
- Csak a nyelv-, a színválasztásodat és az esetleges kézi Shorts/hosszú beállításokat (csak a csatorna azonosítóját) jegyezzük meg a `localStorage`-ben. Az előzményeidet soha.
- Nem hiszed el? Nyisd meg a DevToolst → Network, dobj be egy fájlt, és nézd, ahogy semmi sem történik. Vagy olvasd el a fájlt: egy oldalnyi sima JavaScript.

A mellékelt `.gitignore` kint tartja a saját `watch-history*.json` fájljaidat a gitből, ha forkolod a repót és kísérletezel vele. Kérlek, így is hagyd.

## Futtatás és tárolás

- **Helyben:** nyisd meg az `index.html`-t egy modern böngészőben. Ennyi. (`file://`-ről is megy.)
- **GitHub Pages:** *Settings → Pages → Build and deployment → Deploy from a branch → `main` / `/ (root)`*. Biztonságos kitenni: az oldal nem kap semmilyen adatot, a fájlod a látogató eszközén marad.

## Hogyan működik (röviden)

- **Beolvasás:** a lokalizált `Megtekintette a következőt: …` előtagot/utótagot úgy találja meg, hogy a címek ≥ 80 %-ában közös leghosszabb szöveget keresi. A reklámok a `details` blokkal rendelkező bejegyzések; a YouTube Music a fejléc/URL/products alapján ismerhető fel; a csatornákat az URL azonosítja, nem a név.
- **Idő:** a helyi nap/óra/hét napja/hónap/év az UTC-időbélyegekből készül `Intl`-lel, a nyári időszámítást és a furcsa eltolásokat (pl. +05:45) is beleértve.
- **Elemzés:** egy menet egy típusos tömbös adathalmazon. Több százezer bejegyzés sem gond: a tesztgépemen egy 340 ezer bejegyzéses, 113 MB-os fájl kb. két másodperc alatt (a töltőanimációval együtt) eljutott a dashboardig, a szűrők és az évváltás pedig a másodperc törtrésze alatt újraszámol.
- **Grafikonok:** kézzel írt HTML/SVG. A négy napszak-szín átment egy színtévesztéses ellenőrzésen, és a grafikonoknak táblázat nézetük is van, így a szín sosem az egyetlen módja az olvasásnak. Minden más egyetlen kiemelő árnyalatot használ.
- **Kódtérkép:** az `index.html` alján lévő szkript számozott szakaszokra van bontva: 1 konfiguráció és állapot, 2 segédfüggvények, 3 i18n, 4 elemző, 5 idő és statisztikák, 6 demóadatok, 7 felület alapjai, 8 felületi szekciók, 9 csatornaablak, megosztó kártya és indítás.

## Tesztek

Az elemző és a statisztikai kód nem használ DOM-ot, sima Nodeban tesztelhető (függőségek nélkül):

```bash
node tests/engine.test.js
```

A teszt kivágja a szkriptet az `index.html`-ből, és böngésző nélkül futtatja, így pontosan azt teszteli, ami kikerül. Lefedi az elemzést (egy apró kitalált export, a magyar és angol demóadatok, egy utótagos nyelv BOM-mal, hibaesetek), az időzóna-számítást az `Intl`-lel szemben nyolc zónára, a szűrőket, az összesítéseket, és egy kb. 260 ezer bejegyzéses teljesítménytesztet. Minden tesztadat kitalált.

## Ötletek / közreműködés

Pull requestek és hülye ötletek jöhetnek: további felületi nyelvek (egy új blokk az `I18N`-be), jobb Shorts-felismerés, „év hónapokra bontva” nézet, több beszólás. Maradjon egyetlen fájl, függőségek nélkül: ez az egész lényege.

## Licenc

[MIT](LICENSE). Nincs kapcsolatban a YouTube-bal vagy a Google-lel, azok nem támogatják és nem is hagyták jóvá. Mi is csak szerettünk volna egy recapet.
