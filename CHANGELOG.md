# Prehľad verzií

## 0.19.2 – 29. 12. 2026
- Oprava: okno Upozornenia v Rodine ukazovalo „zapnuté“ aj vtedy, keď telefón nemal povolenie (napr. po novej inštalácii aplikácie). Teraz ukazuje to isté ako karta v kalendári a ponúkne zapnutie.

## 0.19.1 – 29. 12. 2026
- Upozornenia sa po vypnutí telefónom obnovia samy: pri otvorení aplikácie sa overí registrácia zariadenia a ak povolenie trvá, potichu sa obnoví.
- Ak telefón alebo Chrome povolenie upozornení odobral, v kalendári sa zobrazí karta „Upozornenia na tomto telefóne sú vypnuté“ s tlačidlom Zapnúť (a návodom, ak sú v telefóne zablokované).
- Služba upozornení (15. a 29. 12., nahraté priamo): rýchlejší výpočet a načítanie len potrebných udalostí a úloh, aby sa zmestila do limitu Cloudflare zadarmo. Chyba v jednej rodine nezastaví ostatné. Nová adresa /stav ukazuje čas posledného behu (bez rodinných dát).

## 0.19.0 – 3. 12. 2026
- Vlastné typy udalostí pre každú rodinu (Rodina → Typy udalostí): premenovanie, farba z palety 10 farieb, nové typy (najviac 8). Pri odstránení typu sa jeho udalosti presunú do „Iné“.
- Typy sa prejavia vo formulári, v kalendári (bodky, pruhy, legenda), vo vyhľadávaní aj pri vyznačení v kalendári.
- Večerný prehľad spomína aj vlastné typy, napr. „V pláne aj: Šport (2)“.

## 0.18.0 – 3. 12. 2026
- Sprievodca nastavením po registrácii: rodina, krajina a región, deti, pozvánka pre druhého rodiča, upozornenia, pridanie na plochu a tipy. Nepovinné kroky sa dajú odložiť. Pripájajúci sa rodič prejde len upozornenia a plochu.
- V Rodine je karta „Dokončite nastavenie“ so zoznamom chýbajúcich krokov a preklikom do sprievodcu.
- Krajina a región rodiny: Slovensko s vlastným overeným zoznamom, ďalšie krajiny (napr. Česko, Rakúsko, Švajčiarsko – kantón Zürich) zo zdroja OpenHolidays API (ODbL). Voliteľná druhá krajina, ktorej dni voľna sa zobrazia ako informácia v detaile dňa.
- Večerný prehľad sa riadi krajinou rodiny.

## 0.17.0 – 3. 12. 2026
- Školské prázdniny v kalendári podľa kraja, ktorý rodič nastaví v Rodina → Školské prázdniny. Termíny pochádzajú od MŠVVaM SR (2026/2027 a 2027/2028) a platia pre ZŠ a SŠ.
- V mesiaci je nad dňami prázdnin oranžový pruh, v detaile dňa názov a termín, vyznačenie je aj v týždni a v páse dní.
- Večerný prehľad ohlási začiatok prázdnin aj návrat do školy.

## 0.16.1 – 3. 12. 2026
- Nastavenia upozornení sa ukladajú tlačidlom „Uložiť nastavenia“. Bez zmien je sivé, po uložení sa zobrazí potvrdenie.
- Odstránené tlačidlo „Vyskúšať“. Vypnutie upozornení na zariadení ostalo. Prehľadnejšie rozloženie.

## 0.16.0 – 3. 12. 2026
- Vo vyhľadávaní je tlačidlo „Vyznačiť v kalendári“. Kalendár potom ukazuje len udalosti zodpovedajúce typu alebo textu. V mesiaci majú dni so zhodou krúžok vo farbe typu, ostatné dni sú bledé.
- Pásik „Vyznačené: …“ pod ovládaním kalendára: ťuknutím sa vrátiš do vyhľadávania, krížikom sa vyznačenie zruší. Vyznačenie platí aj pri posune na ďalší mesiac a spája sa s výberom členov.

## 0.15.1 – 3. 12. 2026
- Nový typ udalosti Práca (modrá): vo formulári, v kalendári (bodky, pruhy, legenda) aj vo filtri vyhľadávania. Štyri typy sa zmestia do jedného riadku.
- Večerný prehľad spomenie aj prácu, napr. „Marek má zajtra aj prácu“.

## 0.15.0 – 2. 12. 2026
- Pripomienka sa nastavuje priamo pri udalosti aj úlohe: bez pripomienky, v čase začiatku, 15 minút, 1 hodinu, 1 deň vopred alebo vlastná (minúty, hodiny, dni).
- Úlohy majú nepovinný čas. Pripomienka úlohy sa počíta od neho. V zozname úloh sa zobrazuje čas a 🔔.
- Celodenné udalosti sa pri pripomienke počítajú od 8:00.
- V nastaveniach upozornení zostal večerný prehľad a voľba, pre koho dostávať pripomienky. Všeobecná osobná pripomienka pred každou udalosťou bola zrušená, existujúce udalosti sú bez pripomienky, kým ju pri nich niekto nenastaví.

## 0.14.2 – 2. 12. 2026
- Ťuknutie na upozornenie otvorí správny deň (pri večernom prehľade zajtrajšok) aj vtedy, keď je aplikácia otvorená v pozadí. Aplikácia sa prepne na Kalendár → Deň.
- Aplikácia pri spustení sama skontroluje novú verziu obsluhy upozornení.

## 0.14.1 – 2. 12. 2026
- Čas večerného prehľadu si každý nastaví sám, po 5 minútach od 12:00 do 23:55. Prehľad sa zapína a vypína prepínačom. Po opätovnom zapnutí sa vráti naposledy zvolený čas.

## 0.14.0 – 2. 12. 2026
- Upozornenia v telefóne aj pri zavretej aplikácii. Zapínajú sa v záložke Rodina → 🔔 Upozornenia, každý na svojom zariadení.
- Pripomienka pred udalosťou: 15 minút, 30 minút, 1 hodinu alebo 2 hodiny pred začiatkom, prípadne vypnutá.
- Večerný prehľad na zajtra o 18:00, 19:00, 20:00 alebo 21:00. Predvolene je to krátke vygenerované zhrnutie dňa (napr. „Zajtra skoro vstávať – prvá vec už o 7:30“) s odkazom na celý deň. Dá sa prepnúť na celý zoznam udalostí. Keď sa zajtra nič nedeje, správa nepríde.
- Rodičia si vyberú, na čo ich upozorňovať: len moje, moje a detí alebo celej rodiny. Deti s prihlásením dostávajú len svoje.
- Ťuknutie na upozornenie otvorí kalendár rovno na príslušnom dni.
- Na iPhone fungujú upozornenia v aplikácii pridanej na plochu (iOS 16.4 a novší).

## 0.13.2 – 2. 12. 2026
- Namiesto šípok je v kalendári tlačidlo „Dnes“, ktoré jedným ťuknutím vráti na dnešný deň. Keď si na dnešku, je sivé.
- Kalendár sa posúva prstom (deň, týždeň, mesiac).
- V zobrazení Mesiac je rok pod názvom mesiaca, aby sa riadok zmestil aj na užšom telefóne.

## 0.13.1 – 2. 12. 2026
- Kalendár sa dá posúvať prstom: v zobrazení Deň o deň, v Týždni o týždeň, v Mesiaci o mesiac. Doľava = dopredu, doprava = späť. Šípky zostávajú.
- Obsah sa pri posune jemne vysunie zo strany, na ktorú si sa posunul. Bežné rolovanie hore a dole funguje ďalej.

## 0.13.0 – 29. 11. 2026
- Nové opakovanie udalosti „Vybrané dni“ pre nepravidelné termíny, napríklad služby v práci. V mesačnom kalendári sa ťukaním označia ľubovoľné dni, aj cez viac mesiacov. Názov, čas, typ a osoby sa zadávajú raz.
- V detaile takejto udalosti je tlačidlo „Pridať alebo odobrať dni“ na doplnenie ďalšieho rozpisu do tej istej série. Jednotlivý termín sa dá presunúť alebo zrušiť ako pri iných opakovaných udalostiach.
- Udalosť môže končiť po polnoci (napr. nočná služba 22:00–6:00). Vo formulári sa zobrazí „Končí nasledujúci deň o …“, v kalendári je pri čase značka ⁺¹ a v detaile „nasledujúceho dňa“.
- Možnosti opakovania udalosti majú kratšie názvy: Nie / Týždenne / Denne / Vybrané dni.

## 0.12.2 – 29. 11. 2026
- Nadpis vybraného dňa v kalendári obsahuje aj rok, napr. „Štvrtok 24. septembra 2026“.

## 0.12.1 – 29. 11. 2026
- Vybraný deň pracovného pokoja má v čiernom krúžku červené číslo (v mesiaci aj v páse dní).
- Víkend je v mesiaci podfarbený len pri dňoch daného mesiaca, prázdne políčka podfarbené nie sú.

## 0.12.0 – 29. 11. 2026
- Víkend (sobota aj nedeľa) je v kalendári jemne podfarbený v mesiaci, v týždni aj v páse dní a skratky So a Ne sú tyrkysové.
- V kalendári sú štátne sviatky a dni pracovného pokoja v SR podľa platného zákona č. 241/1993 Z. z. Dni pracovného pokoja majú červené číslo v mesiaci, v týždni aj v páse dní. V detaile dňa je pri nich názov sviatku a poznámka „deň pracovného pokoja“.
- Štátne sviatky, ktoré nie sú dňami pracovného pokoja (1. 9., 28. 10., 17. 11. a v roku 2026 aj 8. 5. a 15. 9.), majú poznámku „štátny sviatok, pracovný deň“ a červené číslo nemajú.
- Nové poradie vo formulári udalosti: najprv dátum, potom čas.
- „Viac dní“ je zbalený odkaz „＋ Trvá viac dní“ hneď pod dátumom. Po ťuknutí pribudne „Do dátumu“ a dá sa vrátiť cez „✕ Len jeden deň“.
- Čas sa vyberá prepínačom „Od – do“ alebo „Celý deň“. Pri „Od – do“ sa pod ním zobrazia časy. Zmizli dva prepínače nad dátumom, takže formulár je kratší.
- Nová udalosť nemá predvolený typ. Krúžok, lekár alebo iné treba vybrať, inak aplikácia upozorní.

## 0.11.4 – 29. 11. 2026
- Výber „pre koho“ sa prispôsobí šírke obrazovky. Aj na užšom telefóne (napr. Samsung Galaxy XCover Pro) sa 6 členov zmestí do jedného radu bez posúvania.
- Kolieska sú o trochu menšie, mená pod nimi drobnejšie.

## 0.11.3 – 29. 11. 2026
- Vo výbere „pre koho“ sú mená pod kolieskami len vtedy, keď niektorý člen nemá fotku. Keď majú fotku všetci, zobrazia sa len fotky a výber je nižší.
- Odstránená voľba „Všetci“.

## 0.11.2 – 29. 11. 2026
- „Pre koho“ v novej aj upravovanej udalosti či úlohe sa vyberá kolieskami s fotkou (alebo iniciálou) a menom pod nimi. Všetci členovia sú v jednom rade.
- Vybraný člen má tyrkysový rámik a fajku, nevybraný je bledší.
- Na začiatku radu je koliesko „Všetci“ na rýchle priradenie celej rodine, napríklad pri dovolenke. Opätovné ťuknutie výber zruší.

## 0.11.1 – 29. 11. 2026
- Popis s klikateľnými odkazmi majú aj udalosti, napríklad adresu lekára alebo rozpis krúžku. Zobrazí sa v detaile udalosti.
- Vo formulári je hneď pod názvom zbalený riadok „＋ Pridať popis alebo odkaz“. Pole sa rozbalí až po ťuknutí, takže sa formulár nepredĺži. Pri úprave s existujúcim popisom je pole rozbalené rovno.
- V kalendári aj vo vyhľadávaní je pri udalosti s popisom značka 📝, pri udalosti s odkazom 🔗.

## 0.11.0 – 29. 11. 2026
- Úlohy majú nové nepovinné pole „Popis a odkazy“ na dlhší text na viac riadkov.
- Odkazy v popise (https://… aj www.…) sú klikateľné a otvoria sa v novom okne.
- V zozname úloh je pri úlohe s popisom značka „📝 popis“, pri úlohe s odkazom „🔗 odkaz“.

## 0.10.5 – 28. 11. 2026
- Nová ikona aplikácie: biely domček s okienkami ako dni v kalendári, jeden deň zvýraznený oranžovou.
- Samostatné verzie ikony pre Android (prispôsobivá ikona) a iPhone (bez bielych rohov).

## 0.10.4 – 28. 11. 2026
- Mesačný kalendár zobrazuje len dni daného mesiaca, dni zo susedných mesiacov ostávajú prázdne.
- Bodky v mesiaci majú farbu podľa typu: krúžok (tyrkysová), lekár (červená), iné (sivá), narodeniny a meniny (oranžová). Každý typ, ktorý v daný deň je, má svoju bodku.
- Pruh viacdňovej udalosti má tiež farbu podľa typu. Legenda pod kalendárom je doplnená.

## 0.10.3 – 28. 11. 2026
- Nová karta v kalendári „Pridajte si aplikáciu do telefónu“ (len v mobile, kým aplikácia nie je nainštalovaná). Tlačidlo „Ako na to“ ukáže postup pre Android alebo iPhone, na Androide ju vie nainštalovať aj jedným ťuknutím. „Teraz nie“ kartu skryje.
- Rovnaký postup je vždy dostupný v záložke Rodina cez tlačidlo „Pridať aplikáciu do telefónu“.
- Pozvánka obsahuje vetu, že aplikácia po pripojení ukáže, ako si ju pridať do telefónu.

## 0.10.2 – 28. 11. 2026
- Pozvánka teraz uvádza, kto pozýva a do akej rodiny: „Marek ťa pozýva do rodiny Richterovci v aplikácii Rodinný plánovač…“.
- Odkaz v pozvánke nesie aj názov rodiny, takže pozvaný ho uvidí hneď na prihlasovacej obrazovke aj na obrazovke „Vitajte!“ („Máte pozvánku do rodiny Richterovci“).

## 0.10.1 – 28. 11. 2026

- **Pozvánka s kódom v odkaze:** odkaz v pozvánke obsahuje kód rodiny. Aplikácia si ho
  zapamätá počas prihlásenia cez Google aj cez odkaz z e-mailu (kód sa prenáša aj
  v e-mailovom odkaze, ak by sa otvoril v inom prehliadači).
- **Obrazovka „Vitajte!“ pri pozvánke:** rovno vybrané „Pripojiť sa“, vyplnený kód
  a upozornenie „Máte pozvánku do rodiny“. Znižuje riziko omylom založenej novej rodiny.
- **Okno Pridať rodiča:** postup v troch krokoch, tlačidlá Skopírovať odkaz
  a Skopírovať kód a upozornenie, komu kód dávať.

## 0.10.0 – 28. 11. 2026

- **Nová prihlasovacia obrazovka:** jednoduchý úvod s dvoma tlačidlami
  **Pokračovať cez Google** a **Pokračovať e-mailom** a odkazom pre deti.
  Netreba rozlišovať prihlásenie a registráciu, účet sa vytvorí automaticky.
- **Pokračovať e-mailom:** samostatný krok s poľom na e-mail a potvrdením, že odkaz
  bol odoslaný. Prihlásenie heslom je dostupné cez „Mám heslo“.
- **Prihlásenie pre deti** na samostatnej obrazovke s väčším poľom na PIN.
- Registrácia s heslom bola odstránená (nové účty cez Google alebo odkaz z e-mailu);
  existujúce heslá naďalej fungujú.

## 0.9.7 – 28. 11. 2026

- **Oprava pádu aplikácie** (biela obrazovka po načítaní členov rodiny) z verzie 0.9.3:
  filter členov sa v hornej časti nevkladal správne.

## 0.9.6 – 28. 11. 2026

- **Obrazovka s popisom chyby namiesto bielej obrazovky:** ak aplikácia narazí
  na chybu, ukáže jej popis a tlačidlo „Skúsiť znova“.

## 0.9.5 – 28. 11. 2026

- **Častejšia kontrola novej verzie:** pri otvorenej aplikácii sa každé 3 minúty
  overí, či nevyšla novšia verzia, takže lišta „Aktualizovať“ sa objaví aj bez
  zatvorenia alebo prepnutia aplikácie.

## 0.9.4 – 28. 11. 2026

- **Výraznejšia aktívna karta v spodnej lište:** ikona aktuálnej karty má zelené
  podfarbenie, hrubšiu čiaru a tučný popis, ostatné karty sú sivé.

## 0.9.3 – 28. 11. 2026

- **Vyhľadávanie ukazuje, u koho sa hľadá:** hore v okne je riadok „Hľadá sa u:“
  s menami a kolieskami členov. Výber sa dá zmeniť priamo vo vyhľadávaní a je
  zdieľaný s filtrom na karte Kalendár.

## 0.9.2 – 28. 11. 2026

- **Prepínač Deň / Týždeň / Mesiac opäť v jednom riadku** so šípkami a obdobím,
  ako vo verzii 0.8. Vyhľadávanie lupou ostáva.

## 0.9.1 – 28. 11. 2026

- **Prepínač Deň / Týždeň / Mesiac** je opäť priamo viditeľný, v samostatnom riadku
  cez celú šírku. Pod ním sú šípky s obdobím.
- **Vyhľadávanie udalostí lupou:** zobrazenie Zoznam sa nahrádza okrúhlym tlačidlom
  s lupou nad tlačidlom + (len na karte Kalendár). Otvorí zoznam s vyhľadávaním,
  filtrom typu a minulými termínmi.

## 0.9.0 – 28. 11. 2026

- **Tlačidlo + podľa karty:** v Kalendári sa predvolene pridáva **udalosť**
  (dá sa prepnúť na úlohu), v Úlohách sa pridáva iba **úloha** bez prepínača.
- **Nové zobrazenie Zoznam s vyhľadávaním:** súvislý zoznam udalostí na rok dopredu
  (voliteľne aj rok dozadu) s vyhľadávaním podľa textu (napr. „zubár“) a filtrom
  typu Lekár / Krúžok / Iné. Rešpektuje filter členov hore. Viacdňové udalosti sa
  zobrazia raz s rozsahom dátumov.
- **Prepínač zobrazenia** (Deň / Týždeň / Mesiac / Zoznam) je kompaktné rozbaľovacie
  tlačidlo, aby sa zmestil do jedného riadku so šípkami.

## 0.8.10 – 28. 11. 2026

- **Splnené úlohy len za posledných 7 dní:** v záložke Úlohy sa v sekcii Splnené
  zobrazujú úlohy s termínom za posledný týždeň. Staršie sa skryjú a dajú sa ukázať
  odkazom „Zobraziť staršie splnené“. Úlohy sa nemažú.

## 0.8.9 – 28. 11. 2026

- **Oprava neúmyselného uloženia:** prepínače vo formulároch (napr. opakovanie,
  Úloha/Udalosť, voľby menín) formulár omylom ukladali. Teraz už iba prepínajú.
- Kláves Enter (aj „Hotovo“ na klávesnici telefónu) vo formulároch úloh, udalostí
  a profilu už neukladá. Ukladá sa výhradne tlačidlom Uložiť.

## 0.8.8 – 28. 11. 2026

- **Koniec série opakovanej udalosti:** pri pridaní aj úprave opakovanej udalosti
  sa dá zadať nepovinný dátum, kedy sa séria končí (napr. krúžok do 30. 6.).
  Bez dátumu sa udalosť opakuje stále. V detaile udalosti sa zobrazí napr.
  „každý utorok, do 30. 6. 2027“.

## 0.8.7 – 28. 11. 2026

- Voľba menín „Iné meno“ premenovaná na **„Vyhľadať meno“**: rodič vyhľadá meno
  v slovenskom kalendári (napr. Juraj pre Jurka), aplikácia našepkáva a ukáže dátum.

## 0.8.6 – 28. 11. 2026

- **Meniny podľa iného mena:** v úprave profilu je pri meninách voľba „Iné meno“.
  Člen sa môže v aplikácii volať napr. „Jurko“ a meniny sa vyhľadajú podľa „Juraj“.
  Pri písaní aplikácia našepkáva mená zo slovenského kalendára a hneď ukáže dátum.
- Voľby menín: Podľa mena / Iné meno / Dátum / Žiadne.

## 0.8.5 – 28. 11. 2026

- **Upozornenie na chýbajúce meniny:** ak sa meno člena nenájde v slovenskom
  kalendári (napr. domácke meno), rodič vidí v karte poznámku, že meniny treba
  doplniť ceruzkou. Pri voľbe „Bez menín“ sa poznámka nezobrazuje.

## 0.8.4 – 28. 11. 2026

- **Jednotné tlačidlo +:** aj v záložke Rodina sa členovia pridávajú tlačidlom +
  vpravo dole, rovnako ako úlohy a udalosti. Po ťuknutí sa vyberie **Dieťa**
  (vytvorenie profilu) alebo **Rodič** (pozvánka s kódom rodiny). Tlačidlo vidia
  iba rodičia.

## 0.8.3 – 28. 11. 2026

- **Záložka Rodina:** dve rovnocenné tlačidlá **Pridať dieťa** a **Pridať rodiča**.
  Pridanie rodiča otvorí okno s kódom rodiny, tlačidlom na poslanie pozvánky
  a na skopírovanie kódu. Samostatná karta s kódom je odstránená.

## 0.8.2 – 28. 11. 2026

- **Fotka v úprave profilu:** pridanie, zmena (s výrezom) aj odstránenie fotky sa
  robí v okne pod ceruzkou. Karta člena v záložke Rodina zobrazuje len fotku a údaje.

## 0.8.1 – 28. 11. 2026

- **Filter členov:** zobrazovaní členovia majú zelený rámik, skrytí sú vyblednutí.
  Pri „Všetci“ sú tak zvýraznení všetci.
- **Formulár úlohy a udalosti:** zvolený typ udalosti a zvolení členovia sú
  vyplnení farbou a majú fajku, nezvolené sú biele.

## 0.8.0 – 28. 11. 2026

Prehľadnejší kalendár podľa schválených návrhov:

- **Ovládanie v jednom riadku:** šípky, obdobie a prepínač Deň / Týždeň / Mesiac.
  Ťuknutím na obdobie sa vrátite na dnešok.
- **Pásik dní:** dnešok zvýraznený zelenou s nápisom „Dnes“, minulé dni sivé.
- **Denný prehľad rozdelený na sekcie** Celý deň (narodeniny, meniny, celodenné
  a viacdňové udalosti) / Program / Úlohy, s kompaktnými riadkami a farebným
  pásikom podľa typu udalosti.
- **Čiara „teraz“** v dnešnom programe, minulé udalosti sú zošedené.
- **Týždenný prehľad:** minulé dni sivé, dnešok orámovaný, prázdne dni v úzkom
  riadku, počet úloh ako odznak.
- **Nový mesačný prehľad:** mriežka mesiaca s bodkami udalostí, ružovou bodkou
  pre narodeniny a meniny a pásikom pre viacdňové udalosti; pod ňou program
  vybraného dňa.

## 0.7.2 – 28. 11. 2026

- **Čistejšie karty v záložke Rodina:** prepínač „Môže zadávať nové úlohy“ a tlačidlo
  „Vytvoriť prístup (meno + PIN)“ sú presunuté do úpravy profilu dieťaťa (ceruzka).
  Prepínač sa uloží spolu s ostatnými zmenami profilu.

## 0.7.1 – 28. 11. 2026

- **Záložka Rodina:** úprava profilu člena sa otvára ceruzkou vpravo hore v jeho
  karte namiesto textového odkazu.

## 0.7.0 – 28. 11. 2026

- **Prihlásenie bez hesla:** nová predvolená voľba „Bez hesla“. Po zadaní e-mailu
  príde správa s odkazom, kliknutím naň sa rodič prihlási. Funguje aj ako registrácia
  a prihlási do toho istého účtu ako heslo. Ak sa odkaz otvorí na inom zariadení,
  aplikácia si ešte overí e-mail.
- Prihlásenie heslom ostáva pod voľbou „S heslom“, registrácia heslom pod „Nový účet“.
- Zrozumiteľnejšie chybové hlášky pre neplatný alebo starý odkaz.

## 0.6.0 – 28. 11. 2026

- **Narodeniny a meniny v profile:** rodič v záložke Rodina zvolí „Upraviť profil“
  a zadá dátum narodenia; dá sa zmeniť aj meno člena. Pri pridaní dieťaťa sa dá
  dátum narodenia zadať rovno.
- **Meniny podľa slovenského kalendára** sa dopĺňajú automaticky podľa mena, aj pre
  už existujúcich členov. Dajú sa zmeniť na iný dátum (napr. pri domácke alebo inom
  mene) alebo vypnúť.
- **Oslavy v kalendári:** narodeniny (s vekom) a meniny sa zobrazujú v dennom aj
  týždennom prehľade a rešpektujú filter členov. Narodeniny 29. 2. sa v neprestupnom
  roku zobrazia 28. 2.
- Menný kalendár: balík sk-meniny (MIT), overený voči calendar.center.

## 0.5.1 – 28. 11. 2026

- **Týždenný prehľad:** farebné bodky pri udalostiach nahradili malé kolieska členov
  rodiny (fotka alebo iniciála), rovnaké ako vo filtri hore. Pri udalosti pre viacerých
  členov sú vidieť všetci.

## 0.5.0 – 28. 11. 2026

- **Úprava úloh:** rodič po ťuknutí na úlohu zvolí „Upraviť úlohu“ a môže zmeniť
  názov, osoby, termín aj opakovanie.
- **Úprava udalostí:** po ťuknutí na udalosť „Upraviť udalosť“, pri opakovaných
  „Upraviť celú sériu“. Dá sa zmeniť názov, typ, osoby, dátum, čas, opakovanie,
  celý deň aj viacdňovosť. Jednotlivo presunuté alebo zrušené termíny ostávajú.

## 0.4.1 – 28. 11. 2026

- **Výrez fotky priamo v aplikácii:** po výbere fotky sa zobrazí kruhový výrez.
  Fotku posuniete prstom alebo myšou a priblížite posuvníkom, dvoma prstami
  alebo kolieskom myši. Uloží sa presne to, čo je v kruhu.

## 0.4.0 – 28. 11. 2026

- **Fotky členov rodiny:** rodič v záložke Rodina ťukne na koliesko člena a vyberie
  fotku z telefónu alebo počítača. Fotka sa orezá na štvorec, zmenší a uloží priamo
  k členovi rodiny (bez platenej služby na ukladanie súborov). Dá sa zmeniť aj odstrániť.
- **Filter hore len s kolieskami:** namiesto mien sa zobrazuje fotka, alebo prvé písmeno
  mena, ak fotka chýba. Meno sa ukáže pri podržaní kurzora a čítačke obrazovky.

## 0.3.2 – 28. 11. 2026

- **Upozornenie na novú verziu:** pri otvorení aplikácie a pri návrate do nej sa
  skontroluje, či vyšla novšia verzia. Ak áno, zobrazí sa lišta s tlačidlom
  „Aktualizovať“, ktoré načíta novú verziu bez čakania na uloženú kópiu.

## 0.3.1 – 28. 11. 2026

- **Kompaktnejšia horná časť:** menší nadpis, názov rodiny v rovnakom riadku.
- **Filter členov rodiny v jednom úzkom riadku** s menšími tlačidlami. Pri viacerých
  členoch sa dá posúvať do strany a pri posúvaní obrazovky ostáva hore.
- **Jednoduchšie filtrovanie:** predvolene „Všetci“; ťuknutím na meno sa zobrazí iba
  daný člen, ďalšími ťuknutiami sa pridávajú ostatní, „Všetci“ filter zruší.

## 0.3.0 – 28. 11. 2026

- **Viacdňové udalosti:** napríklad tábor, dovolenka alebo výlet. Udalosť má dátum
  začiatku a konca a v kalendári sa zobrazí v každom dni s označením „deň 2 z 5“.
- **Udalosti na celý deň:** bez konkrétneho času, pre jednodňové aj viacdňové udalosti.
- **Úprava termínu viacdňovej udalosti:** pri presune sa posunie začiatok aj koniec
  a dĺžka udalosti ostane zachovaná.
- **Číslo a dátum verzie** na prihlasovacej obrazovke.

## 0.2.0 – 28. 11. 2026

- **Kalendár:** zobrazenie dňa a týždňa, prepínanie týždňov, filter podľa členov rodiny.
- **Udalosti** (krúžky, lekári, iné) s opakovaním, presun alebo zrušenie jedného
  termínu, pozastavenie opakovania, zmazanie série.
- **Úlohy:** jednorazové aj opakované, pre viacerých členov, odškrtávanie, rozdelenie
  na Po termíne / Dnes / Nadchádzajúce / Splnené.
- Dieťa s povolením môže zadávať úlohy sebe.
- Prihlásenie e-mailom má prepínač „Mám účet / Nový účet“.

## 0.1.0 – 27. 11. 2026

- Prihlásenie cez Google, e-mailom a deti menom a PIN kódom.
- Založenie rodiny, pripojenie druhého rodiča kódom, pridávanie detí s prístupom aj bez neho.
- Povolenie zadávať úlohy pre konkrétne dieťa.
- Bezpečnostné pravidlá: každá rodina vidí iba svoje údaje.
