# JSYTM (Just Say You Text Me) – prototyp aplikace

Tato složka obsahuje funkční webový prototyp chatovací aplikace **JSYTM** vytvořený v Reactu (Vite). Aplikace je navržená podle zadání/požadavků ve složce projektu (README, zadání, požadavky, scénář).

## Spuštění

```bash
npm install
npm run dev
```

Poté otevřete adresu z terminálu (typicky `http://localhost:5173`).

Build:

```bash
npm run build
npm run preview
```

## Demo účty

- `anna@jsytm.cz` / `heslo123` (uživatel)
- `jan@jsytm.cz` / `heslo123` (uživatel)
- `tereza@jsytm.cz` / `heslo123` (uživatel)
- `admin@jsytm.cz` / `admin123` (administrátor)

Lze také vytvořit nový účet (registrace e-mailem).

## Nové funkce (doplňky)

- **Tmavý režim** – přepínač v nastavení i na přihlašovací obrazovce / v sidebaru.
- **English toggle** – přepnutí jazyka rozhraní CZ/EN v nastavení i na přihlašovací obrazovce.
- **Admin účet + admin funkcionalita** – účet `admin@jsytm.cz / admin123`, admin panel (správa nahlášení: otevřít/vyřešit, přehled uživatelů, smazání uživatele).

## Pokrytí požadavků

### Funkční požadavky
- **F001** Registrace nového účtu e-mailem.
- **F002** Přihlášení pomocí přihlašovacích údajů.
- **F003** Historie předchozích chatů (uloženo lokálně).
- **F004** Vyhledávání registrovaných uživatelů (Nový chat).
- **F005** Zahájení nového chatu s uživatelem.
- **F006** Odesílání textových zpráv.
- **F007** Příjem zpráv (aktuální relace + synchronizace mezi otevřenými kartami).
- **F008** Odhlášení.
- **F009** Datum/čas odeslání každé zprávy.
- **F010** Indikace doručení zprávy.
- **F011** Indikace přečtení zprávy.
- **F012** Notifikace na novou zprávu.
- **F013** Osobní profil.
- **F014** Úprava zobrazovaného jména.
- **F015** Nahrání profilové fotografie.
- **F016** Zobrazení profilu ostatních uživatelů (klik/kontextové menu na uživateli).
- **F017** Odesílání video souborů.
- **F018** Odesílání obrázků.
- **F019** Odesílání hlasových zpráv (demo hlasový vzkaz + podpora audio souboru).
- **F020** Mazání odeslaných zpráv.
- **F021** Úprava odeslaných zpráv.
- **F022** Vytváření skupinových chatů.
- **F023** Přidávání účastníků do existujících skupin.
- **F024** Odebrání člena ze skupiny tvůrcem/adminem skupiny.
- **F025** Informace členům skupiny při přidání/odebrání/odchodu člena (systémová zpráva).
- **F026** Vyhledávání konkrétních chatů.
- **F027** Ztlumení notifikací konkrétního chatu.
- **F028** Blokování uživatelů.
- **F029** Nastavení vlastního statusu.
- **F030** Vypnutí všech notifikací.

### Nefunkční požadavky
- **N001** Rychlé doručení (lokální prototyp, doručení simulováno okamžitě/do 1 s).
- **N002** Zprávy ukládány pouze lokálně (`localStorage` v prohlížeči).
- **N003** End-to-end šifrování zpráv (AES-GCM klíč per chat, šifrování/dešifrování v klientovi; demo implementace).
- **N004** Rychlé načtení (malá Vite/React aplikace).
- **N005** Rozpoznatelná ikona (`public/icon.svg`).

## Scénář: Nahlášení uživatele

Podporovaný scénář:
1. Uživatel otevře chat/skupinu s daným uživatelem.
2. Klikne pravým tlačítkem na profilový obrázek nebo jméno uživatele.
3. Z kontextového menu zvolí „Nahlásit uživatele“.
4. Vybere důvod(y), případně vyplní „Jiné“.
5. Potvrdí tlačítkem „Hotovo“.
6. Zobrazí se poděkování; nahlášení je uloženo k následnému zpracování administrátorem.
7. Administrátor (`admin@jsytm.cz`) jej uvidí v Admin panelu a může jej označit jako vyřešené.

## Poznámky k prototypu

- Jde o funkční prototyp UI/logiky bez externího backendu.
- Videohovor/streamování je ukázáno jako demo rozhraní hovoru; u videohovoru lze spustit sdílení obrazovky (browser API).
- 2FA je volitelné a v prototypu je ověřeno demo kódem.
- Pro simulaci „příjmu“ zprávy od jiného uživatele lze otevřít aplikaci ve dvou kartách a přihlásit se různými účty.
- Admin panel obsahuje i základní správu uživatelů (smazání běžného účtu) pro demo administrace.
