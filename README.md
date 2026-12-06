# CM Scout 3.2 (Electron)

Ανακατασκευή του CM Scout 2.00 (Michael Nygreen, Delphi) σε Electron/JavaScript.
Διαβάζει saved games του Championship Manager 01/02 και γράφει λίστες `.pls` που **το CM 01/02 διαβάζει κατευθείαν** – δεν χρειάζεται πια το CMScout PLSFixer32.

## Τι έκανε ο PLSFixer (αποκωδικοποιημένο από το .exe)
Επαλήθευση: υπογραφή `9E 4A 02 00`, μέγεθος = 557 + 45·N. Μετά:
1. byte 4–5: `01 04` → `01 01`
2. μηδενίζονται τα bytes 6..362 (όνομα λίστας "CM Scout Search", όνομα δημιουργού, `7E 68 00 00`)
3. σε κάθε εγγραφή παίκτη (45 bytes) στο offset +24: `CD 00 D1 07` (ημέρα 205, έτος 2001) και μηδενισμός των επόμενων 16 bytes
4. τελευταίο block 186 bytes: αντικαθίσταται με το "interested" block (ή με `--keep-flag` μένει ως έχει) και το byte 170 του block γίνεται 0

Υλοποίηση: `src/core/pls.js` (`applyFix`, και `writeList` που το εφαρμόζει αυτόματα).

## Εκτέλεση / build
    npm install
    npm start            # τρέχει την εφαρμογή
    npm test             # unit tests
    npm run dist         # portable + installer στο dist/ (σε Windows)

## Δομή
- `src/core/format.js`  loader .sav (RLE, blocks, εγγραφές) – `columns.js`, `search.js`, `scout.js`, `pls.js`, `writers.js`
- `src/core/scoutWeights.js`, `columnDefs.js`, `plsTrailer.js` παράγονται από τον αρχικό Delphi κώδικα (`tools/`)
- `src/renderer/` UI, `main.js` / `preload.js` Electron

## Νέο στην 3.2
- **Shortlist**: στο παράθυρο του παίκτη υπάρχει πάνω δεξιά το κουμπί *Add To Shortlist* (γίνεται *Remove From Shortlist* αν ο παίκτης είναι ήδη μέσα).
- Το μενού *Search → Shortlist* (Ctrl+L) και το **αστέρι** στη γραμμή εργαλείων ανοίγουν νέα καρτέλα με τους παίκτες της shortlist. Η καρτέλα κλείνει με το ✕. Στην καρτέλα το πλήκτρο *Delete* αφαιρεί τον επιλεγμένο παίκτη.
- Το *Save* (Ctrl+S) αποθηκεύει ό,τι δείχνει η ενεργή καρτέλα· από την καρτέλα Shortlist γράφει στο `.pls` (ή .csv/.txt) **μόνο** τους παίκτες της shortlist (προεπιλεγμένο όνομα `shortlist.pls`).
- Η shortlist **δεν** αποθηκεύεται: αδειάζει κάθε φορά που κλείνει η εφαρμογή (για να τη κρατήσετε, αποθηκεύστε την σε `.pls`).
- Στα κυάλια της γραμμής εργαλείων προστέθηκε μικρό **P** (Player Search) και **T** (Team Search).
- Οι αναζητήσεις (Player/Team) ανοίγουν πάντα στην καρτέλα *Results*.

## Διαφορές από το πρωτότυπο
- Στα φίλτρα Age / Value / Wage / Release Fee, μέγιστο 0 = χωρίς όριο (πριν έβγαζε 0 αποτελέσματα αν έβαζες μόνο ελάχιστο).
- Το Team Search έχει τις ομάδες σε αλφαβητική σειρά.
- Η αποθήκευση ρυθμίσεων γίνεται σε JSON (όχι registry).
