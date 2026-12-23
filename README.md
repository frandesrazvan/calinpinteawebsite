# calinpintea.ro

Site-ul scriitorului Călin Pintea, construit ca o carte deschisă pe tot ecranul. Coperta e de pânză vișinie, paginile se întorc în 3D, iar capitolele sunt semne de carte deasupra paginilor.

HTML, CSS și JavaScript simplu (module ES), fără build și fără dependențe.

## Rulare locală

Modulele ES nu se încarcă direct din fișier (`file://`), deci site-ul are nevoie de un server static:

```bash
python3 -m http.server 8765
```

Apoi deschide <http://localhost:8765>.

## Structură

| Fișier | Rol |
|---|---|
| `index.html` | Pagina unică a site-ului. |
| `assets/css/book.css` | Toate stilurile: hârtia, coperta, cotorul, semnele de carte, cuprinsul, vizualizatorul de fotografii. |
| `assets/js/book.js` | Punctul de intrare. Așază cartea pe ecran, întoarce paginile (butoane, săgeți, tragere), semnele de carte, cuprinsul și adresa (`#ancora`). |
| `assets/js/chapters.js` | Lista capitolelor și conținutul fiecăruia, transformat în blocuri HTML. |
| `assets/js/paginate.js` | Împarte blocurile pe pagini de mărimea ecranului și taie paragrafele lungi între cuvinte. |
| `assets/js/lightbox.js` | Fotografia mărită (un `<dialog>` cu săgeți). |
| `assets/js/content.js` | Textele: profilul de pe Acasă, interviurile, evenimentele cu fotografiile lor, cărțile. |
| `assets/js/dom.js` | Funcții mici pentru construirea elementelor HTML. |
| `imagini/` | Fotografiile de la evenimente (WebP, maxim 1200 px). |
| `media/` | Portretul, citatul de pe prima pagină, copertele cărților, imaginile din „O șoaptă”. |

## Cum se folosește

Cartea începe cu portretul și citatul. Urmează capitolele: Acasă, Interviuri, Lansări de carte, Simpozioane - Conferințe, O șoaptă, Cărți, Contact.

- Fiecare loc din carte are o adresă, de exemplu `#interviu/3-la-un-taifas-livresc` sau `#lansari/4`.
- Paginile se întorc cu săgețile de sub carte, cu tastele ← → (și Home, End), cu un clic pe colțul paginii sau trăgând de pagină.
- La redimensionarea ferestrei textul se reîmparte pe pagini.
- Sub 900 px lățime se vede o singură pagină, iar semnele de carte sunt înlocuite de meniul „Cuprins”.

Pentru a adăuga un interviu, un eveniment sau o carte, editează `assets/js/content.js`.

## De rezolvat

- Formularul de contact nu trimite încă nimic. Doar validează câmpurile și afișează confirmarea (`onSubmit` din `assets/js/book.js`). Trebuie legat la un server, de exemplu `send.php` de pe site-ul actual.
- 10 din 16 interviuri nu au text, pentru că pe site-ul actual fișierele lor sunt goale. În carte apare „Textul acestui interviu va fi adăugat în curând”.
- 57 din 125 de fotografii de pe site-ul actual sunt stricate și lipsesc din carte. Lista e în `PROBLEME-IMAGINI.txt`. Trebuie cerute originalele.
- Încă de primit de la autor: email, telefon, linkuri sociale, linkul de cumpărare pentru „Trepte spre cer” (Editura Adenium), coperta pentru „Terapia prin cultură”, descrieri pentru „Flori de dor” și „Terapia prin cultură”, textele celor 10 interviuri lipsă.
