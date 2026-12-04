let panelInfo;
let modalCarta;
let modalPergamino;

// --- ESTILOS DEL MODAL DE LA CARTA (responsivos) ---
function inyectarEstilosCarta() {
    if (document.getElementById('estilosCarta')) return;
    const st = document.createElement('style');
    st.id = 'estilosCarta';
    st.textContent = `
        #modalCarta { padding: 22px 24px 14px; max-width: 94vw; }
        #modalCarta h2 { color: #e6c65c; font-size: 22px; margin: 0 40px 14px; }
        #modalCarta .carta-cerrar {
            position: absolute; top: 6px; right: 8px; width: 44px; height: 44px;
            background: none; border: none; color: #c9a227; font-size: 30px; line-height: 1;
            cursor: pointer; font-weight: bold; z-index: 2;
        }
        #modalCarta .carta-cerrar:hover { color: #f3d36b; }

        #modalCarta .carta-cuerpo { display: flex; flex-direction: column; align-items: center; gap: 16px; width: 100%; }
        #modalCarta .carta-lado { display: flex; flex-direction: column; align-items: center; max-width: 560px; }

        /* La carta es un botón: brilla y crece al pasar el mouse / al tocarla */
        #modalCarta .carta-imagen {
            background: none; border: none; padding: 0; cursor: pointer; border-radius: 8px;
            transition: transform .25s ease, box-shadow .25s ease, filter .25s ease;
            box-shadow: 0 0 18px rgba(201,162,39,.35);
            animation: cartaPulso 2.8s ease-in-out infinite;
            -webkit-tap-highlight-color: transparent;
        }
        #modalCarta .carta-imagen img {
            display: block; max-width: 70vw; max-height: 48vh; border: 2px solid #c9a227;
            border-radius: 8px; object-fit: contain;
        }
        #modalCarta .carta-imagen:active { transform: scale(.97); filter: brightness(1.2); }
        #modalCarta .carta-imagen:focus-visible, #modalCarta .carta-epico:focus-visible { outline: 2px solid #f3d36b; outline-offset: 4px; }
        @media (hover: hover) {
            #modalCarta .carta-imagen:hover { transform: scale(1.04); filter: brightness(1.12); box-shadow: 0 0 36px rgba(243,211,107,.85); animation: none; }
            #modalCarta .carta-epico:hover .carta-epico-titulo { text-shadow: 0 0 22px rgba(243,211,107,1); }
        }
        @keyframes cartaPulso {
            0%, 100% { box-shadow: 0 0 14px rgba(201,162,39,.30); }
            50%      { box-shadow: 0 0 34px rgba(243,211,107,.80); }
        }

        /* Texto inmersivo (también clicable) */
        #modalCarta .carta-epico {
            background: none; border: none; cursor: pointer; text-align: center;
            font-family: Georgia, serif; color: #e8d9a8; padding: 6px 8px; min-height: 44px;
        }
        #modalCarta .carta-epico-titulo {
            display: block; font-size: 26px; font-style: italic; color: #f3d36b; letter-spacing: .5px;
            text-shadow: 0 0 14px rgba(243,211,107,.6); margin-bottom: 8px;
        }
        #modalCarta .carta-epico-sub { display: block; font-size: 18px; line-height: 1.55; }

        /* Mensaje cuando aún no se tiene la historia completa */
        #modalCarta .carta-bloqueo {
            display: none; max-width: 480px; font-size: 17px; line-height: 1.55;
            font-style: italic; color: #d1c7b8;
        }

        /* Botón secundario, abajo a la derecha */
        #modalCarta .carta-pie { display: flex; justify-content: flex-end; width: 100%; margin-top: 14px; }
        #modalCarta .carta-volver {
            min-width: 44px; min-height: 44px; padding: 8px 14px; font-size: 13px; font-family: Georgia, serif;
            background: transparent; color: #b9a766; border: 1px solid rgba(201,162,39,.5);
            border-radius: 6px; cursor: pointer;
        }
        #modalCarta .carta-volver:hover, #modalCarta .carta-volver:active { color: #f3d36b; border-color: #f3d36b; }

        /* Estados */
        #modalCarta[data-estado="bloqueado"] .carta-epico,
        #modalCarta[data-estado="bloqueado"] .carta-volver { display: none; }
        #modalCarta[data-estado="bloqueado"] .carta-bloqueo { display: block; }
        #modalCarta[data-estado="bloqueado"] .carta-imagen { pointer-events: none; animation: none; cursor: default; box-shadow: none; }

        /* Móvil / pantallas pequeñas */
        @media (max-width: 700px) {
            #modalCarta { padding: 16px 14px 10px; }
            #modalCarta h2 { font-size: 19px; margin: 0 40px 10px; }
            #modalCarta .carta-imagen img { max-width: 78vw; max-height: 34vh; }
            #modalCarta .carta-epico-titulo { font-size: 22px; }
            #modalCarta .carta-epico-sub { font-size: 17px; }
            #modalCarta .carta-volver { font-size: 14px; padding: 10px 14px; }
        }
        /* Móvil en horizontal: carta a la izquierda y texto a la derecha */
        @media (max-height: 500px) and (orientation: landscape) {
            html.movil #modalCarta { top: 50%; max-height: 92vh; max-width: 94vw; }
            #modalCarta .carta-cuerpo { flex-direction: row; align-items: center; gap: 18px; }
            #modalCarta .carta-imagen img { max-width: 40vw; max-height: 56vh; }
            #modalCarta .carta-lado { max-width: 46vw; }
            #modalCarta .carta-epico-titulo { font-size: 20px; }
            #modalCarta .carta-epico-sub, #modalCarta .carta-bloqueo { font-size: 16px; }
            #modalCarta .carta-pie { margin-top: 6px; }
        }
    `;
    document.head.appendChild(st);
}

// Decide qué muestra la carta: invitación a continuar (historia completa) o mensaje de que falta camino
window.cartaPuedeContinuar = function() {
    if (window.puedeContinuarHistoria) return window.puedeContinuarHistoria();
    return window.contarSecretos() >= window.TOTAL_SECRETOS;
};

window.configurarEstadoCarta = function() {
    const completo = window.cartaPuedeContinuar();
    modalCarta.dataset.estado = completo ? 'completo' : 'bloqueado';

    const verbo = window.ES_MOVIL ? 'Toca' : 'Haz clic en';
    document.getElementById('cartaEpicoSub').textContent =
        `Las voces del oro aún te esperan al otro lado. ${verbo} la carta para cruzar el umbral y continuar la historia.`;

    const total = window.TOTAL_SECRETOS;
    document.getElementById('cartaMensajeBloqueo').textContent =
        `Sientes que aún no comprendes todo lo que esta carta guarda. Te faltan secretos por descubrir (${window.contarSecretos()}/${total}): examina las piezas de oro y reúne los 6 pergaminos.`;
};

// --- HISTORIA ANIMADA (La verdadera laguna) ---
// Archivo de la animación; se carga en un iframe para no mezclar su código con el del museo
window.URL_HISTORIA_LAGUNA = 'prueba_laguna.html';

function inyectarEstilosHistoria() {
    if (document.getElementById('estilosHistoria')) return;
    const st = document.createElement('style');
    st.id = 'estilosHistoria';
    st.textContent = `
        #modalPergamino .pergamino-botones { display: flex; flex-direction: column; align-items: center; gap: 12px; width: 100%; }
        #modalPergamino .btn-historia {
            background: #c9a227; color: #000; border: none; display: none;
            box-shadow: 0 0 16px rgba(243,211,107,.55); animation: historiaPulso 2.6s ease-in-out infinite;
        }
        #modalPergamino .btn-historia:hover, #modalPergamino .btn-historia:active { background: #e6c65c; }
        @keyframes historiaPulso {
            0%, 100% { box-shadow: 0 0 10px rgba(243,211,107,.35); }
            50%      { box-shadow: 0 0 24px rgba(243,211,107,.9); }
        }
        #modalHistoria { position: fixed; inset: 0; z-index: 200; display: none; background: rgba(0,0,0,.94); }
        #modalHistoria iframe { width: 100%; height: 100%; border: 0; background: #141210; }
        #modalHistoria .historia-cerrar {
            position: absolute; top: 10px; right: 10px; z-index: 2; min-width: 44px; min-height: 44px;
            padding: 8px 14px; background: #c9a227; color: #000; border: none; border-radius: 5px;
            font-family: Georgia, serif; font-size: 15px; font-weight: bold; cursor: pointer;
        }
    `;
    document.head.appendChild(st);
}

window.abrirHistoria = function() {
    const ov = document.getElementById('modalHistoria');
    const frame = document.getElementById('frameHistoria');
    if (!ov || !frame) return;
    frame.src = window.URL_HISTORIA_LAGUNA; // recargar = la animación empieza desde cero
    ov.style.display = 'block';
};

window.cerrarHistoria = function() {
    const ov = document.getElementById('modalHistoria');
    const frame = document.getElementById('frameHistoria');
    if (!ov) return;
    ov.style.display = 'none';
    if (frame) frame.src = 'about:blank'; // detiene la animación
};

window.inicializarUI = function() {
    // HUD de instrucciones: texto distinto según el dispositivo
    const hud = document.getElementById('hud');
    if (hud && window.ES_MOVIL) {
        hud.innerHTML = 'Usa el <b>joystick</b> para moverte<br>y <b>desliza</b> para mirar<br><b>Toca</b> un objeto para examinarlo';
    }

    // Panel de piezas de oro
    panelInfo = document.createElement('div');
    panelInfo.id = 'panelInfo';
    panelInfo.innerHTML = `
        <h2 id="infoTitulo"></h2>
        <p id="infoCult" class="cult"></p>
        <p id="infoMus" class="mus"></p>
        <p id="infoDesc" class="desc"></p>
        <button id="btnCerrarInfo">Cerrar</button>
    `;
    document.body.appendChild(panelInfo);

    document.getElementById('btnCerrarInfo').addEventListener('click', () => {
        panelInfo.style.display = 'none';
    });

    // Modal para la Espada de Bolívar (carta clicable que lleva al siguiente museo)
    inyectarEstilosCarta();

    modalCarta = document.createElement('div');
    modalCarta.id = 'modalCarta';
    modalCarta.className = 'modal-museo';
    modalCarta.dataset.estado = 'bloqueado';
    modalCarta.innerHTML = `
        <button id="btnCerrarCarta" class="carta-cerrar" type="button" aria-label="Cerrar">&times;</button>
        <h2 id="tituloCarta"></h2>
        <div class="carta-cuerpo">
            <button id="btnCartaImg" class="carta-imagen" type="button" aria-label="Cruzar el umbral y continuar la historia">
                <img id="imgCarta" src="" alt="Carta del Museo del Oro">
            </button>
            <div class="carta-lado">
                <button id="btnCartaTexto" class="carta-epico" type="button">
                    <span class="carta-epico-titulo">El viaje no termina aquí…</span>
                    <span id="cartaEpicoSub" class="carta-epico-sub"></span>
                </button>
                <p id="cartaMensajeBloqueo" class="carta-bloqueo"></p>
            </div>
        </div>
        <div class="carta-pie">
            <button id="btnVolverMuseo" class="carta-volver" type="button">Volver al museo anterior</button>
        </div>
    `;
    document.body.appendChild(modalCarta);

    // Cerrar: el jugador sigue explorando el museo actual
    document.getElementById('btnCerrarCarta').addEventListener('click', () => { modalCarta.style.display = 'none'; });

    // Cruzar el umbral: la imagen y el texto abren el otro museo en una pestaña nueva
    const cruzarUmbral = () => {
        if (!window.cartaPuedeContinuar()) return; // defensa: solo con la historia completa
        window.open(window.URL_MUSEO_SIGUIENTE || 'https://ximenaflechas8a.github.io/museo-colombia/', '_blank', 'noopener');
        modalCarta.style.display = 'none';
    };
    document.getElementById('btnCartaImg').addEventListener('click', cruzarUmbral);
    document.getElementById('btnCartaTexto').addEventListener('click', cruzarUmbral);

    // Volver: pide confirmación; si cancela, el modal sigue abierto
        // Lógica para el botón de volver al museo anterior
    document.getElementById('btnVolverMuseo').addEventListener('click', () => {
        const confirmar = window.confirm("¿Estás seguro de que quieres ir al museo anterior? Si te vas, podrías perder el hilo de la historia.");
        if (confirmar) {
            // Creamos un enlace temporal para forzar al navegador a abrir la nueva pestaña sin bloqueos
            const enlace = document.createElement('a');
            enlace.href = 'https://natzuo1728.itch.io/saqueador-de-museos';
            enlace.target = '_blank';
            enlace.rel = 'noopener noreferrer';
            document.body.appendChild(enlace);
            enlace.click();
            document.body.removeChild(enlace);
        }
    });

    // Modal para los Pergaminos (estilos responsivos en index.html)
    modalPergamino = document.createElement('div');
    modalPergamino.id = 'modalPergamino';
    modalPergamino.className = 'modal-museo';
    modalPergamino.innerHTML = `
        <h2 id="tituloPergamino"></h2>
        <img id="imgPergamino" src="" alt="Pergamino">
        <p id="textoPergamino"></p>
        <div class="pergamino-botones">
            <button id="btnVerHistoria" class="btn-tactil btn-historia" type="button">▶ Ver la historia completa</button>
            <button id="btnCerrarPergamino" class="btn-tactil btn-pergamino">Guardar Fragmento</button>
        </div>
    `;
    document.body.appendChild(modalPergamino);

    // Overlay con la animación (queda por encima; el modal del pergamino sigue abierto debajo,
    // así el juego no se reanuda hasta que el jugador cierre ambos)
    inyectarEstilosHistoria();
    const modalHistoria = document.createElement('div');
    modalHistoria.id = 'modalHistoria';
    modalHistoria.innerHTML = `
        <button id="btnCerrarHistoria" class="historia-cerrar" type="button">Cerrar &times;</button>
        <iframe id="frameHistoria" title="La verdadera laguna" allow="autoplay"></iframe>
    `;
    document.body.appendChild(modalHistoria);
    document.getElementById('btnVerHistoria').addEventListener('click', window.abrirHistoria);
    document.getElementById('btnCerrarHistoria').addEventListener('click', window.cerrarHistoria);
    // Esc cierra solo la animación (fase de captura: no dispara la pausa del museo)
    window.addEventListener('keydown', (e) => {
        if (e.code === 'Escape' && modalHistoria.style.display === 'block') {
            e.stopPropagation();
            window.cerrarHistoria();
        }
    }, true);

    document.getElementById('btnCerrarPergamino').addEventListener('click', () => {
        modalPergamino.style.display = 'none';
    });

    // Inicializar contador visual
    actualizarContadorPergaminos();
    window.actualizarContadorPiezas();
};

// --- LÓGICA DE PERGAMINOS ---
window.abrirPergamino = function(data) {
    // CAMBIO: Usar sessionStorage en lugar de localStorage
    let recolectados = JSON.parse(sessionStorage.getItem('pergaminosRecolectados')) || [];
    
    // Si no está recolectado, añadirlo
    if (!recolectados.includes(data.id)) {
        recolectados.push(data.id);
        sessionStorage.setItem('pergaminosRecolectados', JSON.stringify(recolectados));
        actualizarContadorPergaminos();
    }

    const titulo = document.getElementById('tituloPergamino');
    const img = document.getElementById('imgPergamino');
    const texto = document.getElementById('textoPergamino');
    const btn = document.getElementById('btnCerrarPergamino');
    const btnHistoria = document.getElementById('btnVerHistoria');

    // Si ya tiene los 6, el botón dice "Ver Pergamino Completo"
    if (recolectados.length >= 6) {
        titulo.textContent = "¡Pergamino Completado!";
        texto.textContent = "Has unido todos los fragmentos. La historia está completa.";
        img.src = 'modelos/Pergaminos/completa.png'; // Muestra la imagen final
        btn.textContent = "Cerrar Crónica";
        btnHistoria.style.display = 'inline-block';
    } else {
        titulo.textContent = `Fragmento ${data.id} - ${data.sala}`;
        texto.textContent = data.texto;
        img.src = data.img;
        btn.textContent = "Guardar Fragmento";
        btnHistoria.style.display = 'none';
    }

    modalPergamino.style.display = 'flex';
};

// --- PANTALLA INTERMEDIA DE RECOMENDACIÓN ---
// Se muestra tras "Entrar al Museo". El juego solo arranca cuando se pulsa "Entendido, continuar al museo".
window.recomendacionVisible = function() {
    const pantalla = document.getElementById('recomendacion');
    return !!pantalla && pantalla.style.display !== '' && pantalla.style.display !== 'none';
};

window.mostrarPantallaRecomendacion = function(alContinuar) {
    const pantalla = document.getElementById('recomendacion');
    const btn = document.getElementById('btnRecomendacionContinuar');
    if (!pantalla || !btn) { // si faltara el HTML, se entra directo al museo
        if (alContinuar) alContinuar();
        return;
    }
    pantalla.style.display = 'flex';
    pantalla.scrollTop = 0;
    // onclick (y no addEventListener) para no acumular manejadores si se vuelve a mostrar
    btn.onclick = () => {
        pantalla.style.display = 'none';
        if (alContinuar) alContinuar();
    };
};

// --- PANTALLA DE LA CARTA INICIAL ---
// Va después de la recomendación y antes del lobby. La lógica de la animación vive en AnimacionCartaInicial.js.
let animacionCartaInicial = null;

window.cartaInicialVisible = function() {
    return !!animacionCartaInicial && animacionCartaInicial.visible();
};

// alTerminar se ejecuta cuando la carta ya quedó guardada en el sobre.
// opciones.alGuardar se ejecuta en el instante del clic (útil para acciones que exigen un gesto del usuario).
window.mostrarPantallaCartaInicial = function(alTerminar, opciones) {
    const faltaModulo = !window.AnimacionCartaInicial;
    const faltaHTML = !document.getElementById('cartaInicial');
    if (faltaModulo || faltaHTML) {
        // Antes esto saltaba la carta sin decir nada. Ahora se avisa en consola y en pantalla.
        const causa = faltaModulo
            ? 'no se cargó AnimacionCartaInicial.js (revisa que el archivo esté junto a index.html y su <script> en index.html)'
            : 'index.html no tiene el bloque <div id="cartaInicial"> (usa el index.html nuevo)';
        console.error('[Carta inicial] No se puede mostrar la carta: ' + causa);
        if (window.mostrarAviso) window.mostrarAviso('No se pudo mostrar la carta inicial. Mira la consola (F12).');
        if (alTerminar) alTerminar(); // no bloquea el museo: se entra directo
        return;
    }
    if (!animacionCartaInicial) animacionCartaInicial = new window.AnimacionCartaInicial();
    animacionCartaInicial.mostrar(alTerminar, opciones);
};

// --- AVISO TEMPORAL ---
window.mostrarAviso = function(texto) {
    const aviso = document.createElement('div');
    aviso.style.cssText = `
        position: fixed; top: 80px; left: 50%; transform: translateX(-50%);
        background: rgba(0,0,0,0.9); color: #ffd700; border: 1px solid #ffd700;
        border-radius: 6px; padding: 12px 20px; font-family: Georgia, serif;
        font-size: 15px; z-index: 150; text-align: center; pointer-events: none;
    `;
    aviso.textContent = texto;
    document.body.appendChild(aviso);
    setTimeout(() => aviso.remove(), 4000);
};

// --- DESBLOQUEO DE PUERTAS SEGÚN FRAGMENTOS ---
window.actualizarBarreras = function(recolectados) {
    const previos = recolectados.filter(id => id !== 6).length;

    if (previos >= 5 && window.abrirBarrera && window.abrirBarrera('sala6')) {
        window.mostrarAviso('¡Se abrió la Sala 6! Ya puedes entrar.');
    }
    if (recolectados.length >= 6 && window.abrirBarrera && window.abrirBarrera('salida')) {
        window.mostrarAviso('¡Pergamino completo! La salida principal está abierta.');
    }
};

// --- SECRETOS: 6 pergaminos + 1 de la Espada de Bolívar = 7 ---
window.TOTAL_SECRETOS = 7;

// La espada se guarda aparte para no alterar la lógica de pergaminos y barreras
window.espadaDescubierta = function() {
    return sessionStorage.getItem('espadaDescubierta') === '1';
};

window.contarPergaminos = function() {
    return (JSON.parse(sessionStorage.getItem('pergaminosRecolectados')) || []).length;
};

window.contarSecretos = function() {
    return window.contarPergaminos() + (window.espadaDescubierta() ? 1 : 0);
};

window.actualizarContadorPergaminos = function() {
    const recolectados = JSON.parse(sessionStorage.getItem('pergaminosRecolectados')) || [];
    window.actualizarBarreras(recolectados);

    const secretos = window.contarSecretos();
    const hud = document.getElementById('hud-pergaminos');
    if (hud) {
        if (secretos >= window.TOTAL_SECRETOS) {
            hud.textContent = `¡Has descubierto la verdad (${secretos}/${window.TOTAL_SECRETOS})!`;
            hud.style.color = "#00ff00";
            hud.style.borderColor = "#00ff00";
            hud.style.textShadow = "0 0 5px #00ff00";
        } else {
            hud.textContent = `Secretos descubiertos (${secretos}/${window.TOTAL_SECRETOS})`;
            hud.style.color = "#ffd700";
            hud.style.borderColor = "#ffd700";
            hud.style.textShadow = "0 0 5px #ffd700";
        }
    }
};

// --- PIEZAS DE ORO EXAMINADAS ---
window.MINIMO_PIEZAS_ESPADA = 5;

// Solo cuentan las vitrinas de oro: no la Espada (ID 42) ni los periódicos/documentos (IDs 52-57)
window.esPiezaDeOro = function(piezaData) {
    return !!piezaData && piezaData.id !== 42 && !(piezaData.id >= 52 && piezaData.id <= 57);
};

window.obtenerPiezasExaminadas = function() {
    try {
        return JSON.parse(sessionStorage.getItem('piezasExaminadas')) || [];
    } catch (e) {
        return [];
    }
};

window.contarPiezasExaminadas = function() {
    return window.obtenerPiezasExaminadas().length;
};

// Devuelve true solo si la pieza NO había sido vista antes
window.registrarPiezaExaminada = function(id) {
    const vistas = window.obtenerPiezasExaminadas();
    if (vistas.includes(id)) return false;
    vistas.push(id);
    sessionStorage.setItem('piezasExaminadas', JSON.stringify(vistas));
    window.actualizarContadorPiezas();
    return true;
};

window.actualizarContadorPiezas = function() {
    const hud = document.getElementById('hud-piezas');
    if (!hud) return;
    const total = window.TOTAL_PIEZAS || 41;
    const vistas = window.contarPiezasExaminadas();
    hud.textContent = `Piezas examinadas (${vistas}/${total})`;
    if (vistas >= total) {
        hud.style.color = "#00ff00";
        hud.style.borderColor = "#00ff00";
    } else {
        hud.style.color = "#e6c65c";
        hud.style.borderColor = "#c9a227";
    }
};

// --- CANDADO DE LOS PERGAMINOS: antes hay que examinar todas las piezas (botones) de la sala ---
// Registra CUALQUIER pieza examinada (oro, documentos...). No altera el contador de piezas de oro.
window.registrarPiezaVista = function(id) {
    let vistas = [];
    try { vistas = JSON.parse(sessionStorage.getItem('piezasVistas')) || []; } catch (e) {}
    if (vistas.includes(id)) return;
    vistas.push(id);
    sessionStorage.setItem('piezasVistas', JSON.stringify(vistas));
};

// Piezas de la sala que aún no se han examinado (window.PIEZAS_POR_SALA se arma en main.js)
window.piezasFaltantesSala = function(sala) {
    const ids = (window.PIEZAS_POR_SALA && window.PIEZAS_POR_SALA[sala]) || [];
    let vistas = [];
    try { vistas = JSON.parse(sessionStorage.getItem('piezasVistas')) || []; } catch (e) {}
    return ids.filter(id => !vistas.includes(id));
};

window.puedeAbrirPergamino = function(data) {
    // Si ya lo recolectó antes, puede volver a abrirlo sin restricción
    const recolectados = JSON.parse(sessionStorage.getItem('pergaminosRecolectados')) || [];
    if (recolectados.includes(data.id)) return true;
    return window.piezasFaltantesSala(data.sala).length === 0;
};

window.avisarPergaminoBloqueado = function(data) {
    const faltan = window.piezasFaltantesSala(data.sala).length;
    const total = ((window.PIEZAS_POR_SALA && window.PIEZAS_POR_SALA[data.sala]) || []).length;
    window.mostrarAviso(`Este fragmento aún no responde. Examina todas las piezas de la ${data.sala} antes de tocarlo (${total - faltan}/${total}).`);
};

// --- PENSAMIENTOS DEL EXPLORADOR ---
window.FRASES_EXPLORADOR = [
    "Increíble... esta pieza salió de Colombia hace más de 100 años.",
    "¿Cómo habrá llegado esto hasta aquí? Su brillo es hipnótico.",
    "Me pregunto quién sería el orfebre que moldeó este metal con tanta paciencia.",
    "Es hermosa, pero me da un poco de tristeza verla tan lejos de casa.",
    "Parece que el oro no solo guarda riqueza, sino también secretos de nuestra historia.",
    "Al verla aquí, me doy cuenta de la magnitud de lo que nos fue arrebatado.",
    "El brillo es perfecto, pero el contexto es lo que realmente le da vida.",
    "Me imagino a los antiguos líderes luciendo algo así en sus rituales.",
    "Dicen que el oro nunca pierde su valor... pero sí pierde su origen.",
    "Me pregunto cuántas manos habrán tocado esta pieza antes de llegar a esta vitrina.",
    "Cada detalle fue hecho a mano, sin prisa. Hoy nadie recuerda su nombre.",
    "Debió de ser una ofrenda sagrada. Ahora es una pieza más en una vitrina.",
    "Qué raro: estoy mirando algo nuestro, pero la etiqueta dice otro país.",
    "Si pudiera hablar, ¿qué historia contaría esta pieza?",
    "Tanto trabajo para que termine detrás de un cristal, tan lejos de su tierra.",
    "El oro resiste el paso del tiempo, pero la memoria se desvanece más rápido.",
    "Me da la sensación de que esta pieza todavía espera volver a casa.",
    "Alguien la enterró con cuidado. Alguien más la desenterró sin preguntar.",
    "Es increíble que algo tan pequeño cargue siglos de historia.",
    "Entre tanto brillo, lo que más me llama la atención es lo que no se cuenta."
];

let _bolsaFrases = [];
let _divPensamiento = null;
let _timerPensamiento = null;

// Baraja las frases y las reparte sin repetir hasta agotarlas
function _siguienteFrase() {
    if (_bolsaFrases.length === 0) {
        _bolsaFrases = window.FRASES_EXPLORADOR.slice();
        for (let i = _bolsaFrases.length - 1; i > 0; i--) {
            const k = Math.floor(Math.random() * (i + 1));
            [_bolsaFrases[i], _bolsaFrases[k]] = [_bolsaFrases[k], _bolsaFrases[i]];
        }
    }
    return _bolsaFrases.pop();
}

window.ocultarPensamiento = function() {
    if (_timerPensamiento) { clearTimeout(_timerPensamiento); _timerPensamiento = null; }
    if (_divPensamiento) { _divPensamiento.remove(); _divPensamiento = null; }
};

window.mostrarPensamiento = function(textoForzado) {
    window.ocultarPensamiento();

    const div = document.createElement('div');
    div.id = 'pensamientoExplorador';
    const movil = !!window.ES_MOVIL;
    div.style.cssText = `
        position: fixed; bottom: ${movil ? '10px' : '70px'}; left: 50%; transform: translateX(-50%);
        max-width: 620px; width: calc(100% - ${movil ? '24px' : '40px'}); text-align: center; z-index: 150;
        pointer-events: none; color: #e8d9a8; font: italic ${movil ? '14px' : '19px'}/1.5 Georgia, serif;
        padding: ${movil ? '8px 14px' : '14px 26px'}; background: rgba(0,0,0,0.7);
        border: 1px solid rgba(201,162,39,0.6); border-radius: 10px;
        text-shadow: 0 0 10px rgba(230,198,92,0.5);
        opacity: 0; transition: opacity 1.2s ease;
    `;
    div.textContent = `“${textoForzado || _siguienteFrase()}”`;
    document.body.appendChild(div);
    _divPensamiento = div;

    setTimeout(() => { if (_divPensamiento === div) div.style.opacity = '1'; }, 30);
    // ~1.2 s de entrada + ~3.6 s visible + 1.2 s de salida
    _timerPensamiento = setTimeout(() => {
        if (_divPensamiento !== div) return;
        div.style.opacity = '0';
        _timerPensamiento = setTimeout(() => {
            if (_divPensamiento === div) { div.remove(); _divPensamiento = null; _timerPensamiento = null; }
        }, 1300);
    }, 4800);
};

// --- LÓGICA NORMAL DE PIEZAS ---
window.mostrarInfo = function(piezaData) {
    if (piezaData.id === 42) {
        // Defensa extra: la carta solo se abre con 6 pergaminos + 5 piezas examinadas
        if (window.puedeAbrirEspada && !window.puedeAbrirEspada()) {
            window.avisarEspadaBloqueada();
            return;
        }

        // Abrir la carta de la Espada de Bolívar suma el 7º secreto (se registra antes de decidir qué mostrar)
        if (!window.espadaDescubierta()) {
            sessionStorage.setItem('espadaDescubierta', '1');
            window.actualizarContadorPergaminos();
        }

        document.getElementById('tituloCarta').textContent = piezaData.nombre;
        document.getElementById('imgCarta').src = 'modelos/Sala6/carta_museo_del_oro.png';
        window.configurarEstadoCarta();
        modalCarta.style.display = 'flex';
        modalCarta.scrollTop = 0;
    } else {
        document.getElementById('infoTitulo').textContent = piezaData.nombre;
        document.getElementById('infoCult').textContent = `Cultura: ${piezaData.cultura}`;
        document.getElementById('infoMus').textContent = `Museo: ${piezaData.museo} (${piezaData.pais})`;
        document.getElementById('infoDesc').textContent = piezaData.descripcion;
        panelInfo.style.display = 'block';
    }
};