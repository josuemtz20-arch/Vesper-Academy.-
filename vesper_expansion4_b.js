/* =====================================================================
 * VESPER · EXPANSION 4 · LOTE B  (B1 y B2, 10 lecciones)
 * ---------------------------------------------------------------------
 * Llena los huecos más flacos de B1 y B2 en leccion.html: Practice,
 * Functional English, Use of English, Business English y Grammar B2.
 * Temas elegidos para NO repetir lo que ya existe (revisado contra los
 * 267 lecciones de los 12 bancos el 2026-11-30):
 *   B1 · be used to / get used to  (used to ya existe: x2-gram-b1-used-to)
 *   B1 · conectores para contar una historia
 *   B1 · Practice: phrasal verbs de todos los días (sin get up / turn on /
 *        give up / look for, que ya están en use-b1-phrasal-verbs)
 *   B1 · hacer planes: invitar, aceptar y decir que no
 *   B1 · Business: mover una cita o una junta
 *   B2 · mixed conditionals
 *   B2 · Practice: en la junta — abrir, proponer, resumir, repartir tareas
 *        (interrumpir y estar en desacuerdo ya existen)
 *   B2 · collocations de trabajo (sin meet a deadline / apply for / make-do)
 *   B2 · dar y recibir feedback con tacto
 *   B2 · Business: negociar
 *
 * Ejercicios: multiple_choice, word_order y, en cada lección, dos de otro
 * tipo (fill_blank, true_false, matching o find_error); sin audio.
 * Esquema: el de vesper_lessons.js. Se fusiona con
 * VESPER_EXPANSION4_B.merge(L, ORDER), y cada lección entra en su
 * escalera del mapa donde dice PLACE (abajo). La respuesta correcta está
 * repartida y ninguna lección repite la secuencia de otra.
 * ===================================================================== */
window.VESPER_EXPANSION4_B = (function () {

  var L = {

    /* ============================ B1 ============================ */

    "x4-b-b1-be-used-to": {
      lessonId: "x4-b-b1-be-used-to", level: "B1", track: "Use of English", topic: "dailylife", skill: "use", tipo: "aprende",
      title: "be used to / get used to", xpReward: 50, mascotState: "explaining", nextLessonId: "lvl-b1-vocab-money",
      explanation: {
        body: "be used to + -ing = something is normal for you now (I'm used to waking up early). get used to + -ing = the process of it becoming normal (I'm getting used to the traffic). Don't confuse them with used to + base verb, which is a past habit that stopped (I used to smoke).",
        examples: [
          { en: "I'm used to working from home.", es: "It's normal for me now." },
          { en: "I'm still getting used to the traffic in Monterrey.", es: "It's becoming normal, little by little." },
          { en: "I used to take the bus. Now I ride a bike.", es: "A past habit that stopped." }
        ],
        sections: [
          { kind: "intro", body: "You move from Puebla to Mexico City, start a new job or change to the night shift. You need to say that something is already normal for you… or that it isn't yet. In English we say this with be used to and get used to. They look like used to (things you did in the past), but they mean something different." },
          { kind: "regla", body: "used to + base verb = a past habit or state that stopped: I used to live with my parents.\nbe used to + -ing (or a noun) = it's normal for me now: I'm used to waking up at 5.\nget used to + -ing (or a noun) = the process of change: I'm getting used to living alone.\nAfter be used to and get used to, the verb takes -ing, because this \"to\" is a preposition, not part of an infinitive." },
          { kind: "expresiones", items: [
              { en: "I'm used to it.", es: "It's normal for me now." },
              { en: "I'm not used to the cold yet.", es: "The cold still feels strange to me." },
              { en: "You'll get used to it.", es: "It will feel normal soon (a friendly thing to say)." },
              { en: "It took me a year to get used to driving on the highway.", es: "The process took a year." },
              { en: "Are you used to working in English?", es: "Question: is it normal for you?" }
            ] },
          { kind: "ejemplos", items: [
              { en: "Daniela moved from Mérida to Toronto for her master's degree.", es: "The situation: a big change." },
              { en: "At first, she wasn't used to the snow. She had never seen it before.", es: "be used to in the past: it wasn't normal then." },
              { en: "In Mérida she used to have dinner at nine.", es: "used to + base verb: an old habit." },
              { en: "Now she's getting used to having dinner at six, like her roommates.", es: "get used to + -ing: the process." },
              { en: "After two winters, she's used to wearing three layers of clothes.", es: "be used to + -ing: normal now." }
            ] },
          { kind: "errores", items: [
              { no: "I'm used to wake up early.", si: "I'm used to waking up early.", pq: "After be used to, use the -ing form." },
              { no: "I'm getting used to live alone.", si: "I'm getting used to living alone.", pq: "get used to also takes -ing." },
              { no: "I use to work on Saturdays.", si: "I usually work on Saturdays.", pq: "For present habits use usually; used to is only for the past. (Spanish \"suelo\" tempts you to say \"I use to\".)" }
            ] },
          { kind: "resumen", body: "used to + verb = true before, not now · be used to + -ing = normal for me now · get used to + -ing = becoming normal." },
          { kind: "puente", body: "Think of one thing you're used to and one thing you're still getting used to. Now let's practice." }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "You've worked the night shift for ten years. You say: \"I ___ working at night.\"", options: ["am used to", "used to", "was using to"], correctIndex: 0, explanation: "It's normal for you now: be used to + -ing → I'm used to working at night." },
        { type: "multiple_choice", question: "I moved to Monterrey in March, and I'm still ___ the heat.", options: ["used to", "getting used to", "use to"], correctIndex: 1, explanation: "It's a process that is still happening: getting used to + noun." },
        { type: "multiple_choice", question: "When I was a kid, I ___ play soccer in the street every afternoon.", options: ["am used to", "was used to", "used to"], correctIndex: 2, explanation: "A past habit that stopped: used to + base verb (play)." },
        { type: "find_error", question: "Find the mistake.", segments: ["She's ", { u: "used to" }, " ", { u: "drive" }, " in ", { u: "heavy" }, " traffic."], correctIndex: 1, correction: "driving (be used to + -ing)", explanation: "be used to + -ing: She's used to driving." },
        { type: "multiple_choice", question: "\"I'm not used to spicy food.\" ¿Qué significa?", options: ["Antes comía picante y ya no lo como.", "Nunca voy a probar la comida picante en mi vida.", "El picante todavía no es normal para mí."], correctIndex: 2, explanation: "not used to = it isn't normal for me yet." },
        { type: "fill_blank", sentence: "Did you ___ live with your parents before you got married?", answers: ["use to"], hint: "did + ___ (a past habit)", explanation: "In questions with did, the -d disappears: Did you use to...?" },
        { type: "multiple_choice", question: "— How's the new job?\n— Good, but I ___ getting up at 5 a.m. yet.", options: ["'m not used to", "didn't used to", "don't use to"], correctIndex: 0, explanation: "It isn't normal for you yet: I'm not used to getting up..." },
        { type: "word_order", words: ["new", "getting", "I'm", "to", "schedule", "still", "my", "used"], correctOrder: ["I'm", "still", "getting", "used", "to", "my", "new", "schedule"], hint: "be + still + getting used to + noun." },
        { type: "word_order", words: ["used", "worry", "it", "you'll", "Don't", "get", "to"], correctOrder: ["Don't", "worry", "you'll", "get", "used", "to", "it"], hint: "Imperative first, then you'll + get used to + it." }
      ]
    },

    "x4-b-b1-story-connectors": {
      lessonId: "x4-b-b1-story-connectors", level: "B1", track: "Use of English", topic: "dailylife", skill: "use", tipo: "aprende",
      title: "Telling a story: first, suddenly, in the end", xpReward: 50, mascotState: "explaining", nextLessonId: "x4-b-b1-making-plans",
      explanation: {
        body: "Time connectors for telling a story: First / At first (beginning), Then / After that (sequence), Suddenly (something unexpected), While + a long action, As soon as (immediately after), In the end / Eventually (the ending).",
        examples: [
          { en: "While I was waiting for the Metrobús, it started to rain.", es: "While + long action, then a short action." },
          { en: "Suddenly, the lights went out.", es: "Something unexpected." },
          { en: "In the end, we got there two hours late.", es: "How the story finished." }
        ],
        sections: [
          { kind: "intro", body: "On Monday at the office someone asks you, \"How was your weekend?\" and you have a great story: the trip to Valle de Bravo, the flat tire, your cousin's wedding. To make it clear, you need time connectors: they show what happened first, what interrupted it and how it ended." },
          { kind: "regla", body: "Beginning: First, / At first, (when the situation changes later) / One day,\nSequence: Then, / After that, / Next,\nSomething unexpected: Suddenly, / All of a sudden,\nAt the same time: while + a long action (while I was driving) and when + a short action (when the tire blew)\nImmediately after: As soon as + clause (as soon as I got home)\nEnding: In the end, / Finally, / Eventually, (after a long time or a lot of effort)\nWhile and as soon as need a full clause: subject + verb." },
          { kind: "expresiones", items: [
              { en: "At first, I didn't like my new job, but now I love it.", es: "At first = the situation changed later." },
              { en: "After that, we stopped for tacos.", es: "The next step in the story." },
              { en: "All of a sudden, my phone died.", es: "= Suddenly." },
              { en: "As soon as I got home, I called my mom.", es: "Immediately after I got home." },
              { en: "Eventually, I found my keys in the fridge.", es: "After a long search." }
            ] },
          { kind: "ejemplos", items: [
              { en: "First, we left Mexico City at six in the morning.", es: "Beginning." },
              { en: "While we were driving through Toluca, we heard a loud noise.", es: "Long action + short action." },
              { en: "Suddenly, the car started to shake. We had a flat tire!", es: "The surprise." },
              { en: "After that, a truck driver stopped and helped us change it.", es: "Sequence." },
              { en: "In the end, we arrived just in time for lunch by the lake.", es: "The ending." }
            ] },
          { kind: "errores", items: [
              { no: "At the end, we won the game.", si: "In the end, we won the game.", pq: "In the end = finally, at the end of the story. Use at the end of + a thing (at the end of the movie). Spanish \"al final\" covers both." },
              { no: "While I arrived, the meeting started.", si: "When I arrived, the meeting started.", pq: "while goes with a long action; for a short action, use when." },
              { no: "Eventually I'll go to the party, if I have time.", si: "Maybe I'll go to the party, if I have time.", pq: "eventually means \"in the end, after some time\", not \"maybe\" or \"occasionally\" like Spanish \"eventualmente\"." }
            ] },
          { kind: "resumen", body: "First / At first → Then / After that → Suddenly → while (long) / when (short) → As soon as → In the end / Eventually." },
          { kind: "puente", body: "Think of the last funny story you told at a family party. Which connectors would you use to tell it in English?" }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "___ I was cooking, my phone rang.", options: ["While", "Then", "In the end"], correctIndex: 0, explanation: "while + a long action (was cooking), interrupted by a short one (rang)." },
        { type: "multiple_choice", question: "We waited for the bus for an hour. ___, it arrived.", options: ["As soon as", "Eventually", "While"], correctIndex: 1, explanation: "Eventually = in the end, after a long time." },
        { type: "multiple_choice", question: "___, I hated the traffic in Guadalajara, but now I don't mind it.", options: ["Suddenly", "As soon as", "At first"], correctIndex: 2, explanation: "At first = at the beginning, when the situation changes later." },
        { type: "multiple_choice", question: "Choose the best ending: \"As soon as I got to the office, ...\"", options: ["I turned on my computer.", "while I was having breakfast.", "in the end of the day."], correctIndex: 0, explanation: "As soon as + clause, then another full clause: I turned on my computer." },
        { type: "find_error", question: "Find the mistake.", segments: [{ u: "At the end" }, ", we ", { u: "found" }, " a parking spot ", { u: "near" }, " the stadium."], correctIndex: 0, correction: "In the end (= finally)", explanation: "In the end = finally, after a lot of time or problems. At the end needs of: at the end of the day." },
        { type: "multiple_choice", question: "Put the story in order: (1) After that, we had dinner. (2) First, we went to the movies. (3) In the end, we got home at midnight.", options: ["1 – 2 – 3", "2 – 1 – 3", "3 – 2 – 1"], correctIndex: 1, explanation: "First → After that → In the end." },
        { type: "true_false", statement: "In \"My boss was talking about the budget. Suddenly, the fire alarm went off!\", suddenly shows that something happened quickly and by surprise.", answer: true, explanation: "Suddenly = quickly and unexpectedly. It interrupts the action in progress." },
        { type: "word_order", words: ["out", "lights", "Suddenly", "went", "the"], correctOrder: ["Suddenly", "the", "lights", "went", "out"], hint: "Suddenly + subject + verb + particle." },
        { type: "word_order", words: ["started", "were", "it", "While", "rain", "driving", "to", "we"], correctOrder: ["While", "we", "were", "driving", "it", "started", "to", "rain"], hint: "Two actions: one in progress, and one that interrupts it." }
      ]
    },

    "x4-b-b1-phrasal-everyday": {
      lessonId: "x4-b-b1-phrasal-everyday", level: "B1", track: "Practice", topic: "dailylife", skill: "use", tipo: "practica",
      title: "Practice: everyday phrasal verbs", xpReward: 48, mascotState: "explaining", nextLessonId: "use-b1-collocations",
      explanation: {
        body: "Practice with phrasal verbs you use every week at home and at work: run out of (have none left), pick up (collect someone or something), drop off (take someone or something to a place and leave them), put off (postpone), figure out (understand how something works), turn down (say no to an offer; lower the volume), show up (arrive, appear), end up (finally do something you didn't plan) and catch up (talk to get up to date). Think about your week: dropping the kids off at school, running out of gas, putting off the dentist.",
        examples: [
          { en: "We ran out of coffee, so I'm going to the store.", es: "run out of = have none left" },
          { en: "Can you pick up the kids at two?", es: "pick up = go and get them" },
          { en: "I'll drop you off at the metro station.", es: "drop off = take you there and leave you" },
          { en: "I keep putting off my dentist appointment.", es: "put off = postpone" },
          { en: "I can't figure out how this app works.", es: "figure out = understand" },
          { en: "She turned down the job because she didn't want to move.", es: "turn down = say no to" },
          { en: "We wanted sushi, but we ended up eating tacos al pastor.", es: "end up + -ing = not the plan, but it happened" },
          { en: "Let's catch up over coffee next week.", es: "catch up = talk about what's new" }
        ]
      },
      exercises: [
        { type: "fill_blank", sentence: "We ran out ___ milk, so I'm going to the OXXO.", answers: ["of"], hint: "run out ___ + thing", explanation: "run out of something = have no more of it." },
        { type: "multiple_choice", question: "Can you ___ the kids at school at two? I have a meeting.", options: ["turn down", "pick up", "put off"], correctIndex: 1, explanation: "pick up = go and collect someone." },
        { type: "multiple_choice", question: "I keep ___ my dentist appointment. I'm scared!", options: ["putting off", "dropping off", "figuring out"], correctIndex: 0, explanation: "put off = postpone." },
        { type: "multiple_choice", question: "She got a job offer in Querétaro, but she ___ because she didn't want to move.", options: ["turned it down", "ended it up with", "caught it up"], correctIndex: 0, explanation: "turn down an offer = say no to it. With a pronoun: turn it down." },
        { type: "multiple_choice", question: "The meeting was at nine, but Carlos ___ at 9:40.", options: ["picked up", "ran out", "showed up"], correctIndex: 2, explanation: "show up = arrive, appear (often late or without warning)." },
        { type: "multiple_choice", question: "We planned to stay home, but we ___ going to a karaoke bar until 2 a.m.", options: ["dropped off", "ended up", "figured out"], correctIndex: 1, explanation: "end up + -ing = finally do something you didn't plan." },
        { type: "matching", instruction: "Match each phrasal verb with its meaning.", pairs: [ { l: "figure out", r: "understand how something works" }, { l: "put off", r: "postpone" }, { l: "show up", r: "arrive" }, { l: "turn down", r: "say no to an offer" } ], explanation: "All four are in the lesson: figure out an app, put off the dentist, show up late, turn down a job." },
        { type: "multiple_choice", question: "Please ___ the music. The baby is sleeping.", options: ["put it away", "show up", "turn down"], correctIndex: 2, explanation: "turn down = lower the volume." },
        { type: "word_order", words: ["the", "drop", "off", "at", "Can", "metro", "me", "you"], correctOrder: ["Can", "you", "drop", "me", "off", "at", "the", "metro"], hint: "With a pronoun, it goes in the middle: drop me off. Question: Can you + verb...?" },
        { type: "word_order", words: ["coffee", "catch", "next", "over", "Let's", "week", "up"], correctOrder: ["Let's", "catch", "up", "over", "coffee", "next", "week"], hint: "Let's + catch up + over coffee + time." }
      ]
    },

    "x4-b-b1-making-plans": {
      lessonId: "x4-b-b1-making-plans", level: "B1", track: "Functional English", topic: "social", skill: "use", tipo: "aprende",
      title: "Making plans: inviting, accepting and saying no", xpReward: 50, mascotState: "explaining", nextLessonId: "x3-b1-use-phrasal-verbs",
      explanation: {
        body: "Inviting: Are you free on...? / Would you like to + verb? Suggesting: How about + -ing? / Why don't we + verb? Accepting: I'd love to! / Count me in. Saying no politely: I'd love to, but... / I'm afraid I'm busy. / Can I take a rain check?",
        examples: [
          { en: "Are you free on Saturday?", es: "Asking if someone is available." },
          { en: "I'd love to, but I can't. I have plans.", es: "A polite no with a reason." },
          { en: "How about going to the movies?", es: "A suggestion: How about + -ing." }
        ],
        sections: [
          { kind: "intro", body: "A coworker invites you to a carne asada on Saturday, a friend wants to go to the movies, and you already have your cousin's wedding. Inviting, accepting and saying no without sounding rude is everyday English, in person and on WhatsApp." },
          { kind: "regla", body: "Inviting: Are you free on Saturday? / Would you like to + verb? / Do you want to + verb? (more casual)\nSuggesting: How about + -ing? / Why don't we + verb? / Let's + verb.\nAccepting: I'd love to! / Sounds great! / Count me in.\nSaying no politely: I'd love to, but I can't. I have... / I'm afraid I'm busy that day. / Can I take a rain check? (= can we do it another time?)\nWhen you say no, give a short reason and, if you can, suggest another day: Maybe next weekend?" },
          { kind: "vocab", items: [
              { en: "free", es: "available, with no plans" },
              { en: "busy", es: "with a lot to do, not available" },
              { en: "plans", es: "things you have already arranged" },
              { en: "invite", es: "ask someone to come" },
              { en: "Count me in.", es: "I'll be there." },
              { en: "a rain check", es: "an invitation for another time" },
              { en: "Sounds good.", es: "I agree, that's fine." }
            ] },
          { kind: "ejemplos", items: [
              { en: "Andrés: Hey! Are you free on Saturday? We're having a carne asada at my place.", es: "The invitation." },
              { en: "Sofía: I'd love to, but I can't. It's my cousin's wedding.", es: "A polite no with a reason." },
              { en: "Andrés: No worries! How about Sunday? We're watching the game.", es: "A new suggestion." },
              { en: "Sofía: Sounds great. Count me in! Should I bring anything?", es: "Accepting." },
              { en: "Andrés: Just bring some tortillas!", es: "A friendly answer." }
            ] },
          { kind: "errores", items: [
              { no: "How about go to the movies?", si: "How about going to the movies?", pq: "How about takes -ing." },
              { no: "Would you like come?", si: "Would you like to come?", pq: "Would you like + to + verb." },
              { no: "I can't, I have a compromise.", si: "I can't, I have other plans.", pq: "A compromise is an agreement where both sides give something. For your schedule, say plans or another commitment (Spanish \"compromiso\" is a false friend)." }
            ] },
          { kind: "resumen", body: "Invite: Are you free...? / Would you like to...? · Suggest: How about + -ing? / Why don't we...? · Accept: I'd love to! / Count me in. · Say no: I'd love to, but... + reason + another day." },
          { kind: "puente", body: "Imagine a coworker invites you to their birthday party. How do you accept? And how do you say no politely?" }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "Your friend asks: \"Would you like to come to my birthday dinner on Friday?\" You want to go. You say:", options: ["I'd love to, but I can't.", "I'd love to! What time?", "I'm afraid I'm busy that night."], correctIndex: 1, explanation: "To accept: I'd love to! plus a question to keep the conversation going." },
        { type: "multiple_choice", question: "How about ___ to the lucha libre on Tuesday?", options: ["going", "go", "to go"], correctIndex: 0, explanation: "How about + -ing." },
        { type: "multiple_choice", question: "Which is the most polite way to say no?", options: ["No. I'm busy. I can't go anywhere this week.", "No, I don't want to go to that, sorry.", "I'm afraid I can't. I have to work late."], correctIndex: 2, explanation: "I'm afraid I can't + a short reason sounds friendly." },
        { type: "multiple_choice", question: "\"Can I take a rain check?\" means:", options: ["¿Lo dejamos para otra ocasión?", "¿Crees que va a llover?", "¿Me pasas la cuenta, por favor?"], correctIndex: 0, explanation: "take a rain check = accept the invitation for another day." },
        { type: "multiple_choice", question: "Why don't we ___ at the café near the office?", options: ["to meet", "meet", "meeting"], correctIndex: 1, explanation: "Why don't we + base verb." },
        { type: "matching", instruction: "Match each phrase with what it does.", pairs: [ { l: "Count me in!", r: "Yes, I'll be there." }, { l: "I'd love to!", r: "Accept happily" }, { l: "I'm afraid I can't.", r: "Say no politely" }, { l: "Why don't we...?", r: "Make a suggestion" } ], explanation: "Count me in = I'll be there. I'm afraid I can't is the polite no." },
        { type: "find_error", question: "Find the mistake.", segments: ["I ", { u: "can't" }, " go on Friday. I ", { u: "have" }, " a ", { u: "compromise" }, "."], correctIndex: 2, correction: "other plans", explanation: "False friend: \"tengo un compromiso\" = I have other plans. A compromise is an agreement where both sides give a little." },
        { type: "word_order", words: ["afternoon", "free", "you", "Saturday", "Are", "on"], correctOrder: ["Are", "you", "free", "on", "Saturday", "afternoon"], hint: "Question: Are you + free + on + day + part of the day?" },
        { type: "word_order", words: ["have", "us", "to", "Would", "with", "lunch", "you", "like"], correctOrder: ["Would", "you", "like", "to", "have", "lunch", "with", "us"], hint: "Would you like + to + verb + ...?" },
        { type: "word_order", words: ["work", "but", "to", "I'd", "have", "love", "I", "to"], correctOrder: ["I'd", "love", "to", "but", "I", "have", "to", "work"], hint: "I'd love to, but + I have to + verb." }
      ]
    },

    "x4-b-b1-reschedule": {
      lessonId: "x4-b-b1-reschedule", level: "B1", track: "Business English", topic: "business", skill: "use", tipo: "practica",
      title: "Business: rescheduling a meeting", xpReward: 52, mascotState: "explaining", nextLessonId: "x2-use-b1-phrasal-verbs-2",
      explanation: {
        body: "Practice for changing the date of a meeting, an appointment with a client or a call on Teams or Zoom. Asking for a change: I'm afraid something has come up. / Would it be possible to move our meeting to...? / Could we push it back to 4 p.m.? (later) / Could we bring it forward to Monday? (earlier) Suggesting a time: Does Thursday work for you? / How does 10 a.m. sound? / I'm available any time after three. Confirming: Thursday works for me. / I'll send you an updated invite. / Sorry for the short notice.",
        examples: [
          { en: "I'm afraid something has come up, and I can't make our call at eleven.", es: "A professional way to cancel without too many details." },
          { en: "Would it be possible to move our meeting to Friday?", es: "A very polite request." },
          { en: "Could we push it back to four?", es: "push back = later" },
          { en: "Could we bring it forward to Monday?", es: "bring forward = earlier" },
          { en: "Does Thursday work for you?", es: "Suggesting a new day." },
          { en: "Thursday works for me. I'll send you an updated invite.", es: "Confirming and closing." },
          { en: "Sorry for the short notice.", es: "Apologizing for telling them late." }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "Something urgent happened and you can't make the 11 a.m. call. The best way to start your message:", options: ["Sorry, I forgot our call completely.", "I'm afraid something has come up.", "I can't do it. Change the call."], correctIndex: 1, explanation: "Something has come up = something unexpected happened. It's professional and doesn't give too many details." },
        { type: "true_false", statement: "\"Could we push the meeting back to four?\" means the meeting will be earlier.", answer: false, explanation: "push back = later. bring forward = earlier." },
        { type: "multiple_choice", question: "\"Could we bring it forward to Monday?\" The new date is:", options: ["after the original date", "the same as the original date", "before the original date"], correctIndex: 2, explanation: "bring forward = move to an earlier time." },
        { type: "fill_blank", sentence: "Does Thursday ___ for you?", answers: ["work"], hint: "One short verb: ___ for you = is good for you", explanation: "Does Thursday work for you? After does, use the base form: work." },
        { type: "multiple_choice", question: "Your client writes: \"How does 10 a.m. sound?\" You agree:", options: ["I sound good at 10.", "10 a.m. works for me.", "10 a.m. sounds for me."], correctIndex: 1, explanation: "To accept a time: That works for me." },
        { type: "multiple_choice", question: "You and your client agreed on a new time. You finish with:", options: ["I'll send you a new meeting yesterday.", "You send me the time, OK?", "I'll send you an updated invite."], correctIndex: 2, explanation: "You confirm that you'll send the invitation with the new time." },
        { type: "multiple_choice", question: "Which email subject is the most professional?", options: ["New time for Friday's meeting", "Meeting change???", "hey, quick thing about the thing"], correctIndex: 0, explanation: "A clear subject line says what the email is about." },
        { type: "word_order", words: ["Friday", "be", "to", "meeting", "it", "move", "possible", "our", "Would", "to"], correctOrder: ["Would", "it", "be", "possible", "to", "move", "our", "meeting", "to", "Friday"], hint: "Would it be possible + to + verb...?" },
        { type: "word_order", words: ["notice", "for", "short", "Sorry", "the"], correctOrder: ["Sorry", "for", "the", "short", "notice"], hint: "Apologize for telling them late." },
        { type: "word_order", words: ["three", "any", "available", "after", "I'm", "time"], correctOrder: ["I'm", "available", "any", "time", "after", "three"], hint: "I'm available + any time + after + time." }
      ]
    },

    /* ============================ B2 ============================ */

    "x4-b-b2-mixed-conditionals": {
      lessonId: "x4-b-b2-mixed-conditionals", level: "B2", track: "Grammar", topic: "grammar", skill: "grammar", tipo: "aprende",
      title: "Mixed conditionals: when the past changes the present", xpReward: 60, mascotState: "explaining", nextLessonId: "x3-b2-grammar-adjective-order",
      explanation: {
        body: "Past → present: If + past perfect, would + base verb (If I had studied engineering, I would be an engineer now). Present → past: If + past simple, would have + past participle (If I spoke better English, I would have gotten that job).",
        examples: [
          { en: "If I had saved money in my twenties, I wouldn't be worried about rent now.", es: "A past action with a present result." },
          { en: "If I weren't so shy, I would have talked to her at the party.", es: "A present fact with a past result." }
        ],
        sections: [
          { kind: "intro", body: "\"If I had taken that job in Monterrey, I would live there now.\" When a different past would change your life today, you can mix conditionals in English. This is called a mixed conditional, and it's the natural way to talk about life decisions: the degree you chose, the city you moved to, the job you said no to." },
          { kind: "regla", body: "Type 1, past → present: If + past perfect, would + base verb. If I had studied engineering, I would be an engineer now.\nType 2, present → past: If + past simple, would have + past participle. If I spoke better English, I would have gotten that job last year. (Something that is always true explains what happened.)\nClues: now, today and still mark the present part; yesterday, last year and in 2019 mark the past part.\nNever use would in the if-clause." },
          { kind: "expresiones", title: "Compare the four", items: [
              { en: "If I had taken the job, I would have moved to Monterrey.", es: "Third conditional: past → past." },
              { en: "If I had taken the job, I would live in Monterrey now.", es: "Mixed 1: past → present." },
              { en: "If I were braver, I would have taken the job.", es: "Mixed 2: present → past." },
              { en: "If I were braver, I would take the job.", es: "Second conditional: present → present." }
            ] },
          { kind: "ejemplos", items: [
              { en: "If she hadn't moved to Vancouver, she wouldn't speak English so well today.", es: "Past → present (today)." },
              { en: "If we had left earlier, we would be at the beach right now.", es: "Past → present (right now)." },
              { en: "If I hadn't started this course, I wouldn't understand this sentence.", es: "Past → present." },
              { en: "If he were more organized, he wouldn't have missed the flight to Cancún.", es: "Present (his personality) → past (the flight)." },
              { en: "If I didn't love my job, I would have quit years ago.", es: "Present → past (years ago)." }
            ] },
          { kind: "errores", items: [
              { no: "If I would have studied more, I would be a doctor now.", si: "If I had studied more, I would be a doctor now.", pq: "No would in the if-clause; use had + past participle." },
              { no: "If I had studied medicine, I would have been a doctor now.", si: "If I had studied medicine, I would be a doctor now.", pq: "With now, the result is present: would + base verb." },
              { no: "If I spoke English, I would got the promotion.", si: "If I spoke English, I would have gotten the promotion.", pq: "For a past result: would have + past participle." }
            ] },
          { kind: "resumen", body: "Past → present: If + had + past participle, would + verb (now). Present → past: If + past simple, would have + past participle (last year)." },
          { kind: "puente", body: "Think of a decision you made years ago. What would be different today if you had decided something else?" }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "If I ___ the 7 a.m. bus, I wouldn't be late now.", options: ["would have taken", "had taken", "have taken"], correctIndex: 1, explanation: "Past → present: If + had + past participle, would + verb." },
        { type: "multiple_choice", question: "If she had accepted the offer in Toronto, she ___ in Canada now.", options: ["would live", "would have lived", "lives"], correctIndex: 0, explanation: "With now, the result is present: would live." },
        { type: "multiple_choice", question: "If I weren't afraid of flying, I ___ to my cousin's wedding in Cancún last month.", options: ["would go", "went", "would have gone"], correctIndex: 2, explanation: "Present (afraid of flying) → past (last month): would have gone." },
        { type: "multiple_choice", question: "Which sentence means \"He didn't save money, so he's worried now\"?", options: ["If he had saved money, he wouldn't be worried now.", "If he saved money, he wouldn't have been worried.", "If he saves some money, he won't be so worried now."], correctIndex: 0, explanation: "Past (he didn't save) → present (he's worried)." },
        { type: "find_error", question: "Find the mistake.", segments: ["If I ", { u: "would have known" }, ", I ", { u: "would be" }, " there ", { u: "now" }, "."], correctIndex: 0, correction: "had known", explanation: "No would in the if-clause: If I had known (past), I would be there now (present)." },
        { type: "true_false", statement: "\"If Ana were more patient, she wouldn't have argued with her boss\" means Ana is patient and didn't argue with anyone.", answer: false, explanation: "The opposite: Ana isn't very patient (now), and she argued with her boss (past)." },
        { type: "multiple_choice", question: "If we ___ the GPS, we wouldn't be lost right now.", options: ["used to", "would use", "had used"], correctIndex: 2, explanation: "Past → present (right now): had used." },
        { type: "multiple_choice", question: "If I hadn't started learning English, ...", options: ["I won't be doing this English lesson right now.", "I wouldn't be doing this lesson right now.", "I wouldn't have be doing this lesson now."], correctIndex: 1, explanation: "Result in the present: would (not) + verb." },
        { type: "word_order", words: ["car", "had", "would", "now", "If", "I", "have", "saved", "a", "more", "I"], correctOrder: ["If", "I", "had", "saved", "more", "I", "would", "have", "a", "car", "now"], hint: "If + had + past participle, would + base verb + now." },
        { type: "word_order", words: ["understood", "French", "she", "If", "the", "spoke", "she", "have", "movie", "would"], correctOrder: ["If", "she", "spoke", "French", "she", "would", "have", "understood", "the", "movie"], hint: "If + past simple, would have + past participle." }
      ]
    },

    "x4-b-b2-meeting-practice": {
      lessonId: "x4-b-b2-meeting-practice", level: "B2", track: "Practice", topic: "business", skill: "use", tipo: "practica",
      title: "Practice: in the meeting — proposing, summarizing and assigning tasks", xpReward: 58, mascotState: "explaining", nextLessonId: "x4-b-b2-work-collocations",
      explanation: {
        body: "Practice for taking part in a work meeting in English, in person or on Zoom. You already practiced interrupting and disagreeing in other lessons; here you practice the start and the end. Opening: Let's get started. / The main goal today is to... Proposing: I'd like to suggest that we... / What if we...? Asking for input: What's your take on this? / Does anyone have any concerns? Clarifying: Just to clarify, do you mean...? Summarizing: So, to recap... / Let me sum up where we are. Assigning tasks: Who's going to take care of...? / I can take that on. / Let's touch base on Friday.",
        examples: [
          { en: "Let's get started. The main goal today is to choose a new supplier in Guadalajara.", es: "Opening the meeting." },
          { en: "I'd like to suggest that we test two suppliers for a month.", es: "Proposing." },
          { en: "Mariana, what's your take on this?", es: "Asking someone for their opinion." },
          { en: "Just to clarify, do you mean we'd cut the budget by ten percent?", es: "Checking you understood." },
          { en: "So, to recap: we launch in March, and Luis is handling the budget.", es: "Summarizing decisions." },
          { en: "Who's going to update the client? — I can take that on.", es: "Assigning and volunteering." },
          { en: "Let's touch base on Friday.", es: "Agreeing to talk again briefly." }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "You are leading the meeting. The first thing you say:", options: ["Let's get started. The main goal today is to choose a supplier.", "So, to recap, we chose a new supplier and Luis has the whole budget.", "I can take that on, and I'll send it to everyone on Friday."], correctIndex: 0, explanation: "To open: Let's get started + the goal of the meeting." },
        { type: "multiple_choice", question: "A quiet colleague hasn't said anything. You invite her to participate:", options: ["Mariana, you need to say something right now, please.", "Why are you so quiet, Mariana?", "What's your take on this, Mariana?"], correctIndex: 2, explanation: "What's your take on this? asks for her opinion in a friendly way." },
        { type: "multiple_choice", question: "\"Just to clarify, do you mean we'd cut the budget by 10%?\" The speaker wants to:", options: ["end the meeting early", "check that they understood correctly", "disagree strongly with the idea that was proposed"], correctIndex: 1, explanation: "Just to clarify = check that you understood correctly." },
        { type: "multiple_choice", question: "Someone asks: \"Who's going to update the client?\" You volunteer:", options: ["I can take that on.", "I take it off.", "It's taking me on, don't worry."], correctIndex: 0, explanation: "take on = accept responsibility for a task." },
        { type: "multiple_choice", question: "Which phrase summarizes what the group decided?", options: ["What if we launched in March and gave Luis the whole budget?", "Does anyone have any concerns about launching the product in March?", "So, to recap: we launch in March, and Luis has the budget."], correctIndex: 2, explanation: "So, to recap... summarizes the decisions." },
        { type: "matching", instruction: "Match each meeting phrase with its meaning.", pairs: [ { l: "touch base", r: "talk briefly again" }, { l: "take that on", r: "accept a task" }, { l: "to recap", r: "to summarize" }, { l: "What's your take?", r: "What's your opinion?" } ], explanation: "Four phrases from the lesson: touch base, take on, recap, What's your take?" },
        { type: "fill_blank", sentence: "I'd like to suggest that we ___ the launch until April.", answers: ["postpone", "delay", "put off"], hint: "Verb meaning «move to a later date». Careful with the form after «suggest that».", explanation: "suggest that + subject + base verb: that we postpone." },
        { type: "word_order", words: ["timeline", "any", "Does", "about", "have", "concerns", "the", "anyone"], correctOrder: ["Does", "anyone", "have", "any", "concerns", "about", "the", "timeline"], hint: "Question: Does anyone have + any concerns + about...?" },
        { type: "word_order", words: ["are", "sum", "where", "Let", "we", "me", "up"], correctOrder: ["Let", "me", "sum", "up", "where", "we", "are"], hint: "Offer a short summary of the meeting so far." }
      ]
    },

    "x4-b-b2-work-collocations": {
      lessonId: "x4-b-b2-work-collocations", level: "B2", track: "Use of English", topic: "work", skill: "use", tipo: "aprende",
      title: "Work collocations: raise a concern, reach an agreement", xpReward: 60, mascotState: "explaining", nextLessonId: "biz-b2-presentations",
      explanation: {
        body: "Work collocations are verb + noun pairs that always go together: raise a concern, reach an agreement, take the lead, run a project, set priorities, carry out a survey, draw up a plan, keep track of, handle a complaint, launch a product.",
        examples: [
          { en: "I'd like to raise a concern about the delivery dates.", es: "raise a concern = say you're worried about something" },
          { en: "We finally reached an agreement with the supplier.", es: "reach an agreement = agree after discussing" }
        ],
        sections: [
          { kind: "intro", body: "At work, natural English comes in chunks: you don't \"make a concern\", you raise a concern. These fixed combinations are called collocations. We won't repeat meet a deadline, apply for a job or make / do (you've seen them in other lessons); these are the ones you need for meetings, projects and emails." },
          { kind: "regla", body: "A collocation is a verb + noun that speakers always use together. Translating word for word from Spanish usually fails: \"llegar a un acuerdo\" is reach an agreement (not arrive to), \"realizar una encuesta\" is carry out a survey (not make), and \"dirigir un proyecto\" is run a project (direct is for movies). Learn each one as a single piece and use it as it is in your emails." },
          { kind: "vocab", items: [
              { en: "raise a concern", es: "say you're worried about something" },
              { en: "reach an agreement", es: "agree after discussing" },
              { en: "take the lead", es: "act first and guide the others" },
              { en: "run a project", es: "manage a project" },
              { en: "set priorities", es: "decide what is most important" },
              { en: "carry out a survey", es: "ask many people the same questions" },
              { en: "draw up a plan", es: "prepare a plan in detail" },
              { en: "keep track of", es: "record and follow something" },
              { en: "handle a complaint", es: "deal with a customer's complaint" },
              { en: "launch a product", es: "put a new product on the market" }
            ] },
          { kind: "ejemplos", items: [
              { en: "After three meetings, we finally reached an agreement with the supplier in León.", es: "reach an agreement" },
              { en: "Marisol took the lead on the new client account.", es: "take the lead (on something)" },
              { en: "I've been running this project since January.", es: "run a project" },
              { en: "We use a spreadsheet to keep track of every order.", es: "keep track of + noun" },
              { en: "Customer service handled the complaint in less than an hour.", es: "handle a complaint" },
              { en: "Before we launch the product, let's carry out a survey of 200 customers.", es: "launch a product · carry out a survey of" }
            ] },
          { kind: "errores", items: [
              { no: "We arrived to an agreement.", si: "We reached an agreement.", pq: "Use reach (or come to) an agreement, not a word-for-word translation of \"llegar\"." },
              { no: "I want to make a survey to our clients.", si: "I want to carry out a survey of our clients.", pq: "You carry out (or conduct) a survey, and it's a survey of people." },
              { no: "He directs the project.", si: "He runs the project.", pq: "For projects and businesses, say run or manage; direct is for movies." }
            ] },
          { kind: "resumen", body: "raise a concern · reach an agreement · take the lead · run a project · set priorities · carry out a survey · draw up a plan · keep track of · handle a complaint · launch a product." },
          { kind: "puente", body: "Think about your job: which project do you run? What do you keep track of? Now practice the collocations." }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "After hours of talks, both companies finally ___ an agreement.", options: ["reached", "arrived", "made up"], correctIndex: 0, explanation: "reach an agreement = agree after discussing." },
        { type: "fill_blank", sentence: "I'd like to ___ a concern about the budget.", answers: ["raise"], hint: "mencionar una preocupación = ___ a concern", explanation: "raise a concern (not rise: rise has no object)." },
        { type: "multiple_choice", question: "We're going to ___ a survey of 500 customers.", options: ["carry out", "take on", "put up"], correctIndex: 0, explanation: "carry out a survey = ask many people the same questions." },
        { type: "multiple_choice", question: "Who is ___ the project now that Pedro has left?", options: ["directing to", "walking", "running"], correctIndex: 2, explanation: "run a project = manage a project." },
        { type: "multiple_choice", question: "I use an app to ___ my expenses.", options: ["follow the track", "keep up the track", "keep track of"], correctIndex: 2, explanation: "keep track of = record and follow something." },
        { type: "multiple_choice", question: "\"Take the lead\" means:", options: ["arrive later than everyone else", "act first and guide the others", "follow the orders of others"], correctIndex: 1, explanation: "take the lead = act first and guide the others." },
        { type: "find_error", question: "Find the mistake.", segments: ["We need to ", { u: "put" }, " ", { u: "priorities" }, " for ", { u: "next quarter" }, "."], correctIndex: 0, correction: "set", explanation: "The collocation is set priorities." },
        { type: "multiple_choice", question: "The hotel manager ___ the complaint quickly and offered a free night.", options: ["resolved out", "handled", "managed up"], correctIndex: 1, explanation: "handle a complaint = deal with it." },
        { type: "word_order", words: ["in", "will", "product", "launch", "Our", "May", "the", "team"], correctOrder: ["Our", "team", "will", "launch", "the", "product", "in", "May"], hint: "Subject + will + launch + the product + time." },
        { type: "word_order", words: ["plan", "up", "need", "Friday", "draw", "We", "a", "to", "by"], correctOrder: ["We", "need", "to", "draw", "up", "a", "plan", "by", "Friday"], hint: "need to + draw up + a plan + by + day." }
      ]
    },

    "x4-b-b2-feedback": {
      lessonId: "x4-b-b2-feedback", level: "B2", track: "Functional English", topic: "work", skill: "use", tipo: "aprende",
      title: "Giving and receiving feedback tactfully", xpReward: 60, mascotState: "explaining", nextLessonId: "biz-b2-meetings",
      explanation: {
        body: "Start with something positive (One thing that worked really well was...), suggest instead of ordering (You might want to... / Have you thought about + -ing? / It might be worth + -ing) and finish with a clear next step. When you receive it: Thanks, that's really helpful. / Good point, I hadn't thought of that.",
        examples: [
          { en: "One thing that worked really well was your opening story.", es: "Start with something positive and specific." },
          { en: "Have you thought about adding a chart?", es: "A soft suggestion." }
        ],
        sections: [
          { kind: "intro", body: "Your boss reviews your presentation, you review a coworker's report, or a client comments on your work. In English at work, direct feedback is softened: you start with what worked, you suggest instead of giving orders, and you finish with a specific next step." },
          { kind: "regla", body: "Start with something positive and specific: One thing that worked really well was... / I really liked how you...\nSuggest, don't order: You might want to + verb / Have you thought about + -ing? / It might be worth + -ing / I wonder if we could...\nFinish with a clear step: Maybe for next time... / Could you send me a new version by Thursday?\nWhen you receive it: Thanks, that's really helpful. / Good point, I hadn't thought of that. / Could you give me an example?\nAvoid \"You did it wrong\" or \"This is bad\": in workplace English they sound very strong." },
          { kind: "expresiones", items: [
              { en: "I really liked how you explained the numbers.", es: "Positive and specific." },
              { en: "You might want to cut a few slides.", es: "A soft suggestion." },
              { en: "It might be worth checking the data again.", es: "worth + -ing" },
              { en: "I wonder if we could make it shorter.", es: "A very polite suggestion." },
              { en: "Thanks, that's really helpful.", es: "Receiving feedback well." }
            ] },
          { kind: "ejemplos", items: [
              { en: "Gabriela: One thing that worked really well was your opening story. The client loved it.", es: "Positive first." },
              { en: "Gabriela: You might want to cut a few slides. It felt a bit long.", es: "A soft suggestion with a reason." },
              { en: "Gabriela: Have you thought about adding a chart for the sales numbers?", es: "A suggestion as a question." },
              { en: "Rodrigo: Good point, I hadn't thought of that. Could you give me an example?", es: "Receiving it and asking for more." },
              { en: "Gabriela: Sure. Maybe one simple bar chart for each region.", es: "A specific idea." },
              { en: "Rodrigo: Thanks, that's really helpful. I'll send you a new version by Thursday.", es: "A clear next step." }
            ] },
          { kind: "errores", items: [
              { no: "Have you thought about add a chart?", si: "Have you thought about adding a chart?", pq: "After about, the verb takes -ing." },
              { no: "It might be worth to check the numbers.", si: "It might be worth checking the numbers.", pq: "worth takes -ing." },
              { no: "Thanks for your feedbacks.", si: "Thanks for your feedback.", pq: "feedback is uncountable: no -s and no a." }
            ] },
          { kind: "resumen", body: "Positive and specific → soft suggestion (might want to / thought about + -ing / worth + -ing) → clear next step. When you receive it: Thanks, that's really helpful." },
          { kind: "puente", body: "Think of the last time you reviewed someone's work. How would you say it with these phrases?" }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "The most diplomatic way to suggest a change:", options: ["Your introduction is too long. Fix it.", "The introduction is bad. You need to change it now.", "You might want to shorten the introduction."], correctIndex: 2, explanation: "You might want to... suggests without giving an order." },
        { type: "multiple_choice", question: "Have you thought about ___ the meeting to the morning?", options: ["moving", "move", "to move"], correctIndex: 0, explanation: "thought about + -ing." },
        { type: "multiple_choice", question: "It might be worth ___ the numbers again before we send them.", options: ["to check", "checking", "check"], correctIndex: 1, explanation: "worth + -ing." },
        { type: "multiple_choice", question: "Your boss gives you a useful suggestion. You answer:", options: ["Yes, I know. I already knew that before you said it.", "OK, whatever you say.", "Good point, I hadn't thought of that."], correctIndex: 2, explanation: "You receive the feedback with thanks and an open mind." },
        { type: "find_error", question: "Find the mistake.", segments: ["Thanks ", { u: "for" }, " all the ", { u: "feedbacks" }, " on my ", { u: "report" }, "."], correctIndex: 1, correction: "feedback (no -s)", explanation: "feedback is uncountable." },
        { type: "multiple_choice", question: "The best way to start feedback on a coworker's report:", options: ["I have a lot of problems with this report, to be honest.", "One thing that worked really well was your summary.", "Well... where do I even start with this?"], correctIndex: 1, explanation: "Start with something positive and specific." },
        { type: "true_false", statement: "\"I wonder if we could add more data\" is a polite suggestion.", answer: true, explanation: "I wonder if we could... suggests a change without giving an order." },
        { type: "word_order", words: ["opening", "worked", "your", "One", "well", "that", "was", "thing", "really"], correctOrder: ["One", "thing", "that", "worked", "really", "well", "was", "your", "opening"], hint: "One thing + that worked really well + was + noun." },
        { type: "word_order", words: ["example", "me", "Could", "an", "give", "you"], correctOrder: ["Could", "you", "give", "me", "an", "example"], hint: "Ask politely for an example." }
      ]
    },

    "x4-b-b2-negotiating": {
      lessonId: "x4-b-b2-negotiating", level: "B2", track: "Business English", topic: "business", skill: "use", tipo: "practica",
      title: "Business: negotiating — offers, conditions and meeting halfway", xpReward: 62, mascotState: "explaining", nextLessonId: "x2-use-b2-connectors",
      explanation: {
        body: "Practice for negotiating price, deadlines or conditions with a supplier or a client. An offer with a condition: We could offer a 5% discount if you order 1,000 units. Asking for flexibility: Would you be willing to...? / Is there any flexibility on the price? Saying no tactfully: That's a bit more than we had in mind. / I'm afraid we can't go that low. Getting closer: Let's meet halfway. / What if we split the difference? Closing: I think we have a deal. / Let's put that in writing. Offers with could, would and if sound firm but open.",
        examples: [
          { en: "Supplier: Our price is twelve dollars per unit.", es: "The first offer." },
          { en: "Mariana: That's a bit more than we had in mind. Is there any flexibility on the price?", es: "Saying no tactfully and asking for flexibility." },
          { en: "Supplier: We could go down to eleven if you order 5,000 units.", es: "An offer with a condition." },
          { en: "Mariana: What if we split the difference? Eleven fifty for 3,000 units.", es: "Meeting halfway." },
          { en: "Supplier: Would you be willing to pay within 30 days?", es: "Asking for something in return." },
          { en: "Mariana: Yes, we can do that. I think we have a deal.", es: "Closing." },
          { en: "Supplier: Great. Let's put that in writing.", es: "Making it official." }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "The supplier's price is too high. The most diplomatic reply:", options: ["That's crazy expensive, my friend. Are you joking?", "No. Too much money for us.", "That's a bit more than we had in mind."], correctIndex: 2, explanation: "That's a bit more than we had in mind says no to the price tactfully." },
        { type: "multiple_choice", question: "We could offer free shipping ___ you sign a two-year contract.", options: ["if", "unless", "although"], correctIndex: 0, explanation: "The offer has a condition: could... if..." },
        { type: "true_false", statement: "\"Let's meet halfway\" means let's stop the negotiation for today.", answer: false, explanation: "meet halfway = both sides give a little and find a middle point." },
        { type: "fill_blank", sentence: "Would you be willing ___ sign a longer contract?", answers: ["to"], hint: "be willing + ___ + base verb", explanation: "be willing to + base verb: willing to sign." },
        { type: "multiple_choice", question: "\"Is there any flexibility on the price?\" You are asking if:", options: ["they can change the price", "the price already includes all the taxes", "they accept credit cards"], correctIndex: 0, explanation: "flexibility on the price = the price can change." },
        { type: "multiple_choice", question: "You can't accept their offer. A polite answer:", options: ["We won't do that. Goodbye.", "I'm afraid we can't go that low.", "That's your problem, not ours. We're leaving now."], correctIndex: 1, explanation: "I'm afraid we can't... says no without closing the door." },
        { type: "multiple_choice", question: "Both sides agree. You close with:", options: ["Maybe. We'll see. Call me again sometime next year, OK?", "I think we have a deal. Let's put that in writing.", "So, what's your final, final, final offer, then?"], correctIndex: 1, explanation: "You close the deal and ask to put it in writing." },
        { type: "word_order", words: ["difference", "we", "the", "What", "split", "if"], correctOrder: ["What", "if", "we", "split", "the", "difference"], hint: "Suggest meeting halfway on the price." },
        { type: "word_order", words: ["more", "the", "could", "if", "price", "We", "order", "you", "lower"], correctOrder: ["We", "could", "lower", "the", "price", "if", "you", "order", "more"], hint: "We could + verb + if you + verb." }
      ]
    }

  };

  /* Orden de fusión. El lugar de cada una en el mapa lo da PLACE. */
  var ORDER = [
    /* B1 */ "x4-b-b1-be-used-to", "x4-b-b1-story-connectors", "x4-b-b1-phrasal-everyday",
             "x4-b-b1-making-plans", "x4-b-b1-reschedule",
    /* B2 */ "x4-b-b2-mixed-conditionals", "x4-b-b2-meeting-practice", "x4-b-b2-work-collocations",
             "x4-b-b2-feedback", "x4-b-b2-negotiating"
  ];

  /* Dónde entra cada lección en VESPER_LESSONS_ORDER. El mapa (vesper_path.js)
     muestra cada mundo por destreza en el orden del ORDER, y cada lección se
     abre al completar la anterior de su escalera (nivel + destreza). Por eso
     cada una va después (o antes) de una lección concreta, por id. Si ese id
     no existe, va al final, como antes. */
  var PLACE = {
    "x4-b-b1-be-used-to":        { after: "lvl-b1-grammar-perfect" },  // junto a las lecciones de uso con gramática
    "x4-b-b1-story-connectors":  { after: "x2-biz-b1-smalltalk" },  // de la plática informal a contar una historia
    "x4-b-b1-phrasal-everyday":  { after: "use-b1-phrasal-verbs" },  // práctica de «Common phrasal verbs»
    "x4-b-b1-making-plans":      { after: "x4-b-b1-story-connectors" },  // invitar y quedar, después de platicar
    "x4-b-b1-reschedule":        { after: "biz-b1-phone" },  // mover una junta, después de «Business: phone calls»
    "x4-b-b2-mixed-conditionals": { after: "x3-b2-grammar-third-conditional" },  // necesita el segundo y el tercer condicional
    "x4-b-b2-meeting-practice":  { after: "biz-b2-meetings" },  // práctica de «Business: meetings»
    "x4-b-b2-work-collocations": { after: "x4-b-b2-meeting-practice" },  // el vocabulario de las juntas
    "x4-b-b2-feedback":          { after: "use-b2-markers" },  // con tacto, después de «Disagreeing diplomatically»
    "x4-b-b2-negotiating":       { after: "biz-b2-presentations" }  // cierra el bloque de Business
  };

  /* Fusiona estas lecciones en el catálogo principal (VESPER_LESSONS). */
  function merge(targetL, targetOrder) {
    targetL = targetL || (window.VESPER_LESSONS = window.VESPER_LESSONS || {});
    targetOrder = targetOrder || (window.VESPER_LESSONS_ORDER = window.VESPER_LESSONS_ORDER || []);
    ORDER.forEach(function (id) {
      if (!targetL[id]) { targetL[id] = L[id]; }
      if (targetOrder.indexOf(id) >= 0) return;
      var p = PLACE[id] || {}, at = -1;
      if (p.after && targetOrder.indexOf(p.after) >= 0) at = targetOrder.indexOf(p.after) + 1;
      else if (p.before && targetOrder.indexOf(p.before) >= 0) at = targetOrder.indexOf(p.before);
      if (at < 0) targetOrder.push(id); else targetOrder.splice(at, 0, id);
    });
    return { L: targetL, order: targetOrder };
  }

  return { lessons: L, order: ORDER, merge: merge };
})();
