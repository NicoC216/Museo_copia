// =====================================================================
// DESPEDIDA.JS  ·  "Nota de la curaduría" al intentar salir del museo
// ---------------------------------------------------------------------
// Módulo independiente: no modifica ningún otro archivo. Se carga DESPUÉS
// de main.js:   <script src="Despedida.js"></script>
//
// Qué hace:
//  - Intercepta los botones "Salir" (#salir y #pausaSalir) y muestra un modal
//    irónico en vez de salir directo.
//  - Dispara el modal también ante: cursor saliendo por arriba de la ventana,
//    acercarse a la puerta de salida y un atajo de teclado (Q).
//  - Los textos cambian según lo que le falta al jugador y la sala donde está.
//  - Si ya tiene los 7 secretos (historia completa), deja salir sin chistes.
//
// Depende (solo en tiempo de ejecución) de globales que ya existen en tu proyecto:
//   salirAlIntro, abrirPausa, cerrarPausa, enMuseoActivo, panelInfoVisible, jugador,
//   window.contarPergaminos, contarPiezasExaminadas, espadaDescubierta,
//   puedeContinuarHistoria, TOTAL_PIEZAS. Si alguna falta, el módulo la ignora.
// =====================================================================
(function () {
    'use strict';

    // -----------------------------------------------------------------
    // 1. CONFIGURACIÓN (todo lo ajustable está aquí)
    // -----------------------------------------------------------------
    const CONFIG = {
        totalFragmentos: 6,
        // Disparadores "pasivos" (cursor arriba, puerta, atajo): para no cansar al jugador
        maxPasivos: 3,            // máximo de veces por sesión
        enfriamientoMs: 30000,    // espera mínima entre uno y otro
        // Puerta de salida principal (lobby, lado z positivo). Coincide con la barrera 'salida'
        puerta: { minX: -6, maxX: 6, z: 37.2 },
        atajoSalida: 'KeyQ',      // null para desactivar
        cursorArriba: true,       // salida por el borde superior (solo escritorio)
        // El navegador solo muestra su diálogo genérico (el texto no se puede personalizar).
        // Déjalo en false mientras desarrollas: también salta al recargar la página.
        beforeunloadGenerico: false
    };

    // -----------------------------------------------------------------
    // 2. TEXTOS (edítalos libremente)
    //    Marcadores: {fragmentos} {faltan} {piezas} {totalPiezas} {n}
    // -----------------------------------------------------------------
    const TEXTOS = {
        eyebrow: 'Nota de la curaduría',

        // Según lo que le falta por explorar
        estados: {
            sinNada: {
                titulos: [
                    '¿Ya te vas? Si apenas llegaste',
                    'Ni la primera vitrina'
                ],
                cuerpos: [
                    'Cero fragmentos, cero piezas examinadas. Entraste, miraste el techo y ya quieres salir. Es el mismo afán con el que el oro cruzó el océano en 1893: rápido, con sellos de cortesía y sin que nadie preguntara por el recibo.',
                    'No has abierto una sola vitrina. Te vas con las manos vacías, que al menos es mejor que como se fue el oro: con las manos ajenas.'
                ]
            },
            temprano: {
                titulos: [
                    'Visita diplomática: breve y sin enterarse de nada',
                    'Apenas va empezando la historia'
                ],
                cuerpos: [
                    'Llevas {piezas} de {totalPiezas} piezas y {fragmentos} de 6 fragmentos. Tu visita tiene algo del regalo diplomático de 1893: mucho protocolo, poca duración y nadie que se acordara de preguntar por el origen.',
                    'Darle la espalda a la historia a los cinco minutos también es tradición. El saqueo se hizo igual: con afán y sin dejar inventario.'
                ]
            },
            medio: {
                titulos: [
                    'Te vas a mitad del relato',
                    'La historia sigue; tú, no'
                ],
                cuerpos: [
                    'Te faltan {faltan} fragmentos para completar el pergamino. Quedarse con la mitad de la historia es costumbre nacional: ya nos pasó con el oro, que se fue sin nombre y todavía buscamos quién lo firmó.',
                    'El oro también salió a medias: sin origen, sin contexto, sin nadie que lo explicara. Tú te llevas {fragmentos} de 6 fragmentos y una ventaja sobre él: tú sí puedes volver.'
                ]
            },
            casi: {
                titulos: [
                    'Tan cerca, y con tanto afán',
                    'A {faltan} fragmentos de la verdad'
                ],
                cuerpos: [
                    'Solo {faltan} fragmentos y el pergamino queda completo. Pero dejar todo a punto de terminar también se hereda: hay obras que tardaron siglos en perderse y tú las abandonas en minutos.',
                    'Casi lo logras. Como la repatriación, que siempre está a punto de pasar. Termina lo que empezaste.'
                ]
            },
            sinEspada: {
                titulos: [
                    'El pergamino completo, y la espada sin tocar',
                    'Te vas justo antes del final'
                ],
                cuerpos: [
                    'Reuniste los seis fragmentos y te vas antes de ver lo que viene después del oro. Es como firmar el decreto de entrega sin leer a quién se le entrega.',
                    'La historia llega hasta la Espada y tú decides que hasta aquí. Nada nuevo: lo que viene después del oro siempre es lo que menos se mira.'
                ]
            }
        },

        // Según la sala donde esté parado
        salas: {
            lobby: ['Ni siquiera saliste del lobby. El oro, al menos, alcanzó a cruzar un océano.'],
            sala1: ['Estás en la Sala Quimbaya, la de las 122 piezas que viajaron a Madrid como regalo diplomático en 1893. Tú también te vas de aquí como regalo: sin pedir nada a cambio.'],
            sala2: ['Estás en la Sala Muisca: ofrendas hechas para quedarse en su tierra. Qué ironía que justo tú no tengas la paciencia de quedarte.'],
            sala3: ['Estás en la Sala Tairona. Cada pieza llevó siglos de oficio y tú le dedicas la prisa de un intermediario.'],
            sala4: ['Estás en la sala del resto de Colombia: Sinú, Calima, Tolima… Estas piezas ya perdieron en el viaje el nombre de quien las hizo. No les sumes otro abandono.'],
            sala5: ['Estás en la sala de los registros de ausencia: metal refundido, ofrendas sumergidas, piezas sin procedencia. Irte a medias es justo lo que aquí se documenta.'],
            sala6: ['Llegaste a la sala de la Espada y te quieres ir. Más constancia tuvo el trámite que sacó el oro del país.'],
            cafeteria: ['Estás en la cafetería. Entendido: primero el tinto y después la historia, como siempre. El oro, eso sí, no esperó a que nadie terminara el tinto.'],
            bano: ['Estás en el baño. Tomar un respiro está bien; irse desde aquí es salir por la puerta de atrás, como salió buena parte del oro.']
        },

        // Cuando insiste (intento 2, 3 y 4 o más)
        escalada: {
            2: 'Segundo intento de fuga. Hasta el oro se demoró más en irse.',
            3: 'Tercer intento. A este paso la curaduría te cataloga como pieza sin procedencia.',
            4: 'Intento n.º {n}. La curaduría ya tiene tu ficha y dice «sin procedencia».'
        },

        // Los botones también son parte de la broma
        botones: {
            quedarse: {
                _: ['Me quedo a mirar bien', 'Está bien, vuelvo a la historia', 'Quedarme y leer las etiquetas'],
                sinEspada: ['Voy por la Espada', 'Me quedo hasta el final']
            },
            salir: {
                sinNada: ['Irme sin mirar nada', 'Salir como llegué: sin enterarme'],
                temprano: ['Dejar la historia tirada', 'Entregarlo todo por decreto'],
                medio: ['Quedarme con la mitad del relato', 'Dejar la historia tirada'],
                casi: ['Abandonar a un paso del final', 'Dejar el pergamino a medias'],
                sinEspada: ['Irme sin ver lo que viene', 'Salir sin la Espada']
            }
        },

        // Pie del modal, en formato de ficha de museo
        ficha: 'Ficha n.º {n} · Obra: La salida apresurada · Técnica: abandono sobre vitrina · Procedencia: usted'
    };

    // -----------------------------------------------------------------
    // 3. SALAS (mismos límites que Sonido.js) Y CONTEXTO DEL JUGADOR
    // -----------------------------------------------------------------
    const ZONAS = [
        { id: 'sala1',     minX: -40, maxX: -24, minZ: 12,  maxZ: 40 },
        { id: 'sala2',     minX: -40, maxX: -24, minZ: -12, maxZ: 12 },
        { id: 'bano',      minX: -40, maxX: -24, minZ: -40, maxZ: -12 },
        { id: 'sala3',     minX: -24, maxX: -8,  minZ: -40, maxZ: -24 },
        { id: 'sala6',     minX: -8,  maxX: 8,   minZ: -40, maxZ: -24 },
        { id: 'sala4',     minX: 8,   maxX: 24,  minZ: -40, maxZ: -24 },
        { id: 'cafeteria', minX: 24,  maxX: 40,  minZ: 12,  maxZ: 40 },
        { id: 'sala5',     minX: 24,  maxX: 40,  minZ: -12, maxZ: 12 },
        { id: 'bano',      minX: 24,  maxX: 40,  minZ: -40, maxZ: -12 }
    ];

    function salaEn(x, z) {
        for (let i = 0; i < ZONAS.length; i++) {
            const q = ZONAS[i];
            if (x >= q.minX && x <= q.maxX && z >= q.minZ && z <= q.maxZ) return q.id;
        }
        return 'lobby';
    }

    function jugadorRef() {
        return (typeof jugador !== 'undefined') ? jugador : null;
    }

    function llamar(nombre) {
        const f = window[nombre];
        return (typeof f === 'function') ? f() : undefined;
    }

    function leerContexto() {
        const fragmentos = Number(llamar('contarPergaminos')) || 0;
        const piezas = Number(llamar('contarPiezasExaminadas')) || 0;
        const espada = !!llamar('espadaDescubierta');
        const completo = !!llamar('puedeContinuarHistoria');
        const j = jugadorRef();
        const sala = j && j.pos ? salaEn(j.pos.x, j.pos.z) : 'lobby';

        let estado;
        if (completo) estado = 'completo';
        else if (fragmentos >= CONFIG.totalFragmentos) estado = 'sinEspada';
        else if (fragmentos >= 4) estado = 'casi';
        else if (fragmentos === 0 && piezas === 0) estado = 'sinNada';
        else if (fragmentos < 2 && piezas < 5) estado = 'temprano';
        else estado = 'medio';

        return {
            estado, sala, espada, fragmentos, piezas,
            faltan: Math.max(0, CONFIG.totalFragmentos - fragmentos),
            totalPiezas: window.TOTAL_PIEZAS || 41
        };
    }

    // -----------------------------------------------------------------
    // 4. UTILIDADES DE TEXTO
    // -----------------------------------------------------------------
    const ultimoIndice = {}; // evita repetir la misma frase dos veces seguidas

    function elegir(clave, lista) {
        if (!lista || !lista.length) return '';
        let i = Math.floor(Math.random() * lista.length);
        if (lista.length > 1 && i === ultimoIndice[clave]) i = (i + 1) % lista.length;
        ultimoIndice[clave] = i;
        return lista[i];
    }

    function rellenar(texto, datos) {
        return String(texto).replace(/\{(\w+)\}/g, (m, k) => (datos[k] !== undefined ? datos[k] : m));
    }

    // -----------------------------------------------------------------
    // 5. INTERFAZ (CSS + DOM del modal)
    // -----------------------------------------------------------------
    let fondo, elTitulo, elCuerpo, elSala, elEscalada, elProgreso, elFicha, btnQuedarme, btnSalir;

    function inyectarEstilos() {
        if (document.getElementById('estilosDespedida')) return;
        const st = document.createElement('style');
        st.id = 'estilosDespedida';
        st.textContent = `
            #despedida { position: fixed; inset: 0; z-index: 300; display: none; align-items: center; justify-content: center;
                background: rgba(0,0,0,.88); padding: 14px; font-family: 'Georgia', serif; }
            #despedida.abierto { display: flex; }
            #despedida .desp-panel { width: min(540px, 94vw); max-height: 94vh; overflow-y: auto; -webkit-overflow-scrolling: touch;
                background: rgba(10,10,10,.97); border: 2px solid #c9a227; border-radius: 10px; padding: 28px 32px 20px;
                color: #e8d9a8; box-shadow: 0 0 30px rgba(201,162,39,.28); text-align: left; animation: despEntrada .32s ease-out; }
            @keyframes despEntrada { from { opacity: 0; transform: translateY(12px); } to { opacity: 1; transform: none; } }
            #despedida .desp-eyebrow { font-size: 11px; letter-spacing: .22em; text-transform: uppercase; color: #a87b32; margin-bottom: 10px; }
            #despedida h2 { color: #e6c65c; font-size: 24px; line-height: 1.25; font-weight: normal; margin-bottom: 14px; }
            #despedida .desp-cuerpo { font-size: 16px; line-height: 1.65; margin-bottom: 14px; }
            #despedida .desp-sala { font-size: 15px; line-height: 1.55; font-style: italic; color: #d1c7b8;
                border-left: 2px solid #a87b32; padding-left: 12px; margin-bottom: 14px; }
            #despedida .desp-escalada { font-size: 14px; color: #c9a227; margin-bottom: 14px; }
            #despedida .desp-progreso { font-size: 13px; color: #c9a227; font-variant-numeric: tabular-nums;
                border-top: 1px solid rgba(201,162,39,.3); padding-top: 12px; margin-bottom: 16px; }
            #despedida .desp-botones { display: flex; gap: 10px; }
            #despedida .desp-botones button { flex: 1; min-height: 46px; padding: 10px 14px; border-radius: 5px; cursor: pointer;
                font-family: inherit; font-size: 15px; font-weight: bold; }
            #despedida .desp-primario { background: #c9a227; color: #000; border: none; }
            #despedida .desp-primario:hover, #despedida .desp-primario:active { background: #e6c65c; }
            #despedida .desp-secundario { background: #2a2a2a; color: #bfb08a; border: 1px solid #5a4a2a; font-weight: normal; }
            #despedida .desp-secundario:hover, #despedida .desp-secundario:active { color: #e8d9a8; border-color: #c9a227; }
            #despedida button:focus-visible { outline: 2px solid #f3d36b; outline-offset: 3px; }
            #despedida .desp-ficha { font-size: 11px; line-height: 1.5; color: #8a7a55; margin-top: 16px; }
            @media (max-width: 560px) {
                #despedida .desp-panel { padding: 20px 18px 14px; }
                #despedida h2 { font-size: 20px; }
                #despedida .desp-cuerpo { font-size: 15px; }
                #despedida .desp-botones { flex-direction: column; }
            }
            @media (max-height: 460px) and (orientation: landscape) {
                #despedida .desp-panel { padding: 14px 20px 10px; }
                #despedida h2 { font-size: 18px; margin-bottom: 8px; }
                #despedida .desp-cuerpo, #despedida .desp-sala { font-size: 14px; margin-bottom: 8px; }
                #despedida .desp-ficha { display: none; }
            }
            @media (prefers-reduced-motion: reduce) { #despedida .desp-panel { animation: none; } }
        `;
        document.head.appendChild(st);
    }

    function crearModal() {
        if (document.getElementById('despedida')) return;
        inyectarEstilos();
        fondo = document.createElement('div');
        fondo.id = 'despedida';
        fondo.setAttribute('role', 'dialog');
        fondo.setAttribute('aria-modal', 'true');
        fondo.setAttribute('aria-labelledby', 'despTitulo');
        fondo.setAttribute('aria-describedby', 'despCuerpo');
        fondo.innerHTML = `
            <div class="desp-panel">
                <p class="desp-eyebrow"></p>
                <h2 id="despTitulo"></h2>
                <p id="despCuerpo" class="desp-cuerpo"></p>
                <p id="despSala" class="desp-sala"></p>
                <p id="despEscalada" class="desp-escalada"></p>
                <p id="despProgreso" class="desp-progreso"></p>
                <div class="desp-botones">
                    <button id="despQuedarme" class="desp-primario" type="button"></button>
                    <button id="despSalir" class="desp-secundario" type="button"></button>
                </div>
                <p id="despFicha" class="desp-ficha"></p>
            </div>`;
        document.body.appendChild(fondo);

        fondo.querySelector('.desp-eyebrow').textContent = TEXTOS.eyebrow;
        elTitulo = document.getElementById('despTitulo');
        elCuerpo = document.getElementById('despCuerpo');
        elSala = document.getElementById('despSala');
        elEscalada = document.getElementById('despEscalada');
        elProgreso = document.getElementById('despProgreso');
        elFicha = document.getElementById('despFicha');
        btnQuedarme = document.getElementById('despQuedarme');
        btnSalir = document.getElementById('despSalir');

        btnQuedarme.addEventListener('click', quedarse);
        btnSalir.addEventListener('click', confirmarSalida);
    }

    function dibujar(ctx) {
        const datos = {
            fragmentos: ctx.fragmentos, faltan: ctx.faltan, piezas: ctx.piezas,
            totalPiezas: ctx.totalPiezas, n: intentos
        };
        const est = TEXTOS.estados[ctx.estado];

        elTitulo.textContent = rellenar(elegir('t_' + ctx.estado, est.titulos), datos);
        elCuerpo.textContent = rellenar(elegir('c_' + ctx.estado, est.cuerpos), datos);

        const lineasSala = TEXTOS.salas[ctx.sala];
        elSala.textContent = lineasSala ? elegir('s_' + ctx.sala, lineasSala) : '';
        elSala.style.display = lineasSala ? '' : 'none';

        const clave = Math.min(intentos, 4);
        const esc = intentos >= 2 ? TEXTOS.escalada[clave] : '';
        elEscalada.textContent = esc ? rellenar(esc, datos) : '';
        elEscalada.style.display = esc ? '' : 'none';

        elProgreso.textContent = `Fragmentos ${ctx.fragmentos}/${CONFIG.totalFragmentos} · Piezas de oro ${ctx.piezas}/${ctx.totalPiezas} · Espada: ${ctx.espada ? 'vista' : 'pendiente'}`;

        const listaQuedarse = TEXTOS.botones.quedarse[ctx.estado] || TEXTOS.botones.quedarse._;
        btnQuedarme.textContent = elegir('bq_' + ctx.estado, listaQuedarse);
        btnSalir.textContent = elegir('bs_' + ctx.estado, TEXTOS.botones.salir[ctx.estado]);

        elFicha.textContent = rellenar(TEXTOS.ficha, datos);
    }

    // -----------------------------------------------------------------
    // 6. LÓGICA: abrir, quedarse, salir
    // -----------------------------------------------------------------
    let abierto = false;
    let intentos = 0;
    let pasivos = 0;
    let ultimoPasivo = 0;
    let salidaConfirmada = false;

    function salirDelMuseo() {
        salidaConfirmada = true;
        if (typeof salirAlIntro === 'function') salirAlIntro();
        setTimeout(() => { salidaConfirmada = false; }, 800);
    }

    function mostrar(origen, contextoForzado) {
        if (abierto) return;
        crearModal();
        const ctx = contextoForzado || leerContexto();
        intentos++;
        if (typeof abrirPausa === 'function') abrirPausa(); // congela el juego y suelta el puntero
        dibujar(ctx);
        abierto = true;
        fondo.classList.add('abierto');
        btnQuedarme.focus();
    }

    function cerrarModal() {
        abierto = false;
        if (fondo) fondo.classList.remove('abierto');
    }

    function quedarse() {
        cerrarModal();
        if (typeof cerrarPausa === 'function') cerrarPausa(); // reanuda y vuelve a capturar el puntero
    }

    function confirmarSalida() {
        cerrarModal();
        salirDelMuseo();
    }

    // Salida pedida a propósito (botones, atajo): siempre se muestra, salvo historia completa
    function solicitarSalida(origen) {
        if (abierto) return;
        if (leerContexto().estado === 'completo') { salirDelMuseo(); return; }
        mostrar(origen);
    }

    // Salida "pasiva" (cursor arriba, puerta): limitada para no cansar y sin molestar si ya terminó
    function museoActivo() {
        return typeof enMuseoActivo === 'function' ? enMuseoActivo() : true;
    }

    function hayModalAbierto() {
        if (typeof panelInfoVisible === 'function' && panelInfoVisible()) return true;
        const h = document.getElementById('modalHistoria');
        return !!h && h.style.display === 'block';
    }

    function intentoPasivo(origen) {
        if (abierto || !museoActivo() || hayModalAbierto()) return;
        const ahora = Date.now();
        if (pasivos >= CONFIG.maxPasivos || ahora - ultimoPasivo < CONFIG.enfriamientoMs) return;
        if (leerContexto().estado === 'completo') return;
        pasivos++;
        ultimoPasivo = ahora;
        mostrar(origen);
    }

    // -----------------------------------------------------------------
    // 7. DISPARADORES
    // -----------------------------------------------------------------
    function instalarDisparadores() {
        // a) Botones Salir existentes: se intercepta en fase de captura, antes que main.js
        document.addEventListener('click', (e) => {
            const boton = e.target.closest && e.target.closest('#salir, #pausaSalir');
            if (!boton) return;
            e.stopPropagation();
            e.preventDefault();
            solicitarSalida('boton');
        }, true);

        // b) Cursor saliendo por el borde superior (solo escritorio; con el puntero capturado no se emite)
        if (CONFIG.cursorArriba && !window.ES_MOVIL) {
            document.documentElement.addEventListener('mouseleave', (e) => {
                if (e.clientY > 0 || document.pointerLockElement) return;
                intentoPasivo('cursor-arriba');
            });
        }

        // c) Teclado: atajo de salida y manejo del propio modal (Esc = quedarse, Tab atrapado)
        window.addEventListener('keydown', (e) => {
            if (abierto) {
                e.stopPropagation(); // evita que P u otras teclas muevan el juego por detrás
                if (e.code === 'Escape') { e.preventDefault(); quedarse(); }
                else if (e.code === 'Tab') {
                    e.preventDefault();
                    (document.activeElement === btnQuedarme ? btnSalir : btnQuedarme).focus();
                }
                return;
            }
            if (CONFIG.atajoSalida && e.code === CONFIG.atajoSalida && !e.repeat) {
                if (!museoActivo() || hayModalAbierto()) return;
                solicitarSalida('atajo');
            }
        }, true);

        // d) Puerta de salida principal: se dispara una vez por acercamiento
        let puertaArmada = true;
        setInterval(() => {
            const j = jugadorRef();
            if (!j || !j.pos || !j.enJuego || abierto) return;
            const p = j.pos;
            const enPuerta = p.z >= CONFIG.puerta.z && p.x >= CONFIG.puerta.minX && p.x <= CONFIG.puerta.maxX;
            if (!enPuerta) {
                if (p.z < CONFIG.puerta.z - 2) puertaArmada = true; // se rearma al alejarse
                return;
            }
            if (puertaArmada) { puertaArmada = false; intentoPasivo('puerta'); }
        }, 250);

        // e) Opcional: diálogo genérico del navegador al cerrar/recargar la pestaña
        if (CONFIG.beforeunloadGenerico) {
            window.addEventListener('beforeunload', (e) => {
                if (salidaConfirmada || !museoActivo()) return;
                if (leerContexto().estado === 'completo') return;
                e.preventDefault();
                e.returnValue = '';
            });
        }
    }

    // -----------------------------------------------------------------
    // 8. API PÚBLICA
    // -----------------------------------------------------------------
    // Despedida.previsualizar('casi', 'sala3', 2)  → abre el modal con datos de prueba (desde la consola)
    window.Despedida = {
        CONFIG,
        TEXTOS,
        solicitarSalida,
        previsualizar(estado, sala, nIntentos) {
            if (nIntentos) intentos = nIntentos - 1;
            mostrar('prueba', {
                estado: estado || 'medio', sala: sala || 'lobby', espada: false,
                fragmentos: estado === 'sinEspada' ? 6 : estado === 'casi' ? 4 : estado === 'sinNada' ? 0 : 2,
                piezas: estado === 'sinNada' ? 0 : 7, faltan: estado === 'sinEspada' ? 0 : estado === 'casi' ? 2 : 4,
                totalPiezas: window.TOTAL_PIEZAS || 41
            });
        }
    };

    crearModal();
    instalarDisparadores();
})();
