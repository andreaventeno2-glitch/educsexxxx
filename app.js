// ==========================================
// CONFIGURACIÓN DE SUPABASE
// ==========================================

const cfg = window.EDUCSEX_CONFIG || {};

const supabaseReady =
    typeof cfg.SUPABASE_URL === "string" &&
    typeof cfg.SUPABASE_ANON_KEY === "string" &&
    cfg.SUPABASE_URL.startsWith("https://") &&
    cfg.SUPABASE_ANON_KEY.length > 0 &&
    window.supabase &&
    typeof window.supabase.createClient === "function";

const db = supabaseReady
    ? window.supabase.createClient(
        cfg.SUPABASE_URL,
        cfg.SUPABASE_ANON_KEY
    )
    : null;

console.log("EDUCSEX CONFIG:", cfg);
console.log("SUPABASE CONECTADO:", !!db);


// ==========================================
// VARIABLES GENERALES
// ==========================================

let currentUser = null;
let currentRole = "user";
let authMode = "login";

let mapInstance = null;
let mapMarkers = [];

const $ = id => document.getElementById(id);


// ==========================================
// NOTIFICACIONES
// ==========================================

function toast(message) {

    $("toastText").textContent = message;

    bootstrap.Toast
        .getOrCreateInstance($("appToast"))
        .show();

}


// ==========================================
// NAVEGACIÓN
// ==========================================

function showView(name) {

    document.querySelectorAll(".view").forEach(v => {
        v.classList.remove("active");
    });

    const target = $("view-" + name);

    if (target) {
        target.classList.add("active");
    }

    document.querySelectorAll("[data-view].nav-link")
        .forEach(a => {
            a.classList.toggle(
                "active",
                a.dataset.view === name
            );
        });

    document.querySelectorAll(".navbar-collapse.show")
        .forEach(el => {
            bootstrap.Collapse
                .getOrCreateInstance(el)
                .hide();
        });

    if (name === "centros") {
        setTimeout(initMap, 150);
    }

    if (name === "admin") {
        loadAdminCenters();
    }

    window.scrollTo({
        top: 0,
        behavior: "smooth"
    });

}


document.addEventListener("click", e => {

    const el = e.target.closest("[data-view]");

    if (el) {
        e.preventDefault();
        showView(el.dataset.view);
    }

});


$("openAuth").addEventListener("click", () => {

    bootstrap.Modal
        .getOrCreateInstance($("authModal"))
        .show();

});


// ==========================================
// MITOS Y REALIDADES
// ==========================================

const myths = [

    [
        "La primera vez no puede haber embarazo.",
        "MITO",
        "Puede ocurrir un embarazo si hay contacto sexual con posibilidad de fecundación."
    ],

    [
        "Los métodos anticonceptivos protegen todos contra ITS.",
        "MITO",
        "No todos protegen contra infecciones de transmisión sexual."
    ],

    [
        "Puedo cambiar de opinión aunque ya haya dicho que sí.",
        "REALIDAD",
        "El consentimiento puede retirarse en cualquier momento."
    ],

    [
        "Pedir orientación médica es motivo de vergüenza.",
        "MITO",
        "Buscar información y atención es parte del cuidado de la salud."
    ],

    [
        "La responsabilidad del cuidado es de todas las personas involucradas.",
        "REALIDAD",
        "La prevención requiere comunicación, respeto y corresponsabilidad."
    ]

];


$("mythGrid").innerHTML = myths.map((m, i) => `

    <div class="col-md-6">

        <button class="myth-card w-100" data-myth="${i}">

            <span class="label">
                ${m[1]} · Toca para descubrir
            </span>

            <h3>${m[0]}</h3>

            <p>¿Mito o realidad?</p>

            <div class="myth-answer">
                ${m[2]}
            </div>

        </button>

    </div>

`).join("");


$("mythGrid").addEventListener("click", e => {

    const card = e.target.closest("[data-myth]");

    if (card) {
        card.classList.toggle("open");
    }

});


// ==========================================
// CUESTIONARIO
// ==========================================

const questions = [

    {
        q: "¿Qué significa que el consentimiento sea libre?",
        a: [
            "Que se acepta sin presión ni amenazas",
            "Que alguien más decide",
            "Que no se puede cambiar"
        ],
        c: 0,
        x: "El consentimiento debe darse libremente y puede retirarse en cualquier momento."
    },

    {
        q: "¿A dónde puedes acudir para recibir orientación sobre salud sexual?",
        a: [
            "A un servicio de salud o profesional capacitado",
            "Únicamente a redes sociales",
            "A cualquier persona desconocida"
        ],
        c: 0,
        x: "Los servicios de salud pueden brindar información y atención."
    },

    {
        q: "¿Cuál es una característica de una relación sana?",
        a: [
            "Controlar las amistades",
            "Respetar límites y decisiones",
            "Presionar para obtener algo"
        ],
        c: 1,
        x: "El respeto y la comunicación son fundamentales."
    },

    {
        q: "¿Todos los métodos anticonceptivos previenen ITS?",
        a: [
            "Sí, todos",
            "No, no todos",
            "Solo los naturales"
        ],
        c: 1,
        x: "No todos previenen ITS."
    },

    {
        q: "¿Qué debes hacer si encuentras una cifra en internet?",
        a: [
            "Compartirla sin revisar",
            "Verificar fuente, año y población",
            "Suponer que aplica a Villa Victoria"
        ],
        c: 1,
        x: "Es importante revisar que provenga de una fuente confiable."
    }

];


let qIndex = 0;
let score = 0;
let answered = false;


function renderQuestion() {

    const q = questions[qIndex];

    answered = false;

    $("questionCounter").textContent =
        `Pregunta ${qIndex + 1} de ${questions.length}`;

    $("quizProgress").style.width =
        `${(qIndex + 1) / questions.length * 100}%`;

    $("questionText").textContent = q.q;

    $("answerFeedback").hidden = true;

    $("nextQuestion").disabled = true;

    $("nextQuestion").textContent =
        qIndex === questions.length - 1
            ? "Ver resultado"
            : "Siguiente";

    $("answerOptions").innerHTML = q.a.map((a, i) => `

        <button class="answer-option" data-answer="${i}">

            ${String.fromCharCode(65 + i)}. ${a}

        </button>

    `).join("");

}


$("answerOptions").addEventListener("click", e => {

    const b = e.target.closest("[data-answer]");

    if (!b || answered) return;

    answered = true;

    const chosen = Number(b.dataset.answer);

    const q = questions[qIndex];

    const correct = chosen === q.c;

    if (correct) {
        score++;
    }

    document.querySelectorAll(".answer-option")
        .forEach((el, i) => {

            el.disabled = true;

            if (i === q.c) {
                el.classList.add("selected");
            }

        });

    $("answerFeedback").hidden = false;

    $("answerFeedback").className =
        "feedback mt-3" + (correct ? "" : " wrong");

    $("answerFeedback").textContent =
        (correct ? "¡Correcto! " : "Repasa: ") + q.x;

    $("nextQuestion").disabled = false;

});


$("nextQuestion").addEventListener("click", async () => {

    if (!answered) return;

    if (qIndex < questions.length - 1) {

        qIndex++;

        renderQuestion();

        return;

    }

    $("questionText").textContent =
        `Terminaste: ${score} de ${questions.length} respuestas correctas.`;

    $("answerOptions").innerHTML = "";

    $("answerFeedback").hidden = false;

    $("answerFeedback").textContent =
        "¡Gracias por participar! Tu resultado es educativo.";

    $("nextQuestion").disabled = true;

    $("nextQuestion").textContent = "Finalizado";

    if (db && currentUser) {

        const { error } = await db
            .from("quiz_results")
            .insert({
                user_id: currentUser.id,
                score: score,
                total: questions.length
            });

        if (error) {
            console.warn("Error guardando resultado:", error.message);
        }

    }

});


$("restartQuiz").addEventListener("click", () => {

    qIndex = 0;
    score = 0;

    renderQuestion();

});

renderQuestion();


// ==========================================
// CHATBOT SESITO
// ==========================================

function botReply(message) {

    const m = message.toLowerCase();

    if (/embaraz|prueba/.test(m)) {

        return "Si tienes una inquietud sobre un posible embarazo, acude a un servicio de salud para recibir orientación.";

    }

    if (/anticon|cond[oó]n|prevenir/.test(m)) {

        return "Existen distintos métodos anticonceptivos. Un profesional de salud puede orientarte sobre las opciones disponibles.";

    }

    if (/its|infecci[oó]n|vih/.test(m)) {

        return "Para dudas sobre infecciones de transmisión sexual, pruebas o prevención, acude a un centro de salud.";

    }

    if (/consent|presi[oó]n|violencia|oblig/.test(m)) {

        return "Tienes derecho a decidir sobre tu cuerpo y a que se respeten tus límites. Busca apoyo de una persona adulta de confianza si lo necesitas.";

    }

    if (/derecho/.test(m)) {

        return "Tienes derecho a información clara, privacidad y atención respetuosa.";

    }

    if (/hola|buenas/.test(m)) {

        return "¡Hola! Soy Sesito. Puedo orientarte sobre derechos, prevención y consentimiento.";

    }

    return "Gracias por tu pregunta. Puedo compartir información general sobre derechos sexuales y reproductivos, consentimiento y prevención.";

}


$("chatForm").addEventListener("submit", e => {

    e.preventDefault();

    const input = $("chatInput");

    const msg = input.value.trim();

    if (!msg) return;

    const area = $("chatMessages");

    const user = document.createElement("div");

    user.className = "chat-bubble user";

    user.textContent = msg;

    area.append(user);

    input.value = "";

    setTimeout(() => {

        const bot = document.createElement("div");

        bot.className = "chat-bubble bot";

        bot.textContent = botReply(msg);

        area.append(bot);

        area.scrollTop = area.scrollHeight;

    }, 350);

    area.scrollTop = area.scrollHeight;

});


// ==========================================
// MAPA Y CENTROS DE APOYO
// ==========================================

function initMap() {

    if (mapInstance) {
        mapInstance.invalidateSize();
        return;
    }

    mapInstance = L.map("map").setView(
        [19.44, -100.00],
        11
    );

    L.tileLayer(
        "https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png",
        {
            attribution: "&copy; OpenStreetMap"
        }
    ).addTo(mapInstance);

    loadCenters();

}


async function loadCenters() {

    let centers = [];

    if (db) {

        const { data, error } = await db
            .from("centers")
            .select("*")
            .order("name");

        if (!error) {
            centers = data || [];
        } else {
            console.error("Error cargando centros:", error.message);
        }

    }

    mapMarkers.forEach(m => m.remove());

    mapMarkers = [];

    if (mapInstance) {

        centers.forEach(c => {

            const marker = L.marker([
                c.lat,
                c.lng
            ])
                .addTo(mapInstance)
                .bindPopup(escapeHtml(c.name));

            mapMarkers.push(marker);

        });

    }

    $("centerList").innerHTML = centers.length

        ? centers.map(c => `

            <div class="col-md-6">

                <div class="center-card">

                    <h3>${escapeHtml(c.name)}</h3>

                    <p>${escapeHtml(c.address)}</p>

                    ${c.phone
                        ? `<p>Tel. ${escapeHtml(c.phone)}</p>`
                        : ""
                    }

                    <a target="_blank"
                       rel="noopener noreferrer"
                       href="https://www.openstreetmap.org/?mlat=${c.lat}&mlon=${c.lng}">

                        Ver en mapa

                    </a>

                </div>

            </div>

        `).join("")

        : `

            <div class="notice">

                Aún no hay centros verificados registrados.

            </div>

        `;

}


// ==========================================
// SEGURIDAD DE TEXTO
// ==========================================

function escapeHtml(s) {

    return String(s ?? "").replace(/[&<>"']/g, c => ({

        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"

    }[c]));

}


// ==========================================
// UBICACIÓN DEL USUARIO
// ==========================================

$("locateMe").addEventListener("click", () => {

    if (!navigator.geolocation) {

        toast("Tu navegador no permite geolocalización.");

        return;

    }

    navigator.geolocation.getCurrentPosition(pos => {

        initMap();

        const p = [
            pos.coords.latitude,
            pos.coords.longitude
        ];

        mapInstance.setView(p, 14);

        L.marker(p)
            .addTo(mapInstance)
            .bindPopup("Tu ubicación aproximada")
            .openPopup();

    }, () => {

        toast("No se pudo obtener la ubicación.");

    });

});


// ==========================================
// INICIO DE SESIÓN Y REGISTRO
// ==========================================

function setAuthMode(mode) {

    authMode = mode;

    document.querySelectorAll("[data-auth]")
        .forEach(b => {

            b.classList.toggle(
                "active",
                b.dataset.auth === mode
            );

        });

    $("authSubmit").textContent =
        mode === "login"
            ? "Iniciar sesión"
            : "Crear cuenta";

    $("authMessage").textContent = "";

}


document.querySelectorAll("[data-auth]")
    .forEach(b => {

        b.addEventListener("click", () => {
            setAuthMode(b.dataset.auth);
        });

    });


$("authForm").addEventListener("submit", async e => {

    e.preventDefault();

    if (!db) {

        $("authMessage").textContent =
            "No se pudo conectar con Supabase. Revisa config.js.";

        return;

    }

    const email = $("authEmail").value.trim();

    const password = $("authPassword").value;

    const result = authMode === "login"

        ? await db.auth.signInWithPassword({
            email,
            password
        })

        : await db.auth.signUp({
            email,
            password
        });

    if (result.error) {

        $("authMessage").textContent =
            result.error.message;

        return;

    }

    if (authMode === "signup" && !result.data.session) {

        $("authMessage").textContent =
            "Cuenta creada. Revisa tu correo para confirmar el registro.";

        return;

    }

    currentUser = result.data.user;

    await loadProfile();

    bootstrap.Modal
        .getOrCreateInstance($("authModal"))
        .hide();

    toast("Sesión iniciada correctamente.");

    showView(
        currentRole === "admin"
            ? "admin"
            : "usuario"
    );

});


// ==========================================
// PERFIL DEL USUARIO
// ==========================================

async function loadProfile() {

    if (!currentUser || !db) return;

    const { data, error } = await db
        .from("profiles")
        .select("display_name, role")
        .eq("id", currentUser.id)
        .maybeSingle();

    if (error) {
        console.error("Error cargando perfil:", error.message);
    }

    currentRole =
        data?.role === "admin"
            ? "admin"
            : "user";

    $("userName").textContent =
        data?.display_name ||
        currentUser.email.split("@")[0];

    $("userEmail").textContent =
        currentUser.email;

    $("openAuth").textContent = "Mi cuenta";

}


// ==========================================
// CERRAR SESIÓN
// ==========================================

async function logout() {

    if (db) {
        await db.auth.signOut();
    }

    currentUser = null;

    currentRole = "user";

    $("openAuth").innerHTML =
        '<i class="bi bi-person-circle me-1"></i>Ingresar';

    showView("inicio");

    toast("Sesión cerrada.");

}


$("logoutUser").addEventListener("click", logout);

$("logoutAdmin").addEventListener("click", logout);


// ==========================================
// ADMINISTRADOR
// ==========================================

async function loadAdminCenters() {

    if (!db || currentRole !== "admin") {

        $("adminCenters").textContent =
            "Necesitas iniciar sesión como administrador.";

        return;

    }

    const { data, error } = await db
        .from("centers")
        .select("*")
        .order("name");

    $("adminCenters").innerHTML = error

        ? escapeHtml(error.message)

        : data?.length

            ? data.map(c => `

                <div class="border-bottom py-2">

                    <strong>${escapeHtml(c.name)}</strong>

                    <br>

                    ${escapeHtml(c.address)}

                    <button
                        class="btn btn-sm btn-outline-danger float-end"
                        data-delete-center="${c.id}">

                        Eliminar

                    </button>

                </div>

            `).join("")

            : "No hay centros registrados.";

}


// ==========================================
// AGREGAR CENTROS
// ==========================================

$("centerForm").addEventListener("submit", async e => {

    e.preventDefault();

    if (!db || currentRole !== "admin") {

        toast("Solo un administrador puede agregar centros.");

        return;

    }

    const f = new FormData(e.target);

    const record = {

        name: f.get("name").trim(),

        address: f.get("address").trim(),

        lat: Number(f.get("lat")),

        lng: Number(f.get("lng")),

        phone: f.get("phone").trim() || null

    };

    if (
        record.lat < -90 ||
        record.lat > 90 ||
        record.lng < -180 ||
        record.lng > 180
    ) {

        toast("Revisa las coordenadas.");

        return;

    }

    const { error } = await db
        .from("centers")
        .insert(record);

    if (error) {

        toast(error.message);

        return;

    }

    e.target.reset();

    toast("Centro agregado.");

    loadAdminCenters();

    loadCenters();

});


// ==========================================
// ELIMINAR CENTROS
// ==========================================

$("adminCenters").addEventListener("click", async e => {

    const b = e.target.closest("[data-delete-center]");

    if (!b || !db || currentRole !== "admin") return;

    if (!confirm("¿Eliminar este centro?")) return;

    const { error } = await db
        .from("centers")
        .delete()
        .eq("id", b.dataset.deleteCenter);

    if (error) {

        toast(error.message);

    } else {

        toast("Centro eliminado.");

        loadAdminCenters();

        loadCenters();

    }

});


// ==========================================
// RECUPERAR SESIÓN
// ==========================================

if (db) {

    db.auth.getSession().then(async ({ data, error }) => {

        if (error) {
            console.error(error.message);
            return;
        }

        if (data.session) {

            currentUser = data.session.user;

            await loadProfile();

        }

    });

} else {

    console.error(
        "Supabase no está configurado correctamente."
    );

}

console.log("EDUCSEX: aplicación iniciada correctamente.");