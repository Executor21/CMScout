# CM Scout 4.2.0 (Electron)

CM Scout 4.0 — εργαλείο scouting για το Championship Manager 01/02 (Electron/JavaScript), εμπνευσμένο από το CM Scout 2.00 του Michael Nygreen και το CM Agent 1.0 του Aidan Chan.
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
    npm run dist         # portable x64 στο dist/
    npm run dist32       # portable x32 στο dist/

## Δομή
- `src/core/format.js`  μετατρέπει τους πίνακες του cm0102-core (save ή βάση) στις εγγραφές του CM Scout – `columns.js`, `search.js`, `scout.js`, `pls.js`, `writers.js`
- `src/core/scoutWeights.js`, `columnDefs.js`, `plsTrailer.js` παράγονται από τον αρχικό Delphi κώδικα (`tools/`)
- `src/renderer/` UI, `main.js` / `preload.js` Electron

## Νέο στην 4.2.0
- **Εθνικές ομάδες.** Το CM Scout διαβάζει πια και τις εθνικές ομάδες: τις 213 senior και τις 213 Under 21 (οι γραμμές μετά τους συλλόγους, το nat_club.dat σε βάση), και από save και από φάκελο βάσης. Στο **Team Search** υπάρχει επιλογή «National teams»: δείχνει τους παίκτες που έχουν κληθεί στην ομάδα (σε save· στη βάση ο κατάλογος κλήσεων είναι σχεδόν άδειος) ή, με το τικ «All players eligible by nationality», όλους τους παίκτες με αυτή την υπηκοότητα (για U21: ηλικία ≤ 21). Στη γραμμή κατάστασης βγαίνουν η φήμη και ο ομοσπονδιακός προπονητής.
- Διόρθωση: το πεδίο national_club του προσωπικού δείχνει γραμμή του πίνακα club (εθνική ομάδα) και όχι έθνος· ως τώρα διαβαζόταν λάθος (σχεδόν πάντα κενό). Τώρα `NationalTeam` = η ομάδα, `NationalJob` = το έθνος της.
- **In-match attributes.** Οι τιμές 1-20 που δείχνει το παιχνίδι είναι «διακοσμητικές»: η μηχανή αγώνα δουλεύει από τα αποθηκευμένα bytes με άλλους τύπους. Νέα καρτέλα **In-Match** στον παίκτη (εμφανιζόμενη τιμή → τιμή αγώνα) και 28 νέες στήλες «In-match …» (Options → στήλες· ταξινομούνται). Το μοντέλο είναι του agevak (TrueCMScout, CM0102Core/Model/PlayerAttribute.cs), γραμμένο ξανά εδώ: για τις 18 ιδιότητες που εξαρτώνται από το ability, v = (2·raw + trunc(CA/2)+80)/10 και ειδικός κανόνας ανά ιδιότητα (bonus πάνω από όριο όταν το a > 150, Off The Ball ×0.75 άνω των 36 / ×0.85 για DM 20, Creativity κομμένη για χαμηλό CA)· οι υπόλοιπες ξεκινούν από την εμφανιζόμενη τιμή (Stamina 0.65x+7.25 κ.λπ.). Σε βάση υπάρχουν μόνο οι τιμές που δεν εξαρτώνται από το ability· οι υπόλοιπες δείχνουν «-» γιατί η βάση κρατά 1-20 (τα bytes τα φτιάχνει το παιχνίδι στο νέο παιχνίδι).
- Δεν είναι επαληθευμένο στο παιχνίδι: ο τύπος είναι του agevak (benchmarks), όχι δική μας μέτρηση.
- Νέο test: `test/inmatch.test.js` (τύποι με χέρι + save + βάση).

## Νέο στην 4.1.0
- **Ο κοινός πυρήνας cm0102-core 0.2.0.** Το CM Scout δεν έχει πια δικό του αναγνώστη: το save (κεφαλίδα, συμπίεση, εγγραφές, συμβόλαια, ημερομηνία, κανόνας 1-20) το διαβάζει ο ίδιος πυρήνας με το CM Save Editor, με τα ονόματα πεδίων του schema.json του Bosman 0.8.10. Ελέγχθηκε στα 4 saves σου (Bosman και original, συμπιεσμένα και μη): κάθε πεδίο κάθε εγγραφής ίδιο με την 4.0.6.
- **File → Open Database Folder... (Ctrl+D).** Ανοίγει και βάση (φάκελο με index.dat: το Data του παιχνιδιού, μια βάση του Bosman, Update Team, Saturn, παλιές βάσεις). Όλες οι 69 βάσεις των zip σου ανοίγουν. Οι ηλικίες και οι ημερομηνίες είναι αυτές ενός νέου παιχνιδιού στη σεζόν της βάσης (μια βάση 2026/27 κρατά ημερομηνίες του 2001 και το παιχνίδι τις μετακινεί 25 χρόνια· το ίδιο κάνει και το CM Scout). Μετά το άνοιγμα ένα μήνυμα λέει τι βάση είναι (π.χ. «October 2026» του Bosman) και αν την παίζει το Championship Manager 01/02 και το Bosman Edition, με τους λόγους.
- Σε βάση δεν υπάρχουν συμβόλαια (οι στήλες τους μένουν κενές) και οι ιδιότητες είναι όπως τις κρατά η βάση (1-20· 0 = τις αφήνει στο παιχνίδι). Λίστα .pls γράφεται μόνο από save· από βάση γράφεις .csv ή .txt.
- `lib/cm0102-core` = ο πυρήνας (compiled), `dbfolder.js` = άνοιγμα βάσης στο main process. Νέα tests: `test/database.test.js` (με `CMSCOUT_TEST_DBS=<φάκελος>` ανοίγει όλες τις βάσεις), `test/smoke-db.js` (παράθυρο).

## Νέο στην 4.0.6
- Τα μηνύματα (λάθος στο άνοιγμα ή στο γράψιμο αρχείου, προειδοποίηση για το schema του Bosman, άγνωστος τύπος αρχείου) βγαίνουν πλέον στο δικό του παράθυρο του προγράμματος, με την ίδια εμφάνιση με τα υπόλοιπα, και όχι σε παράθυρο μηνύματος των Windows. Μόνο το Open/Save αρχείου μένει το παράθυρο των Windows.

## Νέο στην 4.0.5
- Διαβάζει και saves με version 2 στην κεφαλίδα (συμπιεσμένα, παλιότερες εκδόσεις του παιχνιδιού)· μέχρι τώρα συμπιεσμένο θεωρούνταν μόνο το 4. Άγνωστη version → μήνυμα λάθους αντί για σκουπίδια.
- Save του Bosman Edition με άλλο schema_version από το 1 (bosman_schema.dat): ανοίγει κανονικά με προειδοποίηση ότι κάποιες τιμές μπορεί να είναι λάθος. Το Bosman αλλάζει αυτόν τον αριθμό μόνο όταν αλλάζει η θέση ή το μέγεθος πεδίων.
- Ελέγχθηκε στα 4 saves του Tasos (Bosman και original, συμπιεσμένα και μη): ίδιες τιμές με το cm0102-core σε όλους τους παίκτες, τα ονόματα και τα συμβόλαια.

## Νέο στην 4.0.4
- Τα ονόματα διαβάζονται ως Windows-1252, όπως τα αρχεία του παιχνιδιού: Š, š, Ž, ž, ’, – κ.λπ. φαίνονται σωστά (μέχρι την 4.0.3 έβγαιναν ως αόρατοι χαρακτήρες). Τα CSV/TXT γράφονται επίσης σε Windows-1252.

## Νέο στην 4.0.3
- **Νέος ρόλος Midfielder** στο Role Rating, για κεντρικούς μέσους (θέση Midfielder 15+ και Central 15+). Ως τώρα ο κεντρικός μέσος βαθμολογούνταν μόνο ως Def. Midfielder (κρίσιμα Marking/Positioning/Tackling), κάτι που αδικούσε τους δημιουργικούς μέσους. Οι υπόλοιποι ρόλοι δεν αλλάζουν.
  - Κρίσιμες (\*): Passing, Teamwork, Work Rate
  - 5: Anticipation, Consistency, Decisions, Stamina, Technique, Vision
  - 4: Pressure, Acceleration, Agility, Balance, Long Shots, Movement, Positioning, Tackling
  - 3: Ambition, Determination, Bravery, Crossing, Dribbling, Finishing, Flair, Heading, Important Matches, Jumping, Marking, Pace, Strength, Left/Right Foot
  - Αλλάζουν από *Options → Role Rating Settings → Midfielder*. Παλιές ρυθμίσεις χωρίς Midfielder παίρνουν τα προεπιλεγμένα βάρη.
- Ο ρόλος εμφανίζεται στη στήλη Best Role Rating, στην καρτέλα Report του παίκτη και στην αναζήτηση (*Player Search → Role Ratings → Midfielder*).

## Νέο στην 4.0.2
- **Διόρθωση στις ιδιότητες τερματοφυλάκων και στα Reflexes/Handling των παικτών.** Ορισμένες ιδιότητες το παιχνίδι τις υπολογίζει με το 1/10 του Current Ability αντί για όλο το CA. Το CM Scout (από την 2.00 ως την 4.0.1) χρησιμοποιούσε CA/12, άλλαζε κανόνα σε Goalkeeper ≥ 15 και έβαζε στον κανόνα και τα One On Ones / Throw Ins. Ο σωστός κανόνας (cm0102.exe, Bosman `schema.json`):
  - Crossing, Dribbling, Finishing, Marking, Movement, Vision: CA/10 μόνο όταν το Goalkeeper είναι 20.
  - Handling, Reflexes: CA/10 όταν το Goalkeeper είναι κάτω από 15 (δηλαδή σε κάθε παίκτη γηπέδου).
  - Όλες οι υπόλοιπες, μαζί με One On Ones και Throw Ins: πάντα όλο το CA.
- Περίπου 2% των τιμών αλλάζουν κατά 1, κυρίως τα Reflexes των παικτών γηπέδου. Επιβεβαιωμένο στην οθόνη του παιχνιδιού: AEK 2001-07-25.sav, Reflexes Wright/Ivic/Kapsis 3/5/1 (η 4.0.1 έδειχνε 4/6/2)· aa.sav, Ruiz/Kassapis/Nalitzis 2/1/2 και οι ιδιότητες των Barthez/Kahn/Dudek.
- Η μετατροπή γίνεται πλέον κατευθείαν με τον τύπο του παιχνιδιού και δίνει ίδιες τιμές με τη βιβλιοθήκη cm0102-core σε όλους τους παίκτες τεσσάρων saves (πάνω από 1 εκατομμύριο τιμές).
- Νέο `test/attributes.test.js` με τους παραπάνω παίκτες. Με `CMSCOUT_TEST_SAVES=<φάκελος με τα .sav>` ελέγχει και τα ίδια τα saves.

## Νέο στην 4.0.1
- **Διόρθωση στις ιδιότητες 1-20.** Οι 18 ιδιότητες που το save κρατά σε σχέση με το Current Ability (Passing, Tackling, Finishing, Handling κ.ά.) μετατρέπονται πλέον με το CA του ίδιου του παίκτη. Το CM Scout 2.00 και η 4.0.0 έπαιρναν ένα bit από άλλον παίκτη της λίστας, κι έτσι περίπου 3% των τιμών έβγαιναν κατά 1 διαφορετικές από ττο παιχνίδι. Η μετατροπή ταιριάζει τώρα με τον τύπο του cm0102.exe σε όλες τις 41.200 περιπτώσεις (test στο `test/rolerating.test.js`). Αλλάζουν λίγο και τα Scout και Role Ratings.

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


## Role ratings

A **Best Role Rating** column, a **Report** tab in the player window (position ratings and the eight role ratings), **Options > Role Rating Settings** (attribute weights 0-5, `*` = critical attribute, critical limit), search by Best Role Rating and by each role's rating (**Role Ratings** tab of the player search), and column re-ordering by dragging the headers.
