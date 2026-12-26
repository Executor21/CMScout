# Changelog — CM Scout

## 4.9
- **Compare Players.** Tick 2 to 5 players in the list (the box in front of the name, Ctrl+click or Space) and press **Compare**: they stand side by side, with the best value of every line in green. A line under the toolbar says what to do and who is ticked.
  - Lines: general, ability, attributes, hidden attributes, role ratings, scout ratings, and with a saved game also contract and in-match values.
  - The ticks stay when you search again, so players of different searches and of the shortlist can be compared. Details opens the player's window, Remove takes him out.
  - For Dirtiness and Injury Proneness the lowest value is the best. In a database, a line with a random number (0, or a potential of -1 or -2) has no best value.
  - Also in the menu: Search > Compare Ticked Players (Ctrl+K).
- **Greek.** Options > Language: English (default) or Ελληνικά, for the menu, the windows, the columns and the messages. It changes at once and is remembered. Names of players, clubs and nations stay as the game has them, and saved lists (.csv, .txt) stay in English.
- About links to the new address of the project, github.com/Executor21/CM-Scout.
- Built on cm0102-core 2.7.

## 4.8
- **Player Search, Show Negative PA:** two boxes, -2 and -1, choose the players with a random potential ability; tick one or both. They are there only when a database is open: in a saved game the game has already given every player his number. The Potential Ability boxes go from 0 to 200 again.
  - Ticked with the range at 0 - 200: only these players. Ticked with another range (e.g. 150 - 200): the players of the range and these. Nothing ticked: a changed range leaves them out.
  - What the game does with them (read in cm0102.exe 3.9.68): -2 becomes mostly 120 to 200, -1 mostly 80 to 160, and never less than the current ability.
- **Clear** (was Reset) in Player Search removes all the filters at once, for good: they do not come back after Cancel.
- Built on cm0102-core 1.5.

## 4.7
- **Fix:** Player Search found no player with a random potential ability (-1 or -2) when a database was open. The Potential Ability boxes now go from -2 to 200.
- **Fix:** dates in January and February of leap years were shown one day early.
- **Fix:** the search is kept when you open another file, but the nations and the division are found again by name (before, their numbers could point to others). Cancel in the search window forgets what was typed.
- **Fix:** a .csv list with a `;` or a quote in a name opens correctly.
- About shows the real version (it still said 4.5). Built on cm0102-core 1.4.

## 4.6
- No change for users: built on cm0102-core 1.3 (shared library; the code this app uses from it is unchanged). Checked: every cell of every column and every saved byte are the same as in 4.5.

## 4.5
- **Shared library.** The scouting code that CM Scout and CM3 Series Suite carried twice (columns, weights, role ratings, search, .pls files, in-match values, Delphi-style functions, writers) now lives once in cm0102-core 1.1 (`lib/cm0102-core/dist/src/scout`). No change for you: the same columns, ratings and files as 4.4 (checked on a save and on a database, every cell of every column identical). Rounded version number (4.5).

## 4.4
- **Fix:** a player with a random potential ability (-1 or -2 in a database) was shown as 65535 or 65534. It is now shown as -1 or -2. Rounded version number (4.4).

## 4.3
- **Windows 7 / 8 / 8.1 builds** (Electron 22, the last version that runs there): `... Win7 x64.exe` and `... Win7 x32.exe` next to the normal ones. Same program and version; build them with `npm run dist:win7`.
- **Dark theme.** Options > Dark Theme / Light Theme; the default stays light. Saved in the settings, also used by every window and dialog.
- **One look for all the tools.** The same About window everywhere (name, version, short description, free and open source note with a link to the repository, and `© 2026 Executor21` last). Every label, button and heading starts each word with a capital letter, menus included.
- Menu texts use `…` and capital letters. Rounded version number (4.3).

## 4.2.1
- **Λίστα .pls από βάση.** Με ανοιχτή βάση, το Save → .pls ζητά ένα save νέου παιχνιδιού φτιαγμένο από αυτή τη βάση και γράφει τη λίστα γι' αυτό. Ένα save δεν κρατά τα νούμερα της βάσης (φορτώνει μόνο τα πρωταθλήματα που διάλεξες, με νέα σειρά και μετατοπισμένους πίνακες ονομάτων: ο ίδιος παίκτης είναι π.χ. staff 226 στη βάση και 0 στο save), οπότε οι παίκτες βρίσκονται στο save με όνομα, εθνικότητα και ημερομηνία γέννησης (η βάση έχει πραγματική ημερομηνία μόνο για τους πραγματικούς παίκτες· για τους γεννημένους από το παιχνίδι συγκρίνεται η ηλικία ±1). Όσοι δεν φορτώθηκαν σε εκείνο το παιχνίδι μένουν εκτός λίστας (το ξέρεις και το δέχτηκες). Μετά γράφει «X από Y παίκτες».
- Έλεγχος στη βάση Original 3.9.68 και στο Original.sav: 2.996 παίκτες βρέθηκαν, 0 διφορούμενοι, 2.990 από 2.996 στον ίδιο σύλλογο. Test στο `test/inmatch.test.js`. Δεν δοκιμάστηκε σε Windows ούτε μέσα στο παιχνίδι.
- `src/core/dbmatch.js`.

## 4.2.0
- **Εθνικές ομάδες.** Το CM Scout διαβάζει πια και τις εθνικές ομάδες: τις 213 senior και τις 213 Under 21 (οι γραμμές μετά τους συλλόγους, το nat_club.dat σε βάση), και από save και από φάκελο βάσης. Στο **Team Search** υπάρχει επιλογή «National teams»: δείχνει τους παίκτες που έχουν κληθεί στην ομάδα (σε save· στη βάση ο κατάλογος κλήσεων είναι σχεδόν άδειος) ή, με το τικ «All players eligible by nationality», όλους τους παίκτες με αυτή την υπηκοότητα (για U21: ηλικία ≤ 21). Στη γραμμή κατάστασης βγαίνουν η φήμη και ο ομοσπονδιακός προπονητής.
- Διόρθωση: το πεδίο national_club του προσωπικού δείχνει γραμμή του πίνακα club (εθνική ομάδα) και όχι έθνος· ως τώρα διαβαζόταν λάθος (σχεδόν πάντα κενό). Τώρα `NationalTeam` = η ομάδα, `NationalJob` = το έθνος της.
- **In-match attributes.** Οι τιμές 1-20 που δείχνει το παιχνίδι είναι «διακοσμητικές»: η μηχανή αγώνα δουλεύει από τα αποθηκευμένα bytes με άλλους τύπους. Νέα καρτέλα **In-Match** στον παίκτη (εμφανιζόμενη τιμή → τιμή αγώνα) και 28 νέες στήλες «In-match …» (Options → στήλες· ταξινομούνται). Το μοντέλο είναι του agevak (TrueCMScout, CM0102Core/Model/PlayerAttribute.cs), γραμμένο ξανά εδώ: για τις 18 ιδιότητες που εξαρτώνται από το ability, v = (2·raw + trunc(CA/2)+80)/10 και ειδικός κανόνας ανά ιδιότητα (bonus πάνω από όριο όταν το a > 150, Off The Ball ×0.75 άνω των 36 / ×0.85 για DM 20, Creativity κομμένη για χαμηλό CA)· οι υπόλοιπες ξεκινούν από την εμφανιζόμενη τιμή (Stamina 0.65x+7.25 κ.λπ.). Σε βάση υπάρχουν μόνο οι τιμές που δεν εξαρτώνται από το ability· οι υπόλοιπες δείχνουν «-» γιατί η βάση κρατά 1-20 (τα bytes τα φτιάχνει το παιχνίδι στο νέο παιχνίδι).
- Δεν είναι επαληθευμένο στο παιχνίδι: ο τύπος είναι του agevak (benchmarks), όχι δική μας μέτρηση.
- Νέο test: `test/inmatch.test.js` (τύποι με χέρι + save + βάση).

## 4.1.0
- **Ο κοινός πυρήνας cm0102-core 0.2.0.** Το CM Scout δεν έχει πια δικό του αναγνώστη: το save (κεφαλίδα, συμπίεση, εγγραφές, συμβόλαια, ημερομηνία, κανόνας 1-20) το διαβάζει ο ίδιος πυρήνας με το CM Save Editor, με τα ονόματα πεδίων του schema.json του Bosman 0.8.10. Ελέγχθηκε στα 4 saves σου (Bosman και original, συμπιεσμένα και μη): κάθε πεδίο κάθε εγγραφής ίδιο με την 4.0.6.
- **File → Open Database Folder... (Ctrl+D).** Ανοίγει και βάση (φάκελο με index.dat: το Data του παιχνιδιού, μια βάση του Bosman, Update Team, Saturn, παλιές βάσεις). Όλες οι 69 βάσεις των zip σου ανοίγουν. Οι ηλικίες και οι ημερομηνίες είναι αυτές ενός νέου παιχνιδιού στη σεζόν της βάσης (μια βάση 2026/27 κρατά ημερομηνίες του 2001 και το παιχνίδι τις μετακινεί 25 χρόνια· το ίδιο κάνει και το CM Scout). Μετά το άνοιγμα ένα μήνυμα λέει τι βάση είναι (π.χ. «October 2026» του Bosman) και αν την παίζει το Championship Manager 01/02 και το Bosman Edition, με τους λόγους.
- Σε βάση δεν υπάρχουν συμβόλαια (οι στήλες τους μένουν κενές) και οι ιδιότητες είναι όπως τις κρατά η βάση (1-20· 0 = τις αφήνει στο παιχνίδι). Λίστα .pls γράφεται μόνο από save· από βάση γράφεις .csv ή .txt.
- `lib/cm0102-core` = ο πυρήνας (compiled), `dbfolder.js` = άνοιγμα βάσης στο main process. Νέα tests: `test/database.test.js` (με `CMSCOUT_TEST_DBS=<φάκελος>` ανοίγει όλες τις βάσεις), `test/smoke-db.js` (παράθυρο).

## 4.0.6
- Τα μηνύματα (λάθος στο άνοιγμα ή στο γράψιμο αρχείου, προειδοποίηση για το schema του Bosman, άγνωστος τύπος αρχείου) βγαίνουν πλέον στο δικό του παράθυρο του προγράμματος, με την ίδια εμφάνιση με τα υπόλοιπα, και όχι σε παράθυρο μηνύματος των Windows. Μόνο το Open/Save αρχείου μένει το παράθυρο των Windows.

## 4.0.5
- Διαβάζει και saves με version 2 στην κεφαλίδα (συμπιεσμένα, παλιότερες εκδόσεις του παιχνιδιού)· μέχρι τώρα συμπιεσμένο θεωρούνταν μόνο το 4. Άγνωστη version → μήνυμα λάθους αντί για σκουπίδια.
- Save του Bosman Edition με άλλο schema_version από το 1 (bosman_schema.dat): ανοίγει κανονικά με προειδοποίηση ότι κάποιες τιμές μπορεί να είναι λάθος. Το Bosman αλλάζει αυτόν τον αριθμό μόνο όταν αλλάζει η θέση ή το μέγεθος πεδίων.
- Ελέγχθηκε στα 4 saves του Tasos (Bosman και original, συμπιεσμένα και μη): ίδιες τιμές με το cm0102-core σε όλους τους παίκτες, τα ονόματα και τα συμβόλαια.

## 4.0.4
- Τα ονόματα διαβάζονται ως Windows-1252, όπως τα αρχεία του παιχνιδιού: Š, š, Ž, ž, ’, – κ.λπ. φαίνονται σωστά (μέχρι την 4.0.3 έβγαιναν ως αόρατοι χαρακτήρες). Τα CSV/TXT γράφονται επίσης σε Windows-1252.

## 4.0.3
- **Νέος ρόλος Midfielder** στο Role Rating, για κεντρικούς μέσους (θέση Midfielder 15+ και Central 15+). Ως τώρα ο κεντρικός μέσος βαθμολογούνταν μόνο ως Def. Midfielder (κρίσιμα Marking/Positioning/Tackling), κάτι που αδικούσε τους δημιουργικούς μέσους. Οι υπόλοιποι ρόλοι δεν αλλάζουν.
  - Κρίσιμες (\*): Passing, Teamwork, Work Rate
  - 5: Anticipation, Consistency, Decisions, Stamina, Technique, Vision
  - 4: Pressure, Acceleration, Agility, Balance, Long Shots, Movement, Positioning, Tackling
  - 3: Ambition, Determination, Bravery, Crossing, Dribbling, Finishing, Flair, Heading, Important Matches, Jumping, Marking, Pace, Strength, Left/Right Foot
  - Αλλάζουν από *Options → Role Rating Settings → Midfielder*. Παλιές ρυθμίσεις χωρίς Midfielder παίρνουν τα προεπιλεγμένα βάρη.
- Ο ρόλος εμφανίζεται στη στήλη Best Role Rating, στην καρτέλα Report του παίκτη και στην αναζήτηση (*Player Search → Role Ratings → Midfielder*).

## 4.0.2
- **Διόρθωση στις ιδιότητες τερματοφυλάκων και στα Reflexes/Handling των παικτών.** Ορισμένες ιδιότητες το παιχνίδι τις υπολογίζει με το 1/10 του Current Ability αντί για όλο το CA. Το CM Scout (από την 2.00 ως την 4.0.1) χρησιμοποιούσε CA/12, άλλαζε κανόνα σε Goalkeeper ≥ 15 και έβαζε στον κανόνα και τα One On Ones / Throw Ins. Ο σωστός κανόνας (cm0102.exe, Bosman `schema.json`):
  - Crossing, Dribbling, Finishing, Marking, Movement, Vision: CA/10 μόνο όταν το Goalkeeper είναι 20.
  - Handling, Reflexes: CA/10 όταν το Goalkeeper είναι κάτω από 15 (δηλαδή σε κάθε παίκτη γηπέδου).
  - Όλες οι υπόλοιπες, μαζί με One On Ones και Throw Ins: πάντα όλο το CA.
- Περίπου 2% των τιμών αλλάζουν κατά 1, κυρίως τα Reflexes των παικτών γηπέδου. Επιβεβαιωμένο στην οθόνη του παιχνιδιού: AEK 2001-07-25.sav, Reflexes Wright/Ivic/Kapsis 3/5/1 (η 4.0.1 έδειχνε 4/6/2)· aa.sav, Ruiz/Kassapis/Nalitzis 2/1/2 και οι ιδιότητες των Barthez/Kahn/Dudek.
- Η μετατροπή γίνεται πλέον κατευθείαν με τον τύπο του παιχνιδιού και δίνει ίδιες τιμές με τη βιβλιοθήκη cm0102-core σε όλους τους παίκτες τεσσάρων saves (πάνω από 1 εκατομμύριο τιμές).
- Νέο `test/attributes.test.js` με τους παραπάνω παίκτες. Με `CMSCOUT_TEST_SAVES=<φάκελος με τα .sav>` ελέγχει και τα ίδια τα saves.

## 4.0.1
- **Διόρθωση στις ιδιότητες 1-20.** Οι 18 ιδιότητες που το save κρατά σε σχέση με το Current Ability (Passing, Tackling, Finishing, Handling κ.ά.) μετατρέπονται πλέον με το CA του ίδιου του παίκτη. Το CM Scout 2.00 και η 4.0.0 έπαιρναν ένα bit από άλλον παίκτη της λίστας, κι έτσι περίπου 3% των τιμών έβγαιναν κατά 1 διαφορετικές από ττο παιχνίδι. Η μετατροπή ταιριάζει τώρα με τον τύπο του cm0102.exe σε όλες τις 41.200 περιπτώσεις (test στο `test/rolerating.test.js`). Αλλάζουν λίγο και τα Scout και Role Ratings.

## 3.2
- **Shortlist**: στο παράθυρο του παίκτη υπάρχει πάνω δεξιά το κουμπί *Add To Shortlist* (γίνεται *Remove From Shortlist* αν ο παίκτης είναι ήδη μέσα).
- Το μενού *Search → Shortlist* (Ctrl+L) και το **αστέρι** στη γραμμή εργαλείων ανοίγουν νέα καρτέλα με τους παίκτες της shortlist. Η καρτέλα κλείνει με το ✕. Στην καρτέλα το πλήκτρο *Delete* αφαιρεί τον επιλεγμένο παίκτη.
- Το *Save* (Ctrl+S) αποθηκεύει ό,τι δείχνει η ενεργή καρτέλα· από την καρτέλα Shortlist γράφει στο `.pls` (ή .csv/.txt) **μόνο** τους παίκτες της shortlist (προεπιλεγμένο όνομα `shortlist.pls`).
- Η shortlist **δεν** αποθηκεύεται: αδειάζει κάθε φορά που κλείνει η εφαρμογή (για να τη κρατήσετε, αποθηκεύστε την σε `.pls`).
- Στα κυάλια της γραμμής εργαλείων προστέθηκε μικρό **P** (Player Search) και **T** (Team Search).
- Οι αναζητήσεις (Player/Team) ανοίγουν πάντα στην καρτέλα *Results*.

