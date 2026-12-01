/* ============================================================
   MCAP PRACTICE - content (4 nonfiction reading sets + 1 maths set). ALL passages are original text.
   Inlined into index.html together with mcap.js (see inline_lessons.py). Facts + answers: CONTENT_CHECK.md.
   Passage = paras[p] = array of sentences. A sentence id is "p.s" (both 1-based), e.g. "5.3" = paragraph 5, sentence 3.
   Item types:
     ab    Part A (4 choices: a.o, right = a.ok) + Part B: tap b.n sentence(s) in the passage; right = every tap in b.ok
     mc    one choice (o, ok)               multi  pick m.n of the choices (ok = array of indexes)
     order tap the steps in order (steps listed in the CORRECT order; shown shuffled)
     fill  sentence with drop-downs (parts: strings and {o:[...],ok:i})
     typed short answer, keyword groups kw (need = groups to hit), model answer shown always
     num   typed number on the in-app keypad (ans)
   skill: ri1 proving sentence, ri2 main idea + key details, ri3 order / cause, voc word meaning, fra fractions, fac x and / facts, wp word problems
   ============================================================ */
const MC_SKILLS={
  ri1:{name:"Proving sentence",std:"RI.3.1",plain:"finding the sentence that proves your answer"},
  ri2:{name:"Main idea",std:"RI.3.2",plain:"the main idea and the key details"},
  ri3:{name:"Order and causes",std:"RI.3.3",plain:"the order of events and why things happen"},
  voc:{name:"Word meaning",std:"RI.3.4",plain:"what a word means in the sentence"},
  fra:{name:"Fractions",std:"3.NF",plain:"fraction models and comparing fractions"},
  fac:{name:"Times and divide facts",std:"3.OA",plain:"multiplication and division facts"},
  wp:{name:"Two-step word problems",std:"3.OA.8",plain:"word problems with two steps"}
};
const MC_TIPS={
  ri1:"Put your finger on the sentence that PROVES your answer. Read it again. Does it say the answer in its own words? If not, keep hunting.",
  ri2:"The main idea is what the whole passage is mostly about. Ask: what do most of the paragraphs talk about? Key details are the small facts that back it up.",
  ri3:"Hunt for clue words: first, next, then, last, and because or so. Say the steps out loud in order, then check each one in the passage.",
  voc:"Read the sentence before and after the word. Then try each choice in the word's place. Which one makes sense?",
  fra:"Look at the whole bar. The bottom number is how many EQUAL parts there are in all. The top number is how many are shaded. To compare, look at bars the same size.",
  fac:"A times fact and a divide fact can use the same three numbers. Picture equal groups, then check each equation.",
  wp:"Do it in two small steps. Write what step 1 finds. Then use that answer in step 2."
};
const MC_STRETCH=["Stand up and reach for the ceiling.","Roll your shoulders back 5 times.","Shake out your hands, then your feet.","Take 3 slow, deep breaths.","Look at something far away for 10 seconds."];

function mcBar(n,k,label){
  let r="";for(let i=0;i<n;i++){const w=260/n;r+='<rect x="'+(10+i*w).toFixed(2)+'" y="6" width="'+w.toFixed(2)+'" height="34" fill="'+(i<k?'#4361ee':'#fff')+'" stroke="#2d221c" stroke-width="2.5"/>';}
  return '<div class="mc-bar"><svg viewBox="0 0 280 46" role="img" aria-label="A bar cut into '+n+' equal parts with '+k+' shaded">'+r+'</svg>'+(label?'<small>'+label+'</small>':'')+'</div>';
}

const MC_SETS=[
{id:"r1",kind:"read",icon:"🦀",title:"Blue Crabs of the Chesapeake Bay",cap:"A blue crab walks along the muddy bottom of the bay.",topic:"Animals · Maryland",
 paras:[
  ["Many animals live in the Chesapeake Bay.","One of the best known is the blue crab.","Its scientific name means \"beautiful swimmer.\""],
  ["A blue crab has ten legs.","The two front legs are claws that grab food.","The two back legs are flat like paddles.","The crab uses them to swim sideways through the water.","Its body is blue-green on top and white underneath."],
  ["A blue crab has a hard shell on its back.","The hard shell cannot stretch.","When the crab gets bigger, the shell feels too tight.","So the crab has to grow a new one."],
  ["First, the old shell cracks open at the back.","Next, the crab slowly pulls its body out.","This is called molting.","A blue crab molts more than twenty times in its life."],
  ["Right after molting, the crab is called a soft crab.","Its new shell is thin and soft.","A soft crab cannot fight or swim away fast.","So it hides in the bay grasses to stay safe from hungry fish and birds."],
  ["After a day or two, the new shell gets hard.","Then the crab comes out of hiding.","It is bigger than before."],
  ["Many people in Maryland love blue crabs.","Watermen catch them in the bay with traps called crab pots.","Families eat steamed crabs at summer picnics.","Soft crabs are a special treat in late spring and summer."],
  ["Crabs need healthy water to grow.","Grasses on the bottom of the bay give young crabs a place to hide.","When people keep the bay clean, more crabs can grow up there.","That helps both the crabs and the people who love them."]
 ],
 items:[
  {t:"ab",skill:"ri2",q:"What is the main idea of this passage?",a:{o:["Blue crabs are the only animals in the Chesapeake Bay.","Blue crabs grow by shedding their hard shells and hiding while the new one gets hard.","Maryland families eat steamed crabs at picnics.","Blue crabs swim sideways with their paddle legs."],ok:1},
   b:{n:2,ok:["3.2","4.4"],q:"Part B: Tap the TWO sentences in the passage that best support your Part A answer."},
   tip:"The main idea covers the WHOLE passage, not just one paragraph. Which choice fits paragraphs 3, 4, 5 and 6 together?",
   why:"Paragraphs 3 to 6 are all about growing: the shell cannot stretch (3.2), so the crab molts more than twenty times (4.4)."},
  {t:"mc",skill:"voc",q:"Read paragraph 7. What does the word \"watermen\" mean?",ctx:"Watermen catch them in the bay with traps called crab pots.",o:["people who work on the water catching crabs and fish","people who swim in the bay for fun","people who build boats","people who sell crab at picnics"],ok:0,
   tip:"Look at what the watermen DO in the sentence: they catch crabs in the bay with traps.",why:"The sentence says they catch crabs in the bay with crab pots, so they work on the water."},
  {t:"ab",skill:"ri3",q:"Why does a soft crab hide in the bay grasses?",a:{o:["It wants to take a nap.","Its soft shell cannot keep it safe, so it hides from hungry animals.","It is looking for food.","It is looking for its old shell."],ok:1},
   b:{n:1,ok:["5.3"],q:"Part B: Tap the ONE sentence in the passage that best proves your Part A answer."},
   tip:"A cause tells WHY. Look for the sentence with the clue word \"cannot\" or \"so\".",
   why:"Paragraph 5 says a soft crab cannot fight or swim away fast (5.3), so it hides."},
  {t:"order",skill:"ri3",q:"Put the steps of molting in order. Tap the first step first.",steps:["The old shell cracks open at the back.","The crab slowly pulls its body out.","The soft crab hides in the bay grasses.","The new shell gets hard and the crab comes out."],
   tip:"Clue words in paragraphs 4 to 6 are First, Next, Right after, and After a day or two.",why:"Paragraph 4 gives first and next; paragraph 5 says right after molting it hides; paragraph 6 says after a day or two the shell is hard."},
  {t:"fill",skill:"ri3",q:"Fill in the sentence. Tap each box and choose.",parts:["A blue crab has to molt because its hard shell ",{o:["is too bright","cannot stretch","is too heavy"],ok:1},". After it molts, the crab is a ",{o:["soft crab","peeler fish","baby shell"],ok:0}," that hides until its new shell gets ",{o:["wet","hard","bright"],ok:1},"."],
   tip:"Reread paragraphs 3 and 5. What problem does the hard shell have, and what is the crab called right after molting?",why:"The shell cannot stretch (3.2). A crab right after molting is a soft crab (5.1). Its new shell gets hard after a day or two (6.1)."},
  {t:"typed",skill:"ri1",q:"Why is a soft crab in danger? Use a detail from paragraph 5.",para:5,kw:[["soft","shell"],["fight","swim","away","fast","escape","hurt","eat","eaten","fish","bird","protect","safe"]],need:2,
   model:"A soft crab is in danger because its new shell is soft, so it cannot fight or swim away fast from hungry fish and birds.",
   tip:"Find the sentence in paragraph 5 that says what a soft crab CANNOT do. Use those words in your answer."}
 ]},
{id:"r2",kind:"read",icon:"🌙",title:"Why Does the Moon Change Shape?",cap:"The Moon looks different on different nights.",topic:"Space",
 paras:[
  ["Look up at the night sky and you might see the Moon.","Some nights it is a big, bright circle.","Other nights it is a thin curve, like a smile."],
  ["The Moon does not make its own light.","It shines because sunlight bounces off it.","The Sun always lights up half of the Moon."],
  ["The Moon also moves.","It travels in a big circle around Earth.","It takes about a month to go all the way around."],
  ["As the Moon moves, we look at it from a new spot each night.","Sometimes we see a lot of the lit side.","Sometimes we see only a little of it.","The lit part we can see keeps changing, so the Moon seems to change shape."],
  ["The different shapes are called phases.","First comes the new moon.","We cannot see the Moon at all, because the lit side faces away from us."],
  ["A few days later, a thin crescent shows up.","Each night it gets bigger.","About a week after the new moon, we see half of the Moon lit up.","This is called the first quarter."],
  ["About two weeks after the new moon, the whole face of the Moon is bright.","This is the full moon.","After that, the lit part gets smaller each night until the new moon comes again."],
  ["The whole cycle takes about 29 days.","Then it starts over again."],
  ["People have watched the Moon for thousands of years.","Long ago, they used its changing shape to keep track of time.","That is one reason the word month sounds like the word moon.","Next time you see the Moon, try to name its shape."]
 ],
 items:[
  {t:"ab",skill:"ri2",q:"What is this passage mostly about?",a:{o:["How astronauts walk on the Moon","Why the Moon seems to change shape","Why the Sun is hot","How big the Moon is"],ok:1},
   b:{n:1,ok:["4.4"],q:"Part B: Tap the ONE sentence in the passage that best supports your Part A answer."},
   tip:"The main idea is the big idea most paragraphs share. Which sentence says it in one line?",why:"Sentence 4.4 says the Moon seems to change shape because the lit part we can see keeps changing."},
  {t:"mc",skill:"voc",q:"Read paragraph 6. What does \"crescent\" mean?",ctx:"A few days later, a thin crescent shows up. Each night it gets bigger.",o:["a thin, curved shape","a very bright star","a kind of cloud","a round ball"],ok:0,
   tip:"Go back to paragraph 1. What does the thin curve look like?",why:"Paragraph 1 says a thin curve, like a smile. A crescent is a thin, curved shape."},
  {t:"ab",skill:"ri3",q:"Why can we not see the Moon at the new moon?",a:{o:["Clouds always cover it.","The lit side faces away from us.","The Moon turns off its light.","The Moon moves behind the Sun."],ok:1},
   b:{n:2,ok:["2.3","5.3"],q:"Part B: Tap the TWO sentences in the passage that best explain your Part A answer."},
   tip:"You need one sentence about the half that is lit, and one about where that half is facing.",why:"The Sun lights up half of the Moon (2.3), and at the new moon the lit side faces away from us (5.3)."},
  {t:"order",skill:"ri3",q:"Put the phases in order, starting with the new moon.",steps:["New moon: we cannot see the Moon","A thin crescent shows up","First quarter: half is lit","Full moon: the whole face is bright"],
   tip:"Paragraphs 5 to 7 tell the phases from the new moon forward. Look for A few days later, About a week, About two weeks.",why:"Paragraph 5 is the new moon, 6 gives the crescent then the first quarter, and 7 gives the full moon."},
  {t:"fill",skill:"ri2",q:"Fill in the sentence. Tap each box and choose.",parts:["The Moon shines because ",{o:["it makes its own light","sunlight bounces off it","it is on fire"],ok:1},". It seems to change shape because we see ",{o:["different amounts of its lit side","a different Moon each night","the Sun's shadow"],ok:0}," as it moves around Earth."],
   tip:"Reread paragraphs 2 and 4.",why:"Sunlight bounces off the Moon (2.2), and the part we see lit keeps changing (4.4)."},
  {t:"typed",skill:"ri1",q:"What happens to the lit part of the Moon after the full moon? Use a detail from paragraph 7.",para:7,kw:[["smaller","less","shrink","shrinks","small","dimmer","gets"]],need:1,
   model:"After the full moon, the lit part gets smaller each night until the new moon comes again.",
   tip:"Find the sentence that starts with \"After that\" in paragraph 7."}
 ]},
{id:"r3",kind:"read",icon:"✈️",title:"Two Brothers Learn to Fly",cap:"The Wright Flyer lifts off at Kitty Hawk in 1903.",topic:"Inventions",
 paras:[
  ["Long ago, no one had ever flown in an airplane.","Many people wondered if it was even possible.","Two brothers named Wilbur and Orville Wright wanted to find out."],
  ["The Wright brothers lived in Dayton, Ohio.","They owned a shop that fixed and sold bicycles.","Wilbur was the older brother, and Orville was the younger one.","They loved building things with their hands."],
  ["First, they studied birds.","They watched how birds tilt their wings to turn in the air.","This gave them an idea for steering a flying machine."],
  ["Next, they built kites and gliders.","A glider is a plane without an engine.","They tested each one and fixed what went wrong."],
  ["Then they went to Kitty Hawk, North Carolina.","The wind there is strong and steady, and the sand is soft to land on."],
  ["Last, they built a light engine and added it to their plane.","They called the plane the Wright Flyer."],
  ["On December 17, 1903, Orville climbed on board.","The Flyer rose into the air and flew for 12 seconds.","It traveled about 120 feet, which is shorter than a football field."],
  ["The brothers took turns and flew three more times that day.","Those flights went farther.","Their flying machine worked!"],
  ["The brothers paid for their work with money from their bicycle shop.","Even after the four flights, a strong wind flipped the Flyer over and broke it.","But the brothers had shown the world that people can fly."],
  ["Today, airplanes carry people all over the world.","It all began with two brothers who kept trying."]
 ],
 items:[
  {t:"ab",skill:"ri2",q:"What is the main idea of this passage?",a:{o:["Birds are the best flyers in the world.","The Wright brothers worked step by step until they flew the first airplane.","Kitty Hawk is a windy place.","Bicycles are easy to fix."],ok:1},
   b:{n:2,ok:["4.3","8.3"],q:"Part B: Tap the TWO sentences in the passage that best support your Part A answer."},
   tip:"Pick the sentences that show the brothers trying, fixing, and finally succeeding.",why:"They tested gliders and fixed what went wrong (4.3), and in the end their flying machine worked (8.3)."},
  {t:"mc",skill:"voc",q:"Read paragraph 5. What does the word \"steady\" mean?",ctx:"The wind there is strong and steady, and the sand is soft to land on.",o:["staying about the same","stopping and starting","cold and wet","very loud"],ok:0,
   tip:"Try each choice in place of \"steady.\" Which wind would help a plane fly day after day?",why:"Steady wind keeps blowing about the same way, which helps a plane."},
  {t:"ab",skill:"ri3",q:"Why did the brothers go to Kitty Hawk?",a:{o:["They wanted to see the ocean.","The wind was strong and steady and the sand was soft to land on.","Their bicycle shop was there.","Birds lived there."],ok:1},
   b:{n:1,ok:["5.2"],q:"Part B: Tap the ONE sentence in the passage that best proves your Part A answer."},
   tip:"Look in paragraph 5 for the sentence that tells what the place was like.",why:"Sentence 5.2 tells what Kitty Hawk was like: strong, steady wind and soft sand."},
  {t:"order",skill:"ri3",q:"Put what the Wright brothers did in order. Tap the first step first.",steps:["They studied how birds turn.","They built and tested gliders.","They built an engine for their plane.","They flew the Wright Flyer for 12 seconds."],
   tip:"The clue words are First, Next, Then, Last, and On December 17.",why:"The passage goes birds (para 3), gliders (4), engine (6), flight (7)."},
  {t:"fill",skill:"ri2",q:"Fill in the sentence. Tap each box and choose.",parts:["The Wright brothers studied ",{o:["fish","birds","boats"],ok:1}," and got an idea for ",{o:["painting","steering","eating"],ok:1}," a flying machine. Their shop in Dayton fixed and sold ",{o:["bicycles","clocks","kites"],ok:0},"."],
   tip:"Reread paragraphs 2 and 3.",why:"They watched birds tilt their wings to turn (3.2, 3.3) and owned a bicycle shop (2.2)."},
  {t:"typed",skill:"ri1",q:"How do we know the brothers did not give up? Use a detail from paragraph 4.",para:4,kw:[["tested","test","fixed","fix","tried","try","again","kept","built"]],need:1,
   model:"In paragraph 4, they tested each glider and fixed what went wrong, so they kept trying.",
   tip:"Look in paragraph 4 for what they did after something went wrong."}
 ]},
{id:"r4",kind:"read",icon:"🏴",title:"The Flag That Stayed Up",cap:"The big flag flew over Fort McHenry in Baltimore.",topic:"Maryland history",
 paras:[
  ["In 1814, the United States was at war with Britain.","Ships from Britain sailed up the Chesapeake Bay toward Baltimore.","Fort McHenry stood guard at the harbor.","Baltimore was a busy port, where many ships came and went."],
  ["The fort's commander wanted a very big flag.","He wanted it so big that the enemy could see it from far away."],
  ["A Baltimore flag maker named Mary Pickersgill got the job.","Her daughter and some helpers sewed with her.","The flag was 30 feet tall and 42 feet wide.","It had 15 stars and 15 stripes.","The flag was so big that the helpers sewed it on the floor of a large brewery."],
  ["On September 13, the British ships began firing at the fort.","The battle went on all night long.","Rockets and cannon balls lit up the dark sky."],
  ["A lawyer named Francis Scott Key watched from a ship far out on the water.","He had come to ask the British to let a friend go.","He could not go ashore until the battle was over.","He could not see much in the dark."],
  ["When the sun came up on September 14, the firing stopped.","Key looked toward the fort.","The giant flag was still flying!","The fort had not given up."],
  ["Key was so happy that he wrote a poem about what he saw.","People put the poem to music.","The song was named \"The Star-Spangled Banner.\""],
  ["In 1931, the song became the national anthem of the United States.","Today, you can hear it at ball games and school events.","The real flag is now kept in a museum in Washington, D.C.","It is more than two hundred years old."]
 ],
 items:[
  {t:"ab",skill:"ri2",q:"What is the main idea of this passage?",a:{o:["Ships are bigger than forts.","A huge flag still flying after a battle led to a famous song.","Francis Scott Key was a lawyer.","Baltimore has a harbor."],ok:1},
   b:{n:1,ok:["6.3"],q:"Part B: Tap the ONE sentence in the passage that best supports your Part A answer."},
   tip:"Which choice covers the flag AND the song, not just one small fact?",why:"Sentence 6.3 shows the flag still flying, and paragraph 7 says that led to the poem and the song."},
  {t:"mc",skill:"voc",q:"Read paragraph 2. What does \"commander\" mean?",ctx:"The fort's commander wanted a very big flag. He wanted it so big that the enemy could see it from far away.",o:["the leader in charge","a flag maker","a ship","a poet"],ok:0,
   tip:"Who is in charge of the fort and decides what it needs?",why:"The commander is the leader in charge of the fort, who asks for the big flag."},
  {t:"ab",skill:"ri3",q:"Why did Francis Scott Key write his poem?",a:{o:["He was bored on the ship.","He was happy to see the flag still flying after the battle.","The British asked him to.","He wanted to sew a flag."],ok:1},
   b:{n:2,ok:["6.3","7.1"],q:"Part B: Tap the TWO sentences in the passage that best prove your Part A answer."},
   tip:"One sentence shows what he saw. The other tells how he felt and what he did.",why:"He saw the giant flag still flying (6.3), and he was so happy that he wrote a poem (7.1)."},
  {t:"order",skill:"ri3",q:"Put the events in order. Tap the first event first.",steps:["Mary Pickersgill sewed a huge flag.","British ships fired on the fort all night.","The sun came up and the flag was still flying.","Francis Scott Key wrote a poem."],
   tip:"Use the dates and clue words: the flag was made BEFORE the battle, and the poem came AFTER it.",why:"Paragraph 3 (flag), 4 (battle), 6 (morning), 7 (poem)."},
  {t:"fill",skill:"ri2",q:"Fill in the sentence. Tap each box and choose.",parts:["Mary Pickersgill made a flag that was ",{o:["30 feet tall and 42 feet wide","10 feet tall and 12 feet wide","42 feet tall and 30 feet wide"],ok:0},". Today the real flag is kept in ",{o:["the fort","a museum in Washington, D.C.","a school in Baltimore"],ok:1},"."],
   tip:"Reread paragraph 3 and the last sentence of paragraph 8.",why:"The flag was 30 feet tall and 42 feet wide (3.3), and it is kept in a museum in Washington, D.C. (8.3)."},
  {t:"typed",skill:"ri1",q:"How do we know the battle lasted all night? Use a detail from paragraph 4.",para:4,kw:[["night","dark","rocket","rockets","cannon","firing","fired","lit"]],need:1,
   model:"In paragraph 4, it says the battle went on all night long, with rockets and cannon balls lighting up the dark sky.",
   tip:"Find the sentence in paragraph 4 that tells how long the battle went on."}
 ]},
{id:"m1",kind:"math",icon:"🔢",title:"Maths: Fractions, Facts and Word Problems",cap:"10 questions · take a stretch after every 2",topic:"Maths",
 items:[
  {t:"mc",skill:"fra",q:"What fraction of the bar is shaded?",vis:mcBar(8,5),o:["3/8","5/8","5/3","8/5"],ok:1,tip:MC_TIPS.fra,why:"The bar has 8 equal parts and 5 are shaded, so 5/8."},
  {t:"mc",skill:"fra",q:"The two bars are the same size. Which comparison is true?",vis:mcBar(4,3,"3/4")+mcBar(8,3,"3/8"),o:["3/4 < 3/8","3/4 = 3/8","3/4 > 3/8","You cannot tell"],ok:2,tip:"Same number of shaded parts, but fourths are bigger pieces than eighths.",why:"The 3/4 bar has more shaded than the 3/8 bar, so 3/4 > 3/8."},
  {t:"mc",skill:"fra",q:"The two bars are the same size. The top bar shows 1/2. Which fraction does the bottom bar show?",vis:mcBar(2,1,"1/2")+mcBar(6,3),o:["2/6","3/6","1/3","3/5"],ok:1,tip:"Count the equal parts in the bottom bar, then count the shaded ones.",why:"The bottom bar has 6 equal parts with 3 shaded. 3/6 is the same amount as 1/2."},
  {t:"multi",skill:"fac",q:"Select the TWO equations that are true.",n:2,o:["6 × 4 = 24","6 × 4 = 28","24 ÷ 6 = 4","24 ÷ 4 = 8"],ok:[0,2],tip:MC_TIPS.fac,why:"6 × 4 = 24, and 24 ÷ 6 = 4 uses the same three numbers. 24 ÷ 4 is 6, not 8."},
  {t:"multi",skill:"fac",q:"Select the TWO equations where n = 6.",n:2,o:["5 × n = 30","n × 4 = 28","48 ÷ n = 8","36 ÷ n = 9"],ok:[0,2],tip:"Put 6 in for n and see if the equation is true.",why:"5 × 6 = 30 and 48 ÷ 6 = 8. In the other two, n is 7 and 4."},
  {t:"num",skill:"fac",q:"What number goes in the box? n × 7 = 56",ans:"8",tip:MC_TIPS.fac,why:"8 × 7 = 56, so n = 8."},
  {t:"num",skill:"wp",q:"A bakery packs 6 muffins in each box. It fills 7 boxes. Then it sells 15 muffins. How many muffins are left?",ans:"27",tip:MC_TIPS.wp,why:"Step 1: 6 × 7 = 42 muffins. Step 2: 42 − 15 = 27."},
  {t:"num",skill:"wp",q:"Maya has 36 stickers. She puts them equally on 4 pages. Then she adds 5 more stickers to each page. How many stickers are on each page now?",ans:"14",tip:MC_TIPS.wp,why:"Step 1: 36 ÷ 4 = 9 on each page. Step 2: 9 + 5 = 14."},
  {t:"mc",skill:"fra",q:"All the bars are the same size. Which bar shows a fraction GREATER than 1/2?",vis:mcBar(8,2,"Bar A")+mcBar(6,3,"Bar B")+mcBar(8,5,"Bar C"),o:["Bar A","Bar B","Bar C"],ok:2,tip:"1/2 means half of the bar. Is more than half shaded?",why:"Bar A is 2/8 (less than half), Bar B is 3/6 (exactly half), Bar C is 5/8 (more than half)."},
  {t:"num",skill:"wp",q:"A class has 3 rows of 8 desks. Then 5 of the desks are broken. How many desks still work?",ans:"19",tip:MC_TIPS.wp,why:"Step 1: 3 × 8 = 24 desks. Step 2: 24 − 5 = 19."}
 ]}
];
