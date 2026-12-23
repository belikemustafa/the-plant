import type { GkQuestion, SpotlightPrompt } from './types';

export const ROOM_CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const GK_QUESTIONS: GkQuestion[] = [
  {
    id: 'gk-01',
    prompt: 'Which unusual animal law is actually real in Switzerland?',
    correctAnswer: 'It is illegal to own just one guinea pig',
    decoys: [
      'Every dog must pass a quiet-bark test before age two',
      'Backyard chickens are banned inside city limits on Sundays'
    ],
    fallbackDecoy: 'Owning a loud parrot requires a signed neighbor permit'
  },
  {
    id: 'gk-02',
    prompt: 'What was Bubble Wrap originally invented to be in 1957?',
    correctAnswer: 'Textured 3D plastic wallpaper',
    decoys: [
      'Shock-absorbing liners for astronaut helmets',
      'Floating pool insulation sheets for hotels'
    ],
    fallbackDecoy: 'Soundproof padding for late-night radio booths'
  },
  {
    id: 'gk-03',
    prompt: 'Which planet in our solar system spins backward compared to most others?',
    correctAnswer: 'Venus rotates clockwise from east to west',
    decoys: [
      'Mercury flips its axis every two orbits',
      'Neptune reverses direction during winter'
    ],
    fallbackDecoy: 'Mars briefly drifts backward during solar storms'
  },
  {
    id: 'gk-04',
    prompt: 'What is the official national animal of Scotland?',
    correctAnswer: 'The unicorn',
    decoys: ['The Highland red stag', 'The golden eagle'],
    fallbackDecoy: 'The Loch Ness sea serpent'
  },
  {
    id: 'gk-05',
    prompt: 'How many hearts does an octopus actually have?',
    correctAnswer: 'Three separate beating hearts',
    decoys: ['Two hearts plus a backup gill pump', 'Five tiny hearts along its arms'],
    fallbackDecoy: 'One split heart that pauses while swimming'
  },
  {
    id: 'gk-06',
    prompt: 'What unexpected food never spoils when stored sealed in a jar?',
    correctAnswer: 'Pure natural honey',
    decoys: ['Cold-pressed olive oil', 'Aged balsamic vinegar'],
    fallbackDecoy: 'Roasted sesame paste'
  },
  {
    id: 'gk-07',
    prompt: 'Which fruit was once rented out as a status symbol at fancy British parties?',
    correctAnswer: 'Pineapples carried around under guests arms',
    decoys: ['Golden mangoes served on velvet pillows', 'Pomegranates dipped in edible silver leaf'],
    fallbackDecoy: 'Giant figs displayed in glass birdcages'
  },
  {
    id: 'gk-08',
    prompt: 'What bizarre item did Nintendo originally manufacture in 1889?',
    correctAnswer: 'Handmade Japanese playing cards',
    decoys: ['Wind-up tin singing birds', 'Wooden streetcar tokens for Kyoto'],
    fallbackDecoy: 'Porcelain dice for tea houses'
  },
  {
    id: 'gk-09',
    prompt: 'Which country has more lakes than the rest of the world combined?',
    correctAnswer: 'Canada',
    decoys: ['Finland', 'Russia'],
    fallbackDecoy: 'Norway'
  },
  {
    id: 'gk-10',
    prompt: 'What is the fear of long words ironically called?',
    correctAnswer: 'Hippopotomonstrosesquippedaliophobia',
    decoys: ['Logomanicverbophobia', 'Lexiconhyperstretchophobia'],
    fallbackDecoy: 'Polysyllabodreaditis'
  },
  {
    id: 'gk-11',
    prompt: 'Why did the Eiffel Tower grow roughly 15 centimeters taller during summer?',
    correctAnswer: 'Thermal expansion heats and stretches the iron',
    decoys: ['Crews add temporary lightning spires each June', 'River humidity swells the painted rivets'],
    fallbackDecoy: 'Wind pressure tilts the top deck upward'
  },
  {
    id: 'gk-12',
    prompt: 'Which everyday condiment was sold as medicine in the 1830s?',
    correctAnswer: 'Tomato ketchup in pill and bottle form',
    decoys: ['Yellow mustard mixed with sea salt', 'Soy sauce prescribed for winter colds'],
    fallbackDecoy: 'Horseradish syrup sold in pocket flasks'
  },
  {
    id: 'gk-13',
    prompt: 'What strange feature do wombat droppings have?',
    correctAnswer: 'They come out shaped like neat cubes',
    decoys: ['They glow faintly under moonlight', 'They float upright in streams'],
    fallbackDecoy: 'They smell strongly of eucalyptus mint'
  },
  {
    id: 'gk-14',
    prompt: 'Which city spans two different continents at once?',
    correctAnswer: 'Istanbul across Europe and Asia',
    decoys: ['Lisbon across Europe and Africa', 'Alexandria across Africa and Asia'],
    fallbackDecoy: 'Baku across Asia and Eastern Europe'
  },
  {
    id: 'gk-15',
    prompt: 'What is a group of flamingos officially called?',
    correctAnswer: 'A flamboyance',
    decoys: ['A blush', 'A ribbon'],
    fallbackDecoy: 'A coral'
  },
  {
    id: 'gk-16',
    prompt: 'Which popular toy was invented by accident while trying to make synthetic rubber?',
    correctAnswer: 'Silly Putty',
    decoys: ['The Slinky spring', 'Play-Doh modeling clay'],
    fallbackDecoy: 'The Super Ball'
  },
  {
    id: 'gk-17',
    prompt: 'How long did the shortest recorded war in history last?',
    correctAnswer: 'Between 38 and 45 minutes',
    decoys: ['Exactly four hours and twelve minutes', 'One single afternoon until sunset'],
    fallbackDecoy: 'Ninety-two minutes before tea break'
  },
  {
    id: 'gk-18',
    prompt: 'What color was the original carrot before Dutch growers bred orange ones?',
    correctAnswer: 'Mostly purple and yellow',
    decoys: ['Chalk white with green tips', 'Deep crimson like radishes'],
    fallbackDecoy: 'Pale blue-gray in wild fields'
  },
  {
    id: 'gk-19',
    prompt: 'Which organ in the human body can regenerate back to full size from a fraction?',
    correctAnswer: 'The liver',
    decoys: ['The spleen', 'The pancreas'],
    fallbackDecoy: 'The left kidney'
  },
  {
    id: 'gk-20',
    prompt: 'What do sea otters do while sleeping so they do not drift apart?',
    correctAnswer: 'They hold hands while floating on their backs',
    decoys: ['They loop their tails around floating logs', 'They whistle softly every ten seconds'],
    fallbackDecoy: 'They lock whiskers in a tight circle'
  },
  {
    id: 'gk-21',
    prompt: 'Which country invented the modern paper clip design?',
    correctAnswer: 'Norway patented the classic loop',
    decoys: ['Germany unveiled it at a Leipzig fair', 'Sweden designed it for bank notes'],
    fallbackDecoy: 'Belgium created it for lace makers'
  },
  {
    id: 'gk-22',
    prompt: 'What is the only letter that never appears in any US state name?',
    correctAnswer: 'The letter Q',
    decoys: ['The letter Z', 'The letter J'],
    fallbackDecoy: 'The letter X'
  },
  {
    id: 'gk-23',
    prompt: 'Which animal has fingerprints almost identical to a human?',
    correctAnswer: 'The koala',
    decoys: ['The raccoon', 'The red panda'],
    fallbackDecoy: 'The capuchin monkey'
  },
  {
    id: 'gk-24',
    prompt: 'What was the very first item ever scanned with a barcode at a supermarket?',
    correctAnswer: 'A ten-pack of Wrigley Juicy Fruit gum',
    decoys: ['A glass bottle of Heinz ketchup', 'A box of Kellogg corn flakes'],
    fallbackDecoy: 'A tin of Campbell tomato soup'
  },
  {
    id: 'gk-25',
    prompt: 'Which desert is technically the largest desert on Earth?',
    correctAnswer: 'Antarctica',
    decoys: ['The Sahara', 'The Arabian Desert'],
    fallbackDecoy: 'The Gobi Desert'
  },
  {
    id: 'gk-26',
    prompt: 'What peculiar ability do honeybees have when shown human photos?',
    correctAnswer: 'They can recognize and remember human faces',
    decoys: ['They only land on photos with yellow clothes', 'They buzz louder when shown smiling mouths'],
    fallbackDecoy: 'They ignore hats but track eyeglasses'
  },
  {
    id: 'gk-27',
    prompt: 'Which classic board game was used to smuggle escape maps to WWII prisoners?',
    correctAnswer: 'Monopoly sets with silk maps hidden inside',
    decoys: ['Chess boards with hollow weighted rooks', 'Scrabble tiles coded with border coordinates'],
    fallbackDecoy: 'Checkers boxes lined with invisible ink'
  },
  {
    id: 'gk-28',
    prompt: 'How many time zones does France span when counting overseas territories?',
    correctAnswer: 'Twelve time zones, the most of any country',
    decoys: ['Six time zones across three oceans', 'Nine time zones tied with Russia'],
    fallbackDecoy: 'Fourteen time zones during daylight saving'
  },
  {
    id: 'gk-29',
    prompt: 'What surprising fact is true about bananas and berries in botany?',
    correctAnswer: 'Bananas are berries, while strawberries are not',
    decoys: ['Strawberries are citrus relatives of lemons', 'Bananas grow on hardwood palm trees'],
    fallbackDecoy: 'Raspberries are legally classified as nuts'
  },
  {
    id: 'gk-30',
    prompt: 'Which university is older than the Aztec Empire?',
    correctAnswer: 'The University of Oxford',
    decoys: ['The University of Salamanca', 'Harvard College'],
    fallbackDecoy: 'Heidelberg University'
  },
  {
    id: 'gk-31',
    prompt: 'What is the dot over a lowercase letter i or j officially called?',
    correctAnswer: 'A tittle',
    decoys: ['A pippin', 'A nib'],
    fallbackDecoy: 'A jotlet'
  },
  {
    id: 'gk-32',
    prompt: 'Which mammal is capable of true sustained flight?',
    correctAnswer: 'Bats are the only flying mammals',
    decoys: ['Flying squirrels flap wrist membranes', 'Sugar gliders climb air currents for miles'],
    fallbackDecoy: 'Colugos beat winged forelimbs at night'
  },
  {
    id: 'gk-33',
    prompt: 'Why were chainsaws originally invented in the late 1700s?',
    correctAnswer: 'As a hand-cranked surgical bone tool',
    decoys: ['For slicing winter river ice into blocks', 'For trimming ship masts in storms'],
    fallbackDecoy: 'For carving limestone statues faster'
  },
  {
    id: 'gk-34',
    prompt: 'Which country has a town whose full Welsh name is 58 letters long?',
    correctAnswer: 'Wales in the United Kingdom',
    decoys: ['Iceland near the northern fjords', 'New Zealand on the South Island'],
    fallbackDecoy: 'Ireland along the western coast'
  },
  {
    id: 'gk-35',
    prompt: 'What strange thing happens to a goldfish if kept in complete darkness?',
    correctAnswer: 'It gradually fades toward pale white',
    decoys: ['Its tail fins double in length', 'It stops sleeping for weeks'],
    fallbackDecoy: 'Its scales turn metallic silver'
  },
  {
    id: 'gk-36',
    prompt: 'Which famous conqueror was reportedly once swarmed by pet rabbits during a hunt?',
    correctAnswer: 'Napoleon Bonaparte',
    decoys: ['Julius Caesar', 'King Henry VIII'],
    fallbackDecoy: 'Tsar Peter the Great'
  },
  {
    id: 'gk-37',
    prompt: 'What is the tiny plastic tip at the end of a shoelace called?',
    correctAnswer: 'An aglet',
    decoys: ['A ferrule', 'A crimp'],
    fallbackDecoy: 'A spiglet'
  },
  {
    id: 'gk-38',
    prompt: 'Which ocean is both the deepest and the largest on Earth?',
    correctAnswer: 'The Pacific Ocean',
    decoys: ['The Indian Ocean', 'The Atlantic Ocean'],
    fallbackDecoy: 'The Southern Ocean'
  },
  {
    id: 'gk-39',
    prompt: 'What unusual honor did a cat named Stubbs hold in Talkeetna, Alaska for 20 years?',
    correctAnswer: 'Honorary mayor of the town',
    decoys: ['Official postmaster of the rail depot', 'Chief lighthouse inspector'],
    fallbackDecoy: 'Chair of the winter sled committee'
  },
  {
    id: 'gk-40',
    prompt: 'Which metal is liquid at standard room temperature?',
    correctAnswer: 'Mercury',
    decoys: ['Bismuth', 'Cobalt'],
    fallbackDecoy: 'Tungsten'
  },
  {
    id: 'gk-41',
    prompt: 'What do butterflies mainly use to taste their food?',
    correctAnswer: 'Sensors located on their feet',
    decoys: ['Tiny hairs along their wing edges', 'Micro-pits behind their antennae'],
    fallbackDecoy: 'Scales underneath their thorax'
  },
  {
    id: 'gk-42',
    prompt: 'Which country gives out free cardboard baby boxes that double as first cribs?',
    correctAnswer: 'Finland',
    decoys: ['Denmark', 'Switzerland'],
    fallbackDecoy: 'Austria'
  },
  {
    id: 'gk-43',
    prompt: 'What was the original name of the search engine Google before 1997?',
    correctAnswer: 'BackRub',
    decoys: ['PageScout', 'WebIndex'],
    fallbackDecoy: 'LinkHound'
  },
  {
    id: 'gk-44',
    prompt: 'Which spice is the most expensive by weight in the world?',
    correctAnswer: 'Saffron',
    decoys: ['Black cardamom', 'Madagascar vanilla bean'],
    fallbackDecoy: 'White Kampot pepper'
  },
  {
    id: 'gk-45',
    prompt: 'How do dolphins appear to identify individual friends in the ocean?',
    correctAnswer: 'Each dolphin develops a unique signature whistle',
    decoys: ['They tap a personal rhythm on the water', 'They blow distinct bubble rings'],
    fallbackDecoy: 'They flash belly stripes in sequence'
  },
  {
    id: 'gk-46',
    prompt: 'Which famous painting was stolen from the Louvre in 1911 and hidden for two years?',
    correctAnswer: 'The Mona Lisa',
    decoys: ['The Starry Night', 'Girl with a Pearl Earring'],
    fallbackDecoy: 'The Birth of Venus'
  },
  {
    id: 'gk-47',
    prompt: 'What unexpected color is polar bear skin underneath its white fur?',
    correctAnswer: 'Jet black to absorb sunlight',
    decoys: ['Pale pink like arctic foxes', 'Slate blue to reflect snow'],
    fallbackDecoy: 'Mottled gray and tan'
  },
  {
    id: 'gk-48',
    prompt: 'Which country was the first to grant women the right to vote nationwide in 1893?',
    correctAnswer: 'New Zealand',
    decoys: ['Sweden', 'Canada'],
    fallbackDecoy: 'Netherlands'
  },
  {
    id: 'gk-49',
    prompt: 'What happens if you boil water in space inside a zero-gravity cabin?',
    correctAnswer: 'It forms one giant wobbling bubble instead of fizzing',
    decoys: ['It freezes solid along the outer rim first', 'It turns directly into dry mist without bubbling'],
    fallbackDecoy: 'It splits into spinning spiral droplets'
  },
  {
    id: 'gk-50',
    prompt: 'Which ancient wonder of the world is the only one still standing today?',
    correctAnswer: 'The Great Pyramid of Giza',
    decoys: ['The Colossus of Rhodes', 'The Lighthouse of Alexandria'],
    fallbackDecoy: 'The Hanging Gardens of Babylon'
  },
  {
    id: 'gk-51',
    prompt: 'What surprising fact is true about sharks compared to trees on Earth?',
    correctAnswer: 'Sharks existed millions of years before trees',
    decoys: ['Sharks sleep upright inside coral caves', 'Sharks must shed their fins every decade'],
    fallbackDecoy: 'Sharks can survive in freshwater lakes for years'
  },
  {
    id: 'gk-52',
    prompt: 'Which snack food was invented by a chef annoyed by a customer complaining about thick fries?',
    correctAnswer: 'Potato chips sliced paper-thin',
    decoys: ['Twisted salted pretzels', 'Deep-fried onion rings'],
    fallbackDecoy: 'Puffed cheese curls'
  },
  {
    id: 'gk-53',
    prompt: 'What is the loudest animal on Earth relative to all ocean and land creatures?',
    correctAnswer: 'The sperm whale with deafening sonar clicks',
    decoys: ['The African bush elephant trumpet', 'The howler monkey chorus'],
    fallbackDecoy: 'The Bengal tiger roar'
  },
  {
    id: 'gk-54',
    prompt: 'Which famous author wrote nearly all of her novels standing up or at a tiny parlor table?',
    correctAnswer: 'Jane Austen',
    decoys: ['Mary Shelley', 'Agatha Christie'],
    fallbackDecoy: 'Emily Bronte'
  },
  {
    id: 'gk-55',
    prompt: 'What unusual rule exists for Singapore regarding a common pocket snack?',
    correctAnswer: 'Selling standard chewing gum is banned',
    decoys: ['Eating sunflower seeds outdoors is fined', 'Carrying licorice on trains is restricted'],
    fallbackDecoy: 'Popping hard mints in cinemas is illegal'
  },
  {
    id: 'gk-56',
    prompt: 'Which part of the human body never stops growing? Actually—which common myth is TRUE about ears and noses?',
    correctAnswer: 'Gravity stretches cartilage over decades so they look larger',
    decoys: ['Ear bones divide rapidly after age forty', 'Nose cartilage doubles every fifteen years'],
    fallbackDecoy: 'Cold air permanently puffs nasal tissue'
  },
  {
    id: 'gk-57',
    prompt: 'What was the very first video ever uploaded to YouTube in 2005?',
    correctAnswer: 'An 18-second clip at the San Diego Zoo about elephants',
    decoys: ['A blurry garage skateboard kickflip', 'A cat jumping onto a CRT monitor'],
    fallbackDecoy: 'A dorm-room acoustic guitar riff'
  },
  {
    id: 'gk-58',
    prompt: 'Which country is home to the world shortest scheduled commercial flight (under two minutes)?',
    correctAnswer: 'Scotland between Westray and Papa Westray',
    decoys: ['Greece between two Cyclades islands', 'Maldives between two resort atolls'],
    fallbackDecoy: 'Japan between two Okinawa ports'
  },
  {
    id: 'gk-59',
    prompt: 'What unusual material did early billiard balls use before modern plastics?',
    correctAnswer: 'Explosive celluloid that occasionally popped on impact',
    decoys: ['Compressed walnut shells dipped in wax', 'Carved marble soaked in olive oil'],
    fallbackDecoy: 'Hardened tree resin baked in sand'
  },
  {
    id: 'gk-60',
    prompt: 'Which bird is the only one known to fly straight backward with ease?',
    correctAnswer: 'The hummingbird',
    decoys: ['The kingfisher', 'The barn swallow'],
    fallbackDecoy: 'The peregrine falcon'
  },
  {
    id: 'gk-61',
    prompt: 'What strange feature does the tongue of a giraffe have?',
    correctAnswer: 'It is purple-black to help prevent sunburn',
    decoys: ['It splits into two tips for stripping bark', 'It sheds its outer layer every dry season'],
    fallbackDecoy: 'It vibrates to shake thorns off branches'
  },
  {
    id: 'gk-62',
    prompt: 'Which country consumes the most coffee per person in the world?',
    correctAnswer: 'Finland',
    decoys: ['Italy', 'Brazil'],
    fallbackDecoy: 'Colombia'
  }
];

export const SPOTLIGHT_PROMPTS: SpotlightPrompt[] = [
  // GENERAL (21)
  { id: 'sp-gen-01', tone: 'general', template: 'What is the very first thing {PLAYER} would buy with $1,000,000?' },
  { id: 'sp-gen-02', tone: 'general', template: 'If {PLAYER} started a small business tomorrow, what would it sell?' },
  { id: 'sp-gen-03', tone: 'general', template: 'Which country would {PLAYER} accidentally move to on a whim?' },
  { id: 'sp-gen-04', tone: 'general', template: 'What would be the title of {PLAYER}\'s bestselling autobiography?' },
  { id: 'sp-gen-05', tone: 'general', template: 'What is {PLAYER}\'s signature order at a 24-hour diner?' },
  { id: 'sp-gen-06', tone: 'general', template: 'Which Olympic sport could {PLAYER} convincingly pretend to coach?' },
  { id: 'sp-gen-07', tone: 'general', template: 'What useless superpower would {PLAYER} actually abuse daily?' },
  { id: 'sp-gen-08', tone: 'general', template: 'If {PLAYER} owned a yacht, what would they name it?' },
  { id: 'sp-gen-09', tone: 'general', template: 'What topic could {PLAYER} give an unplanned 30-minute TED Talk on?' },
  { id: 'sp-gen-10', tone: 'general', template: 'What is the one thing {PLAYER} always forgets to pack for a trip?' },
  { id: 'sp-gen-11', tone: 'general', template: 'Which fictional universe would {PLAYER} thrive in immediately?' },
  { id: 'sp-gen-12', tone: 'general', template: 'What would {PLAYER}\'s secret spy codename be?' },
  { id: 'sp-gen-13', tone: 'general', template: 'If {PLAYER} became mayor for a day, what new law gets passed first?' },
  { id: 'sp-gen-14', tone: 'general', template: 'What is {PLAYER}\'s go-to karaoke song after two drinks?' },
  { id: 'sp-gen-15', tone: 'general', template: 'Which celebrity would {PLAYER} cast to play them in a movie?' },
  { id: 'sp-gen-16', tone: 'general', template: 'What hobby will {PLAYER} obsess over for 3 weeks and then quit?' },
  { id: 'sp-gen-17', tone: 'general', template: 'What is always sitting in {PLAYER}\'s online shopping cart?' },
  { id: 'sp-gen-18', tone: 'general', template: 'If {PLAYER} ran a late-night radio show, what would the theme be?' },
  { id: 'sp-gen-19', tone: 'general', template: 'What would {PLAYER}\'s entrance music be when walking into a room?' },
  { id: 'sp-gen-20', tone: 'general', template: 'What item would {PLAYER} grab first if aliens offered a 60-second escape?' },
  { id: 'sp-gen-21', tone: 'general', template: 'What flavor of ice cream best sums up {PLAYER}\'s personality?' },

  // FUNNY (21)
  { id: 'sp-fun-01', tone: 'funny', template: 'What bizarre crime would {PLAYER} accidentally get arrested for abroad?' },
  { id: 'sp-fun-02', tone: 'funny', template: 'What would make {PLAYER} go viral on the internet overnight?' },
  { id: 'sp-fun-03', tone: 'funny', template: 'How would {PLAYER} hilariously fail during a zombie apocalypse?' },
  { id: 'sp-fun-04', tone: 'funny', template: 'What is the pettiest reason {PLAYER} would block someone?' },
  { id: 'sp-fun-05', tone: 'funny', template: 'What weird rumor would {PLAYER} happily start about themselves?' },
  { id: 'sp-fun-06', tone: 'funny', template: 'What excuse does {PLAYER} definitely use to bail on plans?' },
  { id: 'sp-fun-07', tone: 'funny', template: 'If {PLAYER} had a warning label on their forehead, what would it say?' },
  { id: 'sp-fun-08', tone: 'funny', template: 'What ridiculous thing has {PLAYER} probably argued with a stranger about?' },
  { id: 'sp-fun-09', tone: 'funny', template: 'What would {PLAYER} get kicked out of an all-you-can-eat buffet for?' },
  { id: 'sp-fun-10', tone: 'funny', template: 'What conspiracy theory could {PLAYER} almost convince this room is true?' },
  { id: 'sp-fun-11', tone: 'funny', template: 'What animal would {PLAYER} lose a staring contest to?' },
  { id: 'sp-fun-12', tone: 'funny', template: 'What terrible advice would {PLAYER} give with 100% confidence?' },
  { id: 'sp-fun-13', tone: 'funny', template: 'What is {PLAYER} definitely doing when they say "on my way"?' },
  { id: 'sp-fun-14', tone: 'funny', template: 'What mundane task turns {PLAYER} into an absolute villain?' },
  { id: 'sp-fun-15', tone: 'funny', template: 'What would be {PLAYER}\'s worst possible job on Earth?' },
  { id: 'sp-fun-16', tone: 'funny', template: 'Why would {PLAYER} get banned from a neighborhood HOA?' },
  { id: 'sp-fun-17', tone: 'funny', template: 'What strange hill is {PLAYER} fully willing to die on?' },
  { id: 'sp-fun-18', tone: 'funny', template: 'What would {PLAYER} yell right before tripping in public?' },
  { id: 'sp-fun-19', tone: 'funny', template: 'If {PLAYER} joined a reality show, how fast do they get voted off and why?' },
  { id: 'sp-fun-20', tone: 'funny', template: 'What weirdly specific talent does {PLAYER} secretly brag about?' },
  { id: 'sp-fun-21', tone: 'funny', template: 'What would {PLAYER} try to return to a store with zero receipt?' },

  // PERSONAL (21)
  { id: 'sp-per-01', tone: 'personal', template: 'What is {PLAYER}\'s most chaotic 2 AM search history query?' },
  { id: 'sp-per-02', tone: 'personal', template: 'What small habit secretly annoys {PLAYER} way more than they admit?' },
  { id: 'sp-per-03', tone: 'personal', template: 'What is {PLAYER}\'s biggest unspoken green flag?' },
  { id: 'sp-per-04', tone: 'personal', template: 'What is {PLAYER}\'s most obvious red flag disguised as charm?' },
  { id: 'sp-per-05', tone: 'personal', template: 'What guilty pleasure does {PLAYER} pretend to hate in public?' },
  { id: 'sp-per-06', tone: 'personal', template: 'What instant compliment would make {PLAYER} melt on the spot?' },
  { id: 'sp-per-07', tone: 'personal', template: 'What is {PLAYER} overthinking at 3 AM on a Tuesday?' },
  { id: 'sp-per-08', tone: 'personal', template: 'What white lie has {PLAYER} definitely told everyone in this room?' },
  { id: 'sp-per-09', tone: 'personal', template: 'What is the real reason {PLAYER} leaves messages on read?' },
  { id: 'sp-per-10', tone: 'personal', template: 'What childhood memory still lives rent-free in {PLAYER}\'s head?' },
  { id: 'sp-per-11', tone: 'personal', template: 'What secret goal has {PLAYER} never told their family about?' },
  { id: 'sp-per-12', tone: 'personal', template: 'What kind of text from an ex would actually make {PLAYER} reply?' },
  { id: 'sp-per-13', tone: 'personal', template: 'What purchase does {PLAYER} hide the true price of?' },
  { id: 'sp-per-14', tone: 'personal', template: 'What is the fastest way to win {PLAYER}\'s loyalty forever?' },
  { id: 'sp-per-15', tone: 'personal', template: 'What dramatic moment made {PLAYER} think "I need a fresh start"?' },
  { id: 'sp-per-16', tone: 'personal', template: 'What does {PLAYER} secretly judge people for within ten seconds?' },
  { id: 'sp-per-17', tone: 'personal', template: 'What song makes {PLAYER} stare out a car window like a movie lead?' },
  { id: 'sp-per-18', tone: 'personal', template: 'What rule does {PLAYER} break the second nobody is watching?' },
  { id: 'sp-per-19', tone: 'personal', template: 'What is {PLAYER}\'s toxic comfort habit after a long week?' },
  { id: 'sp-per-20', tone: 'personal', template: 'What secret fear does {PLAYER} play off with a joke?' },
  { id: 'sp-per-21', tone: 'personal', template: 'What is {PLAYER} way too stubborn to ever apologize for first?' },

  // NAUGHTY (21)
  { id: 'sp-nau-01', tone: 'naughty', template: 'What would be the title of {PLAYER}\'s scandalous tell-all memoir?' },
  { id: 'sp-nau-02', tone: 'naughty', template: 'What is {PLAYER}\'s boldest flirting move that somehow works?' },
  { id: 'sp-nau-03', tone: 'naughty', template: 'What is the wildest place {PLAYER} has ever sneaked off to on a date?' },
  { id: 'sp-nau-04', tone: 'naughty', template: 'What spicy text did {PLAYER} almost send to the wrong group chat?' },
  { id: 'sp-nau-05', tone: 'naughty', template: 'What would get {PLAYER} banned from every dating app in town?' },
  { id: 'sp-nau-06', tone: 'naughty', template: 'What is {PLAYER}\'s instant turn-off within five minutes of a first date?' },
  { id: 'sp-nau-07', tone: 'naughty', template: 'What forbidden crush would {PLAYER} deny under oath?' },
  { id: 'sp-nau-08', tone: 'naughty', template: 'What happens to {PLAYER} after the third round of tequila?' },
  { id: 'sp-nau-09', tone: 'naughty', template: 'What is the cheekiest lie {PLAYER} has told to impress a crush?' },
  { id: 'sp-nau-10', tone: 'naughty', template: 'What would be the top rule on {PLAYER}\'s secret dating contract?' },
  { id: 'sp-nau-11', tone: 'naughty', template: 'What late-night mistake is {PLAYER} 100% likely to repeat this year?' },
  { id: 'sp-nau-12', tone: 'naughty', template: 'What outfit makes {PLAYER} feel dangerously unstoppable?' },
  { id: 'sp-nau-13', tone: 'naughty', template: 'What is {PLAYER}\'s signature "I am definitely up to no good" grin caused by?' },
  { id: 'sp-nau-14', tone: 'naughty', template: 'What spicy rumor about {PLAYER} would actually turn out to be true?' },
  { id: 'sp-nau-15', tone: 'naughty', template: 'What is the quickest way to make {PLAYER} blush in public?' },
  { id: 'sp-nau-16', tone: 'naughty', template: 'What secret alias would {PLAYER} use when checking into a fancy hotel?' },
  { id: 'sp-nau-17', tone: 'naughty', template: 'What questionable midnight decision did {PLAYER} blame on "bad influence"?' },
  { id: 'sp-nau-18', tone: 'naughty', template: 'What is {PLAYER}\'s most shameless "hear me out" celebrity crush?' },
  { id: 'sp-nau-19', tone: 'naughty', template: 'What dare would {PLAYER} accept way too quickly at a house party?' },
  { id: 'sp-nau-20', tone: 'naughty', template: 'What would {PLAYER} whisper if they wanted to cause instant chaos at dinner?' },
  { id: 'sp-nau-21', tone: 'naughty', template: 'What is the real reason {PLAYER} keeps their phone face-down on the table?' }
];

export const SPOTLIGHT_FALLBACKS: string[] = [
  'Refuses to explain what happened last Friday',
  'Definitely plotting a dramatic exit right now',
  'Claims it was all for research purposes',
  'Swears there are zero witnesses left',
  'Blames everything on Mercury in retrograde',
  'Still insists it looked cooler in their head',
  'Has a suspiciously well-rehearsed alibi ready',
  'Would do it again without blinking twice'
];
