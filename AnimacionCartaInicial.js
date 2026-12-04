// =====================================================================
// ANIMACIONCARTAINICIAL.JS  ·  Pantalla de la carta inicial + animación de guardarla en el sobre
// ---------------------------------------------------------------------
// Módulo independiente. Se carga ANTES de main.js:
//     <script src="AnimacionCartaInicial.js"></script>
//
// Necesita en el HTML (ver index.html):
//     #cartaInicial          capa a pantalla completa
//     #cartaInicialCarta     botón que envuelve la imagen de la carta
//     #cartaInicialImg       <img src="imagenes/Imagen_inicial.png">
//     #cartaInicialInstruccion  texto "Haz clic en la carta..."
//     #cartaInicialSobre     sobre dibujado con CSS (esquina inferior derecha)
//
// Fases:
//   1. MOSTRAR   fade-in de la capa y de la carta con un zoom desde el centro (CSS).
//   2. ESPERAR   la carta late suavemente hasta que el jugador la pulsa.
//   3. GUARDAR   (requestAnimationFrame) la carta se levanta un poco, vuela en arco hacia el
//                sobre mientras se reduce a escala ~0, el sobre cierra su solapa y brilla.
//   4. SALIR     la capa se desvanece y se llama a alTerminar() (aquí main.js entra al lobby).
//
// Uso:
//     const anim = new window.AnimacionCartaInicial();
//     anim.mostrar(() => { /* entrar al museo */ }, { alGuardar: () => { /* gesto del usuario */ } });
// =====================================================================
window.AnimacionCartaInicial = class AnimacionCartaInicial {
    constructor(opciones) {
        // Duraciones en milisegundos (levante + vuelo + cierre ≈ 1.9 s, más 0.3 s de salida)
        this.cfg = Object.assign({
            duracionEntrada: 1100,
            duracionLevante: 200,
            duracionVuelo: 1300,
            duracionCierre: 400,
            duracionSalida: 300
        }, opciones || {});

        this.pantalla = document.getElementById('cartaInicial');
        this.carta = document.getElementById('cartaInicialCarta');
        this.imagen = document.getElementById('cartaInicialImg');
        this.sobre = document.getElementById('cartaInicialSobre');
        this.instruccion = document.getElementById('cartaInicialInstruccion');

        // Rutas probadas en orden si la imagen no carga (por diferencias de mayúsculas/minúsculas o carpetas)
        this.rutasImagen = [
            'imagenes/Imagen_Incial/imagen_Inicial.png', // la carpeta se llama "Imagen_Incial" (sin la 'i' de Inicial)
            'imagenes/Imagen_Inicial/imagen_Inicial.png',
            'imagenes/Imagen_Inicial/Imagen_Inicial.png',
            'imagenes/Imagen_Inicial/imagen_inicial.png',
            'imagenes/Imagen_inicial.png',
            'imagenes/imagen_Inicial.png'
        ];
        this._rutaIdx = 0;

        this.estado = 'oculta'; // oculta | entrando | esperando | guardando | saliendo
        this.alTerminar = null;
        this.alGuardar = null;
        this._raf = null;
        this._timers = [];

        if (this.carta) this.carta.addEventListener('click', () => this.guardar());
        if (this.imagen) this.imagen.addEventListener('error', () => this._alFallarImagen());
    }

    visible() {
        return this.estado !== 'oculta';
    }

    // -------------------------------------------------------------
    // FASE 1: mostrar la carta
    // -------------------------------------------------------------
    mostrar(alTerminar, opciones) {
        if (!this.pantalla || !this.carta || !this.sobre) { // sin HTML: no bloquear el flujo
            if (alTerminar) alTerminar();
            return;
        }
        this._limpiarTemporizadores();
        this.alTerminar = alTerminar || null;
        this.alGuardar = (opciones && opciones.alGuardar) || null;

        // Estado inicial limpio (por si se vuelve a mostrar tras salir al menú)
        this.pantalla.className = '';
        this.sobre.className = 'sobre';
        this.carta.className = 'carta-inicial-carta';
        this.carta.removeAttribute('style');
        this.pantalla.style.setProperty('--dur-entrada', this.cfg.duracionEntrada + 'ms');
        this.pantalla.style.setProperty('--dur-salida', this.cfg.duracionSalida + 'ms');

        if (this.instruccion) {
            const verbo = window.ES_MOVIL ? 'Toca' : 'Haz clic en';
            this.instruccion.textContent = `${verbo} la carta para leerla y guardarla.`;
        }
        if (this.imagen && this.imagen.complete && this.imagen.naturalWidth === 0) this._alFallarImagen();

        this.pantalla.style.display = 'flex';
        this.pantalla.scrollTop = 0;
        this.estado = 'entrando';

        // Forzar un reflow para que las transiciones CSS partan del estado inicial
        void this.pantalla.offsetWidth;
        this.pantalla.classList.add('visible');

        this._timers.push(setTimeout(() => {
            if (this.estado !== 'entrando') return;
            this.estado = 'esperando';
            this.carta.classList.add('lista');
            try { this.carta.focus({ preventScroll: true }); } catch (e) {}
        }, this.cfg.duracionEntrada));
    }

    // -------------------------------------------------------------
    // FASE 2: guardar la carta en el sobre
    // -------------------------------------------------------------
    guardar() {
        if (this.estado !== 'esperando') return; // un solo clic, y solo cuando la carta ya está lista
        this.estado = 'guardando';

        // Hook para acciones que el navegador exige dentro de un gesto del usuario
        // (desbloquear audio en móvil, PointerLock en PC...)
        if (this.alGuardar) { try { this.alGuardar(); } catch (e) { console.warn(e); } }

        this.pantalla.classList.add('guardando'); // oculta los textos
        this.carta.classList.remove('lista');
        this.carta.style.transition = 'none';
        this.carta.style.animation = 'none';

        // Posición actual de la carta y del sobre (en píxeles de pantalla)
        const rc = this.carta.getBoundingClientRect();
        const rs = this.sobre.getBoundingClientRect();
        const cx = rc.left + rc.width / 2;
        const cy = rc.top + rc.height / 2;
        const sx = rs.left + rs.width / 2;
        const sy = rs.top + rs.height * 0.4; // la "ranura" del sobre
        const dx = sx - cx;
        const dy = sy - cy;
        const arco = Math.min(90, Math.max(30, Math.abs(dy) * 0.25)); // cuánto sube en la trayectoria curva

        const { duracionLevante: L, duracionVuelo: V, duracionCierre: C } = this.cfg;
        const total = L + V + C;
        const t0 = performance.now();
        let sobreCerrado = false;

        const easeOut = (k) => 1 - Math.pow(1 - k, 2);
        const easeInOut = (k) => k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2;

        const paso = (ahora) => {
            const t = ahora - t0;

            if (t < L) {
                // Levante: la carta sube un poco y crece apenas
                const k = easeOut(t / L);
                this.carta.style.transform = `translate(0px, ${-8 * k}px) scale(${1 + 0.04 * k})`;
            } else if (t < L + V) {
                // Vuelo en arco hacia el sobre, reduciéndose hasta casi 0
                const k = (t - L) / V;
                const e = easeInOut(k);
                const x = dx * e;
                const y = dy * e - arco * Math.sin(Math.PI * e) - 8 * (1 - e);
                const giro = -12 * Math.sin(Math.PI * e) + 6 * e;
                const escala = 1.04 * (1 - e) + 0.02;
                this.carta.style.transform = `translate(${x}px, ${y}px) rotate(${giro}deg) scale(${escala})`;
                this.carta.style.opacity = k > 0.85 ? String(Math.max(0, 1 - (k - 0.85) / 0.15)) : '1';
            } else {
                // Llegada: la carta desaparece dentro del sobre, que cierra la solapa y brilla
                if (!sobreCerrado) {
                    sobreCerrado = true;
                    this.carta.style.visibility = 'hidden';
                    this.sobre.classList.add('cerrado', 'recibida');
                }
            }

            if (t < total) {
                this._raf = requestAnimationFrame(paso);
            } else {
                this._raf = null;
                this._salir();
            }
        };
        this._raf = requestAnimationFrame(paso);
    }

    // -------------------------------------------------------------
    // FASE 3: desvanecer la capa y continuar el flujo
    // -------------------------------------------------------------
    _salir() {
        this.estado = 'saliendo';
        this.pantalla.classList.add('saliendo');
        this._timers.push(setTimeout(() => {
            this.pantalla.style.display = 'none';
            this.pantalla.className = '';
            this.estado = 'oculta';
            const cb = this.alTerminar;
            this.alTerminar = null;
            if (cb) cb();
        }, this.cfg.duracionSalida));
    }

    // Cancela todo y oculta la capa (por si hiciera falta salir a mitad de la secuencia)
    ocultar() {
        if (this._raf) { cancelAnimationFrame(this._raf); this._raf = null; }
        this._limpiarTemporizadores();
        if (this.pantalla) { this.pantalla.style.display = 'none'; this.pantalla.className = ''; }
        this.estado = 'oculta';
        this.alTerminar = null;
    }

    _limpiarTemporizadores() {
        this._timers.forEach(clearTimeout);
        this._timers = [];
    }

    // La imagen no cargó: se prueba la siguiente ruta; si ya no quedan, se usa el pergamino de respaldo
    _alFallarImagen() {
        if (!this.imagen) return;
        console.warn('[Carta inicial] No se pudo cargar la imagen: ' + this.imagen.getAttribute('src'));
        this._rutaIdx++;
        if (this._rutaIdx < this.rutasImagen.length) {
            this.imagen.src = this.rutasImagen[this._rutaIdx];
        } else {
            console.error('[Carta inicial] Ninguna ruta de imagen funcionó: ' + this.rutasImagen.join(', '));
            this._usarRespaldo();
        }
    }

    // Si la imagen no carga (ruta incorrecta), se muestra un pergamino dibujado para no bloquear el flujo
    _usarRespaldo() {
        if (!this.carta || this.carta.querySelector('.carta-inicial-respaldo')) return;
        if (this.imagen) this.imagen.style.display = 'none';
        const r = document.createElement('div');
        r.className = 'carta-inicial-respaldo';
        r.textContent = 'Carta del último explorador';
        this.carta.appendChild(r);
    }
};