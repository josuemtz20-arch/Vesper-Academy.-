/* ============================================================
 * vesper_expansion4_a.js — Expansión 4, lote A (A1 + A2).
 *
 * 10 lecciones de situaciones reales para principiantes: 5 de A1
 * (track "Uso del inglés") y 5 de A2 (track "Inglés práctico").
 * Mezcla tipo "aprende" (explicación completa en sections) y
 * "practica" (sections breves y más ejercicios de uso).
 * Ejercicios: multiple_choice, word_order y, en cada lección, dos de
 * otro tipo (fill_blank, true_false, matching o find_error); sin audio.
 *
 * Mismo esquema que vesper_lessons.js y mismo patrón que
 * vesper_themes_pack3.js:  window.VESPER_EXPANSION4_A = { lessons, order, merge }
 * Prefijo de id "x4-a-" para no chocar con ningún otro pack.
 * Inglés americano (check, to go, cell phone, traveling).
 * La respuesta correcta está repartida entre las posiciones y ninguna
 * lección repite la secuencia de otra (preflight F: < 40 %).
 * Cada lección entra en su escalera del mapa donde dice PLACE (abajo).
 * ============================================================ */
window.VESPER_EXPANSION4_A = (function () {

  var L = {

    /* ============================ A1 ============================ */

    "x4-a-a1-spell-name": {
      lessonId: "x4-a-a1-spell-name", level: "A1", track: "Uso del inglés", topic: "dailylife", skill: "use", tipo: "aprende",
      title: "Presentarte y deletrear tu nombre", xpReward: 42, mascotState: "explaining", nextLessonId: "act-a1-daily-routine",
      explanation: {
        body: "En un hotel, en una llamada o en una oficina te van a pedir tu nombre y te van a preguntar \"How do you spell that?\" (¿cómo se escribe?). Di My first name is... (nombre) y My last name is... (apellido), y deletrea letra por letra. Si hay dos letras iguales juntas, di double: Carrillo = C-A-double R-I-double L-O.",
        examples: [
          { en: "My name is Ximena Carrillo.", es: "Me llamo Ximena Carrillo." },
          { en: "How do you spell your last name?", es: "¿Cómo se escribe tu apellido?" },
          { en: "C-A-double R-I-double L-O.", es: "C-A-doble R-I-doble L-O." }
        ],
        sections: [
          { kind: "intro", body: "Cuando viajas, llamas a un banco o llenas un registro, te van a pedir tu nombre. Los nombres en español (Ximena, Guadalupe, Hernández) suenan nuevos para quien habla inglés, así que casi siempre te dirán: \"How do you spell that?\". Deletrear tu nombre es algo que vas a usar muchísimo." },
          { kind: "regla", body: "Tu nombre: My first name is... (nombre de pila) · My last name is... (apellido) · My full name is... (nombre completo). Para deletrear dices cada letra en inglés. Cuidado con las que más confundimos: la A suena \"ei\", la E suena \"i\", la I suena \"ai\", la G suena \"yi\", la J suena \"yei\", la H suena \"eich\" y la Y suena \"uai\". Dos letras iguales juntas: double (doble). En un correo, @ se dice at y el punto se dice dot." },
          { kind: "vocab", items: [
            { en: "first name", es: "nombre (de pila)" },
            { en: "last name", es: "apellido" },
            { en: "full name", es: "nombre completo" },
            { en: "spell", es: "deletrear, decir cómo se escribe" },
            { en: "letter", es: "letra" },
            { en: "double", es: "doble (dos letras iguales juntas)" },
            { en: "email address", es: "correo electrónico" },
            { en: "at / dot", es: "arroba / punto (en un correo)" }
          ] },
          { kind: "expresiones", items: [
            { en: "What's your name?", es: "¿Cómo te llamas?" },
            { en: "How do you spell that?", es: "¿Cómo se escribe?" },
            { en: "Sorry, is that G or J?", es: "Perdón, ¿es G o J?" },
            { en: "Can you repeat that, please?", es: "¿Puede repetirlo, por favor?" }
          ] },
          { kind: "ejemplos", items: [
            { en: "Receptionist: Good morning. What's your name, please?", es: "Recepcionista: Buenos días. ¿Su nombre, por favor?" },
            { en: "Ximena: My name is Ximena Carrillo.", es: "Ximena: Me llamo Ximena Carrillo." },
            { en: "Receptionist: How do you spell your first name?", es: "Recepcionista: ¿Cómo se escribe su nombre?" },
            { en: "Ximena: X-I-M-E-N-A.", es: "Ximena: X-I-M-E-N-A." },
            { en: "Receptionist: And your last name?", es: "Recepcionista: ¿Y su apellido?" },
            { en: "Ximena: C-A-double R-I-double L-O.", es: "Ximena: C-A-doble R-I-doble L-O." },
            { en: "Receptionist: Thank you. And your email address?", es: "Recepcionista: Gracias. ¿Y su correo electrónico?" },
            { en: "Ximena: It's ximenac at mail dot com.", es: "Ximena: Es ximenac arroba mail punto com." }
          ] },
          { kind: "errores", items: [
            { no: "I call myself Ximena.", si: "My name is Ximena.", pq: "\"Me llamo\" no se traduce palabra por palabra: se dice My name is..." },
            { no: "C-A-two R-I-two L-O.", si: "C-A-double R-I-double L-O.", pq: "Para dos letras iguales juntas se dice double." },
            { no: "How you spell that?", si: "How do you spell that?", pq: "Las preguntas con verbos normales llevan do." }
          ] },
          { kind: "resumen", body: "My first name is... · My last name is... · How do you spell that? · double para letras repetidas · at (@) y dot (.) en un correo." },
          { kind: "puente", body: "Ahora practica con tu propio nombre: deletréalo en voz alta mientras haces los ejercicios." }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "Te preguntan: \"What's your last name?\" ¿Qué te piden?", options: ["Tu apellido", "Tu nombre de pila", "Tu apodo"], correctIndex: 0, explanation: "last name = apellido. first name = nombre de pila." },
        { type: "multiple_choice", question: "¿Cómo suena la I cuando deletreas en inglés?", options: ["Como \"ei\"", "Como \"i\"", "Como \"ai\""], correctIndex: 2, explanation: "La I suena \"ai\" (como en hi). La que suena \"i\" es la E." },
        { type: "multiple_choice", question: "Tu apellido es Carrillo. ¿Cómo lo deletreas?", options: ["C-A-double R-Y-double L-O", "C-A-double R-I-double L-O", "C-A-two R-I-two L-O"], correctIndex: 1, explanation: "Dos letras iguales juntas = double: double R, double L." },
        { type: "multiple_choice", question: "La recepcionista dice: \"How do you spell that?\" ¿Qué quiere?", options: ["Que digas tu nombre letra por letra", "Que hables más despacio, por favor", "Que firmes el registro con tu nombre"], correctIndex: 0, explanation: "spell = deletrear, decir cómo se escribe." },
        { type: "multiple_choice", question: "¿Cómo dices el correo maria.lopez@mail.com?", options: ["maria point lopez arroba mail point com", "maria dot lopez at mail dot com", "maria dot lopez at mail point com"], correctIndex: 1, explanation: "@ = at y el punto = dot." },
        { type: "true_false", statement: "The letter G sounds like \"yei\".", answer: false, explanation: "La G suena \"yi\". La que suena \"yei\" es la J, y la Y suena \"uai\"." },
        { type: "word_order", words: ["spell", "your", "How", "name", "do", "last", "you"], correctOrder: ["How", "do", "you", "spell", "your", "last", "name"], hint: "¿Cómo se escribe tu apellido?" },
        { type: "word_order", words: ["name", "Guadalupe", "My", "is", "first"], correctOrder: ["My", "first", "name", "is", "Guadalupe"], hint: "Mi nombre (de pila) es Guadalupe." },
        { type: "multiple_choice", question: "No entendiste una letra. ¿Qué dices?", options: ["Sorry, you are G?", "Sorry, what letter you say?", "Sorry, is that G or J?"], correctIndex: 2, explanation: "Is that G or J? = ¿Es G o J? Es la forma natural de confirmar una letra." },
        { type: "fill_blank", sentence: "My ___ name is Hernández.", answers: ["last"], hint: "apellido = ___ name", explanation: "last name = apellido. first name = nombre de pila." }
      ]
    },

    "x4-a-a1-cafe-order": {
      lessonId: "x4-a-a1-cafe-order", level: "A1", track: "Uso del inglés", topic: "food", skill: "use", tipo: "practica",
      title: "Pedir en una cafetería", xpReward: 38, mascotState: "explaining", nextLessonId: "x4-a-a1-shop-prices",
      explanation: {
        body: "En una cafetería te hacen casi siempre las mismas preguntas: qué quieres (What can I get you?), de qué tamaño (small, medium, large), si es para aquí o para llevar (For here or to go?) y si quieres algo más (Anything else?). Pide con Can I get a..., please? o I'd like a..., please.",
        examples: [
          { en: "Can I get a medium latte, please?", es: "¿Me das un latte mediano, por favor?" },
          { en: "To go, please.", es: "Para llevar, por favor." },
          { en: "That's it, thanks.", es: "Es todo, gracias." }
        ],
        sections: [
          { kind: "intro", body: "Estás en una cafetería en Estados Unidos, o en una cadena en México con el menú en inglés. El barista habla rápido, pero siempre pregunta lo mismo. Si reconoces cuatro preguntas, ya puedes pedir sin nervios." },
          { kind: "regla", body: "Para pedir: Can I get a..., please? o I'd like a..., please. El tamaño va antes de la bebida: a large coffee (no \"a coffee large\"). \"For here or to go?\" = ¿para tomar aquí o para llevar? El precio se dice en dos números: $4.50 = \"four fifty\"." },
          { kind: "expresiones", items: [
            { en: "What can I get you?", es: "¿Qué te sirvo?" },
            { en: "Can I get a small tea, please?", es: "¿Me das un té chico, por favor?" },
            { en: "For here or to go?", es: "¿Para aquí o para llevar?" },
            { en: "Anything else?", es: "¿Algo más?" },
            { en: "That's it, thanks.", es: "Es todo, gracias." },
            { en: "Can I get a name for the order?", es: "¿A nombre de quién?" }
          ] },
          { kind: "ejemplos", items: [
            { en: "Barista: Hi! What can I get you?", es: "Barista: ¡Hola! ¿Qué te sirvo?" },
            { en: "Luis: Can I get a medium latte, please?", es: "Luis: ¿Me das un latte mediano, por favor?" },
            { en: "Barista: Sure. For here or to go?", es: "Barista: Claro. ¿Para aquí o para llevar?" },
            { en: "Luis: To go, please.", es: "Luis: Para llevar, por favor." },
            { en: "Barista: Anything else?", es: "Barista: ¿Algo más?" },
            { en: "Luis: A blueberry muffin. That's it, thanks.", es: "Luis: Un muffin de mora azul. Es todo, gracias." },
            { en: "Barista: That's seven twenty-five.", es: "Barista: Son siete veinticinco ($7.25)." }
          ] },
          { kind: "errores", items: [
            { no: "Give me a coffee.", si: "Can I get a coffee, please?", pq: "\"Give me\" suena brusco. Pide con Can I get...? o I'd like..." },
            { no: "A coffee big.", si: "A large coffee.", pq: "El tamaño va antes de la bebida, y grande se dice large." },
            { no: "For take away.", si: "To go, please.", pq: "En Estados Unidos se dice to go." }
          ] },
          { kind: "puente", body: "Piensa en tu bebida favorita y pídela en inglés mientras practicas." }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "El barista pregunta: \"For here or to go?\" Quieres llevártelo. ¿Qué dices?", options: ["For here, please.", "To go, please.", "To take, please."], correctIndex: 1, explanation: "To go = para llevar. For here = para tomar aquí." },
        { type: "multiple_choice", question: "¿Cuál es la forma más amable de pedir?", options: ["Can I get a small tea, please?", "Give me a small tea, right now.", "I want tea. Small. Quickly."], correctIndex: 0, explanation: "Can I get..., please? es amable y muy común." },
        { type: "multiple_choice", question: "El barista dice: \"That's six fifty.\" ¿Cuánto pagas?", options: ["$60.50", "$6.50", "$6.15"], correctIndex: 1, explanation: "six fifty = 6 dólares con 50 centavos." },
        { type: "matching", instruction: "Une cada frase del barista o tuya con su significado.", pairs: [ { l: "What can I get you?", r: "¿Qué te sirvo?" }, { l: "For here or to go?", r: "¿Para aquí o para llevar?" }, { l: "Anything else?", r: "¿Algo más?" }, { l: "That's it, thanks.", r: "Es todo, gracias." } ], explanation: "Son las cuatro frases que oyes o dices en casi cualquier cafetería." },
        { type: "word_order", words: ["get", "coffee", "Can", "please", "a", "I", "medium"], correctOrder: ["Can", "I", "get", "a", "medium", "coffee", "please"], hint: "¿Me das un café mediano, por favor?" },
        { type: "multiple_choice", question: "Ya no quieres nada más. ¿Qué dices?", options: ["That's all of it, no.", "It's finish, thanks.", "That's it, thanks."], correctIndex: 2, explanation: "That's it, thanks. = Es todo, gracias." },
        { type: "fill_blank", sentence: "A medium coffee ___ milk, please.", answers: ["with"], hint: "con leche = ___ milk", explanation: "con = with: with milk, with sugar." },
        { type: "word_order", words: ["iced", "I'd", "a", "please", "large", "like", "tea"], correctOrder: ["I'd", "like", "a", "large", "iced", "tea", "please"], hint: "Quisiera un té helado grande, por favor." },
        { type: "multiple_choice", question: "Escuchas: \"What can I get you?\" ¿Qué te preguntan?", options: ["Qué quieres pedir", "Cómo te llamas", "Cuánto vas a pagar"], correctIndex: 0, explanation: "What can I get you? = ¿Qué te sirvo?" },
        { type: "multiple_choice", question: "Te preguntan: \"Can I get a name for the order?\" ¿Qué contestas?", options: ["I'm fine, thanks.", "Yes, a coffee.", "It's Luis."], correctIndex: 2, explanation: "Quieren tu nombre para el vaso: It's Luis. (Y si no lo entienden, ¡ya sabes deletrearlo!)" }
      ]
    },

    "x4-a-a1-time-appointments": {
      lessonId: "x4-a-a1-time-appointments", level: "A1", track: "Uso del inglés", topic: "time", skill: "use", tipo: "aprende",
      title: "La hora y las citas", xpReward: 42, mascotState: "explaining", nextLessonId: "x4-a-a1-routine",
      explanation: {
        body: "Para decir la hora usa It's: It's nine o'clock (9:00), It's nine thirty (9:30). Para la hora de algo usa at (at four) y para el día usa on (on Monday): My appointment is on Monday at four. En la vida diaria se usa a.m. (mañana) y p.m. (tarde y noche), no el reloj de 24 horas. Para proponer: Is ten OK? Para cambiar: Sorry, I can't. How about eleven?",
        examples: [
          { en: "What time is it? — It's ten thirty.", es: "¿Qué hora es? — Son las diez y media." },
          { en: "I'd like to make an appointment.", es: "Quisiera hacer una cita." },
          { en: "Is Monday at four OK?", es: "¿Está bien el lunes a las cuatro?" }
        ],
        sections: [
          { kind: "intro", body: "Sacar cita con el dentista, con el barbero o poner una junta de trabajo: en todos los casos dices un día y una hora, y aceptas o cambias lo que te proponen. Con pocas frases lo resuelves." },
          { kind: "regla", body: "La hora: It's + hora. It's nine o'clock (9:00) · It's nine fifteen (9:15) · It's nine thirty (9:30). La hora de algo: at (at 4:30). El día: on (on Friday). Juntos: on Friday at 4:30. a.m. = de 12 de la noche a 12 del día; p.m. = de 12 del día a 12 de la noche. 17:00 = five p.m. Proponer: Is ten OK? / How about Tuesday? Aceptar: That's perfect. Cambiar: Sorry, I can't. How about...?" },
          { kind: "vocab", items: [
            { en: "appointment", es: "cita (con el doctor, el dentista...)" },
            { en: "o'clock", es: "en punto" },
            { en: "a.m. / p.m.", es: "de la mañana / de la tarde o noche" },
            { en: "morning", es: "la mañana (parte del día)" },
            { en: "tomorrow", es: "mañana (el día siguiente)" },
            { en: "afternoon", es: "la tarde (parte del día)" },
            { en: "late", es: "tarde (después de la hora)" },
            { en: "early", es: "temprano" }
          ] },
          { kind: "expresiones", items: [
            { en: "What time is it?", es: "¿Qué hora es?" },
            { en: "I'd like to make an appointment.", es: "Quisiera hacer una cita." },
            { en: "Is Monday at four OK?", es: "¿Le queda el lunes a las cuatro?" },
            { en: "Sorry, I can't. How about five?", es: "Lo siento, no puedo. ¿Qué tal a las cinco?" },
            { en: "That's perfect.", es: "Perfecto." },
            { en: "See you on Friday!", es: "¡Nos vemos el viernes!" }
          ] },
          { kind: "ejemplos", items: [
            { en: "Receptionist: Good morning, Dr. Ruiz's office.", es: "Recepcionista: Buenos días, consultorio del Dr. Ruiz." },
            { en: "Carmen: Hi. I'd like to make an appointment, please.", es: "Carmen: Hola. Quisiera hacer una cita, por favor." },
            { en: "Receptionist: Sure. Is Monday at ten OK?", es: "Recepcionista: Claro. ¿Le queda el lunes a las diez?" },
            { en: "Carmen: Sorry, I can't. I work in the morning. How about Monday at four?", es: "Carmen: Lo siento, no puedo. Trabajo en la mañana. ¿Qué tal el lunes a las cuatro?" },
            { en: "Receptionist: Four p.m. is perfect.", es: "Recepcionista: Las cuatro de la tarde, perfecto." },
            { en: "Carmen: Great. See you on Monday!", es: "Carmen: Muy bien. ¡Nos vemos el lunes!" }
          ] },
          { kind: "errores", items: [
            { no: "Are the four.", si: "It's four o'clock.", pq: "En español decimos \"son las cuatro\"; en inglés siempre es It's." },
            { no: "My appointment is in Monday.", si: "My appointment is on Monday.", pq: "Los días van con on; las horas, con at." },
            { no: "See you at 17:00.", si: "See you at five p.m.", pq: "En la vida diaria se usa a.m. y p.m., no el reloj de 24 horas." }
          ] },
          { kind: "resumen", body: "It's + hora · at + hora · on + día · a.m. / p.m. · I'd like to make an appointment · Sorry, I can't. How about...?" },
          { kind: "puente", body: "Piensa en tu próxima cita (doctor, trabajo, escuela de tus hijos) y dila en inglés." }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "Son las 3:30. ¿Cómo lo dices?", options: ["It's three thirty.", "They are three thirty.", "Is three and thirty."], correctIndex: 0, explanation: "Para la hora siempre: It's + hora." },
        { type: "fill_blank", sentence: "My appointment is ___ Friday.", answers: ["on"], hint: "Con los días de la semana: in, on o at.", explanation: "on + día (on Friday). at + hora (at 9 a.m.)." },
        { type: "multiple_choice", question: "Completa: \"The meeting is ___ 9 a.m.\"", options: ["in", "on", "at"], correctIndex: 2, explanation: "Las horas van con at." },
        { type: "multiple_choice", question: "Tu cita es a las 18:00. ¿Cómo lo dices en inglés?", options: ["six p.m.", "six a.m.", "eighteen o'clock"], correctIndex: 0, explanation: "18:00 = six p.m. (p.m. = de la tarde o la noche)." },
        { type: "word_order", words: ["make", "I'd", "appointment", "to", "an", "like"], correctOrder: ["I'd", "like", "to", "make", "an", "appointment"], hint: "Quisiera hacer una cita." },
        { type: "multiple_choice", question: "Te proponen las 10, pero no puedes. ¿Qué respondes?", options: ["No. Ten is bad for me, no.", "Sorry, I can't. How about eleven?", "Sorry, I don't can at ten, no."], correctIndex: 1, explanation: "Sorry, I can't. How about...? cambia la hora con amabilidad. Nunca \"don't can\"." },
        { type: "true_false", statement: "\"What time is it?\" means \"¿Qué hora es?\".", answer: true, explanation: "What time is it? = ¿Qué hora es? Para preguntar a qué hora es algo: What time is the meeting?" },
        { type: "word_order", words: ["four", "OK", "Is", "at", "Tuesday"], correctOrder: ["Is", "Tuesday", "at", "four", "OK"], hint: "¿Está bien el martes a las cuatro?" },
        { type: "multiple_choice", question: "Son las 7:00 en punto. ¿Cuál es correcto?", options: ["It's seven point.", "It's seven exactly o'clock.", "It's seven o'clock."], correctIndex: 2, explanation: "o'clock = en punto. Solo se usa con horas exactas." },
        { type: "multiple_choice", question: "La recepcionista dice: \"See you on Thursday at two.\" ¿Cuándo es tu cita?", options: ["El martes a las dos", "El jueves a las dos", "El jueves a las doce"], correctIndex: 1, explanation: "Thursday = jueves (Tuesday es martes). two = 2." }
      ]
    },

    "x4-a-a1-routine": {
      lessonId: "x4-a-a1-routine", level: "A1", track: "Uso del inglés", topic: "dailylife", skill: "use", tipo: "practica",
      title: "Tu rutina: un día normal", xpReward: 38, mascotState: "explaining", nextLessonId: "act-a1-food",
      explanation: {
        body: "Para contar tu rutina usa el presente simple: I get up at six. I take the metro. Con he, she o it el verbo lleva -s: She gets up at six. He takes the bus. Have cambia a has: She has breakfast. Para preguntar: What time do you get up? / What time does she start work?",
        examples: [
          { en: "I get up at five thirty.", es: "Me levanto a las cinco y media." },
          { en: "My husband takes the bus to work.", es: "Mi esposo toma el camión al trabajo." },
          { en: "What time do you have lunch?", es: "¿A qué hora comes?" }
        ],
        sections: [
          { kind: "intro", body: "\"What time do you get up?\" y \"How do you get to work?\" son preguntas que vas a oír al conocer a alguien. Aquí practicas con tu propio día: a qué hora te levantas, cómo llegas al trabajo, a qué hora comes y cuándo te acuestas." },
          { kind: "regla", body: "Presente simple para lo que haces todos los días: I get up · I take the metro · I have lunch. Con he / she / it agrega -s: she gets up, he takes. Have cambia a has. Pregunta: What time do you...? / What time does he...? Ojo: \"me levanto\" no lleva \"me\" en inglés: I get up." },
          { kind: "expresiones", items: [
            { en: "get up", es: "levantarse" },
            { en: "take a shower", es: "bañarse" },
            { en: "have breakfast", es: "desayunar" },
            { en: "take the metro / the bus", es: "tomar el metro / el camión" },
            { en: "start work", es: "entrar a trabajar" },
            { en: "have lunch", es: "comer (la comida del mediodía)" },
            { en: "get home", es: "llegar a casa" },
            { en: "go to bed", es: "acostarse" }
          ] },
          { kind: "ejemplos", items: [
            { en: "Jorge: I get up at five thirty.", es: "Jorge: Me levanto a las cinco y media." },
            { en: "I take a shower and have a coffee.", es: "Me baño y me tomo un café." },
            { en: "I take the metro at six thirty and start work at eight.", es: "Tomo el metro a las seis y media y entro a trabajar a las ocho." },
            { en: "I have lunch at three with my coworkers.", es: "Como a las tres con mis compañeros." },
            { en: "I get home at seven and go to bed at eleven.", es: "Llego a casa a las siete y me acuesto a las once." }
          ] },
          { kind: "errores", items: [
            { no: "I get me up at six.", si: "I get up at six.", pq: "\"Levantarse\" no lleva \"me\" en inglés." },
            { no: "She take the bus.", si: "She takes the bus.", pq: "Con he / she / it el verbo lleva -s." },
            { no: "I take breakfast.", si: "I have breakfast.", pq: "Desayunar, comer y cenar van con have." }
          ] },
          { kind: "puente", body: "Mientras respondes, piensa en tu propio día: ¿a qué hora te levantas tú?" }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "\"Me levanto a las seis.\" ¿Cuál es correcto?", options: ["I get up at six.", "I get me up at six.", "I up get at six."], correctIndex: 0, explanation: "levantarse = get up, sin \"me\"." },
        { type: "find_error", question: "Encuentra el error.", segments: ["My wife ", { u: "take" }, " ", { u: "the metro" }, " ", { u: "to" }, " work ", { u: "every day" }, "."], correctIndex: 0, correction: "takes (he/she/it + -s)", explanation: "Con my wife (= she) el verbo lleva -s: My wife takes the metro." },
        { type: "multiple_choice", question: "Desayunar en inglés es…", options: ["do breakfast", "have breakfast", "take breakfast"], correctIndex: 1, explanation: "Las comidas van con have: have breakfast, have lunch, have dinner." },
        { type: "word_order", words: ["get", "time", "you", "What", "up", "do"], correctOrder: ["What", "time", "do", "you", "get", "up"], hint: "¿A qué hora te levantas?" },
        { type: "multiple_choice", question: "Comes a las 3 de la tarde, la comida fuerte del día. ¿Qué dices?", options: ["I have lunch at three.", "I have breakfast at three p.m.", "I eat the food at three."], correctIndex: 0, explanation: "La comida del mediodía o de la tarde = lunch. La cena = dinner." },
        { type: "multiple_choice", question: "Completa: \"What time ___ your son go to school?\"", options: ["do", "is", "does"], correctIndex: 2, explanation: "your son = he, así que la pregunta lleva does." },
        { type: "word_order", words: ["at", "home", "seven", "I", "thirty", "get"], correctOrder: ["I", "get", "home", "at", "seven", "thirty"], hint: "Llego a casa a las siete y media." },
        { type: "matching", instruction: "Une cada acción con su significado.", pairs: [ { l: "get up", r: "levantarse" }, { l: "take a shower", r: "bañarse" }, { l: "get home", r: "llegar a casa" }, { l: "go to bed", r: "acostarse" } ], explanation: "Verbos de rutina de la lección: get up, take a shower, get home, go to bed." },
        { type: "multiple_choice", question: "Un compañero pregunta: \"How do you get to work?\" ¿Qué respondes?", options: ["I get up at six.", "I work in an office.", "I take the bus."], correctIndex: 2, explanation: "How do you get to work? pregunta cómo llegas: en camión, en metro, en coche." },
        { type: "multiple_choice", question: "¿Cuál oración está bien?", options: ["She have breakfast at seven.", "She has breakfast at seven.", "She haves breakfast at seven."], correctIndex: 1, explanation: "Con she, have cambia a has." }
      ]
    },

    "x4-a-a1-shop-prices": {
      lessonId: "x4-a-a1-shop-prices", level: "A1", track: "Uso del inglés", topic: "shopping", skill: "use", tipo: "practica",
      title: "En la tienda: precios y pagar", xpReward: 38, mascotState: "explaining", nextLessonId: "use-a1-can",
      explanation: {
        body: "Para preguntar el precio de una cosa: How much is this? Para varias cosas: How much are these? Te contestan: It's ten dollars. / They're two dollars each. Para pagar: Can I pay by card? / I'll pay in cash. Y para el comprobante: Can I have a receipt, please?",
        examples: [
          { en: "How much is this water?", es: "¿Cuánto cuesta esta agua?" },
          { en: "Can I pay by card?", es: "¿Puedo pagar con tarjeta?" },
          { en: "Can I have a receipt, please?", es: "¿Me da el recibo, por favor?" }
        ],
        sections: [
          { kind: "intro", body: "En una farmacia, un súper o un puesto de recuerdos en un viaje vas a preguntar cuánto cuesta algo y cómo pagar. Son pocas frases y se repiten en cada compra." },
          { kind: "regla", body: "Una cosa: How much is this? / How much is the coffee? Varias cosas: How much are these? / How much are the tickets? Respuesta: It's $5. / They're $2 each (cada uno). Los precios se dicen en dos números: $3.99 = \"three ninety-nine\". Pagar: by card (con tarjeta), pero in cash (en efectivo)." },
          { kind: "expresiones", items: [
            { en: "How much is this?", es: "¿Cuánto cuesta esto?" },
            { en: "How much are these?", es: "¿Cuánto cuestan estos?" },
            { en: "Cash or card?", es: "¿Efectivo o tarjeta?" },
            { en: "Can I pay by card?", es: "¿Puedo pagar con tarjeta?" },
            { en: "Can I have a bag, please?", es: "¿Me da una bolsa, por favor?" },
            { en: "Can I have a receipt, please?", es: "¿Me da el recibo, por favor?" },
            { en: "Here's your change.", es: "Aquí está su cambio." }
          ] },
          { kind: "ejemplos", items: [
            { en: "Clerk: Hi. Is that everything?", es: "Cajero: Hola. ¿Es todo?" },
            { en: "Rosa: Yes. How much is it?", es: "Rosa: Sí. ¿Cuánto es?" },
            { en: "Clerk: It's twelve fifty.", es: "Cajero: Son doce cincuenta ($12.50)." },
            { en: "Rosa: Can I pay by card?", es: "Rosa: ¿Puedo pagar con tarjeta?" },
            { en: "Clerk: Sure. Do you need a bag?", es: "Cajero: Claro. ¿Necesita bolsa?" },
            { en: "Rosa: No, thanks. Can I have a receipt, please?", es: "Rosa: No, gracias. ¿Me da el recibo, por favor?" }
          ] },
          { kind: "errores", items: [
            { no: "How much cost this?", si: "How much is this?", pq: "La forma más fácil de preguntar el precio es How much is...?" },
            { no: "How much is these?", si: "How much are these?", pq: "Para varias cosas se usa are." },
            { no: "Can I pay in card?", si: "Can I pay by card?", pq: "Con tarjeta es by card; en efectivo es in cash." }
          ] },
          { kind: "puente", body: "Imagina que estás en la caja de una tienda. ¡A pagar en inglés!" }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "Quieres saber el precio de unos lentes de sol (sunglasses). ¿Qué preguntas?", options: ["How many cost these sunglasses?", "How much are these sunglasses?", "How much is these sunglasses?"], correctIndex: 1, explanation: "sunglasses es plural, así que: How much are...?" },
        { type: "multiple_choice", question: "El cajero dice: \"Cash or card?\" ¿Qué te pregunta?", options: ["Si pagas en efectivo o con tarjeta", "Si quieres una bolsa para tus cosas", "Si ya es todo lo que vas a llevar"], correctIndex: 0, explanation: "cash = efectivo, card = tarjeta." },
        { type: "fill_blank", sentence: "Can I pay ___ card?", answers: ["by"], hint: "pagar con tarjeta = pay ___ card", explanation: "pay by card (con tarjeta) · pay in cash (en efectivo)." },
        { type: "multiple_choice", question: "El precio es $3.99. ¿Cómo lo dice el cajero?", options: ["three nine nine", "three point ninety-nine", "three ninety-nine"], correctIndex: 2, explanation: "Los precios se dicen en dos números: three / ninety-nine." },
        { type: "word_order", words: ["is", "water", "How", "this", "much"], correctOrder: ["How", "much", "is", "this", "water"], hint: "¿Cuánto cuesta esta agua?" },
        { type: "multiple_choice", question: "Quieres el comprobante de tu compra. ¿Qué dices?", options: ["Can I have a receipt, please?", "Can I have a recipe, please?", "Can I have a ticket of money?"], correctIndex: 0, explanation: "receipt = recibo, comprobante. ¡Cuidado! recipe es una receta de cocina." },
        { type: "true_false", statement: "\"They're two dollars each\" means they cost two dollars in total.", answer: false, explanation: "each = cada uno: cada uno cuesta dos dólares." },
        { type: "word_order", words: ["a", "please", "I", "bag", "Can", "have"], correctOrder: ["Can", "I", "have", "a", "bag", "please"], hint: "¿Me da una bolsa, por favor?" },
        { type: "multiple_choice", question: "La cajera dice: \"Here's your change.\" ¿Qué te da?", options: ["Tu recibo", "Tu cambio", "Tu tarjeta"], correctIndex: 1, explanation: "change = cambio (el dinero que te regresan)." },
        { type: "multiple_choice", question: "Quieres pagar con billetes. ¿Qué dices?", options: ["I'll pay by cash card.", "I pay with the papers.", "I'll pay in cash."], correctIndex: 2, explanation: "in cash = en efectivo. I'll pay = voy a pagar (lo decides en ese momento)." }
      ]
    },

    /* ============================ A2 ============================ */

    "x4-a-a2-reservation": {
      lessonId: "x4-a-a2-reservation", level: "A2", track: "Inglés práctico", topic: "travel", skill: "use", tipo: "aprende",
      title: "Hacer una reservación", xpReward: 44, mascotState: "explaining", nextLessonId: "x4-a-a2-doctor",
      explanation: {
        body: "Para reservar di qué quieres, para cuántas personas o noches y cuándo: I'd like to book a table for four on Saturday at eight. / I'd like to book a double room for two nights. Te van a preguntar: For how many people? / Under what name? (¿a nombre de quién?). Tú puedes preguntar: Is breakfast included? / Can I cancel for free?",
        examples: [
          { en: "I'd like to book a table for four on Saturday.", es: "Quisiera reservar una mesa para cuatro el sábado." },
          { en: "Under what name? — It's under Martínez.", es: "¿A nombre de quién? — A nombre de Martínez." },
          { en: "Is breakfast included?", es: "¿El desayuno está incluido?" }
        ],
        sections: [
          { kind: "intro", body: "Vas de vacaciones con tu familia o quieres festejar un cumpleaños en un restaurante. Reservar en inglés, por teléfono o por chat, siempre sigue el mismo orden: qué quieres, para cuántos, cuándo y a nombre de quién." },
          { kind: "regla", body: "I'd like to book (o make a reservation for) + qué + for + personas o noches + on / at + cuándo. Ejemplos: a table for six on Friday at nine · a double room for three nights. Te preguntan: For how many people? · For what date? · Under what name? Tú preguntas: Is breakfast included? · Do you have parking? · Can I cancel for free? Recuerda: person (una persona) → people (varias)." },
          { kind: "vocab", items: [
            { en: "book / make a reservation", es: "reservar" },
            { en: "available", es: "disponible" },
            { en: "single room / double room", es: "habitación sencilla / doble" },
            { en: "check in", es: "registrarse al llegar al hotel" },
            { en: "check out", es: "entregar la habitación al irte" },
            { en: "included", es: "incluido" },
            { en: "deposit", es: "anticipo, depósito" },
            { en: "cancel", es: "cancelar" }
          ] },
          { kind: "expresiones", items: [
            { en: "I'd like to book a table for six.", es: "Quisiera reservar una mesa para seis." },
            { en: "Do you have a room available on March 3rd?", es: "¿Tiene una habitación disponible el 3 de marzo?" },
            { en: "It's under Martínez.", es: "Está a nombre de Martínez." },
            { en: "Is breakfast included?", es: "¿El desayuno está incluido?" },
            { en: "Can I cancel for free?", es: "¿Puedo cancelar sin costo?" }
          ] },
          { kind: "ejemplos", items: [
            { en: "Hotel: Good afternoon, River Hotel. How can I help you?", es: "Hotel: Buenas tardes, River Hotel. ¿En qué le puedo ayudar?" },
            { en: "Andrea: Hi. I'd like to book a double room for two nights, from March 3rd.", es: "Andrea: Hola. Quisiera reservar una habitación doble por dos noches, a partir del 3 de marzo." },
            { en: "Hotel: Let me check... Yes, we have a room available. Under what name?", es: "Hotel: Déjeme revisar... Sí, tenemos una habitación disponible. ¿A nombre de quién?" },
            { en: "Andrea: Under Andrea Martínez. Is breakfast included?", es: "Andrea: A nombre de Andrea Martínez. ¿El desayuno está incluido?" },
            { en: "Hotel: Yes, it is. Check-in is at 3 p.m.", es: "Hotel: Sí. El registro es a las 3 p.m." },
            { en: "Andrea: Perfect. Can I cancel for free?", es: "Andrea: Perfecto. ¿Puedo cancelar sin costo?" },
            { en: "Hotel: Yes, up to 24 hours before.", es: "Hotel: Sí, hasta 24 horas antes." }
          ] },
          { kind: "errores", items: [
            { no: "A table to four persons.", si: "A table for four people.", pq: "El número de personas va con for, y el plural de person es people." },
            { no: "Is included the breakfast?", si: "Is breakfast included?", pq: "El orden es Is + cosa + included?" },
            { no: "In the name of Martínez.", si: "It's under Martínez.", pq: "\"A nombre de\" se dice under + nombre." }
          ] },
          { kind: "resumen", body: "I'd like to book + qué + for + cuántos + cuándo · Under what name? · Is ... included? · Can I cancel for free?" },
          { kind: "puente", body: "Piensa en tu próximo viaje o festejo y haz la reservación en inglés." }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "Quieres una mesa para 4 personas. ¿Qué dices?", options: ["I'd like to book a table for four.", "I'd like to book a table to four.", "I'd like to book four tables, please."], correctIndex: 0, explanation: "Para cuántas personas: for + número." },
        { type: "multiple_choice", question: "Te preguntan: \"Under what name?\" ¿Qué quieren saber?", options: ["Debajo de qué mesa quieres sentarte", "A nombre de quién es la reservación", "Cuántas personas van a llegar"], correctIndex: 1, explanation: "Under what name? = ¿A nombre de quién?" },
        { type: "fill_blank", sentence: "Do you have a room ___ on Friday?", answers: ["available"], hint: "disponible", explanation: "available = disponible, libre para reservar." },
        { type: "word_order", words: ["the", "included", "Is", "price", "breakfast", "in"], correctOrder: ["Is", "breakfast", "included", "in", "the", "price"], hint: "¿El desayuno está incluido en el precio?" },
        { type: "multiple_choice", question: "\"check out\" en un hotel significa…", options: ["Entregar la habitación al irte", "Revisar la cuenta del restaurante", "Llegar al hotel y registrarte"], correctIndex: 0, explanation: "check out = entregar la habitación. check in = registrarte al llegar." },
        { type: "find_error", question: "Encuentra el error.", segments: ["We ", { u: "are" }, " six ", { u: "persons" }, ", and we ", { u: "need" }, " a table ", { u: "for" }, " Saturday."], correctIndex: 1, correction: "people", explanation: "El plural normal de person es people: We are six people." },
        { type: "multiple_choice", question: "Quieres saber si puedes cancelar sin pagar. ¿Qué preguntas?", options: ["Can I cancel gratis?", "Can I cancel without pay?", "Can I cancel for free?"], correctIndex: 2, explanation: "for free = sin costo, gratis." },
        { type: "word_order", words: ["for", "double", "I'd", "two", "book", "room", "nights", "to", "a", "like"], correctOrder: ["I'd", "like", "to", "book", "a", "double", "room", "for", "two", "nights"], hint: "Quisiera reservar una habitación doble por dos noches." },
        { type: "multiple_choice", question: "El hotel dice: \"We need a deposit of fifty dollars.\" ¿Qué te piden?", options: ["Un descuento de 50 dólares", "Un anticipo de 50 dólares", "Una propina de 50 dólares"], correctIndex: 1, explanation: "deposit = anticipo o depósito." },
        { type: "multiple_choice", question: "En el restaurante te preguntan: \"For what time?\" ¿Qué respondes?", options: ["For four people, please.", "For Saturday night, Martínez.", "For eight thirty, please."], correctIndex: 2, explanation: "What time = qué hora. La respuesta es una hora." }
      ]
    },

    "x4-a-a2-doctor": {
      lessonId: "x4-a-a2-doctor", level: "A2", track: "Inglés práctico", topic: "health", skill: "use", tipo: "practica",
      title: "En el consultorio: explicar qué te pasa", xpReward: 40, mascotState: "explaining", nextLessonId: "x3-a2-grammar-adverbs-freq",
      explanation: {
        body: "Para decir qué te pasa: I have a headache / a sore throat / a fever / a cough. Para decir qué te duele, la parte del cuerpo va primero: My back hurts. Desde cuándo: It started two days ago, o I've had it since Monday. Para la medicina: Take one pill twice a day (dos veces al día).",
        examples: [
          { en: "I have a sore throat and a fever.", es: "Tengo dolor de garganta y fiebre." },
          { en: "It started two days ago.", es: "Empezó hace dos días." },
          { en: "I'm allergic to penicillin.", es: "Soy alérgico a la penicilina." }
        ],
        sections: [
          { kind: "intro", body: "Te enfermas en un viaje o llevas a tu hijo al pediatra en Estados Unidos. El doctor necesita tres cosas: qué te pasa, desde cuándo y si eres alérgico a algo. Después tienes que entender cómo tomar la medicina." },
          { kind: "regla", body: "Qué tienes: I have a + malestar (a headache, a fever, a cough). Qué te duele: My + parte del cuerpo + hurts (My back hurts; My ears hurt). Cuándo empezó: It started + tiempo + ago (two days ago). Si sigue hasta hoy: I've had it since Monday / for two days. since va con un momento (since Monday); for va con una duración (for two days)." },
          { kind: "expresiones", items: [
            { en: "headache / stomachache", es: "dolor de cabeza / de estómago" },
            { en: "sore throat", es: "dolor de garganta" },
            { en: "fever / cough", es: "fiebre / tos" },
            { en: "It hurts here.", es: "Me duele aquí." },
            { en: "I'm allergic to...", es: "Soy alérgico/a a..." },
            { en: "twice a day", es: "dos veces al día" },
            { en: "prescription", es: "receta médica" }
          ] },
          { kind: "ejemplos", items: [
            { en: "Doctor: What's the problem?", es: "Doctor: ¿Qué le pasa?" },
            { en: "Mario: I have a sore throat and a fever.", es: "Mario: Tengo dolor de garganta y fiebre." },
            { en: "Doctor: When did it start?", es: "Doctor: ¿Cuándo empezó?" },
            { en: "Mario: Two days ago. And my head hurts too.", es: "Mario: Hace dos días. Y también me duele la cabeza." },
            { en: "Doctor: Are you allergic to any medicine?", es: "Doctor: ¿Es alérgico a alguna medicina?" },
            { en: "Mario: Yes, I'm allergic to penicillin.", es: "Mario: Sí, soy alérgico a la penicilina." },
            { en: "Doctor: OK. Take this twice a day for five days.", es: "Doctor: Bien. Tome esto dos veces al día por cinco días." }
          ] },
          { kind: "errores", items: [
            { no: "It hurts me the head.", si: "My head hurts.", pq: "En inglés la parte del cuerpo es el sujeto: My head hurts." },
            { no: "I have fever.", si: "I have a fever.", pq: "Lleva a: a fever, a cough, a headache." },
            { no: "Since two days.", si: "For two days.", pq: "Para una duración se usa for; since va con un momento (since Monday)." }
          ] },
          { kind: "puente", body: "Practica ahora, para que el día que lo necesites no te falten las palabras." }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "\"Me duele la espalda.\" ¿Cómo lo dices?", options: ["I have hurt back.", "My back hurts.", "It hurts me the back."], correctIndex: 1, explanation: "La parte del cuerpo va primero: My back hurts." },
        { type: "multiple_choice", question: "Completa: \"I have ___ fever.\"", options: ["a", "the", "(nada)"], correctIndex: 0, explanation: "Se dice a fever, igual que a cough o a headache." },
        { type: "find_error", question: "Encuentra el error.", segments: ["My ", { u: "headache" }, " ", { u: "started" }, " ", { u: "since" }, " three days ago."], correctIndex: 2, correction: "quita since: It started three days ago.", explanation: "Con ago no va since: three days ago. since va con un momento (since Monday)." },
        { type: "multiple_choice", question: "La receta dice: \"Take one pill twice a day.\" ¿Cuántas pastillas tomas al día?", options: ["Una", "Dos", "Tres"], correctIndex: 1, explanation: "twice a day = dos veces al día, una pastilla cada vez." },
        { type: "word_order", words: ["penicillin", "allergic", "I'm", "to"], correctOrder: ["I'm", "allergic", "to", "penicillin"], hint: "Soy alérgico a la penicilina." },
        { type: "multiple_choice", question: "Tu hijo tiene tos. ¿Qué le dices al doctor?", options: ["My son has a cough.", "My son is cough.", "My son have a cough."], correctIndex: 0, explanation: "My son = he, así que has. Y a cough lleva a." },
        { type: "matching", instruction: "Une cada malestar con su significado.", pairs: [ { l: "headache", r: "dolor de cabeza" }, { l: "sore throat", r: "dolor de garganta" }, { l: "cough", r: "tos" }, { l: "fever", r: "fiebre" } ], explanation: "I have a headache / a sore throat / a cough / a fever." },
        { type: "word_order", words: ["bad", "I", "a", "headache", "have"], correctOrder: ["I", "have", "a", "bad", "headache"], hint: "Tengo un dolor de cabeza fuerte." },
        { type: "multiple_choice", question: "El doctor dice: \"You need a prescription for this medicine.\" ¿Qué necesitas?", options: ["Una cita nueva", "Un seguro de viaje", "Una receta médica"], correctIndex: 2, explanation: "prescription = receta médica." },
        { type: "multiple_choice", question: "Tienes fiebre desde el lunes y sigues así. ¿Cuál es correcto?", options: ["I have a fever for Monday.", "I am having fever since the Monday.", "I've had a fever since Monday."], correctIndex: 2, explanation: "Algo que empezó antes y sigue hoy: I've had... since + momento." }
      ]
    },

    "x4-a-a2-weekend-past": {
      lessonId: "x4-a-a2-weekend-past", level: "A2", track: "Inglés práctico", topic: "social", skill: "use", tipo: "aprende",
      title: "Contar tu fin de semana", xpReward: 44, mascotState: "explaining", nextLessonId: "x4-a-a2-whatsapp-plans",
      explanation: {
        body: "El lunes la pregunta clásica es \"How was your weekend?\". Contesta corto (It was great / OK / boring) y después cuenta qué hiciste en pasado: verbos regulares con -ed (visited, watched, stayed) e irregulares de memoria (went, had, saw, ate). Para preguntar usa did + verbo normal: What did you do? Did you go out? Negativo: I didn't go out.",
        examples: [
          { en: "How was your weekend? — It was great, thanks.", es: "¿Qué tal tu fin de semana? — Muy bien, gracias." },
          { en: "I went to my cousin's wedding.", es: "Fui a la boda de mi primo." },
          { en: "Nothing special. I stayed home.", es: "Nada especial. Me quedé en casa." }
        ],
        sections: [
          { kind: "intro", body: "El lunes en la oficina, en tu clase o en el chat con un amigo, alguien te va a preguntar \"How was your weekend?\". Es la plática más común del inglés y necesitas el pasado y unas frases para que la conversación siga." },
          { kind: "regla", body: "1) Respuesta corta: It was great / nice / OK / boring. 2) Lo que hiciste, en pasado: regulares + -ed (visit → visited, watch → watched, stay → stayed); irregulares de memoria (go → went, have → had, see → saw, eat → ate). 3) Preguntas y negativos con did / didn't + verbo normal: What did you do? · Did you go out? · I didn't go out. Después de did o didn't el verbo NO va en pasado." },
          { kind: "vocab", items: [
            { en: "went (go)", es: "fui, fuiste, fue..." },
            { en: "had (have)", es: "tuve; comí (had tacos, had a party)" },
            { en: "saw (see)", es: "vi" },
            { en: "ate (eat)", es: "comí" },
            { en: "stayed home", es: "me quedé en casa" },
            { en: "visited", es: "visité" },
            { en: "watched", es: "vi (una serie, un partido)" },
            { en: "relaxed", es: "descansé" }
          ] },
          { kind: "expresiones", items: [
            { en: "How was your weekend?", es: "¿Qué tal tu fin de semana?" },
            { en: "What did you do?", es: "¿Qué hiciste?" },
            { en: "Nothing special.", es: "Nada especial." },
            { en: "How about you?", es: "¿Y tú?" },
            { en: "Sounds fun!", es: "¡Suena divertido!" }
          ] },
          { kind: "ejemplos", items: [
            { en: "Paola: Hi, Ricardo! How was your weekend?", es: "Paola: ¡Hola, Ricardo! ¿Qué tal tu fin de semana?" },
            { en: "Ricardo: It was great, thanks. I went to my cousin's wedding in Puebla.", es: "Ricardo: Muy bien, gracias. Fui a la boda de mi primo en Puebla." },
            { en: "Paola: Nice! Did you dance?", es: "Paola: ¡Qué bien! ¿Bailaste?" },
            { en: "Ricardo: Yes, all night! On Sunday I stayed home and watched a movie. How about you?", es: "Ricardo: ¡Sí, toda la noche! El domingo me quedé en casa y vi una película. ¿Y tú?" },
            { en: "Paola: Nothing special. I cleaned the house and had lunch with my parents.", es: "Paola: Nada especial. Limpié la casa y comí con mis papás." }
          ] },
          { kind: "errores", items: [
            { no: "I go to Puebla last weekend.", si: "I went to Puebla last weekend.", pq: "Para el pasado, go cambia a went." },
            { no: "Did you went out?", si: "Did you go out?", pq: "Después de did, el verbo va en su forma normal." },
            { no: "I didn't do nothing.", si: "I didn't do anything.", pq: "En inglés no se juntan dos negativos." }
          ] },
          { kind: "resumen", body: "How was your weekend? · It was great · went, had, saw, ate · -ed en los regulares · What did you do? · didn't + verbo normal." },
          { kind: "puente", body: "¿Qué hiciste tú el fin de semana pasado? Piénsalo en inglés mientras practicas." }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "Un compañero pregunta: \"How was your weekend?\" ¿Qué respondes?", options: ["It was great, thanks.", "It is great, thanks.", "I was very good weekend, thanks."], correctIndex: 0, explanation: "El fin de semana ya pasó: It was..." },
        { type: "multiple_choice", question: "Completa: \"On Saturday I ___ to the movies.\"", options: ["goed", "go", "went"], correctIndex: 2, explanation: "go es irregular: su pasado es went." },
        { type: "multiple_choice", question: "Completa: \"Did you ___ tacos al pastor?\"", options: ["ate", "eat", "eating"], correctIndex: 1, explanation: "Después de did, el verbo va normal: eat." },
        { type: "word_order", words: ["on", "you", "did", "What", "Sunday", "do"], correctOrder: ["What", "did", "you", "do", "on", "Sunday"], hint: "¿Qué hiciste el domingo?" },
        { type: "multiple_choice", question: "No hiciste nada interesante. ¿Qué dices?", options: ["Nothing special. I stay home yesterday.", "I didn't nothing, I was in home.", "Nothing special. I stayed home."], correctIndex: 2, explanation: "Nothing special + pasado: I stayed home." },
        { type: "fill_blank", sentence: "On Sunday we ___ a movie at home. (see)", answers: ["saw"], hint: "Pasado de see", explanation: "see es irregular: see → saw." },
        { type: "multiple_choice", question: "\"I stayed home and relaxed.\" significa…", options: ["Me quedé en casa y limpié.", "Me quedé en casa y descansé.", "Estoy en casa descansando."], correctIndex: 1, explanation: "stayed = me quedé; relaxed = descansé." },
        { type: "word_order", words: ["Friday", "go", "I", "on", "out", "didn't"], correctOrder: ["I", "didn't", "go", "out", "on", "Friday"], hint: "No salí el viernes." },
        { type: "multiple_choice", question: "Tu amiga dice: \"I went to a concert on Saturday.\" ¿Qué respondes para seguir la plática?", options: ["Sounds fun! Who did you go with?", "Sounds fun! Who you went with?", "Fun sound! With who you go there?"], correctIndex: 0, explanation: "Pregunta en pasado con did + verbo normal: Who did you go with?" },
        { type: "find_error", question: "Encuentra el error.", segments: ["We ", { u: "have" }, " a party at ", { u: "my sister's" }, " house ", { u: "last night" }, "."], correctIndex: 0, correction: "had (pasado de have)", explanation: "last night pide pasado: have → had." }
      ]
    },

    "x4-a-a2-compare-products": {
      lessonId: "x4-a-a2-compare-products", level: "A2", track: "Inglés práctico", topic: "shopping", skill: "use", tipo: "practica",
      title: "Comparar productos al comprar", xpReward: 40, mascotState: "explaining", nextLessonId: "use-a2-prepositions",
      explanation: {
        body: "Para comparar dos cosas: adjetivo corto + -er + than (This phone is cheaper than that one) o more + adjetivo largo + than (more expensive than). Para el número uno: the cheapest / the most expensive. Irregulares: good → better → the best; bad → worse → the worst. Para no repetir el producto: this one, that one, the black one.",
        examples: [
          { en: "This one is cheaper, but that one has a better camera.", es: "Este es más barato, pero aquel tiene mejor cámara." },
          { en: "Do you have a cheaper one?", es: "¿Tiene uno más barato?" },
          { en: "I'll take this one.", es: "Me llevo este." }
        ],
        sections: [
          { kind: "intro", body: "Antes de comprar un celular, una licuadora o unos tenis, comparas precio, tamaño y calidad. En una tienda en Estados Unidos, o leyendo reseñas en internet, vas a leer y decir frases para comparar." },
          { kind: "regla", body: "Adjetivo corto: + -er (cheap → cheaper, big → bigger) y the + -est (the cheapest). Adjetivo largo: more / the most (more comfortable, the most expensive). Irregulares: good → better → the best · bad → worse → the worst. Entre dos cosas se usa than: cheaper than. one reemplaza al producto: this one, a cheaper one." },
          { kind: "expresiones", items: [
            { en: "What's the difference?", es: "¿Cuál es la diferencia?" },
            { en: "Which one is better?", es: "¿Cuál es mejor?" },
            { en: "Do you have a cheaper one?", es: "¿Tiene uno más barato?" },
            { en: "Do you have it in black?", es: "¿Lo tiene en negro?" },
            { en: "It's a little too expensive.", es: "Está un poco caro (para mí)." },
            { en: "I'll take this one.", es: "Me llevo este." }
          ] },
          { kind: "ejemplos", items: [
            { en: "Fernanda: Excuse me. What's the difference between these two phones?", es: "Fernanda: Disculpe. ¿Cuál es la diferencia entre estos dos celulares?" },
            { en: "Clerk: This one is cheaper, but that one has a better camera.", es: "Vendedor: Este es más barato, pero aquel tiene mejor cámara." },
            { en: "Fernanda: Is the battery bigger too?", es: "Fernanda: ¿La batería también es más grande?" },
            { en: "Clerk: Yes. It's the best phone in the store.", es: "Vendedor: Sí. Es el mejor celular de la tienda." },
            { en: "Fernanda: Hmm, it's a little too expensive. Do you have a cheaper one with a good camera?", es: "Fernanda: Mmm, está un poco caro. ¿Tiene uno más barato con buena cámara?" },
            { en: "Clerk: Yes, this one.", es: "Vendedor: Sí, este." },
            { en: "Fernanda: Great. I'll take it.", es: "Fernanda: Perfecto. Me lo llevo." }
          ] },
          { kind: "errores", items: [
            { no: "This is more cheap.", si: "This is cheaper.", pq: "Con adjetivos cortos se usa -er, no more." },
            { no: "It's more better.", si: "It's better.", pq: "better ya significa \"más bueno\"." },
            { no: "It's cheaper that the other one.", si: "It's cheaper than the other one.", pq: "Para comparar se usa than, no that." }
          ] },
          { kind: "puente", body: "Piensa en lo último que compraste: ¿por qué escogiste ese y no otro?" }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "Completa: \"This TV is ___ than that one.\" (más barata)", options: ["cheaper", "more cheap", "cheapest"], correctIndex: 0, explanation: "cheap es corto: cheaper than." },
        { type: "fill_blank", sentence: "These shoes are ___ comfortable than my old ones.", answers: ["more"], hint: "Adjetivo largo + than", explanation: "Adjetivos largos: more + adjetivo + than (more comfortable than)." },
        { type: "find_error", question: "Encuentra el error.", segments: ["This camera is ", { u: "more better" }, " ", { u: "than" }, " ", { u: "the other one" }, "."], correctIndex: 0, correction: "better (good → better, sin more)", explanation: "good → better: no lleva more ni -er." },
        { type: "word_order", words: ["have", "one", "you", "a", "Do", "cheaper"], correctOrder: ["Do", "you", "have", "a", "cheaper", "one"], hint: "¿Tiene uno más barato?" },
        { type: "multiple_choice", question: "Quieres el mismo modelo, pero en negro. ¿Qué preguntas?", options: ["Do you have it in black?", "Do you have it of black?", "Have you black it, please?"], correctIndex: 0, explanation: "Colores con in: in black, in red." },
        { type: "multiple_choice", question: "Completa: \"It's the ___ phone in the store.\" (el mejor)", options: ["goodest", "best", "better"], correctIndex: 1, explanation: "good → better → the best." },
        { type: "multiple_choice", question: "Ya decidiste. ¿Qué le dices al vendedor?", options: ["I take it this.", "I will to take this one.", "I'll take this one."], correctIndex: 2, explanation: "I'll take this one. = Me llevo este." },
        { type: "word_order", words: ["for", "Which", "lighter", "is", "traveling", "one"], correctOrder: ["Which", "one", "is", "lighter", "for", "traveling"], hint: "¿Cuál es más ligero para viajar?" },
        { type: "multiple_choice", question: "Lees una reseña: \"The red blender is more expensive, but it's stronger and quieter.\" ¿Qué ventaja tiene la licuadora roja?", options: ["Es más barata que las otras", "Es más pequeña y más ligera", "Es más fuerte y hace menos ruido"], correctIndex: 2, explanation: "stronger = más fuerte; quieter = más silenciosa. Pero es más cara." },
        { type: "multiple_choice", question: "\"It's a little too expensive.\" significa…", options: ["Es un poco más caro que el otro.", "Está un poco caro para mí.", "Es el más caro de todos."], correctIndex: 1, explanation: "too = demasiado: cuesta más de lo que quieres pagar." }
      ]
    },

    "x4-a-a2-whatsapp-plans": {
      lessonId: "x4-a-a2-whatsapp-plans", level: "A2", track: "Inglés práctico", topic: "social", skill: "use", tipo: "practica",
      title: "Mensajes y planes por WhatsApp", xpReward: 40, mascotState: "explaining", nextLessonId: "lvl-a2-vocab-routines",
      explanation: {
        body: "Los planes por mensaje son cortos. Para invitar: Are you free on Friday? / Do you want to...? Para planes ya decididos: be going to (I'm going to visit my mom) o el presente continuo (I'm working on Saturday). Si vas tarde: Running late, sorry! I'm on my way. Abreviaturas solo con amigos: u = you, pls = please, thx = thanks, btw = por cierto, ASAP = lo antes posible.",
        examples: [
          { en: "Are you free on Friday night?", es: "¿Estás libre el viernes en la noche?" },
          { en: "I'm visiting my parents on Sunday.", es: "El domingo voy a visitar a mis papás." },
          { en: "Running late, sorry! I'm on my way.", es: "¡Voy tarde, perdón! Voy en camino." }
        ],
        sections: [
          { kind: "intro", body: "Con amigos que viven en Estados Unidos, en un grupo de trabajo con gente de otros países o en tu clase, los planes se hacen por mensaje. Los mensajes son cortos, con frases fijas y algunas abreviaturas." },
          { kind: "regla", body: "Invitar: Are you free on...? · Do you want to + verbo? Planes ya decididos: I'm going to + verbo (I'm going to visit my mom) o am/is/are + -ing con día u hora (I'm working on Saturday). Avisar: I'm running late · I'm on my way (voy en camino) · Let me know (avísame). Las abreviaturas (u, pls, thx, btw, ASAP) son para amigos; con tu jefe o con clientes escribe completo." },
          { kind: "expresiones", items: [
            { en: "Are you free on Friday?", es: "¿Estás libre el viernes?" },
            { en: "Do you want to come?", es: "¿Quieres venir?" },
            { en: "I'm on my way.", es: "Voy en camino." },
            { en: "Running late, sorry!", es: "¡Voy tarde, perdón!" },
            { en: "Let me know.", es: "Avísame." },
            { en: "See you there!", es: "¡Nos vemos allá!" },
            { en: "btw / ASAP", es: "por cierto / lo antes posible" }
          ] },
          { kind: "ejemplos", items: [
            { en: "Sofía: Hi! Are u free on Friday night?", es: "Sofía: ¡Hola! ¿Estás libre el viernes en la noche?" },
            { en: "Diego: I think so. Why?", es: "Diego: Creo que sí. ¿Por qué?" },
            { en: "Sofía: We're going to have dinner at a new taco place. Do you want to come?", es: "Sofía: Vamos a cenar en una taquería nueva. ¿Quieres venir?" },
            { en: "Diego: Sure! What time?", es: "Diego: ¡Claro! ¿A qué hora?" },
            { en: "Sofía: 8 pm. I'll send u the location.", es: "Sofía: A las 8. Te mando la ubicación." },
            { en: "Diego (Friday): Running late, sorry! I'm on my way.", es: "Diego (el viernes): ¡Voy tarde, perdón! Voy en camino." },
            { en: "Sofía: No worries. See you there!", es: "Sofía: No te preocupes. ¡Nos vemos allá!" }
          ] },
          { kind: "errores", items: [
            { no: "Are you free in Friday?", si: "Are you free on Friday?", pq: "Los días van con on." },
            { no: "I going to visit my mom.", si: "I'm going to visit my mom.", pq: "No olvides am / is / are antes de going to." },
            { no: "pls send asap thx (a tu jefa)", si: "Could you send it today, please? Thank you.", pq: "Las abreviaturas son solo para amigos." }
          ] },
          { kind: "puente", body: "Abre tu chat imaginario: vamos a hacer planes en inglés." }
        ]
      },
      exercises: [
        { type: "multiple_choice", question: "Un amigo escribe: \"Are u free on Fri?\" ¿Qué te pregunta?", options: ["Si estás libre el viernes", "Si trabajas gratis el viernes", "Si te gustan los viernes"], correctIndex: 0, explanation: "u = you, Fri = Friday. free = libre, sin planes." },
        { type: "multiple_choice", question: "Vas tarde a la cita. ¿Qué escribes?", options: ["I'm late running, sorry! I'm in my way.", "Sorry, I go late, I'm in the way now.", "Running late, sorry! I'm on my way."], correctIndex: 2, explanation: "Running late = voy tarde. I'm on my way = voy en camino." },
        { type: "matching", instruction: "Une cada abreviatura con su significado.", pairs: [ { l: "btw", r: "por cierto" }, { l: "ASAP", r: "lo antes posible" }, { l: "thx", r: "gracias" }, { l: "pls", r: "por favor" } ], explanation: "btw = by the way · ASAP = as soon as possible · thx = thanks · pls = please. Solo con amigos." },
        { type: "word_order", words: ["Saturday", "free", "you", "night", "Are", "on"], correctOrder: ["Are", "you", "free", "on", "Saturday", "night"], hint: "¿Estás libre el sábado en la noche?" },
        { type: "multiple_choice", question: "Completa: \"I can't on Sunday. I ___ my parents in Toluca.\" (ya está planeado)", options: ["am visiting", "visited", "was visit"], correctIndex: 0, explanation: "Un plan ya decidido: presente continuo, I'm visiting." },
        { type: "multiple_choice", question: "Tu jefa te pide un reporte por mensaje. ¿Cuál es la mejor respuesta?", options: ["k", "thx!! will send it asap, np, ttyl lol :)", "Thank you, I'll send it as soon as possible."], correctIndex: 2, explanation: "Con tu jefa o con clientes, escribe completo y sin abreviaturas." },
        { type: "word_order", words: ["there", "going", "I'm", "eight", "be", "to", "at"], correctOrder: ["I'm", "going", "to", "be", "there", "at", "eight"], hint: "Voy a estar ahí a las ocho." },
        { type: "multiple_choice", question: "Tu amiga escribe: \"Let me know if you can come.\" ¿Qué quiere?", options: ["Que la dejes en paz un rato", "Que le avises si puedes ir", "Que le digas cómo llegar"], correctIndex: 1, explanation: "Let me know = avísame." },
        { type: "multiple_choice", question: "Quieres proponer un plan. ¿Qué escribes?", options: ["Do you want get tacos after work?", "Do you want to get tacos after work?", "You want to getting tacos after work?"], correctIndex: 1, explanation: "Do you want to + verbo normal?" },
        { type: "true_false", statement: "\"See you there!\" means \"¡Nos vemos allá!\".", answer: true, explanation: "See you there! = ¡Nos vemos allá! Lo dices cuando ya quedaron en un lugar." }
      ]
    }

  };

  /* Orden de fusión: A1 primero (5), después A2 (5). El lugar de cada una
     en el mapa lo da PLACE. */
  var ORDER = [
    /* A1 */ "x4-a-a1-spell-name", "x4-a-a1-cafe-order", "x4-a-a1-time-appointments", "x4-a-a1-routine", "x4-a-a1-shop-prices",
    /* A2 */ "x4-a-a2-reservation", "x4-a-a2-doctor", "x4-a-a2-weekend-past", "x4-a-a2-compare-products", "x4-a-a2-whatsapp-plans"
  ];

  /* Dónde entra cada lección en VESPER_LESSONS_ORDER. El mapa (vesper_path.js)
     muestra cada mundo por destreza en el orden del ORDER, y cada lección se
     abre al completar la anterior de su escalera (nivel + destreza). Por eso
     cada una va después (o antes) de una lección concreta, por id. Si ese id
     no existe, va al final, como antes. */
  var PLACE = {
    "x4-a-a1-spell-name":       { before: "act-a1-daily-routine" },  // lo primero que se dice en inglés: abre la escalera de Uso A1
    "x4-a-a1-cafe-order":       { after: "act-a1-food" },  // practica lo de «En la cafetería: pedir algo»
    "x4-a-a1-time-appointments": { after: "act-a1-daily-routine" },  // la hora, justo después de «Rutina diaria»
    "x4-a-a1-routine":          { after: "x4-a-a1-time-appointments" },  // practica la rutina con horas
    "x4-a-a1-shop-prices":      { after: "x4-a-a1-cafe-order" },  // de pagar el café a pagar en la tienda
    "x4-a-a2-reservation":      { after: "use-a2-prepositions" },  // reservar por teléfono, después de «Llamar por teléfono»
    "x4-a-a2-doctor":           { after: "x4-a-a2-reservation" },  // pedir cita y explicar qué te pasa
    "x4-a-a2-weekend-past":     { after: "x3-a2-use-restaurant" },  // contar el fin de semana pasado…
    "x4-a-a2-compare-products": { after: "act-a2-shopping" },  // practica lo de «Compras»
    "x4-a-a2-whatsapp-plans":   { after: "x4-a-a2-weekend-past" }  // …y planear el próximo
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
