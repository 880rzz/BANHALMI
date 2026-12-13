# BANHALMI Photography – fejlesztési döntések

Ez a dokumentum a megőrzendő döntéseket írja le, nem commitnapló. A kiinduló forrásfa az audit idején: `80f7db488876f45ae00d9a6f7d7267ba0ec32630`. Futási konfiguráció, belső hozzáférések és ügyféladatok nem tartoznak ide.

## A három oldal szerepe

A Professional az ajánlatkérés és a fizetett fotográfiai szolgáltatások helye. Az ART az életmű hivatalos archívuma, a fotótörténeti blog önálló szerkesztői felület. Ugyanahhoz az alkotóhoz tartoznak, de külön látogatói célt szolgálnak. A közös Person-azonosító az ART-on van; az eltérő életrajzi oldalak nem hozhatnak létre új személyentitást. Az üzleti adatok forrása a Professional; a sajtómegjelenés nem azonossági link, egy esemény fotózása önmagában nem partnerség.

## Szolgáltatások, nyelvek, keresés

- Angol a gyökérben, magyar a `/hu/`, osztrák német a `/de-at/` alatt. Bécs az elsődleges, Budapest az aktív másodlagos piac. Mindhárom nyelv természetes, helyi megfogalmazást és azonos üzleti tényeket kap.
- A főoldal áttekintést ad, a szolgáltatási oldal a konkrét problémát oldja meg. Ne gyárts egymással versengő, közel azonos városoldalakat. A szolgáltatási szerkezetet, csomagokat, árszabályokat és kalkulátort együtt kell ellenőrizni.
- A canonical, hreflang, nyelvi jelölés, sitemap és strukturált adatok összetartoznak. Az átirányított régi domainek nem önálló céloldalak. A Vercel szerepe az átirányítás, a kiadás GitHub Pages-en fut.
- A géppel olvasható állományok ugyanazt állítják, amit a látható oldalak. A kanonikus forrást kell javítani, nem a generált kimenetet. A védett overlay megtartja a frissebb díj-, földrajzi és szerepkörszabályokat.

## Felület, kapcsolat és mérés

A vizuális hierarchia kevés elemmel, egységes leírásmérettel és mobilon elegendő térközzel dolgozik. Az űrlapok ugyanúgy jelzik a kötelező mezőket, az első hibás mezőre fókuszálnak, és a beküldési állapotot helyi nyelven mutatják. A kontaktadat ne ismétlődjön; a rejtett szám vizuális megoldása önmagában nem adatvédelmi biztosíték.

A kliens űrlap és a szerver külön felelősség: ellenőrzés és kézbesítés a szerveroldalon, sikerjelzés csak megerősített válasz után. A robotvédelem tényleges működését szolgáltatói teszttel és fizikai eszközzel kell igazolni. A kalkuláció, a PDF és a valós kapcsolatfelvétel nem azonos művelet. Statisztika csak megfelelő sütiválasztás mellett, személyes adatok nélkül indulhat; az oldalmegnyitás, kattintás, kézbesítés és egyedi lead külön mérés. Ismételt beküldés ne növelje mesterségesen az üzleti eredményt.

A fotók hitelességét a dokumentált felvételi és kézi utómunka-folyamat támogatja. Egyedi licencreferencia nem eredetiségtanúsítvány, és a fotók jogállását nem írja felül a keresési hozzáférés.

## Kiadás és ellenőrzés

Kanonikus változtatás → célzott teszt → PR és natív CI → ellenőrzött Pages-archívum → éles verziójelölő és tényleges EN/HU/DE oldalak. A merge ténye még nem élesítés. A normál és vészhelyzeti kiadás a publikálandó archívumon is futtatja a titokszűrést; a böngészőbe csak szükséges nyilvános azonosítók kerülhetnek. A kézi GitHub Release-melléklet külön közzétételi felület, nem a Pages-kapu része. Belső anyagot soha ne tölts publikus repóba vagy kiadásba. Az auditban ellenőrzött CI és az egyébként futó élő szolgáltatások működését külön kell dokumentálni.
