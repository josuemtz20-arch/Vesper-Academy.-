/* =====================================================================
 * VESPER · EXPANSION 4 · C1  (propuesta 2026-11-30, sin publicar)
 * ---------------------------------------------------------------------
 * C1 se quedó sin lecciones nuevas en la expansión 4. Este paquete suma 5
 * que llenan huecos sin repetir temas que ya existen en C1:
 *
 *   Functional        contar una anécdota que funcione (tiempos narrativos,
 *                     ganchos y reacciones del que escucha)
 *   Business          la entrevista para un puesto senior (logros con cifras,
 *                     STAR, debilidades y sueldo)
 *   Vocabulary        finanzas personales: crédito, meses sin intereses,
 *                     enganche y letra chiquita
 *   Use of English    key word transformations (formato C1 Advanced, parte 4)
 *   Reading           reportaje con inferencia: la ciudad que se hunde
 *
 * Todo en inglés: desde B1 la lección entera va en inglés (EN_UI_LEVELS en
 * leccion_app.js); los campos "es" y "pq" son glosas en inglés, como en
 * vesper_expansion4_c2.js. Inglés americano. Sin audio (no hay listening).
 *
 * Se fusiona en VESPER_LESSONS vía VESPER_EXPANSION4_C1.merge(). A diferencia
 * del pack C2, cada lección entra justo después de una lección C1 concreta
 * (INSERT_AFTER), dentro de su escalera de vesper_path.js; si esa lección no
 * existe, va al final.
 * ===================================================================== */
window.VESPER_EXPANSION4_C1 = (function () {

  var L = {

    /* ============ FUNCTIONAL · TELLING AN ANECDOTE (aprende) ============ */

    "x4-c1-func-anecdotes": {
      lessonId: "x4-c1-func-anecdotes", level: "C1", track: "Functional English", topic: "social", skill: "use",
      title: "Telling a story that lands: hooks, narrative tenses and reactions", tipo: "aprende", xpReward: 74, mascotState: "explaining",
      explanation: {
        body: "A good anecdote has a shape: a hook (Did I ever tell you about the time…?), the background in the past continuous or past perfect, the main events in the past simple, a turning point (Next thing I knew… / It turned out that…) and an ending (In the end…). The listener keeps it going: No way! / So what did you do? / That must have been awful.",
        examples: [
          { en: "Did I ever tell you about the time I got locked out of my apartment?" },
          { en: "I was waiting for my Uber outside the office when it started pouring." },
          { en: "It turned out that the man next to me was my new boss." }
        ],
        sections: [
          { kind: "intro", body: "Stories are how adults connect: at a carne asada, in the first five minutes of a meeting, on a date. In Spanish you can jump to the present for drama (\"Entonces llego al aeropuerto y me dicen…\"). English allows that too, but only if you stay in the present. Most learners switch tenses in the middle of a sentence, and the listener gets lost. At C1, a story that lands means three things: tenses under control, phrases that guide the listener, and the right reactions when it's your turn to listen." },
          { kind: "regla", body: "Hook: Did I ever tell you about the time…? · You'll never guess what happened to me at…\nBackground: past continuous for the scene (I was waiting at gate 12…) and past perfect for what happened before (I'd already checked my bag).\nInterrupted action: was/were + -ing … when + past simple (I was paying when the card machine died).\nMain events: past simple, in order (I went to the counter, the agent checked, she shook her head).\nTurning point: All of a sudden… · Next thing I knew… · It turned out that…\nEnding: In the end… · Needless to say, … · Looking back, …\nListener: No way! · You're kidding! · So what did you do? · Then what happened? · That must have been awful / so embarrassing!" },
          { kind: "ejemplos", items: [
            { en: "You'll never guess what happened to me at the bank this morning.", es: "hook: makes the listener ask \"What?\"" },
            { en: "I was standing in line at the Oxxo when the power went out.", es: "past continuous (scene) + past simple (sudden event)" },
            { en: "By the time we got to the airport in Cancún, the gate had already closed.", es: "past perfect: the gate closed first" },
            { en: "Next thing I knew, the whole restaurant was singing \"Las Mañanitas\" to me.", es: "turning point" },
            { en: "It turned out that the \"stranger\" was my new boss.", es: "It turned out that = we discovered later that" },
            { en: "Needless to say, I never went back to that taquería.", es: "ending: an obvious result" },
            { en: "That must have been so embarrassing! What did you say?", es: "listener: must have + past participle to react" }
          ] },
          { kind: "errores", items: [
            { no: "So I go to the counter and the agent told me my flight is canceled.", si: "So I went to the counter and the agent told me my flight was canceled.", pq: "Pick one tense for the main events and keep it. Mixing present and past in one sentence confuses the listener." },
            { no: "When I arrived, the movie already started.", si: "When I arrived, the movie had already started.", pq: "The movie started before you arrived, so use the past perfect for the earlier action." },
            { no: "Suddenly, it was raining.", si: "Suddenly, it started to rain.", pq: "The past continuous describes the background, not a sudden event. Use the past simple for what suddenly happens." },
            { no: "In the end of the trip, they lost our luggage.", si: "At the end of the trip, they lost our luggage.", pq: "Spanish 'al final' covers both. 'At the end of + noun' is the last part of something; 'In the end' on its own means finally, after everything." }
          ] },
          { kind: "resumen", body: "Hook → scene (was -ing / had + past participle) → events (past simple) → Next thing I knew / It turned out that → In the end." },
          { kind: "puente" }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "I ___ for my Uber outside the office when it started pouring.", options: ["waited", "was waiting", "had waited", "have waited"], correctIndex: 1, explanation: "A background action interrupted by a short event: past continuous + when + past simple." },
        { type: "multiple_choice", question: "By the time we got to the airport in Cancún, the gate ___.", options: ["has closed", "was closing", "closed", "had already closed"], correctIndex: 3, explanation: "The gate closed before you arrived: past perfect for the earlier action." },
        { type: "fill_blank", sentence: "Did I ever tell you about the ___ I got locked out of my own apartment?", answers: ["time"], hint: "A classic way to start a story.", explanation: "Did I ever tell you about the time…? is the most common story hook in English." },
        { type: "multiple_choice", question: "Your friend says: \"…and then the waiter gave my bill to my ex-boyfriend's table by mistake.\" What's the best reaction?", options: ["That must be very nice for you.", "Fine. And how is the weather in Guadalajara these days?", "You're kidding! So what did he do?", "Actually, I think waiters work very hard."], correctIndex: 2, explanation: "Show surprise and ask for the next part: that's what keeps a story going." },
        { type: "find_error", question: "Find the mistake.",
          segments: ["When I ", { u: "arrived" }, " at the party, ", { u: "most people" }, " ", { u: "already left" }, ", so I ", { u: "ended up" }, " eating tacos alone."],
          correctIndex: 2, correction: "had already left",
          explanation: "People left before you arrived: use the past perfect (had already left)." },
        { type: "word_order", words: ["Next", "thing", "I", "knew", "the", "whole", "restaurant", "was", "singing"], correctOrder: ["Next", "thing", "I", "knew", "the", "whole", "restaurant", "was", "singing"], hint: "Next thing I knew + a clause." },
        { type: "true_false", statement: "\"In the end of the movie, the hero dies\" is correct, because \"in the end\" and \"at the end\" mean the same.", answer: false, explanation: "With 'of + noun', say 'At the end of the movie'. 'In the end' alone means finally, after everything." },
        { type: "multiple_choice", question: "Which sentence works best as the TURNING POINT of a story?", options: ["Last summer I was working at a bank in Guadalajara.", "Needless to say, I never went back.", "Did I ever tell you about my trip to Chiapas?", "It turned out that the \"stranger\" was my new boss."], correctIndex: 3, explanation: "It turned out that… reveals the surprise. The others set the scene, end the story or hook the listener." },
        { type: "matching", instruction: "Match each phrase with its job in a story.", pairs: [
          { l: "Did I ever tell you about the time…?", r: "hook the listener" },
          { l: "I was waiting outside when…", r: "set the scene" },
          { l: "Next thing I knew…", r: "introduce a sudden event" },
          { l: "Needless to say, …", r: "give an obvious result" }
        ] },
        { type: "multiple_choice", question: "Which version keeps the tenses consistent?", options: ["So I went to the counter and the agent told me my flight was canceled.", "So I go to the counter and the agent told me my flight is canceled.", "So I went to the counter and the agent tells me my flight was canceled.", "So I was going to the counter and the agent has told me my flight is canceled."], correctIndex: 0, explanation: "All the main events are in the past simple, and the reported fact moves back to 'was'." }
      ]
    },

    /* ========== BUSINESS · THE SENIOR JOB INTERVIEW (aprende) ========== */

    "x4-c1-biz-interview": {
      lessonId: "x4-c1-biz-interview", level: "C1", track: "Business English", topic: "business", skill: "use",
      title: "The senior job interview: achievements, weaknesses and salary", tipo: "aprende", xpReward: 74, mascotState: "explaining",
      explanation: {
        body: "For a senior role, interviewers want evidence, not adjectives. Tell your achievements as short STAR stories (Situation, Task, Action, Result) with numbers: I cut month-end closing from ten days to four. Use 'I' for your part and 'we' for the team. Give a real weakness and what you do about it, and talk about salary as a range.",
        examples: [
          { en: "I led a team of six analysts and cut month-end closing from ten days to four." },
          { en: "As a result, renewals rose by 18% in one year." },
          { en: "I'm looking for something in the range of 65 to 75 thousand pesos a month." }
        ],
        sections: [
          { kind: "intro", body: "Picture it: a team-lead job in Monterrey, or a remote role with a company in Texas. You know your work, but in English you suddenly sound vague: \"I'm very responsible, I like to work in team.\" Many Mexican professionals also undersell themselves: at home, modesty is good manners, so everything becomes \"we\" and \"the team\". In a US-style interview, the interviewer needs to hear what YOU did, with numbers." },
          { kind: "regla", body: "STAR: Situation (We were losing clients in Guadalajara.) → Task (My job was to fix onboarding in three months.) → Action (I mapped every step and removed two approvals.) → Result (Renewals rose by 18%.)\nAchievement verbs: led · launched · streamlined · oversaw · negotiated · cut (costs/time) · increased.\nNumbers: rise/fall BY 18% (the size of the change) · grow TO 11 million (the final figure) · go FROM 8 TO 11 million.\nWeakness: I used to…, so now I… · Something I'm working on is…\nSalary: I'm looking for something in the range of… · Is there any flexibility on…? · I'd like to understand the full package first.\nYour questions: What would success look like in the first 90 days?" },
          { kind: "ejemplos", items: [
            { en: "I've been working at a logistics company in Querétaro for eight years.", es: "present perfect continuous + for (not 'I have eight years working')" },
            { en: "We were losing clients in Guadalajara, so I redesigned the onboarding process.", es: "Situation + Action: 'we' for the context, 'I' for your part" },
            { en: "I oversaw the launch of our app in three states.", es: "oversee = be in charge of" },
            { en: "As a result, delivery times fell from nine days to five.", es: "Result with numbers: from… to…" },
            { en: "Something I'm working on is delegating: I used to review every report myself.", es: "a real weakness + what you're doing about it" },
            { en: "Based on my research, I'm looking for something in the range of 65 to 75 thousand gross a month.", es: "salary as a range, with a reason" },
            { en: "What would success look like in the first ninety days?", es: "a strong question for the interviewer" }
          ] },
          { kind: "errores", items: [
            { no: "I have eight years working at Bimbo.", si: "I've been working at Bimbo for eight years.", pq: "Spanish says 'tengo ocho años trabajando'. English uses the present perfect continuous + for." },
            { no: "I like to work in team.", si: "I work well in a team, for example…", pq: "'Work in team' copies 'trabajar en equipo'. Say 'in a team' or 'as part of a team', and give an example." },
            { no: "Sales increased in 20%.", si: "Sales increased by 20%.", pq: "Spanish 'aumentaron en un 20%' uses 'en'. English uses 'by' for the size of a change." },
            { no: "I assisted to a leadership course.", si: "I attended a leadership course.", pq: "False friend: 'asistir a' = attend. 'Assist' means help." }
          ] },
          { kind: "resumen", body: "STAR + numbers · 'I' for your part, 'we' for the team · by 18% / to 11 million · weakness + what you're doing about it · salary as a range." },
          { kind: "puente" }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "Sales in our region rose ___ 15% last year.", options: ["in", "on", "by", "of"], correctIndex: 2, explanation: "'By' gives the size of the change: rose by 15%." },
        { type: "multiple_choice", question: "Revenue grew from 8 million ___ 11 million pesos.", options: ["to", "until", "by", "at"], correctIndex: 0, explanation: "from X to Y: 'to' introduces the final figure." },
        { type: "fill_blank", sentence: "I've ___ working at this company for six years.", answers: ["been"], hint: "Present perfect continuous: have + ___ + -ing.", explanation: "I've been working… for six years (not 'I have six years working')." },
        { type: "multiple_choice", question: "Which sentence is the RESULT part of a STAR answer?", options: ["The client was unhappy with our delivery times.", "As a result, delivery times fell from nine days to five.", "My task was to fix the process in three months.", "I mapped every step and removed two approvals."], correctIndex: 1, explanation: "The Result says what changed, ideally with numbers. The others are Situation, Task and Action." },
        { type: "find_error", question: "Find the mistake.",
          segments: ["Last year I ", { u: "assisted to" }, " a leadership course and ", { u: "applied" }, " what I learned ", { u: "to" }, " my ", { u: "own" }, " team."],
          correctIndex: 0, correction: "attended",
          explanation: "'Asistir a un curso' = attend a course. 'Assist' means help." },
        { type: "multiple_choice", question: "Early in the interview they ask: \"What are your salary expectations?\" What's the best answer?", options: ["Honestly, whatever you think is fair is fine with me; I just really want the job.", "I'd prefer you tell me your budget first, and then I'll say if it works.", "I need exactly 70 thousand pesos a month, and I can't accept any less than that.", "Based on my research, something in the range of 60 to 70 thousand gross a month."], correctIndex: 3, explanation: "A range with a reason sounds prepared and leaves room to negotiate." },
        { type: "true_false", statement: "In a US-style interview, it's best to say 'we' for everything, even for decisions you made alone, so you sound modest.", answer: false, explanation: "Use 'we' for the team's work and 'I' for your own actions: the interviewer is hiring you, not your old team." },
        { type: "matching", instruction: "Match each achievement verb with its meaning.", pairs: [
          { l: "streamline", r: "make a process simpler and faster" },
          { l: "oversee", r: "be in charge of other people's work" },
          { l: "launch", r: "start or introduce something new" },
          { l: "negotiate", r: "discuss something to reach an agreement" }
        ] },
        { type: "word_order", words: ["What", "would", "success", "look", "like", "in", "the", "first", "ninety", "days"], correctOrder: ["What", "would", "success", "look", "like", "in", "the", "first", "ninety", "days"], hint: "What would + subject + look like…?" },
        { type: "multiple_choice", question: "\"What's your biggest weakness?\" Which answer works best?", options: ["Honestly, my biggest weakness is that I'm a perfectionist and I care too much about my work.", "I used to find it hard to delegate, so now I agree on checkpoints with the team instead.", "I can't think of any real weakness; my previous bosses were always happy with my work.", "Sometimes I arrive a little late, but with the traffic in this city everybody does."], correctIndex: 1, explanation: "A real weakness plus what you're doing about it. 'I'm a perfectionist' is a cliché, and 'no weaknesses' sounds unaware." }
      ]
    },

    /* ======== VOCABULARY · PERSONAL FINANCE AND THE FINE PRINT (aprende) ======== */

    "x4-c1-vocab-finance": {
      lessonId: "x4-c1-vocab-finance", level: "C1", track: "Vocabulary", topic: "money", skill: "vocab",
      title: "Personal finance: credit, installments and the fine print", tipo: "aprende", xpReward: 74, mascotState: "explaining",
      explanation: {
        body: "The English for real money decisions: a down payment (enganche), a mortgage, monthly installments, interest-free installments (meses sin intereses), the interest rate, your credit score, the fine print and hidden fees. Key phrasal verbs: take out a loan, pay off a debt, fall behind on payments, set money aside, max out a card.",
        examples: [
          { en: "I bought the fridge in twelve interest-free installments." },
          { en: "We finally paid off the car in March." },
          { en: "Read the fine print: there's an annual fee they didn't mention." }
        ],
        sections: [
          { kind: "intro", body: "In Mexico you hear \"¿Lo quiere a meses?\" at almost every checkout. Adults deal with credit all the time: a car, a mortgage through Infonavit, a credit card, the aguinaldo in December. This lesson gives you the English for those conversations, with the bank, with a US colleague, or with a friend who wants advice, plus the Spanish calques that make you sound less precise than you are." },
          { kind: "regla", body: "Borrowing: take out a loan / a mortgage · a down payment (enganche) · the interest rate · pay off (pay all of it) · fall behind on payments · the outstanding balance · the minimum payment.\nCredit: your credit score / credit history · the credit bureau (buró de crédito) · a credit limit · max out a card (use all of the limit).\nPaying: in monthly installments · interest-free installments (meses sin intereses) · pay upfront / in full (de contado) · hidden fees · the fine print (letra chiquita).\nSaving: set money aside · an emergency fund · a savings account · a retirement fund (Afore) · a year-end bonus (aguinaldo).\nGrammar: interest is uncountable when it means money: a lot of interest, not 'interests'." },
          { kind: "ejemplos", items: [
            { en: "We made a 20% down payment and took out a mortgage for the rest.", es: "down payment = enganche" },
            { en: "If you only make the minimum payment, the outstanding balance keeps growing.", es: "outstanding balance = what you still owe" },
            { en: "Falling behind on payments will hurt your credit score.", es: "fall behind on = not pay on time" },
            { en: "My cousin maxed out two cards during El Buen Fin.", es: "max out = use the whole credit limit" },
            { en: "I set aside part of my aguinaldo for an emergency fund.", es: "set aside = save for a purpose" },
            { en: "They offered me a better price if I paid upfront.", es: "upfront = all at the start (de contado)" }
          ] },
          { kind: "errores", items: [
            { no: "I paid the TV with my card.", si: "I paid for the TV with my card.", pq: "You pay FOR a thing. You pay a person, a bill or an amount: I paid the bill / I paid 8,000 pesos." },
            { no: "I asked a loan to the bank.", si: "I applied for a loan at the bank.", pq: "Spanish 'pedir un préstamo al banco'. English: apply for a loan, or ask the bank for a loan." },
            { no: "The interests on this card are very high.", si: "The interest on this card is very high.", pq: "Interest (the money you pay to borrow) is uncountable: no -s, and the verb is singular." },
            { no: "I'm going to deposit you the money tomorrow.", si: "I'm going to transfer the money to you tomorrow.", pq: "'Depositarle a alguien' doesn't translate. You deposit money into an account and send or transfer it to a person." }
          ] },
          { kind: "resumen", body: "take out / pay off / fall behind on / set aside / max out · down payment · installments · credit score · the fine print · interest (no -s)." },
          { kind: "puente" }
        ]
      },
      exercises: [
        { type: "matching", instruction: "Match each word with its meaning.", pairs: [
          { l: "down payment", r: "the first part of the price, paid upfront" },
          { l: "installment", r: "one of several regular payments" },
          { l: "the fine print", r: "the small, detailed conditions in a contract" },
          { l: "credit score", r: "a number that shows how reliable you are as a borrower" }
        ] },
        { type: "matching", instruction: "Match each phrasal verb with its meaning.", pairs: [
          { l: "pay off", r: "pay all of a debt" },
          { l: "fall behind on", r: "not make payments on time" },
          { l: "set aside", r: "save money for a purpose" },
          { l: "max out", r: "use the whole credit limit" }
        ] },
        { type: "multiple_choice", question: "We bought the washing machine in twelve ___ installments, so we didn't pay anything extra.", options: ["free-interest", "without interests", "interest-free", "no-interests"], correctIndex: 2, explanation: "interest-free installments = meses sin intereses. 'Interest' has no -s here." },
        { type: "fill_blank", sentence: "If you only make the ___ payment every month, your debt will barely go down.", answers: ["minimum"], hint: "The smallest amount the bank lets you pay.", explanation: "the minimum payment = el pago mínimo." },
        { type: "multiple_choice", question: "Which sentence is correct?", options: ["I asked a loan to the bank.", "I applied for a loan at the bank.", "I asked to the bank a loan.", "I applied a loan from the bank."], correctIndex: 1, explanation: "apply for a loan (or ask the bank for a loan)." },
        { type: "find_error", question: "Find the mistake.",
          segments: ["I made a big ", { u: "down payment" }, ", but the bank ", { u: "still" }, " charges me a lot of ", { u: "interests" }, " every ", { u: "month" }, "."],
          correctIndex: 2, correction: "interest",
          explanation: "Interest (money) is uncountable: a lot of interest." },
        { type: "multiple_choice", question: "Falling behind on your credit card payments will most likely…", options: ["raise your credit limit automatically", "reduce your interest rate", "pay off your mortgage faster", "hurt your credit score"], correctIndex: 3, explanation: "Late payments are reported to the credit bureau and lower your score." },
        { type: "true_false", statement: "\"Paying upfront\" means paying the full price at the start, what you'd call \"de contado\".", answer: true, explanation: "upfront = all at the beginning, not in installments." },
        { type: "fill_blank", sentence: "I always set ___ part of my aguinaldo for emergencies.", answers: ["aside"], hint: "set ___ = save for a purpose", explanation: "set aside = apartar, guardar para algo." },
        { type: "multiple_choice", question: "Your friend says: \"Read the fine print before you sign.\" She means…", options: ["Check the detailed conditions, because there may be hidden fees.", "Sign quickly before the offer ends.", "Ask for a copy of the contract in larger letters.", "Print the contract and keep a copy at home."], correctIndex: 0, explanation: "The fine print = the small, detailed conditions, where fees often hide." }
      ]
    },

    /* ======= USE OF ENGLISH · KEY WORD TRANSFORMATIONS (practica) ======= */

    "x4-c1-use-transformations": {
      lessonId: "x4-c1-use-transformations", level: "C1", track: "Use of English", topic: "grammar", skill: "use",
      title: "Key word transformations: say it another way", tipo: "practica", xpReward: 76, mascotState: "explaining",
      explanation: {
        body: "Exam-style practice (C1 Advanced, Part 4): rewrite a sentence so it means the same, using the word in capitals without changing it. Each item tests a structure and a fixed phrase at the same time. First ask what the key word forces (a passive? a phrasal verb? a past perfect?), then keep the tense and the meaning. Contractions count as two words.",
        examples: [
          { en: "I haven't been to Oaxaca for years. (LAST) → It's years since I last went to Oaxaca." },
          { en: "It wasn't necessary for you to bring a gift. (NEED) → You needn't have brought a gift." },
          { en: "People say the mayor is resigning. (SAID) → The mayor is said to be resigning." }
        ]
      },
      exercises: [
        { type: "word_order", words: ["It's", "years", "since", "I", "last", "went", "to", "Oaxaca"], correctOrder: ["It's", "years", "since", "I", "last", "went", "to", "Oaxaca"], hint: "I haven't been to Oaxaca for years. (LAST) → It's years since…" },
        { type: "multiple_choice", question: "It wasn't necessary for you to bring dessert. (NEED) → You ___ dessert.", options: ["didn't need bring", "mustn't have brought", "needn't have brought", "needn't bring"], correctIndex: 2, explanation: "needn't have + past participle = you did it, but it wasn't necessary." },
        { type: "fill_blank", sentence: "People say that the new metro line will open in March. (SAID) → The new metro line ___ open in March.", answers: ["is said to"], hint: "Three words: passive of 'say' + to.", explanation: "Distancing passive: The line is said to open in March." },
        { type: "fill_blank", sentence: "I regret not studying English when I was younger. (WISH) → I ___ English when I was younger.", answers: ["wish I had studied", "wish I'd studied"], hint: "wish + past perfect for a past regret.", explanation: "Regret about the past: I wish I had studied." },
        { type: "multiple_choice", question: "The meeting was canceled because the director was sick. (CALLED) → The meeting ___ because the director was sick.", options: ["called off", "was called out", "has called off", "was called off"], correctIndex: 3, explanation: "call off = cancel. The meeting doesn't cancel itself, so it's passive: was called off." },
        { type: "multiple_choice", question: "\"It was my fault that we missed the flight,\" Andrés said. (BLAME) → Andrés ___ missing the flight.", options: ["took the blame for", "blamed himself of", "had the blame to", "gave the blame for"], correctIndex: 0, explanation: "take the blame for + -ing = accept that something was your fault." },
        { type: "find_error", question: "Although it rained, we went to the beach. (DESPITE) Find the mistake in the rewrite.",
          segments: [{ u: "Despite of" }, " the rain, we ", { u: "still" }, " ", { u: "went" }, " to the beach ", { u: "in" }, " Puerto Escondido."],
          correctIndex: 0, correction: "Despite (no 'of')",
          explanation: "'A pesar de' tempts you to add 'of', but it's despite + noun, or in spite of + noun." },
        { type: "fill_blank", sentence: "Mariana started working here six years ago. (BEEN) → Mariana ___ here for six years.", answers: ["has been working"], hint: "Present perfect continuous, three words.", explanation: "started six years ago → has been working for six years." },
        { type: "true_false", statement: "In a key word transformation, a contraction like \"didn't\" counts as two words.", answer: true, explanation: "didn't = did + not, so it counts as two." },
        { type: "multiple_choice", question: "You can't enter the building without showing an ID. (UNLESS) → You can't enter the building ___ an ID.", options: ["unless showing", "unless you show", "unless you don't show", "if you don't showed"], correctIndex: 1, explanation: "unless = if not, so the verb after it is positive: unless you show." }
      ]
    },

    /* ========== READING · THE CITY THAT SINKS (practica) ========== */

    "x4-c1-read-sinking": {
      lessonId: "x4-c1-read-sinking", level: "C1", track: "Reading", topic: "society", skill: "reading",
      title: "Reading: The city that sinks", tipo: "practica", xpReward: 76, mascotState: "explaining",
      explanation: {
        body: "A C1 feature article about why Mexico City is sinking and running short of water at the same time. Features mix facts, examples and the writer's view. Read for the main idea, for why each example is there, and for what the writer suggests without saying it directly.",
        examples: [
          { en: "subsidence = the slow sinking of the ground" },
          { en: "Hence = and for this reason" }
        ]
      },
      exercises: [
        { type: "reading", title: "The city that sinks",
          passage: "Every rainy season, the same images appear on the news: cars half under water in Iztapalapa, buses crawling through flooded underpasses. A few months later, the headlines change to dry taps and water trucks. Mexico City, it seems, has both too much water and too little, and the two problems are more closely connected than most of us realize.\n\nThe city stands on what was once Lake Texcoco. When the Spanish arrived, Tenochtitlan was an island; over the centuries the lake was drained to make room for streets and houses. What remained underground is a thick layer of soft clay, soaked with water. For decades, the city has pumped much of its drinking water from the aquifer beneath it. As the water is removed, the clay compacts, and the ground above it sinks. Geologists call this subsidence, and in the worst-affected neighborhoods it amounts to tens of centimeters a year.\n\nThe evidence is everywhere once you know where to look. Old churches lean at odd angles. Pipes crack as the ground shifts beneath them, which means a large share of the water that is pumped never reaches a tap. Perhaps the most famous example is the Angel of Independence: as the streets around it sank, steps had to be added to its base.\n\nHence the paradox. Rain falls on concrete and is rushed into drains, instead of soaking back into the ground that needs it. Meanwhile, water is brought in from reservoirs far to the west and pumped over the mountains at enormous cost.\n\nNone of this is new to engineers, and the remedies are not mysterious: fix the leaks, collect rainwater from rooftops, and give the aquifer a chance to recover. What has been missing is the patience to fund solutions whose benefits take years to show, in a political cycle that rewards ribbon-cutting rather than repairs.",
          questions: [
            { q: "What is the main idea of the article?", options: ["Mexico City should move its population to drier areas.", "The city's floods and water shortages are closely connected problems.", "Engineers do not yet understand why the city is sinking.", "Lake Texcoco should be filled with water again."], correctIndex: 1, explanation: "\"The two problems are more closely connected than most of us realize.\"" },
            { q: "Why does the writer mention the Angel of Independence?", options: ["To recommend a tourist attraction in the city center.", "To show that the monument itself is sinking faster than the streets.", "To give a well-known, visible example of subsidence.", "To criticize the way the monument was originally built."], correctIndex: 2, explanation: "The streets sank around it, so steps were added: a famous, visible sign of subsidence." },
            { q: "What is the \"paradox\" in the fourth paragraph?", options: ["The city brings water from far away while its own rainwater goes down the drains.", "The city has more rain every year but fewer reservoirs.", "Engineers know the solutions but refuse to use them.", "The clay is soft but the concrete above it is hard."], correctIndex: 0, explanation: "Rain is sent into drains instead of the ground, while water is pumped in from far away." },
            { q: "What does the last sentence suggest about politicians?", options: ["They don't know about the city's water problems.", "They prefer to rebuild Tenochtitlan as a tourist site.", "They have already fixed most of the leaks.", "They prefer projects with quick, visible results to slow repairs."], correctIndex: 3, explanation: "A cycle that \"rewards ribbon-cutting rather than repairs\" favors new, visible projects." }
          ] },
        { type: "multiple_choice", question: "In the text, \"subsidence\" means…", options: ["the slow sinking of the ground", "a sudden earthquake that damages old buildings", "a flood that comes every rainy season", "a government subsidy that pays for water"], correctIndex: 0, explanation: "\"As the water is removed, the clay compacts, and the ground above it sinks. Geologists call this subsidence.\"" },
        { type: "true_false", statement: "According to the text, broken pipes mean that a lot of pumped water never reaches people's homes.", answer: true, explanation: "\"A large share of the water that is pumped never reaches a tap.\"" },
        { type: "true_false", statement: "The writer says that engineers have only recently discovered the causes of the problem.", answer: false, explanation: "\"None of this is new to engineers.\"" },
        { type: "multiple_choice", question: "What happens to the clay when water is pumped out of the aquifer?", options: ["It dries out completely and slowly turns into sand.", "It absorbs the rainwater that runs off the streets.", "It compacts, and the ground above it sinks.", "It pushes the old churches upward."], correctIndex: 2, explanation: "\"As the water is removed, the clay compacts, and the ground above it sinks.\"" },
        { type: "matching", instruction: "Match each word or phrase from the text with its meaning.", pairs: [
          { l: "aquifer", r: "a layer of rock or soil that holds water underground" },
          { l: "to drain", r: "to remove the water from a place" },
          { l: "remedy", r: "a way of solving a problem" },
          { l: "ribbon-cutting", r: "a public ceremony to open something new" }
        ] },
        { type: "multiple_choice", question: "What is the function of the first paragraph?", options: ["It gives statistics about rainfall in different neighborhoods.", "It explains the geology of Lake Texcoco in detail.", "It argues that the news exaggerates the floods.", "It introduces the problem with familiar images before explaining it."], correctIndex: 3, explanation: "Floods and dry taps are images every reader knows; the explanation comes next." },
        { type: "fill_blank", sentence: "Rain falls on concrete and is rushed into drains, instead of soaking back into the ground. ___ the paradox.", answers: ["hence"], hint: "A formal word for 'that's why there is'.", explanation: "Hence = for this reason. 'Hence the paradox' has no verb, which is normal with 'hence'." },
        { type: "multiple_choice", question: "Which remedy is NOT mentioned in the text?", options: ["fixing the leaks in the old pipes", "moving government offices out of the city", "collecting rainwater from the rooftops of houses", "letting the aquifer under the city recover"], correctIndex: 1, explanation: "The text lists leaks, rooftop rainwater and the aquifer. Moving offices is never mentioned." },
        { type: "word_order", words: ["The", "two", "problems", "are", "more", "closely", "connected", "than", "we", "realize"], correctOrder: ["The", "two", "problems", "are", "more", "closely", "connected", "than", "we", "realize"], hint: "The two problems + are more closely connected + than…" }
      ]
    }

  };

  /* Orden dentro del paquete. */
  var ORDER = [
    "x4-c1-func-anecdotes", "x4-c1-biz-interview", "x4-c1-vocab-finance",
    "x4-c1-use-transformations", "x4-c1-read-sinking"
  ];

  /* Dónde entra cada una: justo después de esta lección C1 existente, en su
     misma escalera (nivel + destreza). Si no existe, al final del ORDER. */
  var INSERT_AFTER = {
    "x4-c1-func-anecdotes":      "x2-use-c1-cleft",            // tras «Giving feedback and softening criticism»
    "x4-c1-biz-interview":       "x2-biz-c1-customer-emails",  // tras «Emails to difficult customers»
    "x4-c1-vocab-finance":       "voc-c1-collocations",        // tras «Common collocations»
    "x4-c1-use-transformations": "adv-c1-word-formation",      // tras «Word formation: prefixes and suffixes»
    "x4-c1-read-sinking":        "x2-read-c1-tech"             // tras «Reading: The attention economy»
  };

  function merge(targetL, targetOrder) {
    targetL = targetL || (window.VESPER_LESSONS = window.VESPER_LESSONS || {});
    targetOrder = targetOrder || (window.VESPER_LESSONS_ORDER = window.VESPER_LESSONS_ORDER || []);
    ORDER.forEach(function (id) {
      if (!targetL[id]) { targetL[id] = L[id]; }
      if (targetOrder.indexOf(id) >= 0) return;
      var anchor = INSERT_AFTER[id], pos = anchor ? targetOrder.indexOf(anchor) : -1;
      if (pos < 0) { targetOrder.push(id); return; }
      targetOrder.splice(pos + 1, 0, id);
      /* «Siguiente lección»: la que seguía al ancla, si es C1. */
      var a = targetL[anchor], nx = a && a.nextLessonId;
      if (!nx || !targetL[nx] || targetL[nx].level !== "C1") { nx = targetOrder[pos + 2]; }
      if (L[id].nextLessonId === undefined) {
        L[id].nextLessonId = (nx && targetL[nx] && targetL[nx].level === "C1") ? nx : null;
      }
    });
    return { L: targetL, order: targetOrder };
  }

  return { lessons: L, order: ORDER, insertAfter: INSERT_AFTER, merge: merge };
})();
