// What waits behind each door besides the garden's new piece: the elf's prank
// of the night, one thing to do together away from the screen (with the name
// of its picture), and on some days a game. "{vardas}" is the elf's name.

export const DAYS = [
  null,
  {
    prank: '{vardas} suposi taip smarkiai, kad batai nulėkė iki pat lubų. Vieno vis dar ieško.',
    task: 'Įkurkite nykštukui namus: batų dėžutė, kojinė vietoj antklodės ir durys, pro kurias matyti visas kambarys.',
    thing: 'Nykštuko namelis',
  },
  {
    prank: '{vardas} naktį karpė snaiges. Iš ko? Vakarykščio laikraščio geriau neišlankstykite.',
    task: 'Iškirpkite tikrą snaigę: sulenkite popieriaus skritulį tris kartus, iškirpkite kelis trikampius ir išlankstykite. Klijuokite ant lango.',
    thing: 'Snaigė ir žirklės',
    game: ['snaiges', 1],
  },
  {
    prank: 'Visi megztiniai spintoje staiga išversti į kitą pusę. {vardas} sako, kad taip šilčiau.',
    task: 'Rombų medžioklė: suraskite namuose penkis rombus. Megztinio raštas, grindų plytelė, sausainis – viskas skaitosi.',
    thing: 'Megztinis',
  },
  {
    prank: '{vardas} visą naktį rodė šešėlius ant sienos. Pliušinis meškis iki šiol nepatikliai žiūri į tą kampą.',
    task: 'Užgesinkite šviesą, pasiimkite žibintuvėlį ir parodykite ant sienos paukštį iš delnų. Paskui – šunį ir zuikį.',
    thing: 'Žibintuvėlis',
    game: ['seseliai', 1],
  },
  {
    prank: '{vardas} pabėrė trupinių ant palangės. Ne sau – zylėms. Bet pusę suvalgė pats.',
    task: 'Pakabinkite lesyklėlę arba suaugęs tegul paberia nesūdytų saulėgrąžų ant išorinės palangės ir uždaro langą. Kas atskris pirmas: zylė ar žvirblis?',
    thing: 'Lesyklėlė',
  },
  {
    prank: 'Visos kojinės stalčiuje suporuotos kitaip: žalia su raudona, dryžuota su taškuota. {vardas} tai vadina mada.',
    task: 'Suporuokite visas namų pirštines ir kojines. Kiek liko vienišų? Vienišoms sugalvokite vardus.',
    thing: 'Kojinės',
    game: ['pirstines', 1],
  },
  {
    prank: '{vardas} bandė suskaičiuoti visus šviečiančius miesto langus. Užmigo ties septyniasdešimt trečiu.',
    task: 'Sutemus prisisekite atšvaitus, išeikite į lauką ir suskaičiuokite šviečiančius langus. Kuris šviečia šilčiausiai?',
    thing: 'Namukas',
  },
  {
    prank: 'Iš makaronų dėžutės dingo dvylika vamzdelių. {vardas} tvirtina, kad statė, o ne valgė.',
    task: 'Suverkite ant siūlo keturis makaronų vamzdelius ir suriškite galus: išeis rombas. O jei pavyks iš dvylikos – turėsite tikrą sodo dalį.',
    thing: 'Makaronų rombas',
    game: ['siaudai', 1],
  },
  {
    prank: '{vardas} rado seną telefoną su sukamu disku ir bandė paskambinti Kalėdų Seneliui. Užimta.',
    task: 'Paskambinkite seneliams ar kam nors, kas toli, ir paklauskite: kokio žaislo jie labiausiai norėjo, kai buvo maži?',
    thing: 'Telefonas',
  },
  {
    prank: '{vardas} pro popierinius žiūronus visą naktį sekė žvaigždes. Atrado vieną naują. Tai buvo gatvės žibintas.',
    task: 'Pasidarykite žiūronus iš dviejų popieriaus ritinėlių ir suskaičiuokite žvaigždes pro langą. Debesuota? Nusipieškite savo žvaigždyną.',
    thing: 'Žiūronai',
    game: ['kuciukai', 1],
  },
  {
    prank: '{vardas} pasiskelbė virtuvės karaliumi. Pirmasis įsakymas: sausainiai – pusryčiams.',
    task: 'Išsikirpkite popierines karūnas ir vakarieniaukite kaip karaliai. Kiekvienas išleidžia po vieną linksmą įsakymą.',
    thing: 'Karūna',
  },
  {
    prank: 'Ant palangės – mažyčiai miltuoti pėdsakai. Veda nuo miltų maišelio tiesiai prie sausainių dėžutės. Įtariamasis vienas.',
    task: 'Pėdsekių žygis: lauke suraskite trejus skirtingus pėdsakus. Šuns, varnos, katės… o gal nykštuko?',
    thing: 'Pėdsakai sniege',
    game: ['pedsakai', 1],
  },
  {
    prank: '{vardas} surengė šešėlių spektaklį žaislams. Bilietas kainavo vieną sagą.',
    task: 'Iškirpkite iš juodo popieriaus du veikėjus, priklijuokite prie pagaliukų ir suvaidinkite trumpą pasaką už paklodės.',
    thing: 'Šešėlių lėlės',
    game: ['seseliai', 2],
  },
  {
    prank: '{vardas} leidosi nuo pagalvių kalno keptuvėje. Keptuvė sveika. Vazonas – beveik.',
    task: 'Yra sniego? Rogutės! Rinkitės nestatų kalniuką be medžių ir toliau nuo kelio. Nėra sniego? Susikraukite pagalvių kalną ir surenkite čiuožimo ant kilimo varžybas.',
    thing: 'Rogutės',
    game: ['rogutes', 1],
  },
  {
    prank: '{vardas} į kiekvieną batą įdėjo po raštelį. Kairiajame parašyta „myliu“, dešiniajame – „ir tave“.',
    task: 'Nupieškite atviruką žmogui, kurio seniai nematėte. Ir tikrai išsiųskite – paštu, su ženkliuku.',
    thing: 'Atvirukas',
  },
  {
    prank: '{vardas} naktį grojo šaukšteliu per stiklines. Kaimynai manė, kad lyja.',
    task: 'Sustatykite keturias stiklines, pripilkite nevienodai vandens ir šaukšteliu sukurkite savo kalėdinę melodiją.',
    thing: 'Stiklinės',
    game: ['varpeliai', 1],
  },
  {
    prank: '{vardas} supakavo dovaną meškiui. Paskui supakavo ir patį meškį. Dabar neranda, kuris ryšulys kuris.',
    task: 'Supakuokite vieną dovaną be lipnios juostos: tik popierius, virvelė ir eglės šakelė. Mazgą riša mažiausias šeimos narys.',
    thing: 'Dovana',
  },
  {
    prank: '{vardas} gaudė snaiges liežuviu. Pagavo septynias. Aštuntoji pasirodė esanti pūkas iš pagalvės.',
    task: 'Pagaukite snaigę ant tamsios pirštinės ir suskaičiuokite jos šakeles: jų visada šešios. Nesninga? Apžiūrėkite šerkšną ant lango.',
    thing: 'Pirštinė su snaige',
    game: ['snaiges', 2],
  },
  {
    prank: '{vardas} vėrė popierinių žiedų girliandą: vieną ant siūlo, du ant kepurės. Girlianda išėjo trumpa.',
    task: 'Suverkite girliandą iš džiovintų obuolių, popierinių žiedų ar spragėsių. Adatą valdo suaugęs, vaikas skaičiuoja. Spragėsių vaikams iki 5 metų valgyti neduokite.',
    thing: 'Girlianda',
  },
  {
    prank: '{vardas} papuošė fikusą. Ir šluotą. Ir tėčio batą. Sako, eglutei reikia draugų.',
    task: 'Parsineškite eglės šaką, pamerkite į stiklainį ir papuoškite tuo, ką per adventą pasidarėte patys.',
    thing: 'Eglės šaka',
    game: ['siaudai', 2],
  },
  {
    prank: 'Dabar pačios trumpiausios metų dienos. {vardas} vieną jų pramiegojo visą ir sako, kad taip nesąžininga.',
    task: 'Šįvakar vakarieniaukite prie žvakės, be lempų. Žvakę uždega suaugęs ir nepalieka jos be priežiūros. Kol ji dega, kiekvienas papasakoja, kas šiemet buvo geriausia.',
    thing: 'Žvakė',
  },
  {
    prank: '{vardas} „tikrino“, ar meduoliai iškepę. Patikrino vienuolika. Dvyliktą paliko jums.',
    task: 'Iškepkite meduolių arba kūčiukų. Vieną mažytį padėkite ant palangės – nykštukui už darbą.',
    thing: 'Meduoliai',
    game: ['kuciukai', 2],
  },
  {
    prank: '{vardas} pasislėpė šiene ir nusičiaudėjo. Dabar šieno yra visur. Bent jau kvepia vasara.',
    task: 'Rytoj Kūčios. Paruoškite baltą staltiesę ir saują šieno po ja. Stalą šįvakar dengia vaikai.',
    thing: 'Šienas ir staltiesė',
    game: ['pirstines', 2],
  },
  {
    prank: '{vardas} baigė sodą ir pirmą kartą per visą gruodį nieko neiškrėtė. Na, beveik: suskaičiuokite kūčiukus.',
    task: 'Kai patekės pirmoji žvaigždė, sėskite prie stalo. Suskaičiuokite patiekalus – jų turi būti dvylika – ir ištraukite po šiaudą iš po staltiesės: kieno ilgiausias?',
    thing: 'Kūčiukai',
  },
];

// The eight games. `days`: the doors behind which a game waits (the second
// one is the harder level). `art`: its picture on the shelf: a door picture
// ("durys/NN") or a task picture ("lipdukai/NN"). `ready`: false while a game
// is still being made.
export const GAMES = {
  snaiges: {
    name: 'Snaigių karpykla',
    blurb: 'Karpyk sulankstytą popierių ir žiūrėk, kaip skleidžiasi snaigė. Dviejų vienodų nebūna.',
    days: [2, 18],
    art: 'lipdukai/02',
    ready: true,
  },
  seseliai: {
    name: 'Šešėlių teatras',
    blurb: 'Už širmos kažkas kabo. Atspėk iš šešėlio, ką nykštukas paslėpė.',
    days: [4, 13],
    art: 'lipdukai/13',
    ready: true,
  },
  pirstines: {
    name: 'Pirštinių poros',
    blurb: 'Kiekviena pirštinė turi porą. Surask jas, kol nykštukas nesukeitė vietomis.',
    days: [6, 23],
    art: 'durys/23',
    ready: true,
  },
  siaudai: {
    name: 'Šiaudų vėrimas',
    blurb: 'Verk šiaudus ant siūlo ir surišk savo rombą.',
    days: [8, 20],
    art: 'lipdukai/08',
    ready: true,
  },
  kuciukai: {
    name: 'Kūčiukų gaudynės',
    blurb: 'Kūčiukai byra iš dangaus. Gaudyk dubeniu!',
    days: [10, 22],
    art: 'lipdukai/24',
    ready: true,
  },
  pedsakai: {
    name: 'Pėdsakai sniege',
    blurb: 'Kas naktį vaikščiojo po kiemą? Sek pėdsakus.',
    days: [12],
    art: 'lipdukai/12',
    ready: true,
  },
  rogutes: {
    name: 'Rogučių kalnas',
    blurb: 'Nuo kalno – tik pirmyn. Šok per pusnis ir rink žvaigždes.',
    days: [14],
    art: 'lipdukai/14',
    ready: true,
  },
  varpeliai: {
    name: 'Varpelių melodija',
    blurb: 'Pakartok melodiją, kurią suskambino nykštukas.',
    days: [16],
    art: 'durys/09',
    ready: true,
  },
};
