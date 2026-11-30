/* =====================================================================
 * VESPER · EXPANSION 4 · C2  (10 lecciones, 2026-11-30)
 * ---------------------------------------------------------------------
 * C2 era el mundo más flaco (29 lecciones). Este paquete suma 10 que
 * llenan huecos sin repetir temas que ya existen:
 *
 *   Grammar           cleft sentences · posibilidades remotas (were to,
 *                     should, happen to) · elipsis y sustitución
 *   Functional        discrepar con diplomacia en el trabajo
 *   Practical         el correo delicado · negociar condiciones
 *   Use of English    nominalización · word formation · colocaciones de
 *                     reuniones y argumentos
 *   Reading           columna de opinión con inferencia («Ando a mil»)
 *
 * Todo en inglés: desde B1 la lección entera va en inglés (EN_UI_LEVELS en
 * leccion_app.js); los campos "es" y "pq" son glosas en inglés, como en
 * vesper_advanced_pack.js. Inglés americano. Sin audio (no hay listening).
 *
 * Se fusiona en VESPER_LESSONS vía VESPER_EXPANSION4_C2.merge(); cada
 * lección entra en su escalera (nivel + destreza) de vesper_path.js donde
 * dice PLACE (abajo).
 * ===================================================================== */
window.VESPER_EXPANSION4_C2 = (function () {

  var L = {

    /* ===================== GRAMMAR · CLEFT SENTENCES ===================== */

    "x4-c2-grammar-cleft": {
      lessonId: "x4-c2-grammar-cleft", level: "C2", track: "Grammar", topic: "grammar", skill: "grammar",
      title: "Cleft sentences: It was… that / What I need is…", tipo: "aprende", xpReward: 78, mascotState: "explaining",
      explanation: {
        body: "A cleft sentence splits one idea into two parts to put the spotlight on one element. It-cleft: It + be + focus + that/who + rest (It was my sister who booked the flight). Wh-cleft: What + clause + be + focus (What I need is a quiet weekend). All-cleft: All I did was ask a question.",
        examples: [
          { en: "It was my sister who booked the flight, not me." },
          { en: "What I need is a quiet weekend." },
          { en: "All I did was ask for the receipt." }
        ],
        sections: [
          { kind: "intro", body: "In Spanish you move emphasis around with word order and \"lo que\": \"Lo que me molesta es el tráfico.\" English word order is much stricter, so it uses cleft sentences instead: you split one sentence in two and put the part you want to stress in the spotlight. They're everywhere in meetings, complaints and corrections." },
          { kind: "regla", body: "It-cleft — It + be + FOCUS + that/who + rest: It's the traffic on Periférico that drives me crazy.\nWh-cleft — What + subject + verb + be + FOCUS: What drives me crazy is the traffic.\nReversed wh-cleft — FOCUS + be + what…: The traffic is what drives me crazy.\nAll-cleft — All + subject + did + was + base verb: All I did was ask.\nOther frames: The reason (why)… is that… · The thing that… is… · The place where… is…" },
          { kind: "ejemplos", items: [
            { en: "It was in 2019 that we moved to Monterrey.", es: "focus on the time: in 2019" },
            { en: "It's the price that worries me, not the quality.", es: "focus on the subject: the price" },
            { en: "What happened was that the server crashed during the sale.", es: "What happened was (that) + clause" },
            { en: "What I love about Puebla is the food.", es: "wh-cleft with a noun phrase as focus" },
            { en: "All we want is a straight answer.", es: "All = the only thing" },
            { en: "The reason I called is that I need your tax ID for the invoice.", es: "The reason… is that…" }
          ] },
          { kind: "errores", items: [
            { no: "What I need it is more time.", si: "What I need is more time.", pq: "Don't add 'it' before 'is': the what-clause is already the subject." },
            { no: "Is the price what worries me.", si: "It's the price that worries me.", pq: "English needs a subject: start the cleft with 'It'." },
            { no: "All I did was to ask a question.", si: "All I did was ask a question.", pq: "After 'All/What… did was', use the base verb with no 'to'." },
            { no: "It was in March when we signed.", si: "It was in March that we signed.", pq: "In careful English, it-clefts use 'that', even for times and places." }
          ] },
          { kind: "resumen", body: "It + be + FOCUS + that/who…  ·  What… + be + FOCUS  ·  All… did was + base verb." },
          { kind: "puente" }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "I didn't forget your birthday — ___ who forgot it.", options: ["it was Diego", "there was Diego", "Diego was", "was it Diego"], correctIndex: 0, explanation: "It-cleft: It + was + focus (Diego) + who + rest." },
        { type: "multiple_choice", question: "Make a wh-cleft from: \"I need a long weekend in Oaxaca.\"", options: ["What I need it is a long weekend in Oaxaca.", "What I need is a long weekend in Oaxaca.", "That I need is a long weekend in Oaxaca.", "What do I need is a long weekend in Oaxaca."], correctIndex: 1, explanation: "What + subject + verb + is + focus. No extra 'it', no question word order." },
        { type: "fill_blank", sentence: "All I did ___ ask for a receipt, and the waiter got offended.", answers: ["was"], hint: "All… did + ___ + base verb", explanation: "All-cleft: All I did was ask." },
        { type: "fill_blank", sentence: "It was only when the bank called ___ I realized my card had been cloned.", answers: ["that"], hint: "The linking word of an it-cleft.", explanation: "It was only when… that… — the it-cleft uses 'that'." },
        { type: "find_error", question: "Find the mistake.",
          segments: ["What really ", { u: "annoys" }, " me ", { u: "it is" }, " the noise ", { u: "from" }, " the construction ", { u: "next door" }, "."],
          correctIndex: 1, correction: "is (no 'it')",
          explanation: "The what-clause is the subject, so don't add 'it': What really annoys me is the noise." },
        { type: "word_order", words: ["It", "was", "my", "boss", "who", "suggested", "the", "change"], correctOrder: ["It", "was", "my", "boss", "who", "suggested", "the", "change"], hint: "It + was + focus + who…" },
        { type: "multiple_choice", question: "Which sentence puts the focus on WHEN?", options: ["It was the contract that we signed in March.", "What we signed in March was the contract.", "We were the ones who signed the contract.", "It was in March that we signed the contract."], correctIndex: 3, explanation: "The time phrase 'in March' is in the focus slot of the it-cleft." },
        { type: "true_false", statement: "\"The reason I called is that I need your tax ID\" is a cleft frame that puts the focus on the reason.", answer: true, explanation: "The reason… is that… works like a cleft: the reason comes after 'is'." },
        { type: "multiple_choice", question: "A: \"So the delay was the supplier's fault?\" B: \"No, ___\"", options: ["our own team it was who missed the deadline.", "was our own team that missed the deadline.", "it was our own team that missed the deadline.", "what missed the deadline it was our own team."], correctIndex: 2, explanation: "Correcting someone is a classic use of the it-cleft: It was X (not Y) that…" },
        { type: "translate", prompt: "Rewrite as a wh-cleft starting with \"What\": \"We need a clear plan.\"", answers: ["What we need is a clear plan."], explanation: "What + we need + is + a clear plan." }
      ]
    },

    /* ============ GRAMMAR · REMOTE POSSIBILITIES (were to / should) ============ */

    "x4-c2-grammar-remote": {
      lessonId: "x4-c2-grammar-remote", level: "C2", track: "Grammar", topic: "grammar", skill: "grammar",
      title: "Remote possibilities: if… were to, should, happen to", tipo: "aprende", xpReward: 78, mascotState: "explaining",
      explanation: {
        body: "English can show how likely you think something is inside the if-clause. If + happen to = by chance. If + should = unlikely, and formal. If + were to = purely hypothetical, and also a polite way to float a proposal (If we were to move the launch, would that help?). Fixed phrases: in the unlikely event that, on the off chance that, supposing.",
        examples: [
          { en: "If you happen to see Mariana, say hi from me." },
          { en: "If the flight should be canceled, the airline will rebook you." },
          { en: "If we were to offer a discount, would you sign this week?" }
        ],
        sections: [
          { kind: "intro", body: "A plain if-clause (If it rains…) treats something as an open possibility. At C2 you can fine-tune that: show that something is a lucky chance, an unlikely risk or a purely imaginary scenario. This lesson keeps the normal word order with 'if'. The inverted forms (Should you…, Were she to…) are in the lesson on inverted conditionals." },
          { kind: "regla", body: "If + present — open possibility: If it rains, we'll eat inside.\nIf + happen to — by chance: If you happen to pass a pharmacy, could you get me some aspirin?\nIf + should + base verb — unlikely, formal (notices, contracts): If anyone should ask, the meeting is at five.\nIf + were to + base verb — hypothetical or tentative: If you were to lose your job tomorrow, how long could you pay the rent?\nPolite proposal: If we were to extend the deadline, would that solve the problem?\nFixed phrases: in the unlikely event that… · on the off chance (that)… · supposing / suppose… · what if…?" },
          { kind: "ejemplos", items: [
            { en: "In the unlikely event that the power goes out, the system saves your work.", es: "formal: safety notices, manuals" },
            { en: "I'll take an umbrella on the off chance that it rains.", es: "just in case it happens" },
            { en: "Supposing you got the job in Toronto, would your family move with you?", es: "supposing + past = imaginary" },
            { en: "If anyone should call while I'm out, take a message.", es: "should = it's not very likely" },
            { en: "If the peso were to fall sharply, imports would become much more expensive.", es: "were to = a hypothetical scenario" }
          ] },
          { kind: "errores", items: [
            { no: "If the client should calls, tell him I'm out.", si: "If the client should call, tell him I'm out.", pq: "'Should' is a modal: the base verb comes next." },
            { no: "If you would happen to see her…", si: "If you happen to see her…", pq: "Don't add 'would' to the if-clause." },
            { no: "If I were to know the answer, I'd tell you.", si: "If I knew the answer, I'd tell you.", pq: "'Were to' sounds wrong with state verbs like know, be or own." },
            { no: "In the unlikely case that it fails…", si: "In the unlikely event that it fails…", pq: "The fixed phrase is 'in the unlikely event'." }
          ] },
          { kind: "resumen", body: "happen to = by chance · should = unlikely · were to = hypothetical or a polite proposal." },
          { kind: "puente" }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "If the flight ___ be canceled, the airline will rebook you on the next one.", options: ["would", "should", "were", "will"], correctIndex: 1, explanation: "If + should + base verb = an unlikely possibility." },
        { type: "multiple_choice", question: "If you ___ to lose your job tomorrow, how long could you cover your rent?", options: ["should", "would", "had", "were"], correctIndex: 3, explanation: "If + were to + base verb = a hypothetical scenario." },
        { type: "multiple_choice", question: "\"If we were to move the launch to January, would marketing have enough time?\" The speaker is…", options: ["reporting a decision that was already made", "complaining about the marketing team", "making a tentative suggestion", "giving the team a strict order"], correctIndex: 2, explanation: "If + were to is a polite way to float an idea without committing to it." },
        { type: "fill_blank", sentence: "In the unlikely ___ that the power goes out, the system saves your work automatically.", answers: ["event"], hint: "Fixed phrase: in the unlikely ___ that…", explanation: "in the unlikely event that = if, by some small chance." },
        { type: "fill_blank", sentence: "I'll take an umbrella on the off ___ that it rains this afternoon.", answers: ["chance"], hint: "on the off ___ (that)…", explanation: "on the off chance = just in case it happens." },
        { type: "find_error", question: "Find the mistake.",
          segments: ["If anyone ", { u: "should" }, " ", { u: "asks" }, " about the budget, ", { u: "tell" }, " them it's ", { u: "under review" }, "."],
          correctIndex: 1, correction: "ask (should + base verb)",
          explanation: "After the modal 'should', use the base verb: If anyone should ask…" },
        { type: "word_order", words: ["If", "you", "happen", "to", "see", "Mariana", "say", "hi", "from", "me"], correctOrder: ["If", "you", "happen", "to", "see", "Mariana", "say", "hi", "from", "me"], hint: "If + you + happen to + verb…" },
        { type: "multiple_choice", question: "Which sentence presents rain as a real, open possibility?", options: ["If it rains, we'll eat inside.", "If it were to rain, we'd eat inside.", "If it rained, we'd eat inside.", "Were it to rain, we would eat inside."], correctIndex: 0, explanation: "If + present + will = a real, open possibility. The others are hypothetical." },
        { type: "true_false", statement: "\"Supposing you won the lottery, would you keep working?\" uses the past tense because the situation is imaginary.", answer: true, explanation: "Supposing + past simple works like 'if' + past: an imaginary situation." },
        { type: "multiple_choice", question: "Which is the most diplomatic way to propose a deal to a client?", options: ["We give you a discount of ten percent if you are signing the contract this week.", "If we were to offer a 10% discount, would you sign this week?", "You have to sign this week, and then maybe we give you 10% off.", "Sign this week and you get 10% off, OK? That's the deal."], correctIndex: 1, explanation: "If + were to makes the offer tentative and polite: it opens a negotiation." }
      ]
    },

    /* ================ GRAMMAR · ELLIPSIS AND SUBSTITUTION ================ */

    "x4-c2-grammar-ellipsis": {
      lessonId: "x4-c2-grammar-ellipsis", level: "C2", track: "Grammar", topic: "grammar", skill: "grammar",
      title: "Ellipsis and substitution: so, not, one, do so, to", tipo: "aprende", xpReward: 78, mascotState: "explaining",
      explanation: {
        body: "Fluent speakers avoid repeating words. Substitute a clause with so/not (I think so, I hope not), a noun with one/ones (the brown ones), a verb phrase with do/do so or an auxiliary (She can't come, but I can). Leave out the verb after 'to' (I'd love to) and after auxiliaries.",
        examples: [
          { en: "Is the bank open on Saturday? — I think so." },
          { en: "I don't like these shoes, but I love the brown ones." },
          { en: "I didn't want to go, but I had to." }
        ],
        sections: [
          { kind: "intro", body: "Spanish drops words too, but in different places: \"Creo que sí\", \"Yo también\", \"Me encantaría\". Translated word for word, they give \"I think yes\", \"Me too\" for a negative, or \"I'd love\". Native speakers use small words (so, not, one, do, to) to stand in for what was already said. Getting them right is one of the clearest signs of a C2 speaker." },
          { kind: "regla", body: "Clause → so / not: I think so · I hope not · I'm afraid so · I guess not · I don't think so.\nNoun → one / ones: this one, the blue ones, a cheaper one.\nVerb phrase → auxiliary: She can't drive, but her brother can. · Have you finished? — I have.\nVerb phrase → do so (formal): We were asked to review it, and we did so.\nAgreement → So / Neither + auxiliary + subject: So do I. · Neither have I.\nInfinitive → to: I'd love to. · I didn't want to, but I had to." },
          { kind: "ejemplos", items: [
            { en: "Will it be expensive? — I hope not.", es: "hope not = I hope it won't be" },
            { en: "Are you coming to the posada on Friday? — I'm afraid not.", es: "polite no" },
            { en: "My husband doesn't speak French, and neither do I.", es: "negative agreement" },
            { en: "We have a red car and a blue one.", es: "one = car" },
            { en: "She said she would finish the report by Monday, and she did.", es: "did = finished the report" },
            { en: "Did you call the insurance company? — Not yet, but I'm going to.", es: "to = to call them" }
          ] },
          { kind: "errores", items: [
            { no: "I think yes.", si: "I think so.", pq: "A word-for-word copy of 'creo que sí'. Use 'so'." },
            { no: "I don't like coffee. — Me too.", si: "Neither do I. / Me neither.", pq: "Agreeing with a negative needs 'neither'." },
            { no: "Would you like to come? — I'd love.", si: "I'd love to.", pq: "Keep 'to' when you drop the verb." },
            { no: "I have a red car and my wife has a blue.", si: "…and my wife has a blue one.", pq: "An adjective alone can't replace a countable noun: add 'one'." }
          ] },
          { kind: "resumen", body: "so/not for clauses · one/ones for nouns · auxiliaries and do so for verbs · keep 'to'." },
          { kind: "puente" }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "Is the bank open on Saturday? — I think ___.", options: ["yes", "it", "so", "that"], correctIndex: 2, explanation: "I think so — never 'I think yes'." },
        { type: "multiple_choice", question: "Will the repairs be expensive? — I hope ___.", options: ["no", "don't", "so not", "not"], correctIndex: 3, explanation: "I hope not = I hope they won't be." },
        { type: "fill_blank", sentence: "I don't like these shoes, but I love the brown ___.", answers: ["ones"], hint: "Replace 'shoes' (plural).", explanation: "ones replaces a plural countable noun." },
        { type: "multiple_choice", question: "My husband doesn't speak French, and ___.", options: ["neither do I", "neither I do", "so don't I", "me too"], correctIndex: 0, explanation: "Negative agreement: neither + auxiliary + subject." },
        { type: "fill_blank", sentence: "Did you call the insurance company? — Not yet, but I'm going ___ this afternoon.", answers: ["to"], hint: "Keep one small word, drop 'call them'.", explanation: "I'm going to (call them)." },
        { type: "find_error", question: "Find the mistake.",
          segments: ["We were asked to review the contract, and we ", { u: "did so" }, " carefully. ", { u: "Then" }, " they asked if we agreed, and we said we ", { u: "did" }, ", but in fact we ", { u: "didn't it" }, "."],
          correctIndex: 3, correction: "didn't (no 'it')",
          explanation: "The auxiliary already replaces the verb phrase: we didn't." },
        { type: "word_order", words: ["I", "wanted", "to", "stay", "longer", "but", "I", "couldn't"], correctOrder: ["I", "wanted", "to", "stay", "longer", "but", "I", "couldn't"], hint: "…but + subject + auxiliary" },
        { type: "multiple_choice", question: "Are you coming to the posada on Friday? — ___", options: ["I'm afraid no, I'm working late.", "I'm afraid not, I'm working late.", "I'm afraid I don't, I'm working late.", "I afraid not, I working late."], correctIndex: 1, explanation: "I'm afraid not = a polite 'no'." },
        { type: "true_false", statement: "In \"Carlos can't drive, but his sister can\", 'drive' is left out after 'can' because it's understood.", answer: true, explanation: "The auxiliary stands in for the whole verb phrase." },
        { type: "multiple_choice", question: "She promised she would finish the report by Monday, and she ___.", options: ["made", "was", "did", "did so it"], correctIndex: 2, explanation: "did = finished the report." }
      ]
    },

    /* ============== FUNCTIONAL · DISAGREEING DIPLOMATICALLY ============== */

    "x4-c2-func-disagree": {
      lessonId: "x4-c2-func-disagree", level: "C2", track: "Functional English", topic: "work", skill: "use",
      title: "Disagreeing diplomatically at work", tipo: "aprende", xpReward: 78, mascotState: "explaining",
      explanation: {
        body: "At C2 the challenge isn't saying no, it's saying no to your boss or a client without damaging the relationship. Show you understand first (I see where you're coming from), soften the claim (I'm not entirely convinced), talk about yourself, not them (I see it slightly differently), and offer an alternative (Couldn't we…?).",
        examples: [
          { en: "I see where you're coming from, but the numbers tell a different story." },
          { en: "I'm not sure I'd go that far." },
          { en: "Wouldn't it make more sense to test it first?" }
        ],
        sections: [
          { kind: "intro", body: "In many Mexican workplaces people avoid open disagreement with the boss. In a US or Canadian meeting, staying silent can look like agreement, so you'll need to disagree out loud. The trick is to do it with softeners, so the other person keeps face. (For formal debates, see the lesson on conceding and countering.)" },
          { kind: "regla", body: "1. Acknowledge: I see where you're coming from · I take your point · That's a fair point.\n2. Soften: I'm not entirely convinced · I'm not sure I'd go that far · I see it slightly differently.\n3. Challenge politely: Correct me if I'm wrong, but… · I'd question whether…\n4. Offer an alternative: Couldn't we…? · Wouldn't it make more sense to…? · I was wondering if we might…\nAvoid: You're wrong · That's a terrible idea · No. Careful with 'With all due respect…': it often sounds like a fight is coming." },
          { kind: "expresiones", items: [
            { en: "I take your point, but…", es: "I accept part of what you say" },
            { en: "That's one way of looking at it.", es: "polite code for 'I see it differently'" },
            { en: "Correct me if I'm wrong, but didn't we agree on March?", es: "a soft challenge" },
            { en: "I was wondering if we could revisit the deadline.", es: "the past tense adds distance and politeness" },
            { en: "I'm not entirely convinced that the new schedule will work.", es: "'not entirely' softens the disagreement" }
          ] },
          { kind: "errores", items: [
            { no: "You are wrong, the budget is too small.", si: "I'm not sure the budget is big enough.", pq: "Talk about your view, not the other person's mistake." },
            { no: "It makes more sense to test it first, no?", si: "Wouldn't it make more sense to test it first?", pq: "The tag 'no?' is a copy of Spanish; use a negative question." },
            { no: "I'm agree with you, but…", si: "I agree with you, but…", pq: "'Agree' is a verb, not an adjective: no 'am'." },
            { no: "With all due respect, your idea is bad.", si: "I see it slightly differently.", pq: "'With all due respect' often warns of a strong attack." }
          ] },
          { kind: "resumen", body: "Acknowledge → soften → explain → offer an alternative. 'I', not 'you'." },
          { kind: "puente" }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "Your boss says: \"We should cut the training budget.\" Which reply is the most diplomatic?", options: ["No way, honestly that is the worst idea anyone has had in this office all year.", "You're wrong about the budget, and everybody here knows it.", "I see the logic, but I'm not sure we'd save much in the long run.", "No. Training is important. We can't do that."], correctIndex: 2, explanation: "Acknowledge (I see the logic) + soften (I'm not sure)." },
        { type: "matching", instruction: "Match each phrase with what it does.", pairs: [
          { l: "I see where you're coming from", r: "shows you understand" },
          { l: "I'm not sure I'd go that far", r: "softly rejects an exaggeration" },
          { l: "Correct me if I'm wrong, but…", r: "challenges politely" },
          { l: "Couldn't we look at other options?", r: "suggests an alternative" }
        ] },
        { type: "fill_blank", sentence: "I see where you're ___ from, but the numbers tell a different story.", answers: ["coming"], hint: "I see where you're ___ from = I understand your view.", explanation: "I see where you're coming from = I understand why you think that." },
        { type: "multiple_choice", question: "In US offices, \"With all due respect…\" often signals that…", options: ["the speaker fully agrees", "a strong disagreement is coming", "the meeting is about to end", "the speaker is asking for a favor"], correctIndex: 1, explanation: "Despite the polite words, it usually comes before a direct criticism." },
        { type: "true_false", statement: "\"I was wondering if we could revisit the deadline\" sounds softer than \"I want to change the deadline\".", answer: true, explanation: "The past continuous creates distance, so the request sounds more tentative." },
        { type: "find_error", question: "Find the mistake.",
          segments: ["I'm not sure I ", { u: "would go" }, " that far, but I ", { u: "take" }, " your point ", { u: "that" }, " costs are ", { u: "rised" }, "."],
          correctIndex: 3, correction: "rising",
          explanation: "'Rise' is irregular (rise–rose–risen), and here it's continuous: costs are rising." },
        { type: "word_order", words: ["I'm", "not", "sure", "I'd", "go", "that", "far"], correctOrder: ["I'm", "not", "sure", "I'd", "go", "that", "far"], hint: "A soft way to reject an exaggeration." },
        { type: "multiple_choice", question: "A client says: \"Your price is way too high.\" Which reply keeps the conversation open?", options: ["Our price is fair. Maybe you just don't understand what we do.", "Then you are free to go to another supplier, no problem.", "Is not too high, is the normal price for this service.", "I understand it's a big investment. Could I walk you through what's included?"], correctIndex: 3, explanation: "Acknowledge the concern, then offer more information instead of arguing." },
        { type: "multiple_choice", question: "Which is a correct negative question to suggest something politely?", options: ["Wouldn't it make more sense to test it first?", "It makes more sense to test it first, no?", "Doesn't make more sense to test it first?", "Not would it make sense to test it first?"], correctIndex: 0, explanation: "Negative auxiliary + subject + verb: Wouldn't it make more sense…?" },
        { type: "multiple_choice", question: "\"That's one way of looking at it\" usually means…", options: ["I completely agree with you", "I didn't hear what you said", "I see it differently", "Please repeat your idea"], correctIndex: 2, explanation: "It's a polite signal that the speaker has a different view." }
      ]
    },

    /* =================== PRACTICAL · THE DELICATE EMAIL =================== */

    "x4-c2-practical-email": {
      lessonId: "x4-c2-practical-email", level: "C2", track: "Practical English", topic: "work", skill: "use",
      title: "The delicate email: bad news, reminders and apologies", tipo: "aprende", xpReward: 78, mascotState: "explaining",
      explanation: {
        body: "A delicate email follows a pattern: a short buffer, the news stated clearly, the reason, an alternative, and goodwill at the end. Soften with I'm afraid, Unfortunately, Regrettably. Avoid blame with impersonal phrasing (The address appears to have been incomplete). Close naturally: Please don't hesitate to contact me.",
        examples: [
          { en: "I'm afraid we're unable to meet the Friday deadline." },
          { en: "I wanted to follow up on invoice 2045, which is now 30 days overdue." },
          { en: "We sincerely apologize for any inconvenience this may have caused." }
        ],
        sections: [
          { kind: "intro", body: "Telling a client their order is late, reminding someone to pay, or apologizing for a mistake: these emails decide whether you keep the client. Mexican business Spanish has lovely formulas (\"Quedo a sus órdenes\", \"Quedo atento\") that sound strange when translated word for word. Here's how to sound natural, firm and kind at the same time." },
          { kind: "regla", body: "1. Buffer: Thank you for your patience. · Further to our call this morning…\n2. News: I'm afraid… · Unfortunately… · Regrettably…\n3. Reason (short, no drama): due to a delay at customs.\n4. Alternative: We can offer… · We'd be happy to…\n5. Goodwill: Thank you for your understanding. · Please don't hesitate to contact me.\nReminders: I wanted to follow up on… · Just a reminder that… · Could you let me know when we can expect…?\nNo blame: 'The address appears to have been incomplete', not 'You wrote the wrong address'." },
          { kind: "expresiones", items: [
            { en: "Please don't hesitate to contact me if you need anything else.", es: "natural version of 'Quedo a sus órdenes'" },
            { en: "I look forward to hearing from you.", es: "natural version of 'Quedo atento a sus comentarios'" },
            { en: "I appreciate this isn't the news you were hoping for.", es: "shows empathy before an alternative" },
            { en: "This should not have happened, and we're taking steps to make sure it doesn't happen again.", es: "a real apology plus action" },
            { en: "Could you let me know when we can expect payment?", es: "firm but polite reminder" }
          ] },
          { kind: "errores", items: [
            { no: "I remain attentive to your comments.", si: "I look forward to hearing from you.", pq: "A word-for-word copy of 'Quedo atento'." },
            { no: "We apologize for the inconveniences.", si: "We apologize for the inconvenience.", pq: "In this phrase, 'inconvenience' is uncountable: no -s." },
            { no: "I write you to inform you that…", si: "I'm writing to let you know that…", pq: "Use the present continuous, and 'write to' someone." },
            { no: "You made a mistake in the address.", si: "The address appears to have been incomplete.", pq: "Impersonal phrasing avoids blaming the reader." }
          ] },
          { kind: "resumen", body: "Buffer → news → reason → alternative → goodwill. Soft words, clear facts, no blame." },
          { kind: "puente" }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "What's the natural English for \"Quedo atento a sus comentarios\"?", options: ["I stay attentive to your comments.", "I remain attentive of your comments.", "I look forward to your comments.", "I keep waiting your comments."], correctIndex: 2, explanation: "I look forward to your comments / to hearing from you." },
        { type: "multiple_choice", question: "Which sentence chases a late payment politely but firmly?", options: ["I'm writing to follow up on invoice 2045, which is now 30 days overdue.", "Why haven't you paid invoice 2045 yet? It has been a month already.", "Pay invoice 2045 today, or we will be forced to take further action.", "Sorry to bother you, but maybe you could pay invoice 2045 if you want?"], correctIndex: 0, explanation: "States the facts (invoice, 30 days) without aggression or begging." },
        { type: "fill_blank", sentence: "We sincerely apologize for any ___ this may have caused.", answers: ["inconvenience"], hint: "Uncountable noun: the trouble caused.", explanation: "…for any inconvenience this may have caused (no -s)." },
        { type: "word_order", words: ["Unfortunately", "we", "are", "unable", "to", "meet", "the", "Friday", "deadline"], correctOrder: ["Unfortunately", "we", "are", "unable", "to", "meet", "the", "Friday", "deadline"], hint: "Soft opener + we are unable to…" },
        { type: "multiple_choice", question: "Which sentence explains the problem without blaming the client?", options: ["You wrote the wrong address on the order form.", "The delivery address on the order appears to have been incomplete.", "Your address was bad, so this is not really our fault.", "You obviously didn't put the full address, as usual."], correctIndex: 1, explanation: "'appears to have been' is impersonal and tentative: no one is accused." },
        { type: "true_false", statement: "\"I'm afraid we're unable to offer a refund\" sounds softer than \"We can't give you a refund.\"", answer: true, explanation: "'I'm afraid' and 'unable to' soften the same message." },
        { type: "find_error", question: "Find the mistake.",
          segments: ["Further ", { u: "to" }, " our phone call, ", { u: "I'm writing" }, " to confirm the new date and to apologize for the ", { u: "inconveniences" }, " ", { u: "caused" }, "."],
          correctIndex: 2, correction: "inconvenience",
          explanation: "In 'apologize for the inconvenience', the noun is uncountable." },
        { type: "multiple_choice", question: "What's the best equivalent of \"Quedo a sus órdenes\"?", options: ["I stay at your orders for anything that you could possibly need from us.", "I remain to your orders.", "I am at your orders for all.", "Please don't hesitate to contact me if you need anything else."], correctIndex: 3, explanation: "The natural closing offers help without a literal translation." },
        { type: "multiple_choice", question: "Which subject line is best for telling a client about a delay?", options: ["BAD NEWS!!!", "Problem with your thing", "Update on order #5521: new delivery date", "Sorry sorry sorry, we really messed up this time"], correctIndex: 2, explanation: "Specific and calm: the reader knows what the email is about." },
        { type: "fill_blank", sentence: "Thank you for your ___ and patience while we resolve this.", answers: ["understanding"], hint: "A classic closing: Thank you for your ___.", explanation: "Thank you for your understanding." }
      ]
    },

    /* ================= USE OF ENGLISH · NOMINALIZATION ================= */

    "x4-c2-use-nominalization": {
      lessonId: "x4-c2-use-nominalization", level: "C2", track: "Use of English", topic: "style", skill: "use",
      title: "Nominalization: turning actions into nouns", tipo: "aprende", xpReward: 78, mascotState: "explaining",
      explanation: {
        body: "Formal reports, academic texts and CVs often turn verbs and adjectives into nouns: 'Prices rose sharply, which worried investors' becomes 'The sharp rise in prices worried investors'. The adverb becomes an adjective, the verb becomes a noun, and 'because + clause' becomes 'due to / owing to + noun'.",
        examples: [
          { en: "We analyzed the data carefully. → A careful analysis of the data…" },
          { en: "Because the supplier delivered late… → Owing to the supplier's late delivery…" },
          { en: "We appreciate that you were patient. → We appreciate your patience." }
        ],
        sections: [
          { kind: "intro", body: "Compare: \"We decided to close the Puebla branch because sales fell.\" and \"The decision to close the Puebla branch followed a fall in sales.\" Same facts, but the second sounds like a report. That's nominalization: actions become things. It's the key to formal writing, from a quarterly report to a cover letter." },
          { kind: "regla", body: "Verb → noun: decide → decision · fail → failure · approve → approval · reduce → reduction · analyze → analysis · implement → implementation.\nAdverb → adjective: rose sharply → a sharp rise · delivered late → late delivery.\nClause → noun phrase: because they delayed → due to the delay · when it closed → after its closure.\nThe 'doer' becomes a possessive or an 'of' phrase: the government decided → the government's decision · they implemented the system → the implementation of the system.\nUse it in moderation: three nouns in a row makes a sentence heavy." },
          { kind: "ejemplos", items: [
            { en: "There has been a marked increase in customer complaints.", es: "report style" },
            { en: "The closure of the factory affected the whole town.", es: "closed → closure" },
            { en: "Their failure to meet the deadline cost them the contract.", es: "failed to → failure to" },
            { en: "The implementation of the new system led to faster response times.", es: "implemented → implementation" },
            { en: "Approval of the budget is expected next week.", es: "approve → approval" }
          ] },
          { kind: "errores", items: [
            { no: "The implement of the new system…", si: "The implementation of the new system…", pq: "'Implement' is the verb; the noun ends in -ation." },
            { no: "Due to the supplier delivered late…", si: "Due to the supplier's late delivery…", pq: "'Due to' is followed by a noun phrase, not a clause." },
            { no: "There was a sharply rise in sales.", si: "There was a sharp rise in sales.", pq: "A noun takes an adjective, not an adverb." },
            { no: "The analyse of the results…", si: "The analysis of the results…", pq: "Noun: analysis. Verb: analyze." }
          ] },
          { kind: "resumen", body: "verb → noun · adverb → adjective · because + clause → due to + noun. Formal, but don't overdo it." },
          { kind: "puente" }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "The government decided to raise taxes, which surprised everyone. → The government's ___ to raise taxes surprised everyone.", options: ["deciding", "decision", "decide", "decisive"], correctIndex: 1, explanation: "decide → decision (noun)." },
        { type: "fill_blank", sentence: "Sales fell sharply. → There was a sharp ___ in sales.", answers: ["fall", "drop", "decline", "decrease"], hint: "A noun for 'going down'.", explanation: "a sharp fall / drop / decline in sales." },
        { type: "multiple_choice", question: "Which is the nominalized version of \"Because the supplier delivered late, we lost the contract.\"?", options: ["Because the supplier late delivered, we lost the contract.", "Owing to the supplier delivered late, we lost the contract.", "Due to late, the supplier delivered and we lost the contract.", "Owing to the supplier's late delivery, we lost the contract."], correctIndex: 3, explanation: "Owing to + noun phrase (the supplier's late delivery)." },
        { type: "matching", instruction: "Match each verb with its noun.", pairs: [
          { l: "to fail", r: "failure" }, { l: "to approve", r: "approval" },
          { l: "to reduce", r: "reduction" }, { l: "to analyze", r: "analysis" }
        ] },
        { type: "find_error", question: "Find the mistake.",
          segments: ["The ", { u: "implement" }, " of the new system ", { u: "led to" }, " a significant ", { u: "improvement" }, " in ", { u: "response" }, " times."],
          correctIndex: 0, correction: "implementation",
          explanation: "The noun is 'implementation'; 'implement' is the verb." },
        { type: "word_order", words: ["The", "closure", "of", "the", "factory", "affected", "the", "whole", "town"], correctOrder: ["The", "closure", "of", "the", "factory", "affected", "the", "whole", "town"], hint: "The + noun + of + …" },
        { type: "true_false", statement: "Nominalization always makes writing clearer, so you should use it in every sentence.", answer: false, explanation: "Too many nouns make a text heavy. Use it for formal tone, in moderation." },
        { type: "multiple_choice", question: "Which sentence sounds most like a formal report?", options: ["There has been a marked increase in customer complaints.", "Lots more customers are complaining now than before.", "Customers complain way more than they used to.", "More and more people are, like, complaining all the time."], correctIndex: 0, explanation: "Nominalization (a marked increase in…) + no informal words." },
        { type: "fill_blank", sentence: "We appreciate that you were patient. → We appreciate your ___.", answers: ["patience"], hint: "patient → ?", explanation: "patient (adjective) → patience (noun)." },
        { type: "fill_blank", sentence: "They failed to meet the deadline. → Their ___ to meet the deadline cost them the contract.", answers: ["failure"], hint: "fail → ?", explanation: "fail → failure: their failure to meet the deadline." }
      ]
    },

    /* ================ USE OF ENGLISH · WORD FORMATION (practica) ================ */

    "x4-c2-use-word-formation": {
      lessonId: "x4-c2-use-word-formation", level: "C2", track: "Use of English", topic: "words", skill: "use",
      title: "Word formation: the C2 gap-fill", tipo: "practica", xpReward: 80, mascotState: "explaining",
      explanation: {
        body: "Practice for exam-style word formation: change the word in capitals so it fits the gap. At C2 you often need two changes at once, a prefix and a suffix: RECONCILE → irreconcilable, PRECEDENT → unprecedented. Check the grammar of the gap (noun? adjective? verb?) and then the meaning (positive or negative?).",
        examples: [
          { en: "Their differences proved irreconcilable. (RECONCILE)" },
          { en: "The storm caused unprecedented damage. (PRECEDENT)" },
          { en: "mis- = wrongly · over- = too much · under- = not enough" }
        ]
      },
      exercises: [
        { type: "fill_blank", sentence: "The two partners held talks, but their differences proved ___. (RECONCILE)", answers: ["irreconcilable"], hint: "Negative adjective: prefix + verb + -able.", explanation: "ir + reconcil + able = impossible to reconcile." },
        { type: "fill_blank", sentence: "The pandemic caused ___ disruption to small businesses in the city. (PRECEDENT)", answers: ["unprecedented"], hint: "Never seen before.", explanation: "un + precedent + ed = never happened before." },
        { type: "multiple_choice", question: "Her ___ to detail makes her the best accountant in the office. (ATTEND)", options: ["attendance", "attentive", "attention", "attending"], correctIndex: 2, explanation: "attention to detail — attendance is being present at an event." },
        { type: "multiple_choice", question: "Don't ___ the problem: it could cost us our biggest client. (ESTIMATE)", options: ["misestimate", "underestimate", "overestimate", "disestimate"], correctIndex: 1, explanation: "underestimate = think something is smaller or less serious than it is." },
        { type: "fill_blank", sentence: "The new highway will ___ the trip from Toluca to the airport. (SHORT)", answers: ["shorten"], hint: "Adjective → verb with -en.", explanation: "short → shorten (make shorter)." },
        { type: "fill_blank", sentence: "Most of the criticism in the review was completely ___. (JUSTIFY)", answers: ["unjustified"], hint: "Negative + past participle adjective.", explanation: "un + justified = without a good reason." },
        { type: "multiple_choice", question: "The audit exposed the ___ of public funds by two officials. (APPROPRIATE)", options: ["misappropriation", "inappropriation", "disappropriation", "unappropriation"], correctIndex: 0, explanation: "misappropriation = using money dishonestly for the wrong purpose." },
        { type: "find_error", question: "Find the word formation mistake.",
          segments: ["The ", { u: "reliability" }, " of the data is ", { u: "questionable" }, ", and the ", { u: "conclusions" }, " seem ", { u: "unconsistent" }, "."],
          correctIndex: 3, correction: "inconsistent",
          explanation: "The negative of 'consistent' takes in-: inconsistent." },
        { type: "matching", instruction: "Match each prefix with its meaning.", pairs: [
          { l: "mis-", r: "wrongly" }, { l: "over-", r: "too much" },
          { l: "under-", r: "not enough" }, { l: "re-", r: "again" }
        ] },
        { type: "fill_blank", sentence: "There's a growing ___ in the team that the plan won't work. (REALIZE)", answers: ["realization", "realisation"], hint: "Verb → noun with -ation.", explanation: "realize → realization." }
      ]
    },

    /* =========== USE OF ENGLISH · COLLOCATIONS FOR MEETINGS (practica) =========== */

    "x4-c2-use-collocations": {
      lessonId: "x4-c2-use-collocations", level: "C2", track: "Use of English", topic: "work", skill: "use",
      title: "Collocations for meetings and arguments: raise, draw, strike", tipo: "practica", xpReward: 80, mascotState: "explaining",
      explanation: {
        body: "Practice the verb + noun pairs that make you sound precise in meetings and debates: raise concerns, draw a distinction, strike a balance, reach a consensus, bear the brunt, set a precedent, lodge a complaint, gain traction, shoulder the responsibility. The verb is fixed: 'make a balance' or 'rise concerns' sound wrong.",
        examples: [
          { en: "We need to strike a balance between cost and quality." },
          { en: "Several employees raised concerns about the new schedule." },
          { en: "Small businesses bore the brunt of the tax increase." }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "We need to ___ a balance between cost and quality.", options: ["hit", "strike", "make", "do"], correctIndex: 1, explanation: "strike a balance = find the right middle point." },
        { type: "multiple_choice", question: "Several employees ___ concerns about the new schedule.", options: ["rose", "lifted", "grew", "raised"], correctIndex: 3, explanation: "raise (transitive) concerns. 'Rise' has no object." },
        { type: "fill_blank", sentence: "It's important to ___ a distinction between an honest mistake and negligence.", answers: ["draw", "make"], hint: "___ a distinction between A and B", explanation: "draw (or make) a distinction between…" },
        { type: "matching", instruction: "Match the verb with the noun it goes with.", pairs: [
          { l: "reach", r: "a consensus" }, { l: "lodge", r: "a formal complaint" },
          { l: "set", r: "a precedent" }, { l: "bear", r: "the brunt" }
        ] },
        { type: "multiple_choice", question: "Small businesses ___ the brunt of the tax increase.", options: ["bore", "carried", "took", "held"], correctIndex: 0, explanation: "bear (bore, borne) the brunt = suffer the worst part." },
        { type: "fill_blank", sentence: "After three hours of discussion, the board finally ___ a consensus.", answers: ["reached"], hint: "Past tense: ___ a consensus.", explanation: "reach a consensus = agree as a group." },
        { type: "find_error", question: "Find the mistake.",
          segments: ["If we ", { u: "make" }, " an exception for one client, we'll ", { u: "set" }, " a precedent, and others will ", { u: "lodge" }, " complaints ", { u: "for" }, " us."],
          correctIndex: 3, correction: "against",
          explanation: "You lodge a complaint against someone (or about something)." },
        { type: "true_false", statement: "\"A viable alternative\" is an option that could realistically work.", answer: true, explanation: "viable = able to work in practice." },
        { type: "multiple_choice", question: "Her proposal is starting to ___ traction with the sales team.", options: ["win", "make", "gain", "earn"], correctIndex: 2, explanation: "gain traction = start to be accepted or to make progress." },
        { type: "word_order", words: ["She", "shouldered", "the", "responsibility", "for", "the", "mistake"], correctOrder: ["She", "shouldered", "the", "responsibility", "for", "the", "mistake"], hint: "shoulder the responsibility for…" }
      ]
    },

    /* ============== PRACTICAL · NEGOTIATING TERMS (practica) ============== */

    "x4-c2-practical-negotiation": {
      lessonId: "x4-c2-practical-negotiation", level: "C2", track: "Practical English", topic: "work", skill: "use",
      title: "Negotiating terms: conditional offers and concessions", tipo: "practica", xpReward: 80, mascotState: "explaining",
      explanation: {
        body: "Practice the language of a real negotiation, like a freelancer in Guadalajara agreeing a rate with a US client. Make offers conditional (We'd be prepared to… provided that…), trade concessions (If you could…, we could…), postpone hard points (Let's put that to one side for now) and check the deal (So, just to recap…). After provided that, as long as and on condition that, use the present, not 'will'.",
        examples: [
          { en: "We'd be prepared to lower the price provided that you sign for two years." },
          { en: "If you could pay 50% upfront, we could deliver a week earlier." },
          { en: "I'll need to run it by my manager before I can confirm." }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "We'd be prepared to lower the price ___ you sign a two-year contract.", options: ["unless", "despite", "provided that", "even"], correctIndex: 2, explanation: "provided that = only if." },
        { type: "multiple_choice", question: "Which sentence trades one concession for another?", options: ["Pay half of the total now, please, and then we can talk about the rest.", "If you could pay 50% upfront, we could deliver a week earlier.", "We always deliver early to our clients, so don't worry about that.", "Maybe you pay something, and maybe we deliver earlier. We'll see."], correctIndex: 1, explanation: "If you could… we could… links what you ask for to what you give." },
        { type: "fill_blank", sentence: "Let's meet ___: you cover shipping and we'll absorb the packaging cost.", answers: ["halfway"], hint: "meet ___ = compromise", explanation: "meet halfway = each side gives something." },
        { type: "multiple_choice", question: "I'll need to run it ___ my manager before I can confirm.", options: ["to", "with", "for", "by"], correctIndex: 3, explanation: "run something by someone = ask for their opinion or approval." },
        { type: "true_false", statement: "\"That's not something we can agree to at this stage\" leaves the door open for later.", answer: true, explanation: "'at this stage' suggests things could change." },
        { type: "matching", instruction: "Match each phrase with its purpose.", pairs: [
          { l: "Where do you have some flexibility?", r: "finding the other side's room to move" },
          { l: "Let's put that to one side for now.", r: "postponing a difficult point" },
          { l: "That's our final offer.", r: "signaling no more concessions" },
          { l: "So, just to recap…", r: "summarizing what was agreed" }
        ] },
        { type: "word_order", words: ["We", "could", "consider", "it", "as", "long", "as", "delivery", "is", "guaranteed"], correctOrder: ["We", "could", "consider", "it", "as", "long", "as", "delivery", "is", "guaranteed"], hint: "…as long as + present" },
        { type: "find_error", question: "Find the mistake.",
          segments: ["We'll agree ", { u: "on condition" }, " that the payment ", { u: "will be made" }, " within 30 days ", { u: "of" }, " ", { u: "receiving" }, " the invoice."],
          correctIndex: 1, correction: "is made",
          explanation: "After 'on condition that', use the present for the future: the payment is made." },
        { type: "multiple_choice", question: "Client: \"Your rate is above our budget.\" Which reply is the best negotiating move?", options: ["My rate is my rate. Take it or leave it, I have other clients waiting.", "OK, no problem, I'll do the whole project for whatever you can pay.", "If we cut the revisions from five to three, I could bring it down by 10%.", "Your budget is very small for a project like this, honestly."], correctIndex: 2, explanation: "A conditional concession: you give something (price) and get something (fewer revisions)." },
        { type: "multiple_choice", question: "\"Let's put that to one side for now\" means…", options: ["let's discuss it later", "let's reject it completely", "let's accept it as it is", "let's write it in the contract"], correctIndex: 0, explanation: "put something to one side = leave it for later." }
      ]
    },

    /* ================ READING · OPINION COLUMN (practica) ================ */

    "x4-c2-read-opinion": {
      lessonId: "x4-c2-read-opinion", level: "C2", track: "Reading", topic: "society", skill: "reading",
      title: "Reading: \"Ando a mil\" — the cult of being busy", tipo: "practica", xpReward: 80, mascotState: "explaining",
      explanation: {
        body: "A C2 opinion column about why being busy has become a status symbol. Opinion writers rarely say everything directly: read for the author's attitude, the concession they make, and what they imply but never state. Watch for irony.",
        examples: [
          { en: "conspicuous busyness = being busy in a way others can see" },
          { en: "To be fair, … = a concession before the author's real point" }
        ]
      },
      exercises: [
        { type: "reading", title: "Ando a mil: the quiet tyranny of being busy",
          passage: "Ask a friend in Mexico City how she is and, more often than not, the answer will not be \"fine\" but \"ando a mil\": I'm running at a thousand. It is said with a sigh, yet rarely with regret. Somewhere along the way, exhaustion stopped being a complaint and became a credential.\n\nSociologists have a name for this: conspicuous busyness. A century ago, the wealthy displayed their status through leisure: long lunches, idle afternoons. Today the signal has been reversed. A packed calendar suggests that one is in demand, and being in demand suggests that one matters. Busyness, in other words, has become the new luxury good.\n\nTo be fair, many people are genuinely overstretched. Two jobs, a commute along Periférico and a family to look after leave little room for idle afternoons, and it would be glib to dismiss real pressure as mere vanity. My quarrel is not with those who are busy, but with the culture that applauds it. When we humblebrag about answering emails at midnight, we are not describing our lives; we are performing them.\n\nThe cost of that performance is harder to see. Hours spent looking busy are hours not spent thinking, and a team that rewards the fastest reply rather than the best idea will, sooner or later, get exactly what it pays for. Perhaps the most radical answer to \"How are you?\" is the one we have almost forgotten how to give: \"Fine, actually. I had time to think.\"",
          questions: [
            { q: "What is the author's main argument?", options: ["People in Mexico City work fewer hours than they claim.", "Leisure is a waste of time for ambitious people.", "The real problem is a culture that celebrates busyness, not busy people.", "Companies should ban work emails after midnight."], correctIndex: 2, explanation: "\"My quarrel is not with those who are busy, but with the culture that applauds it.\"" },
            { q: "\"It is said with a sigh, yet rarely with regret\" suggests that people…", options: ["complain about being busy but are secretly proud of it", "are too tired to explain how they feel", "regret taking on so much work", "never talk about their jobs with friends"], correctIndex: 0, explanation: "The sigh is a complaint, but there's no regret: being busy is a source of pride." },
            { q: "What is the function of the paragraph that begins \"To be fair\"?", options: ["It gives statistics about working hours in Mexico.", "It acknowledges a counterargument before restating the author's position.", "It changes the topic to transportation problems.", "It proves that everyone who says they are busy is lying."], correctIndex: 1, explanation: "It concedes that real pressure exists, then returns to the main point (the culture)." },
            { q: "\"A team that rewards the fastest reply rather than the best idea will get exactly what it pays for\" implies that the team will…", options: ["save money on salaries", "lose its best employees to competitors", "receive more and more creative proposals as time goes by", "end up with quick answers but few good ideas"], correctIndex: 3, explanation: "If speed is what you reward, speed (not quality) is what you'll get." }
          ] },
        { type: "multiple_choice", question: "In \"exhaustion… became a credential\", 'credential' means…", options: ["a medical problem", "an official document you need for international travel", "a reason to complain", "proof of a person's status or worth"], correctIndex: 3, explanation: "Being exhausted now works like a qualification: it 'proves' you matter." },
        { type: "multiple_choice", question: "\"Today the signal has been reversed\" means that…", options: ["busy schedules, not free time, now show high status", "rich people no longer care about status", "people now have more free time than a century ago", "sociologists have changed their theories"], correctIndex: 0, explanation: "A century ago leisure showed status; now a full calendar does." },
        { type: "true_false", statement: "The author claims that everyone who says they're busy is just showing off.", answer: false, explanation: "\"It would be glib to dismiss real pressure as mere vanity.\"" },
        { type: "true_false", statement: "According to the text, wealthy people a century ago showed their status through free time.", answer: true, explanation: "\"The wealthy displayed their status through leisure.\"" },
        { type: "matching", instruction: "Match each word from the text with its meaning.", pairs: [
          { l: "conspicuous", r: "designed to be noticed" },
          { l: "to humblebrag", r: "to boast while pretending to complain" },
          { l: "glib", r: "too simple and shallow" },
          { l: "overstretched", r: "with too many demands on your time" }
        ] },
        { type: "multiple_choice", question: "Which person would the author most likely admire?", options: ["An employee who answers every email within two minutes, day or night.", "A friend who posts photos of her completely full calendar.", "A CEO who proudly tells every interviewer that he only sleeps four hours a night.", "A manager who leaves at six and comes back with a carefully planned idea."], correctIndex: 3, explanation: "The author values time to think over the performance of being busy." },
        { type: "multiple_choice", question: "What is the tone of the final line, \"Fine, actually. I had time to think.\"?", options: ["wry and slightly provocative", "furious and accusing", "neutral, factual and without any emotion at all", "sad and nostalgic"], correctIndex: 0, explanation: "It's gently ironic: an ordinary answer presented as a radical act." },
        { type: "word_order", words: ["Rest", "is", "not", "a", "reward", "for", "finishing", "work"], correctOrder: ["Rest", "is", "not", "a", "reward", "for", "finishing", "work"], hint: "Rest + is not + a reward + for…" }
      ]
    }

  };

  /* Orden de fusión. El lugar de cada una en el mapa lo da PLACE. */
  var ORDER = [
    "x4-c2-grammar-cleft", "x4-c2-grammar-remote", "x4-c2-grammar-ellipsis",
    "x4-c2-func-disagree", "x4-c2-practical-email", "x4-c2-use-nominalization",
    "x4-c2-use-word-formation", "x4-c2-use-collocations", "x4-c2-practical-negotiation",
    "x4-c2-read-opinion"
  ];

  /* Botón «Siguiente lección»: la que sigue en su misma escalera del mapa
     (nivel + destreza), con PLACE ya aplicado. La última de C2 no tiene. */
  var NEXT = {
    "x4-c2-grammar-ellipsis":     "adv-c2-conditional-inversion",
    "x4-c2-grammar-remote":       "adv-c2-fronting",
    "x4-c2-grammar-cleft":        "adv-c2-reduced-clauses",
    "x4-c2-read-opinion":         "toefl-c2-read-neuroscience",
    "x4-c2-func-disagree":        "x2-use-c2-inversion",
    "x4-c2-practical-email":      "toefl-c2-integrated-writing",
    "x4-c2-use-nominalization":   "x4-c2-use-word-formation",
    "x4-c2-use-word-formation":   "adv-c2-formal-linking",
    "x4-c2-use-collocations":     "x4-c2-practical-negotiation",
    "x4-c2-practical-negotiation": null
  };
  Object.keys(NEXT).forEach(function (id) { L[id].nextLessonId = NEXT[id]; });

  /* Dónde entra cada lección en VESPER_LESSONS_ORDER. El mapa (vesper_path.js)
     muestra cada mundo por destreza en el orden del ORDER, y cada lección se
     abre al completar la anterior de su escalera (nivel + destreza). Por eso
     cada una va después (o antes) de una lección concreta, por id. Si ese id
     no existe, va al final, como antes. */
  var PLACE = {
    "x4-c2-grammar-cleft":        { after: "adv-c2-fronting" },  // otra forma de dar énfasis, tras «Fronting and inversion»
    "x4-c2-grammar-remote":       { after: "adv-c2-conditional-inversion" },  // should / were to, tras los condicionales invertidos
    "x4-c2-grammar-ellipsis":     { after: "x3-c2-grammar-discourse" },  // cohesión, tras «Discourse markers»
    "x4-c2-func-disagree":        { after: "use-c2-hedging" },  // usa el hedging de la lección anterior
    "x4-c2-practical-email":      { after: "x3-c2-use-register" },  // registro formal aplicado a un correo
    "x4-c2-use-nominalization":   { after: "toefl-c2-integrated-writing" },  // estilo escrito formal
    "x4-c2-use-word-formation":   { after: "x4-c2-use-nominalization" },  // la nominalización es la base del word formation
    "x4-c2-use-collocations":     { after: "adv-c2-formal-linking" },  // colocaciones de reuniones…
    "x4-c2-practical-negotiation": { after: "x4-c2-use-collocations" },  // …que se usan al negociar
    "x4-c2-read-opinion":         { after: "x3-c2-read-philosophy" }  // otra columna de ideas, antes de las lecturas TOEFL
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
