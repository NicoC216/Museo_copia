window.Jugador = class Jugador {
    constructor(camera, scene, colisiones, botones) {
        this.camera = camera;
        this.scene = scene;
        this.colisiones = colisiones;
        this.botones = botones;
        this.pos = new THREE.Vector3(0, window.OJO_Y, 35);
        this.yaw = 0;
        this.pitch = 0;

        this.teclas = {};
        this.raycaster = new THREE.Raycaster();
        this.mouse = new THREE.Vector2(0, 0);
        this.enJuego = false;

        // ---- Estado táctil (solo se usa en móvil/tablet) ----
        this.esMovil = !!window.ES_MOVIL;
        this.sensibilidadTactil = 0.0045;
        this.joyId = null;       // identificador del dedo que mueve el joystick
        this.joyX = 0;           // -1 (izquierda) .. 1 (derecha)
        this.joyY = 0;           // -1 (atrás) .. 1 (adelante)
        this.correrTactil = false;
        this.correrId = null;
        this.lookId = null;      // identificador del dedo que mira
        this.lookUltX = 0;
        this.lookUltY = 0;
        this.lookInicioX = 0;
        this.lookInicioY = 0;
        this.lookInicioT = 0;
        this.lookMovio = false;

        // ---- Retorno suave (salida al exterior): mientras existe, el jugador no controla nada ----
        this.retorno = null;

        this.configurarControles();
        if (this.esMovil) this.configurarControlesTactiles();
    }

    // =====================================================
    // INTERACCIÓN CON OBJETOS (común a PC y móvil)
    // =====================================================

    // Lanza rayos desde las coordenadas NDC indicadas. El primero tiene prioridad;
    // los demás (usados en móvil como tolerancia del dedo) se resuelven por cercanía.
    buscarObjeto(listaNDC) {
        let mejor = null;
        for (let i = 0; i < listaNDC.length; i++) {
            this.mouse.set(listaNDC[i][0], listaNDC[i][1]);
            this.raycaster.setFromCamera(this.mouse, this.camera);
            const intersects = this.raycaster.intersectObjects(this.botones);
            if (intersects.length > 0) {
                if (i === 0) return intersects[0].object;
                if (!mejor || intersects[0].distance < mejor.distance) mejor = intersects[0];
            }
        }
        return mejor ? mejor.object : null;
    }

    // PC: rayo desde el centro de la pantalla (crosshair)
    interactuarCentro() {
        const obj = this.buscarObjeto([[0, 0]]);
        if (obj) this.abrirObjeto(obj);
    }

    // Móvil: rayo desde el punto exacto del toque (con un pequeño margen alrededor del dedo)
    interactuarToque(clientX, clientY) {
        const w = window.innerWidth;
        const h = window.innerHeight;
        const aNDC = (cx, cy) => [(cx / w) * 2 - 1, -(cy / h) * 2 + 1];
        const lista = [aNDC(clientX, clientY)];
        const radio = 28; // px de tolerancia alrededor del dedo
        for (let k = 0; k < 8; k++) {
            const a = k * Math.PI / 4;
            lista.push(aNDC(clientX + Math.cos(a) * radio, clientY + Math.sin(a) * radio));
        }
        const obj = this.buscarObjeto(lista);
        if (obj) this.abrirObjeto(obj);
    }

    // Lógica única para pergaminos y piezas (se mantiene idéntica en PC y móvil)
    abrirObjeto(obj) {
        if (obj.userData.esPergamino) {
            // Candado: hay que examinar todas las piezas de la sala antes de abrir su pergamino
            if (window.puedeAbrirPergamino && !window.puedeAbrirPergamino(obj.userData.data)) {
                window.avisarPergaminoBloqueado(obj.userData.data);
                return;
            }
            this.enJuego = false;
            if (document.pointerLockElement) document.exitPointerLock();
            window.abrirPergamino(obj.userData.data);
        } else if (obj.userData.pieza) {
            const pieza = obj.userData.pieza;

            // Diario del Explorador: la Espada exige 6 pergaminos + 5 piezas examinadas.
            // Si no se cumple, no se abre la carta y el jugador sigue jugando.
            if (pieza.id === 42 && window.puedeAbrirEspada && !window.puedeAbrirEspada()) {
                window.avisarEspadaBloqueada();
                return;
            }

            // Registrar que esta pieza (cualquier tipo) ya fue examinada
            if (window.registrarPiezaVista) window.registrarPiezaVista(pieza.id);

            this.enJuego = false;
            if (document.pointerLockElement) document.exitPointerLock();

            // Primera vez que se examina una pieza de oro: suma al contador y lanza un pensamiento
            let esNueva = false;
            if (window.esPiezaDeOro && window.esPiezaDeOro(pieza)) {
                esNueva = window.registrarPiezaExaminada(pieza.id);
            }

            window.mostrarInfo(pieza);

            if (esNueva) window.mostrarPensamiento();
        }
    }

    // =====================================================
    // CONTROLES DE PC (teclado + ratón con PointerLock)
    // =====================================================
    configurarControles() {
        window.addEventListener('keydown', (e) => this.teclas[e.code] = true);
        window.addEventListener('keyup', (e) => this.teclas[e.code] = false);

        document.addEventListener('mousedown', (e) => {
            if (this.esMovil) return;
            if (this.enJuego && !this.retorno && e.button === 0 && document.pointerLockElement === document.body) {
                this.interactuarCentro();
            }
        });

        document.addEventListener('mousemove', (e) => {
            if (!this.enJuego || this.retorno || document.pointerLockElement !== document.body) return;
            this.yaw -= e.movementX * 0.002;
            this.pitch -= e.movementY * 0.002;
            this.pitch = Math.max(-Math.PI/2 + 0.1, Math.min(Math.PI/2 - 0.1, this.pitch));
        });
    }

    // =====================================================
    // CONTROLES TÁCTILES (joystick + deslizar para mirar + tocar)
    // =====================================================
    configurarControlesTactiles() {
        const canvas = document.getElementById('c');
        const joy = document.getElementById('joystick');
        const knob = document.getElementById('joystickKnob');
        const btnCorrer = document.getElementById('btnCorrer');
        const opt = { passive: false };

        // Evitar zoom por gestos, menú contextual y selección en iOS/Android
        document.addEventListener('gesturestart', (e) => e.preventDefault());
        document.addEventListener('contextmenu', (e) => e.preventDefault());

        // ---------- Joystick ----------
        const buscarToque = (lista, id) => {
            for (let i = 0; i < lista.length; i++) if (lista[i].identifier === id) return lista[i];
            return null;
        };

        const moverJoystick = (t) => {
            const r = joy.getBoundingClientRect();
            const cx = r.left + r.width / 2;
            const cy = r.top + r.height / 2;
            const maxR = r.width * 0.38;
            let dx = t.clientX - cx;
            let dy = t.clientY - cy;
            const d = Math.hypot(dx, dy);
            if (d > maxR) { dx = dx / d * maxR; dy = dy / d * maxR; }
            knob.style.transform = `translate(${dx}px, ${dy}px)`;
            this.joyX = dx / maxR;
            this.joyY = -dy / maxR; // arriba = adelante
        };

        this._soltarJoystick = () => {
            this.joyId = null;
            this.joyX = 0;
            this.joyY = 0;
            knob.style.transform = 'translate(0px, 0px)';
        };

        joy.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (!this.enJuego || this.joyId !== null) return;
            const t = e.changedTouches[0];
            this.joyId = t.identifier;
            moverJoystick(t);
        }, opt);

        joy.addEventListener('touchmove', (e) => {
            e.preventDefault();
            if (this.joyId === null) return;
            const t = buscarToque(e.changedTouches, this.joyId);
            if (t) moverJoystick(t);
        }, opt);

        const finJoystick = (e) => {
            e.preventDefault();
            if (this.joyId !== null && buscarToque(e.changedTouches, this.joyId)) this._soltarJoystick();
        };
        joy.addEventListener('touchend', finJoystick, opt);
        joy.addEventListener('touchcancel', finJoystick, opt);

        // ---------- Botón de correr (mantener pulsado) ----------
        btnCorrer.addEventListener('touchstart', (e) => {
            e.preventDefault();
            if (!this.enJuego) return;
            this.correrId = e.changedTouches[0].identifier;
            this.correrTactil = true;
            btnCorrer.classList.add('activo');
        }, opt);

        const finCorrer = (e) => {
            e.preventDefault();
            if (this.correrId !== null && buscarToque(e.changedTouches, this.correrId)) {
                this.correrId = null;
                this.correrTactil = false;
                btnCorrer.classList.remove('activo');
            }
        };
        btnCorrer.addEventListener('touchend', finCorrer, opt);
        btnCorrer.addEventListener('touchcancel', finCorrer, opt);

        // ---------- Mirar (deslizar) y tocar objetos: sobre el canvas ----------
        canvas.addEventListener('touchstart', (e) => {
            if (!this.enJuego) return;
            e.preventDefault();
            if (this.lookId !== null) return; // ya hay un dedo mirando
            const t = e.changedTouches[0];
            this.lookId = t.identifier;
            this.lookUltX = this.lookInicioX = t.clientX;
            this.lookUltY = this.lookInicioY = t.clientY;
            this.lookInicioT = performance.now();
            this.lookMovio = false;
        }, opt);

        canvas.addEventListener('touchmove', (e) => {
            if (this.lookId === null) return;
            e.preventDefault();
            const t = buscarToque(e.changedTouches, this.lookId);
            if (!t || !this.enJuego || this.retorno) return;

            if (!this.lookMovio &&
                Math.hypot(t.clientX - this.lookInicioX, t.clientY - this.lookInicioY) > 10) {
                this.lookMovio = true;
            }

            const dx = t.clientX - this.lookUltX;
            const dy = t.clientY - this.lookUltY;
            this.lookUltX = t.clientX;
            this.lookUltY = t.clientY;

            this.yaw -= dx * this.sensibilidadTactil;
            this.pitch -= dy * this.sensibilidadTactil;
            this.pitch = Math.max(-Math.PI/2 + 0.1, Math.min(Math.PI/2 - 0.1, this.pitch));
        }, opt);

        canvas.addEventListener('touchend', (e) => {
            if (this.lookId === null) return;
            const t = buscarToque(e.changedTouches, this.lookId);
            if (!t) return;
            e.preventDefault(); // evita el "clic fantasma" sobre los modales que se abren
            const fueToque = !this.lookMovio && (performance.now() - this.lookInicioT) < 400;
            this.lookId = null;
            if (fueToque && this.enJuego && !this.retorno) this.interactuarToque(t.clientX, t.clientY);
        }, opt);

        canvas.addEventListener('touchcancel', () => { this.lookId = null; }, opt);
    }

    // =====================================================
    // RETORNO SUAVE (lleva al jugador de vuelta por una ruta, girando la cámara)
    // =====================================================
    // ruta: [{x, z}, ...] puntos por los que pasa hasta el destino. yawFinal: hacia dónde queda mirando.
    // opciones: { alProgreso(t, e), alTerminar() }
    retornarSuave(ruta, yawFinal, duracion, opciones) {
        const puntos = [{ x: this.pos.x, z: this.pos.z }].concat(ruta);
        const tramos = [];
        let total = 0;
        for (let i = 1; i < puntos.length; i++) {
            const l = Math.hypot(puntos[i].x - puntos[i - 1].x, puntos[i].z - puntos[i - 1].z);
            tramos.push(l);
            total += l;
        }
        // Giro por el camino más corto
        const dYaw = Math.atan2(Math.sin(yawFinal - this.yaw), Math.cos(yawFinal - this.yaw));
        this.retorno = {
            puntos, tramos, total: total || 1, t: 0, dur: duracion || 2.5,
            yaw0: this.yaw, dYaw, pitch0: this.pitch, opc: opciones || {}
        };
        if (this.esMovil && this._soltarJoystick) this._soltarJoystick();
    }

    _avanzarRetorno(dt) {
        const r = this.retorno;
        r.t = Math.min(1, r.t + dt / r.dur);
        const e = r.t < 0.5 ? 2 * r.t * r.t : 1 - Math.pow(-2 * r.t + 2, 2) / 2; // easeInOutQuad

        let d = e * r.total;
        let i = 0;
        while (i < r.tramos.length - 1 && d > r.tramos[i]) { d -= r.tramos[i]; i++; }
        const a = r.puntos[i];
        const b = r.puntos[i + 1];
        const f = r.tramos[i] > 0 ? Math.min(1, d / r.tramos[i]) : 1;
        this.pos.x = a.x + (b.x - a.x) * f;
        this.pos.z = a.z + (b.z - a.z) * f;
        this.yaw = r.yaw0 + r.dYaw * e;
        this.pitch = r.pitch0 * (1 - e);

        if (r.opc.alProgreso) r.opc.alProgreso(r.t, e);
        if (r.t >= 1) {
            const fin = r.opc.alTerminar;
            this.retorno = null;
            if (fin) fin();
        }
    }

    cancelarRetorno() { this.retorno = null; }

    // =====================================================
    // COLISIONES Y ACTUALIZACIÓN
    // =====================================================
    choca(x, z, y) {
        const radio = 0.4;
        const piesY = y - window.OJO_Y;
        const cabezaY = y + 0.2;

        for (let c of this.colisiones) {
            if (cabezaY < c.minY || piesY > c.maxY) continue;
            if (x + radio > c.minX && x - radio < c.maxX &&
                z + radio > c.minZ && z - radio < c.maxZ) {
                return true;
            }
        }
        return false;
    }

    actualizar(dt) {
        // Si se abre un modal o la pausa, soltar los controles táctiles
        if (!this.enJuego && this.esMovil) {
            if (this.joyId !== null && this._soltarJoystick) this._soltarJoystick();
            if (this.correrTactil) {
                this.correrTactil = false;
                this.correrId = null;
                const b = document.getElementById('btnCorrer');
                if (b) b.classList.remove('activo');
            }
            this.lookId = null;
        }

        if (this.retorno) this._avanzarRetorno(dt);

        if (this.enJuego && !this.retorno) {
            let moverX = 0;
            let moverZ = 0;
            let analogico = false;

            if (this.teclas['KeyW'] || this.teclas['ArrowUp']) moverZ += 1;
            if (this.teclas['KeyS'] || this.teclas['ArrowDown']) moverZ -= 1;
            if (this.teclas['KeyA'] || this.teclas['ArrowLeft']) moverX -= 1;
            if (this.teclas['KeyD'] || this.teclas['ArrowRight']) moverX += 1;

            // Joystick virtual (movimiento analógico: más lejos = más rápido)
            if (this.esMovil && this.joyId !== null) {
                const mag = Math.hypot(this.joyX, this.joyY);
                if (mag > 0.12) {
                    const escala = Math.min(mag, 1) / mag;
                    moverX = this.joyX * escala;
                    moverZ = this.joyY * escala;
                    analogico = true;
                }
            }

            if (moverX !== 0 || moverZ !== 0) {
                if (!analogico) {
                    const longitud = Math.hypot(moverX, moverZ);
                    moverX /= longitud;
                    moverZ /= longitud;
                }

                // Correr: Shift (PC), botón CORRER o empujar el joystick hasta el borde (móvil)
                const corriendo = this.teclas['ShiftLeft'] || this.teclas['ShiftRight'] ||
                    this.correrTactil || (analogico && Math.hypot(moverX, moverZ) > 0.92);
                const velocidad = (corriendo ? 12 : 7) * dt;

                const forwardX = -Math.sin(this.yaw);
                const forwardZ = -Math.cos(this.yaw);
                const rightX = Math.cos(this.yaw);
                const rightZ = -Math.sin(this.yaw);

                const deltaX = (rightX * moverX) + (forwardX * moverZ);
                const deltaZ = (rightZ * moverX) + (forwardZ * moverZ);

                const nuevoX = this.pos.x + deltaX * velocidad;
                if (!this.choca(nuevoX, this.pos.z, this.pos.y)) {
                    this.pos.x = nuevoX;
                }

                const nuevoZ = this.pos.z + deltaZ * velocidad;
                if (!this.choca(this.pos.x, nuevoZ, this.pos.y)) {
                    this.pos.z = nuevoZ;
                }
            }
        }

        this.camera.position.copy(this.pos);
        this.camera.rotation.y = this.yaw;
        this.camera.rotation.x = this.pitch;
    }
};