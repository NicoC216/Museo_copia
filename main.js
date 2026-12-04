// ==========================================
// INICIALIZACIÓN DEL CANVAS Y VERIFICACIÓN
// ==========================================
const canvas = document.getElementById('c');
if (typeof THREE === 'undefined') {
    document.body.innerHTML = '<p style="color:white;text-align:center;padding:2rem;font-family:Georgia,serif;">Error: no se pudo cargar three.js. Revisa tu conexión a internet.</p>';
    throw new Error('THREE no cargado');
}

// Modo táctil (se detecta en index.html)
const MOVIL = !!window.ES_MOVIL;

// En móvil se desactiva el antialiasing para ahorrar GPU
const renderer = new THREE.WebGLRenderer({ canvas: canvas, antialias: !MOVIL, powerPreference: 'high-performance' });

// ==========================================
// DETECCIÓN DE GPU Y CALIDAD ADAPTATIVA
// ==========================================
let nombreGPU = 'desconocida';
(function () {
    const gl = renderer.getContext();
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (ext) nombreGPU = gl.getParameter(ext.UNMASKED_RENDERER_WEBGL);
    console.log('GPU en uso:', nombreGPU);
})();

const SIN_GPU = /basic render|swiftshader|llvmpipe|software/i.test(nombreGPU);

if (SIN_GPU) {
    const aviso = document.createElement('div');
    aviso.style.cssText = 'position:fixed;bottom:10px;left:50%;transform:translateX(-50%);z-index:200;' +
        'background:rgba(0,0,0,0.85);color:#e8d9a8;border:1px solid #c9a227;border-radius:6px;' +
        'padding:10px 16px;font:13px Georgia,serif;max-width:560px;text-align:center;';
    aviso.innerHTML = 'Tu navegador no está usando la tarjeta gráfica, por eso puede ir lento. ' +
        'Activa la aceleración por hardware en la configuración del navegador.' +
        ' <button style="margin-left:8px;padding:2px 8px;cursor:pointer" onclick="this.parentNode.remove()">OK</button>';
    document.body.appendChild(aviso);
}

// Sombras desactivadas en móvil y sin GPU
const SOMBRAS = !SIN_GPU && !MOVIL;
// Calidad adaptativa: en móvil se parte de una resolución más baja y umbrales de FPS más realistas
const ESCALA_MAX = SIN_GPU ? 0.75 : Math.min(window.devicePixelRatio || 1, MOVIL ? 2 : 1.5);
const ESCALA_MIN = MOVIL ? 0.85 : 0.4;
const FPS_BAJO = MOVIL ? 35 : 40;
const FPS_ALTO = MOVIL ? 55 : 58;
let escala = MOVIL ? Math.min(ESCALA_MAX, 1.75) : ESCALA_MAX;
let acumTiempo = 0, acumFrames = 0, intervalosOmitidos = 2;

function aplicarEscala() {
    renderer.setPixelRatio(escala);
    renderer.setSize(window.innerWidth, window.innerHeight);
}

function monitorear(delta) {
    if (delta > 0.5) { acumTiempo = 0; acumFrames = 0; return; }
    acumTiempo += delta; acumFrames++;
    if (acumTiempo < 2) return;
    const fps = acumFrames / acumTiempo;
    acumTiempo = 0; acumFrames = 0;
    if (intervalosOmitidos > 0) { intervalosOmitidos--; return; }
    if (fps < FPS_BAJO && escala > ESCALA_MIN) {
        escala = Math.max(ESCALA_MIN, escala * 0.85);
        aplicarEscala();
    } else if (fps > FPS_ALTO && escala < ESCALA_MAX) {
        escala = Math.min(ESCALA_MAX, escala * 1.05);
        aplicarEscala();
    }
}

renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(escala);
renderer.shadowMap.enabled = SOMBRAS;
renderer.shadowMap.type = THREE.PCFShadowMap;
renderer.shadowMap.autoUpdate = false;

// ==========================================
// ESCENA Y CÁMARA
// ==========================================
const scene = new THREE.Scene();
scene.background = new THREE.Color(0x0a0a0a);
scene.fog = new THREE.Fog(0x0a0a0a, 40, 100);

const camera = new THREE.PerspectiveCamera(70, window.innerWidth / window.innerHeight, 0.1, 200);
camera.rotation.order = 'YXZ';

// FOV: más amplio en móvil (75 en horizontal, 85 en vertical) y 70 en PC
function ajustarFOV() {
    const aspecto = window.innerWidth / window.innerHeight;
    camera.fov = MOVIL ? (aspecto < 1 ? 85 : 75) : 70;
    camera.aspect = aspecto;
    camera.updateProjectionMatrix();
}
ajustarFOV();

// ==========================================
// ILUMINACIÓN GLOBAL
// ==========================================
scene.add(new THREE.AmbientLight(0xffffff, 0.8)); 
scene.add(new THREE.HemisphereLight(0xffeedd, 0x111111, 0.7));
const dirLight = new THREE.DirectionalLight(0xfff5e6, 1.0);
dirLight.position.set(20, 40, 20);
dirLight.castShadow = SOMBRAS;
if (dirLight.shadow) {
    dirLight.shadow.mapSize.width = 512;
    dirLight.shadow.mapSize.height = 512;
    dirLight.shadow.camera.left = -50;
    dirLight.shadow.camera.right = 50;
    dirLight.shadow.camera.top = 50;
    dirLight.shadow.camera.bottom = -50;
}
scene.add(dirLight);

const colisiones = window.crearMuseo(scene);

// ==========================================
// DATOS DE LAS PIEZAS
// ==========================================
const PIEZAS_DATA = [
    // --- SALA 1: EL TESORO QUIMBAYA ---
    {
        id: 1, nombre: "Poporo Quimbaya", cultura: "Quimbaya, siglos I–VI d. C.", museo: "The Metropolitan Museum of Art (MET)", pais: "Estados Unidos",
        descripcion: "El poporo guardaba cal en polvo que se mezclaba con hojas de coca en un uso ritual andino. Esta botella con hombros lleva una figura femenina a cada lado y, según el Met, aún conserva cal en su interior. N.º 1991.419.22.",
        modelo: "poporo_dorado", pos: new THREE.Vector3(-38, 0, 16), centroSala: new THREE.Vector3(-32, 0, 26)
    },
    {
        id: 2, nombre: "Alfiler Quimbaya", cultura: "Quimbaya, siglos IV-V d. C.", museo: "Museo de América, Madrid", pais: "España",
        descripcion: "Alfiler de tumbaga hecho con fundición a la cera perdida, pulido y soldadura. N.º 17448.",
        modelo: "pin_quimbaya_color", pos: new THREE.Vector3(-38, 0, 22), centroSala: new THREE.Vector3(-32, 0, 26)
    },
    {
        id: 14, nombre: "Pin Quimbaya Gallo", cultura: "Quimbaya siglos IV–V d. C.", museo: "Museo de América (Madrid, España)", pais: "España",
        descripcion: "Alfiler gallo Quimbaya. Alfiler de tumbaga hecho con fundición a la cera perdida, pulido y soldadura.",
        modelo: "pin_quimbaya_culture_gallo", pos: new THREE.Vector3(-38, 0, 30), centroSala: new THREE.Vector3(-32, 0, 26)
    },
    {
        id: 8, nombre: "Ear Ornament Quimbaya", cultura: "Quimbaya siglos IV–V d. C", museo: "Museo de América (Madrid, España)", pais: "España",
        descripcion: "Ornamento de oreja Quimbaya. Adorno para la oreja en tumbaga, modelado a la cera perdida, pulido y trabajado con filigrana simulada. Procedente del sitio arqueológico de La Soledad (Filandia).",
        modelo: "ear_ornament_quimbaya_culture", pos: new THREE.Vector3(-38, 0, 36), centroSala: new THREE.Vector3(-32, 0, 26)
    },
    {
        id: 9, nombre: "Gold Incense Burner", cultura: "Quimbaya siglos IV–V d. C.", museo: "Museo de América (Madrid, España)", pais: "España",
        descripcion: "Incensario de oro Quimbaya. Incensario de oro con rostro, hecho con cera perdida, pulido y soldadura..",
        modelo: "gold_incense_burner_quimbaya_culture", pos: new THREE.Vector3(-35, 0, 16), centroSala: new THREE.Vector3(-32, 0, 26)
    },
    {
        id: 10, nombre: "Helmet Quimbaya", cultura: "Quimbaya siglos IV–V d. C.", museo: "Museo de América (Madrid, España)", pais: "España",
        descripcion: "Casco Quimbaya. Casco de oro hecho con cera perdida, pulido, laminado y repujado.",
        modelo: "helmet_quimbaya_culture", pos: new THREE.Vector3(-32, 0, 16), centroSala: new THREE.Vector3(-32, 0, 26)
    },
    {
        id: 11, nombre: "Necklace Piece Quimbaya", cultura: "Quimbaya siglos IV–V d. C", museo: "Museo de América (Madrid, España", pais: "España",
        descripcion: "Pieza de collar Quimbaya. Pieza de collar en tumbaga, procedente del sitio arqueológico de La Soledad (Filandia).",
        modelo: "necklace_piece_quimbaya_culture", pos: new THREE.Vector3(-29, 0, 16), centroSala: new THREE.Vector3(-32, 0, 26)
    },
    {
        id: 7, nombre: "Collar separador Quimbaya", cultura: "Quimbaya siglos IV–V d. C.", museo: "Museo de América, Madrid", pais: "España",
        descripcion: "Collar separador formado por 11 cuentas tubulares unidas en una barra. Ficha por completar: fecha, técnica y n.º de objeto.",
        modelo: "collar_separador_quimbaya", pos: new THREE.Vector3(-35, 0, 36), centroSala: new THREE.Vector3(-32, 0, 26)
    },
    {
        id: 13, nombre: "Pendant Quimbaya Tres", cultura: "Quimbaya siglos IV–V d. C.", museo: "Museo de América (Madrid, España)", pais: "España",
        descripcion: "Colgante Quimbaya 3. Colgante de tumbaga hecho con cera perdida y pulido.",
        modelo: "pendant_quimbaya_culture_tres", pos: new THREE.Vector3(-32, 0, 36), centroSala: new THREE.Vector3(-32, 0, 26)
    },
    {
        id: 12, nombre: "Pendant Quimbaya", cultura: "Quimbaya siglos IV–V d. C.", museo: "Museo de América (Madrid, España)", pais: "España",
        descripcion: "Colgante Quimbaya. Colgante de tumbaga procedente del sitio arqueológico de La Soledad (Filandia).",
        modelo: "pendant_quimbaya_culture", pos: new THREE.Vector3(-29, 0, 36), centroSala: new THREE.Vector3(-32, 0, 26)
    },

    // --- SALA 2: TUNJOS ---
    {
        id: 15, nombre: "Tunjo Femenino", cultura: "Muisca siglos X–XVI ·", museo: "Museo Británico (Londres, Reino Unido)", pais: "Reino Unido",
        descripcion: "Figura femenina en oro. Representa a una mujer con un collar de cuatro colgantes circulares y un cinturón trenzado; de su hombro izquierdo cuelga una pelota atada a una cuerda. Le falta la cabeza.",
        modelo: "01_tunjo_femenino", pos: new THREE.Vector3(-38, 0, -9), centroSala: new THREE.Vector3(-32, 0, 0)
    },
    { 
        id: 16, nombre: "Colgante con Pájaro", cultura: "Muisca siglos X–XVI ·", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Colgante con figura de ave. colgante con un pájaro y discos colgantes.",
        modelo: "colgante_con_pajaro", pos: new THREE.Vector3(-38, 0, -3), centroSala: new THREE.Vector3(-32, 0, 0)
    },
    {
        id: 17, nombre: "Colgante Pájaro", cultura: "Muisca siglos X–XVI ·", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Colgante de ave. Muchas piezas muiscas son ofrendas votivas hechas con cera perdida en tumbaga y a menudo se dejaban sin pulir, como este colgante.",
        modelo: "colgante_pajaro", pos: new THREE.Vector3(-38, 0, 3), centroSala: new THREE.Vector3(-32, 0, 0)
    },
    {
        id: 18, nombre: "Figura Femenina Tunjo", cultura: "Muisca siglos X–XVI ·", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "FIgura Femenina Tunjo. pequeño tunjo femenino en oro, de unos cuatro centímetros de altura.",
        modelo: "figura_femenina_tunjo", pos: new THREE.Vector3(-34, 0, -10), centroSala: new THREE.Vector3(-32, 0, 0)
    },
    {
        id: 19, nombre: "Figura Masculina sobre un taburete (Tunjo)", cultura: "Muisca siglos X–XVI ·", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Tunjo masculino sentado en taburete. Pequeño tunjo que muestra a una figura masculina sentada sobre un taburete de cuatro patas..",
        modelo: "figura_masculina_taburete", pos: new THREE.Vector3(-38, 0, 9), centroSala: new THREE.Vector3(-32, 0, 0)
    },
    {
        id: 20, nombre: "Figura Masculina Tunjo", cultura: "Muisca siglos X–XVI ·", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Tunjo masculino. Tunjo masculino en oro, de la región del lago Guatavita, un lugar sagrado para los muisca.",
        modelo: "figura_masculina_tunjo", pos: new THREE.Vector3(-32, 0, -10), centroSala: new THREE.Vector3(-32, 0, 0)
    },
    {
        id: 21, nombre: "Figura Masculina Tunjo (1991)", cultura: "Muisca siglos X–XVI ·", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Tunjo masculino variante 1991. Tunjo masculino muy esbelto, de apenas 6,4 cm de alto.",
        modelo: "figura_masculina_tunjo_1991", pos: new THREE.Vector3(-30, 0, -10), centroSala: new THREE.Vector3(-32, 0, 0)
    },
    {
        id: 22, nombre: "Figura Masculina Tunjo (2000)", cultura: "Muisca siglos X–XVI ·", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Tunjo masculino variante 2000. Tunjo masculino de casi quince centímetros, con tocado rectangular.",
        modelo: "figura_masculina_tunjo_2000", pos: new THREE.Vector3(-34, 0, 10), centroSala: new THREE.Vector3(-32, 0, 0)
    },
    {
        id: 23, nombre: "Sección de Diadema", cultura: "Muisca siglos X–XVI ·", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Fragmento de diadema en oro. Fragmento de diadema con calados en forma de red y discos colgantes.",
        modelo: "seccion_de_diadema", pos: new THREE.Vector3(-32, 0, 10), centroSala: new THREE.Vector3(-32, 0, 0)
    },
    {
        id: 24, nombre: "Serpiente Tunjo", cultura: "Muisca siglos X–XVI ·", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Figura de serpiente en oro. Tunjo en forma de serpiente, una figura delgada y trenzada de unos once centímetros.",
        modelo: "serpiente_tunjo", pos: new THREE.Vector3(-30, 0, 10), centroSala: new THREE.Vector3(-32, 0, 0)
    },

    // --- SALA 3: TAIRONA ---
    {
        id: 25, nombre: "Pectoral de Ave", cultura: "Tairona, siglos X–XVI, Colombia. Aleación de oro.", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Las alas y la cola extendidas son comunes en Costa Rica y Panamá, pero aquí la pieza es más ornamentada, con trenzas, espirales y bolitas de oro típicas de la orfebrería tairona. Las garras sostienen una serpiente estilizada de dos cabezas. N.º 1974.271.12.",
        modelo: "ave_tairone", pos: new THREE.Vector3(-22, 0, -26), centroSala: new THREE.Vector3(-16, 0, -32)
    },
    {
        id: 26, nombre: "Campana de Oro", cultura: "Tairona, siglos X–XVI", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Campana de oro. Pequeña campana que el Met clasifica como instrumento musical; mide poco más de un centímetro.",
        modelo: "campana_de_oro", pos: new THREE.Vector3(-22, 0, -29), centroSala: new THREE.Vector3(-16, 0, -32)
    },
    {
        id: 27, nombre: "Colgante con Figura 31", cultura: "Tairona, siglos X–XVI", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Colgante con figura. Colgante tairona con figura, fundido en una aleación de oro y de unos ocho centímetros de alto. Pendiente: el archivo fuente no trae descripción de esta pieza; se deja solo lo que dice la ficha.",
        modelo: "colgante_con_figura_31", pos: new THREE.Vector3(-22, 0, -32), centroSala: new THREE.Vector3(-16, 0, -32)
    },
    {
        id: 28, nombre: "Colgante con Figura", cultura: "Tairona, 900–1600 d. C.", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Colgante con figura. Figura masculina de hombros anchos, de pie con las manos en las caderas. Tiene hocico dentado de cocodrilo y hoja nasal de murciélago, y un tocado monumental con dos aves de pico grande y adornos laterales en espiral y trenzados. Podría representar a un ser sobrenatural, un gobernante o un especialista ritual en transformación simbólica y espiritual.",
        modelo: "colgante_con_figura", pos: new THREE.Vector3(-22, 0, -35), centroSala: new THREE.Vector3(-16, 0, -32)
    },
    {
        id: 29, nombre: "Colgante de Campana", cultura: "Tairona, siglos X–XVI", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Colgante de campana.  Colgante en forma de campana con rostro y orejeras de espirales.",
        modelo: "colgante_de_campana", pos: new THREE.Vector3(-21, 0, -38), centroSala: new THREE.Vector3(-16, 0, -32)
    },
    {
        id: 30, nombre: "Colgante en Forma de Figura", cultura: "Tairona, siglos X–XVI", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Colgante en forma de figura. Representa a una figura masculina de anchas espaldas, tal vez un noble o jefe, con un enorme penacho de trenzas y espirales y dos pájaros de pico largo sobre el tocado. Nariguera, orejeras y bezote son miniaturas de gran precisión, comparables a las piezas de tamaño natural halladas en tumbas taironas.",
        modelo: "colgante_en_forma_de_figura", pos: new THREE.Vector3(-16, 0, -38), centroSala: new THREE.Vector3(-16, 0, -32)
    },
    {
        id: 31, nombre: "Collar", cultura: "Tairona, siglos X–XVI", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Collar de oro. Collar de oro formado por elementos alargados que se cierran en círculo, de unos 23 cm de diámetro.",
        modelo: "collar", pos: new THREE.Vector3(-11, 0, -38), centroSala: new THREE.Vector3(-16, 0, -32)
    },
    {
        id: 32, nombre: "Labret 2005", cultura: "Tairona, siglos X–XVI", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Labret de oro. Otro labret tairona, de forma de sombrero con ala.",
        modelo: "labret_2005", pos: new THREE.Vector3(-10, 0, -35), centroSala: new THREE.Vector3(-16, 0, -32)
    },
    {
        id: 33, nombre: "Remate de Hueso", cultura: "Tairona, siglos 1000–1600", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Remate de hueso. Remate tallado en hueso; no todo lo que salió de Colombia es oro. Decisión pendiente: dejarlo o sacarlo, porque la sala trata de orfebrería.",
        modelo: "remate_de_hueso", pos: new THREE.Vector3(-10, 0, -32), centroSala: new THREE.Vector3(-16, 0, -32)
    },
    {
        id: 34, nombre: "Labret 1974", cultura: "Tairona, siglos X–XVI", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Labret de oro. Labret, adorno que se llevaba en el labio inferior.",
        modelo: "s3-05_labret_1974", pos: new THREE.Vector3(-10, 0, -29), centroSala: new THREE.Vector3(-16, 0, -32)
    },
    {
        id: 35, nombre: "Tapa de Labret", cultura: "Tairona, siglos X–XVI", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Tapa de labret. Tapa de labret decorada con espirales de hilo de oro.",
        modelo: "tapa_de_labret", pos: new THREE.Vector3(-10, 0, -26), centroSala: new THREE.Vector3(-16, 0, -32)
    },

    // --- SALA 4: EL RESTO DE COLOMBIA ---
    {
        id: 45, nombre: "Adorno de brazo", cultura: "Calima (Yotoco), 100 a. C.–800 d. C.", museo: "The Metropolitan Museum of Art (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Adorno de brazo. Desde el último siglo antes de la Era Común hasta el siglo IX, los orfebres del suroeste de Colombia crearon insignias corporales completas para que los líderes las lucieran en vida y tras su muerte: adornos para las orejas, diademas, pectorales y objetos en forma de pinzas que se llevaban colgados de un cordón atado al brazo. Este ejemplar presenta un rostro en relieve, bridas bilaterales y una hoja en forma de media luna en la base.",
        modelo: "adorno_de_brazo", pos: new THREE.Vector3(11, 0, -38), centroSala: new THREE.Vector3(16, 0, -32)
    },
    {
        id: 6, nombre: "Ornamento nasal", cultura: "Colombia (origen atribuido con reservas), siglos X–XVI. Oro martillado.", museo: "The Met (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Ornamento nasal. Ornamento nasal de lámina de oro martillada, con una pieza central en forma de media luna y dos volutas laterales. El museo lo atribuye con reservas a Colombia y su cultura de origen no está confirmada.",
        modelo: "nariguera_dorada", pos: new THREE.Vector3(16, 0, -38), centroSala: new THREE.Vector3(16, 0, -32)
    },
    {
        id: 46, nombre: "Adorno nasal ", cultura: "Zenú, 1–1000 d. C.", museo: "The Metropolitan Museum of Art (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Adorno nasal. Los adornos nasales se hicieron en multitud de formas y estilos a lo largo de milenios, y las figuras humanas en cerámica y metal muestran cómo se usaban. Los adornos largos y pesados con extremos anchos, como este, se colocan en el tabique nasal. Los de la región zenú, en el noroeste de Colombia, suelen hacerse con delicada filigrana fundida de elementos trenzados y en espiral.",
        modelo: "adorno_nasal", pos: new THREE.Vector3(21, 0, -38), centroSala: new THREE.Vector3(16, 0, -32)
    },
    {
        id: 51, nombre: "Remate con forma de pájaro", cultura: "Zenú o sinú, siglos V–X ·", museo: "The Metropolitan Museum of Art (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Remate con forma de pájaro. Remate de oro con forma de pájaro. El Met lo atribuye a la cultura zenú o sinú sin decidir entre ambas. Pendiente: el archivo fuente no trae descripción de esta pieza; se deja solo lo que dice la ficha.",
        modelo: "remate_con_forma_de_pajaro", pos: new THREE.Vector3(16, 0, -34), centroSala: new THREE.Vector3(16, 0, -32)
    },
    {
        id: 47, nombre: "Adorno para la oreja", cultura: "Zenú, 1–1000 d. C.", museo: "The Metropolitan Museum of Art (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Adorno para la oreja. Adorno para la oreja hecho a la cera perdida. La pieza completa se modeló en cera en una sola etapa y parece filigrana, pero esos elementos en forma de alambre se construyeron en cera y luego se fundieron en metal. En la superficie de ambos lados se ven granos metálicos grandes, de forma arborescente, lo que sugiere que el molde se precalentó y el metal se enfrió lentamente.",
        modelo: "adorno_para_la_oreja", pos: new THREE.Vector3(10, 0, -32), centroSala: new THREE.Vector3(16, 0, -32)
    },
    {
        id: 43, nombre: "Colgante Tolima", cultura: "Tolima siglos V-X", museo: "The Metropolitan Museum of Art (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Colgante Tolima. Los tolima del valle del Magdalena hicieron durante siglos colgantes casi planos, de contornos nítidos y simétricos, con rasgos humanos y animales, que se llevaban al cuello colgados de cordones. Sus referencias animales (murciélagos, aves, serpientes) se han relacionado con el chamanismo.",
        modelo: "colgante_tolima", pos: new THREE.Vector3(10, 0, -28), centroSala: new THREE.Vector3(16, 0, -32)
    },
    {
        id: 48, nombre: "Adorno para tocado", cultura: "Calima (Yotoco), 100 a. C.–700 d. C.", museo: "The Metropolitan Museum of Art (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Adorno para tocado. Cinco rayos salen a cada lado de este adorno de tocado, alrededor de dos medias lunas centrales y de un rostro en alto relieve. Los rayos podrían imitar el plumaje de un tocado de plumas. Cada dos rayos llevan colgantes sujetos con pequeños alambres de oro, que aumentan de seis a ocho y a diez de arriba abajo; faltan tres en el rayo inferior derecho. Al moverse quien lo llevaba, los colgantes se balanceaban y tintineaban.",
        modelo: "adorno_para_tocado", pos: new THREE.Vector3(10, 0, -36), centroSala: new THREE.Vector3(16, 0, -32)
    },
    {
        id: 49, nombre: "Cabeza de bastón de búho", cultura: "Zenú, 1–1000 d. C.", museo: "The Metropolitan Museum of Art (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Cabeza de bastón de búho. Se cree que los remates de bastón de las tierras bajas del noroeste del Caribe colombiano se colocaban en bastones de rango o de oficio. Tienen una tapa en forma de dedal rematada con aves, animales locales y figuras humanas en tres dimensiones. Este büho posado en el borde tiene la cabeza ancha, girada en ángulo recto respecto al cuerpo, con ojos circulares y pico pronunciado, enmarcada por un elemento trenzado y coronada por una cresta estriada. El pecho es de filigrana calada fundida, en contraste con las alas pulidas.",
        modelo: "cabeza_de_baston_de_buho", pos: new THREE.Vector3(22, 0, -32), centroSala: new THREE.Vector3(16, 0, -32)
    },
    {
        id: 50, nombre: "Pectoral con cara", cultura: "Calima (Yotoco), siglos I–VII", museo: "The Metropolitan Museum of Art (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Pectoral con cara. Un gran colgante nasal en forma de H oculta casi por completo el rostro en el centro de este pectoral con forma de riñón. Ambas formas son características del arte calima del período Yotoco, la segunda de tres sociedades (Ilama, Yotoco-Malagana y Sonso) que ocuparon sucesivamente el Valle del Cauca y que se conocen en conjunto como cultura calima.",
        modelo: "pectoral_con_cara", pos: new THREE.Vector3(22, 0, -36), centroSala: new THREE.Vector3(16, 0, -32)
    },
    {
        id: 44, nombre: "Pinzas", cultura: "siglos V–X.", museo: "The Metropolitan Museum of Art (Nueva York, EE. UU.)", pais: "Estados Unidos",
        descripcion: "Pinzas de oro. Pinzas de oro rematadas en una figurita con tocado de puntas sobre una base en forma de media luna. El Met no las asigna a una cultura, solo a Colombia: la orfebrería incluía objetos de uso personal o cotidiano, no solo ornamentos.",
        modelo: "pinzas", pos: new THREE.Vector3(22, 0, -28), centroSala: new THREE.Vector3(16, 0, -32)
    },

    // --- SALA 5: DOCUMENTOS Y PERIÓDICOS ---
   {
        id: 52, nombre: "Pergamino 1: REGISTRO DE AUSENCIA - METAL REFUNDIDO", cultura: "Sin confirmar", museo: "", pais: "",
        descripcion: "Durante la Colonia y los siglos posteriores, miles de piezas de orfebrería ceremonial fueron fundidas en crisoles para convertirse en lingotes o moneda. Al transformarse el metal, desaparecieron para siempre la forma sagrada, la técnica de manufactura y el rastro de quienes la forjaron, dejando solo materia sin identidad e imposible de repatriar en su estado original.\n\nCuando una pieza ritual se fundía para acuñar moneda o vaciar lingotes en moldes rectangulares, se borraba toda su biografía material: se perdían los acabados a la cera perdida o en tumbaga, la iconografía simbólica y la relación con el territorio donde fue hallada. A diferencia de las obras conservadas en colecciones del exterior, el metal refundido ya no existe como objeto arqueológico identificable, lo que convierte esta pérdida en irreversible dentro de cualquier proceso de memoria o restitución patrimonial.",
        modelo: "pergamino 1", pos: new THREE.Vector3(36, 0, -5), centroSala: new THREE.Vector3(32, 0, 0)
    },
    {
        id: 53, nombre: "Pergamino 2: REGISTRO DE AUSENCIA - OFRENDAS SUMERGIDAS", cultura: "Sin confirmar", museo: "", pais: "",
        descripcion: "Tanto en lagunas sagradas alteradas por intentos históricos de desagüe como en embarcaciones coloniales hundidas con cargamentos extraídos del territorio, una parte de la orfebrería precolombina quedó sepultada bajo el agua y el sedimento. Su ubicación incierta o el deterioro extremo la mantienen fuera del alcance de toda restitución física.\n\nA esta barrera material se suma la dificultad técnica y legal de intervenir sobre cuerpos de agua rituales o pecios históricos sin comprometer ecosistemas ni abrir disputas de jurisdicción. Así, estas ofrendas permanecen en un umbral silencioso: presentes en la memoria de los territorios y en los archivos de búsqueda, pero inaccesibles en su forma física.",
        modelo: "pergamino 2", pos: new THREE.Vector3(32, 0, -5), centroSala: new THREE.Vector3(32, 0, 0)
    },
    {
        id: 54, nombre: "Pergamino 3: REGISTRO DE AUSENCIA - PIEZA SIN PROCEDENCIA", cultura: "Sin confirmar", museo: "", pais: "",
        descripcion: "Cuando una pieza es extraída sin excavación científica ni registro estratigráfico, ingresa a los catálogos internacionales sin lugar, fecha ni asociación cultural confirmada. El inventario conserva el peso del metal o una fotografía genérica, pero la historia del yacimiento y su sentido comunitario se borraron para siempre.\n\nSin procedencia verificable, resulta mucho más difícil demostrar el vínculo directo entre un objeto y una comunidad o un momento histórico preciso. La falta de trazabilidad debilita las reclamaciones patrimoniales y convierte a la obra en un fragmento aislado, desvinculado de la memoria viva de su origen.",
        modelo: "pergamino_3", pos: new THREE.Vector3(28, 0, -5), centroSala: new THREE.Vector3(32, 0, 0)
    },
    {
        id: 55, nombre: "CRÓNICA DE ARCHIVO - EL AUGE DE LA GUAQUERÍA Y LA DISPERSIÓN DEL PATRIMONIO", cultura: "", museo: "", pais: "",
        descripcion: "En arqueología, el valor científico de una pieza reside en su estratigrafía: la profundidad, la orientación del cuerpo funerario y la asociación con cerámicas u otras ofrendas. Al excavar tumbas de pozo con herramientas rudimentarias y sin registro estratigráfico para extraer únicamente el metal precioso, se perdió para siempre la posibilidad de fechar los ajuares, reconstruir jerarquías sociales o vincular las obras con comunidades específicas.\n\nAntes de consolidarse marcos legales y controles efectivos de protección arqueológica, cuadrillas de excavadores abrieron miles de túmulos y tumbas en distintas regiones del país. A través de redes de intermediarios, gran parte de esos ajuares salió hacia colecciones privadas en Europa y Norteamérica, fragmentando un legado que hoy solo puede reconstruirse de forma parcial.",
        modelo: "periodico_4", pos: new THREE.Vector3(36, 0, 5), centroSala: new THREE.Vector3(32, 0, 0)
    },
    {
        id: 56, nombre: "BOLETÍN DOCUMENTAL - ALERTAS EN SUBASTAS INTERNACIONALES", cultura: "", museo: "", pais: "",
        descripcion: "Cuando un bien arqueológico aparece en el mercado internacional bajo etiquetas vagas como «colección privada europea adquirida antes de 1970» y carece de permisos de salida emitidos por el Estado colombiano, la vigilancia pública permite activar alertas tempranas. Gracias a este seguimiento documental, la Cancillería y el ICANH han logrado suspender lotes en subastas de París, Londres y Nueva York, abriendo procesos de verificación técnica para exigir su retorno al país.\n\nEn este trabajo de control resultan clave las investigaciones periodísticas, el análisis académico y las veedurías ciudadanas que revisan catálogos digitales de casas como Christie's, Sotheby's y Bonhams. Detectar a tiempo una pieza sin trazabilidad impide que pase a manos privadas y abre la puerta a gestiones diplomáticas y jurídicas antes de que se consolide una nueva venta.",
        modelo: "periodico_5", pos: new THREE.Vector3(32, 0, 5), centroSala: new THREE.Vector3(32, 0, 0)
    },
    {
        id: 57, nombre: "SÍNTESIS JURÍDICA - ENTRE LA RECLAMACIÓN Y LA IRRETROACTIVIDAD", cultura: "", museo: "", pais: "",
        descripcion: "El año 1970 marca una frontera legal decisiva en el derecho internacional del patrimonio: los convenios multilaterales vigentes obligan a restituir bienes exportados ilícitamente después de su entrada en vigor, pero no aplican de forma automática hacia el pasado. Por ello, respecto a las colecciones que salieron durante el siglo XIX o la primera mitad del siglo XX, las solicitudes de Colombia deben sustentarse mediante la diplomacia cultural, el derecho constitucional interno (artículos 63 y 72) y la cooperación bilateral entre Estados.\n\nRespaldada en la Constitución Política y en la Convención de la UNESCO de 1970, la Comisión Nacional contra el Tráfico Ilícito de Bienes Culturales —integrada por el Ministerio de las Culturas, el ICANH, la Cancillería, la Fiscalía y la Policía Nacional— mantiene gestiones activas en distintos países. El reto permanente consiste en equilibrar los límites de la irretroactividad jurídica con la defensa del patrimonio y la memoria histórica de las naciones de origen.",
        modelo: "periodico_6", pos: new THREE.Vector3(28, 0, 5), centroSala: new THREE.Vector3(32, 0, 0)
    },

    // --- SALA 6: CONEXIÓN (ESPADA DE BOLÍVAR) ---
    {
        id: 42, nombre: "Espada de Bolívar", cultura: "Época de la Independencia", museo: "Museo del Oro (Bogotá, Colombia)", pais: "Colombia",
        descripcion: "Pieza que conecta con el Museo del Oro.",
        modelo: "espada_de_bolivar", 
        pos: new THREE.Vector3(0, 0, -32), 
        centroSala: new THREE.Vector3(0, 0, -24) 
    }
];

// ==========================================
// DATOS DE LOS PERGAMINOS (EASTER EGG)
// ==========================================
const PERGAMINOS_DATA = [
    {
        id: 1, sala: "Sala 1", pos: new THREE.Vector3(-36, 2.0, 36), 
        img: 'modelos/Pergaminos/nota_1_el_relato.png',
        texto: "Nos contaron siempre la historia de un tesoro escondido: el de un metal sagrado que desaparecía bajo el agua en medio de un ritual antiguo. Nos enseñaron a imaginarlo lejos, envuelto en misterio..."
    },
    {
        id: 2, sala: "Sala 2", pos: new THREE.Vector3(-36, 2.0, 9), 
        img: 'modelos/Pergaminos/nota_2_el_otro_rumbo.png',
        texto: "...pero mientras mirábamos hacia la leyenda, el verdadero oro seguía otro camino. Piezas fundidas para la ofrenda, hechas para quedarse en su tierra, terminaron cruzando el mar en silencio."
    },
    {
        id: 3, sala: "Sala 3", pos: new THREE.Vector3(-17, 2.0, -36), 
        img: 'modelos/Pergaminos/nota_3_la_salida.png',
        texto: "Unas salieron con sellos oficiales y firmas de cortesía; otras fueron arrancadas de la tierra sin permiso, convertidas en mercancía para vitrinas y colecciones privadas."
    },
    {
        id: 4, sala: "Sala 4", pos: new THREE.Vector3(20, 2.0, -32), 
        img: 'modelos/Pergaminos/nota_4_la_perdida_del_origen.png',
        texto: "Con el viaje perdieron el nombre de quien las creó, el sonido de su lengua y el lugar exacto donde debían descansar. Quedó el brillo del metal, pero se borró su origen."
    },
    {
        id: 5, sala: "Sala 5", pos: new THREE.Vector3(37, 2.0, -6), 
        img: 'modelos/Pergaminos/nota_5_lo_que_no_se_vio.png',
        texto: "Algunos buscaron durante siglos secar las aguas para rescatar lo que creían perdido. No notaron que lo que realmente se había vaciado no estaba bajo el lodo, sino en nuestra propia memoria."
    },
    {
        id: 6, sala: "Sala 6", pos: new THREE.Vector3(6, 2.0, -37), 
        img: 'modelos/Pergaminos/nota_6_la_verdadera_laguna.png',
        texto: "Al final, esa es la verdadera laguna de Guatavita: no un fondo inalcanzable en las montañas, sino todas las vitrinas del mundo donde nuestro oro desapareció a plena vista."
    }
];

// Piezas (botones) de cada sala, agrupadas por su centroSala. Se usa para bloquear el pergamino
// de una sala hasta que se hayan examinado todas sus piezas. La Sala 6 no tiene requisito.
window.PIEZAS_POR_SALA = (function() {
    const nombres = { '-32,26': 'Sala 1', '-32,0': 'Sala 2', '-16,-32': 'Sala 3', '16,-32': 'Sala 4', '32,0': 'Sala 5' };
    const r = {};
    PIEZAS_DATA.forEach(p => {
        const n = nombres[p.centroSala.x + ',' + p.centroSala.z];
        if (n) (r[n] = r[n] || []).push(p.id);
    });
    return r;
})();

// ==========================================
// DECLARACIÓN DE VARIABLES GLOBALES DE CONTROL
// ==========================================
const botones = [];
const totalPiezas = PIEZAS_DATA.length;

// Total de piezas de oro examinables (excluye la Espada y los periódicos/documentos)
window.TOTAL_PIEZAS = PIEZAS_DATA.filter(p => window.esPiezaDeOro(p)).length;

// ==========================================
// CREACIÓN DE LOS OBJETOS 3D DE LOS PERGAMINOS
// ==========================================
const geomPergamino = new THREE.OctahedronGeometry(0.25);
const matPergamino = new THREE.MeshStandardMaterial({ 
    color: 0xffd700, 
    emissive: 0xffaa00, 
    emissiveIntensity: 2,
    metalness: 0.8,
    roughness: 0.2
});

PERGAMINOS_DATA.forEach(pData => {
    const mesh = new THREE.Mesh(geomPergamino, matPergamino);
    mesh.position.copy(pData.pos);
    mesh.castShadow = false;
    
    const luz = new THREE.PointLight(0xffaa00, 1.5, 5);
    mesh.add(luz);

    scene.add(mesh);
    
    mesh.userData = { 
        esPergamino: true, 
        data: pData 
    };
    botones.push(mesh);

    window.objetosFlotantes.push({
        mesh: mesh,
        baseY: pData.pos.y,
        speedY: 1.5,
        speedX: 1.0,
        floatSpeed: 2,
        offset: Math.random() * Math.PI * 2
    });
});

// Inicializar la UI y el contador al arrancar
window.actualizarContadorPergaminos();

console.log(`[Sistema] Total de piezas a renderizar en el museo: ${totalPiezas}`); 

let piezasCargadas = 0;

const divCargando = document.getElementById('cargando');
function actualizarCarga() {
    if (!divCargando) return;
    if (piezasCargadas >= totalPiezas) {
        divCargando.style.display = 'none';
        if (SOMBRAS) renderer.shadowMap.needsUpdate = true;
    } else {
        divCargando.style.display = 'block';
        divCargando.textContent = `Cargando piezas... ${piezasCargadas}/${totalPiezas}`;
    }
}
actualizarCarga();

PIEZAS_DATA.forEach((datos) => {
    try {
        const p = new window.Pieza(datos, scene, datos.centroSala, colisiones, () => {
            piezasCargadas++;
            actualizarCarga();
        });
        botones.push(p.boton);
    } catch (error) {
        console.error(`Error crítico al generar la pieza ID ${datos.id}:`, error);
        piezasCargadas++;
        actualizarCarga();
    }
});

window.inicializarUI();
const jugador = new window.Jugador(camera, scene, colisiones, botones);

// ==========================================
// INICIALIZACIÓN DEL SONIDO
// ==========================================
let gestorSonido = null;
if (typeof window.GestorSonido !== 'undefined') {
    try {
        gestorSonido = new window.GestorSonido();
    } catch (e) {
        console.warn("No se pudo inicializar el sistema de sonido:", e);
    }
} else {
    console.warn("Sonido.js no está cargado. El museo funcionará sin audio.");
}

try { renderer.compile(scene, camera); } catch (e) {}

// ==========================================
// LÓGICA DE PAUSA Y POINTER LOCK
// ==========================================
let pausado = false;
let pointerEstuvoBloqueado = false;
let estabaMostrandoInfo = false;

function panelInfoVisible() {
    const pi = document.getElementById('panelInfo');
    const mc = document.getElementById('modalCarta');
    const mp = document.getElementById('modalPergamino');
    
    const piVisible = pi && pi.style.display && pi.style.display !== 'none';
    const mcVisible = mc && mc.style.display && mc.style.display !== 'none';
    const mpVisible = mp && mp.style.display && mp.style.display !== 'none';
    
    return piVisible || mcVisible || mpVisible;
}

function bloquearPuntero() {
    if (MOVIL) return; // el PointerLock no se usa en pantallas táctiles
    try {
        const p = document.body.requestPointerLock();
        if (p && typeof p.catch === 'function') p.catch(() => {});
    } catch (e) {}
}

function abrirPausa() {
    if (pausado) return;
    jugador.enJuego = false;
    pausado = true;
    
    if (gestorSonido) gestorSonido.pausar();

    const pi = document.getElementById('panelInfo');
    if (pi) pi.style.display = 'none';
    const mc = document.getElementById('modalCarta');
    if (mc) mc.style.display = 'none';
    const mp = document.getElementById('modalPergamino');
    if (mp) mp.style.display = 'none';

    if (document.pointerLockElement) document.exitPointerLock();
    document.getElementById('pausa').style.display = 'flex';
    document.getElementById('hud').style.display = 'none';
    document.getElementById('cross').style.display = 'none';
}

function cerrarPausa() {
    if (!pausado) return;
    pausado = false;
    document.getElementById('pausa').style.display = 'none';
    document.getElementById('hud').style.display = 'block';
    document.getElementById('cross').style.display = 'block';
    jugador.enJuego = true;

    if (gestorSonido) gestorSonido.reanudar();

    bloquearPuntero();
}

function salirAlIntro() {
    pausado = false;
    jugador.enJuego = false;
    if (document.pointerLockElement) document.exitPointerLock();
    
    if (gestorSonido) gestorSonido.pausar();

    const pi = document.getElementById('panelInfo');
    if (pi) pi.style.display = 'none';
    const mc = document.getElementById('modalCarta');
    if (mc) mc.style.display = 'none';
    const mp = document.getElementById('modalPergamino');
    if (mp) mp.style.display = 'none';

    cancelarMensajeLobby();
    ocultarAvisoCentro();
    if (window.ocultarPensamiento) window.ocultarPensamiento();
    dentroSala6 = false;
    jugador.cancelarRetorno();
    if (MOVIL) salirModoMovil();

    document.getElementById('pausa').style.display = 'none';
    document.getElementById('intro').style.display = 'flex';
    document.getElementById('salir').style.display = 'none';
    document.getElementById('hud').style.display = 'none';
    document.getElementById('cross').style.display = 'none';
}

// ==========================================
// MODO MÓVIL: pantalla completa, pista táctil y controles en pantalla
// ==========================================
const elControlesTactiles = document.getElementById('controlesTactiles');
const elBtnPausaMovil = document.getElementById('btnPausaMovil');
let controlesTactilesVisibles = false;
let timerHintTactil = null;

function entrarModoMovil() {
    // Pista "toca el objeto" que se desvanece sola
    const hint = document.getElementById('hintTactil');
    if (hint) {
        hint.style.display = 'block';
        hint.style.opacity = '1';
        if (timerHintTactil) clearTimeout(timerHintTactil);
        timerHintTactil = setTimeout(() => {
            hint.style.opacity = '0';
            timerHintTactil = setTimeout(() => { hint.style.display = 'none'; }, 1000);
        }, 9000);
    }
    // Pantalla completa donde el navegador lo permita (Android); en iOS iPhone se ignora
    try {
        const el = document.documentElement;
        const req = el.requestFullscreen || el.webkitRequestFullscreen;
        if (req && !document.fullscreenElement && !document.webkitFullscreenElement) {
            const p = req.call(el);
            if (p && typeof p.catch === 'function') p.catch(() => {});
        }
    } catch (e) {}
}

function salirModoMovil() {
    const hint = document.getElementById('hintTactil');
    if (timerHintTactil) { clearTimeout(timerHintTactil); timerHintTactil = null; }
    if (hint) hint.style.display = 'none';
    try {
        if (document.fullscreenElement && document.exitFullscreen) document.exitFullscreen().catch(() => {});
    } catch (e) {}
}

// Muestra joystick y botones solo mientras se juega (no en modales, pausa ni intro)
function sincronizarControlesTactiles() {
    const mostrar = jugador.enJuego && !pausado;
    if (mostrar === controlesTactilesVisibles) return;
    controlesTactilesVisibles = mostrar;
    if (elControlesTactiles) elControlesTactiles.style.display = mostrar ? 'block' : 'none';
    if (elBtnPausaMovil) elBtnPausaMovil.style.display = mostrar ? 'flex' : 'none';
}

if (elBtnPausaMovil) elBtnPausaMovil.addEventListener('click', abrirPausa);

// Flujo de entrada: Menú inicial -> Recomendación (Museo del Robo) -> Carta inicial -> Lobby.
// "Entrar al Museo" ya no inicia el juego: primero muestra la pantalla de recomendación.
document.getElementById('btnEntrar').addEventListener('click', () => {
    document.getElementById('intro').style.display = 'none';
    window.mostrarPantallaRecomendacion(mostrarCartaInicial);
});

// Paso 3 del flujo: la carta del último explorador. Siempre se muestra (no se guarda nada en
// sessionStorage), así que al refrescar la página el flujo es el mismo.
function mostrarCartaInicial() {
    window.mostrarPantallaCartaInicial(iniciarRecorrido, { alGuardar: prepararInicioPorGesto });
}

// Se ejecuta en el instante del clic sobre la carta (un gesto del usuario válido). La animación dura
// ~2 s y el navegador podría negar estas acciones si esperáramos a que termine.
function prepararInicioPorGesto() {
    if (MOVIL && gestorSonido) gestorSonido.desbloquearAudios(); // audio en móvil
    bloquearPuntero(); // PointerLock en PC (no hace nada en táctil)
}

// Arranque real del juego (HUD, sonido, puntero, mensaje del lobby). Se ejecuta cuando la carta
// ya quedó guardada en el sobre.
function iniciarRecorrido() {
    document.getElementById('intro').style.display = 'none';
    document.getElementById('salir').style.display = 'block';
    document.getElementById('hud').style.display = 'block';
    document.getElementById('cross').style.display = 'block';
    document.getElementById('hud-pergaminos').style.display = 'block';
    document.getElementById('hud-piezas').style.display = 'block';
    window.actualizarContadorPiezas();
    jugador.pos.set(0, window.OJO_Y, 35);
    jugador.yaw = 0; jugador.pitch = 0;
    jugador.cancelarRetorno();
    jugador.enJuego = true;

    if (gestorSonido) gestorSonido.iniciar();

    bloquearPuntero();
    iniciarMensajeLobby();
    if (MOVIL) entrarModoMovil();
}

// ¿El jugador está dentro del museo? (intro, recomendación y carta inicial cerradas)
function enMuseoActivo() {
    const intro = document.getElementById('intro');
    const introOculto = !!intro && getComputedStyle(intro).display === 'none';
    return introOculto && !window.recomendacionVisible() && !window.cartaInicialVisible();
}

document.getElementById('salir').addEventListener('click', salirAlIntro);
document.getElementById('pausaContinuar').addEventListener('click', cerrarPausa);
document.getElementById('pausaCerrar').addEventListener('click', cerrarPausa);
document.getElementById('pausaSalir').addEventListener('click', salirAlIntro);

window.addEventListener('keydown', (e) => {
    if (e.code !== 'KeyP') return;
    if (!enMuseoActivo()) return;
    if (pausado) cerrarPausa();
    else abrirPausa();
});

document.addEventListener('pointerlockchange', () => {
    if (MOVIL) return;
    const locked = document.pointerLockElement === document.body;
    if (locked) { pointerEstuvoBloqueado = true; return; }
    if (!pointerEstuvoBloqueado) return;
    pointerEstuvoBloqueado = false;
    if (pausado || !jugador.enJuego) return;
    setTimeout(() => {
        if (document.pointerLockElement === document.body) return;
        if (pausado || !jugador.enJuego) return;
        if (!panelInfoVisible()) abrirPausa();
    }, 150);
});

document.addEventListener('click', (e) => {
    if (e.target.closest('button') || e.target.closest('a')) return;
    if (pausado) return;
    if (jugador.enJuego && !document.pointerLockElement) bloquearPuntero();
});

// ==========================================
// MENSAJE DE INMERSIÓN EN EL LOBBY (MÁQUINA DE ESCRIBIR)
// ==========================================
const TEXTO_LOBBY = "Las piezas están aquí... pero su historia se ha fragmentado. Encuentra los 6 pedazos de la verdad para descubrir qué pasó con la Espada de Bolívar.";
const VELOCIDAD_ESCRITURA = 45;   // ms por letra
const TIEMPO_LECTURA_LOBBY = 6000; // ms visible tras terminar de escribir
let divLobby = null;
let timerLobby = null;

function cancelarMensajeLobby() {
    if (timerLobby) { clearTimeout(timerLobby); timerLobby = null; }
    if (divLobby) { divLobby.remove(); divLobby = null; }
}

function iniciarMensajeLobby() {
    cancelarMensajeLobby();

    const div = document.createElement('div');
    div.id = 'mensajeLobby';
    // Esquina superior izquierda, justo debajo del HUD de controles
    div.style.cssText = 'position:fixed; top:' + (MOVIL ? '78px' : '115px') + '; left:' + (MOVIL ? '8px' : '10px') + '; max-width:' + (MOVIL ? '56vw' : '340px') + '; z-index:6;' +
        'color:#e8d9a8; background:rgba(0,0,0,0.6); border:1px solid #c9a227; border-radius:5px;' +
        'padding:10px 15px; font:italic ' + (MOVIL ? '13px' : '15px') + '/1.5 Georgia,serif; pointer-events:none;' +
        'text-shadow:0 0 8px rgba(201,162,39,0.5); opacity:1; transition:opacity 1.5s;';
    document.body.appendChild(div);
    divLobby = div;

    let i = 0;
    const escribir = () => {
        if (divLobby !== div) return; // cancelado
        i++;
        div.textContent = TEXTO_LOBBY.slice(0, i);
        if (i < TEXTO_LOBBY.length) {
            timerLobby = setTimeout(escribir, VELOCIDAD_ESCRITURA);
        } else {
            timerLobby = setTimeout(() => {
                if (divLobby !== div) return;
                div.style.opacity = '0';
                timerLobby = setTimeout(() => {
                    if (divLobby === div) { div.remove(); divLobby = null; timerLobby = null; }
                }, 1500);
            }, TIEMPO_LECTURA_LOBBY);
        }
    };
    escribir();
}

// ==========================================
// AVISO CENTRAL TEMPORAL + PISTA DE LA SALA 6
// ==========================================
const ZONA_SALA6 = { minX: -8, maxX: 8, minZ: -40, maxZ: -24 };
const TEXTO_SALA6 = "Sientes que los fragmentos que llevas resuenan con algo en esta sala...";
let dentroSala6 = false;
let divAvisoCentro = null;
let timerAvisoCentro = null;

function ocultarAvisoCentro() {
    if (timerAvisoCentro) { clearTimeout(timerAvisoCentro); timerAvisoCentro = null; }
    if (divAvisoCentro) { divAvisoCentro.remove(); divAvisoCentro = null; }
}

function mostrarAvisoCentro(texto, duracion) {
    ocultarAvisoCentro();
    const div = document.createElement('div');
    div.style.cssText = 'position:fixed; top:38%; left:50%; transform:translate(-50%,-50%);' +
        'width:max-content; max-width:min(560px, 90vw); text-align:center; z-index:150; pointer-events:none;' +
        'color:#e8d9a8; font:italic ' + (MOVIL ? '16px' : '20px') + '/1.5 Georgia,serif; padding:14px 24px;' +
        'background:rgba(0,0,0,0.45); border-radius:8px;' +
        'text-shadow:0 0 12px rgba(230,198,92,0.7); opacity:0; transition:opacity 1.5s;';
    div.textContent = texto;
    document.body.appendChild(div);
    divAvisoCentro = div;

    setTimeout(() => { if (divAvisoCentro === div) div.style.opacity = '1'; }, 30);
    timerAvisoCentro = setTimeout(() => {
        if (divAvisoCentro !== div) return;
        div.style.opacity = '0';
        timerAvisoCentro = setTimeout(() => {
            if (divAvisoCentro === div) { div.remove(); divAvisoCentro = null; timerAvisoCentro = null; }
        }, 1500);
    }, duracion || 4500);
}

function verificarEntradaSala6() {
    const p = jugador.pos;
    const dentro = p.x >= ZONA_SALA6.minX && p.x <= ZONA_SALA6.maxX &&
                   p.z >= ZONA_SALA6.minZ && p.z <= ZONA_SALA6.maxZ;
    // Solo al cruzar el umbral y mientras falten pergaminos (la espada no cuenta aquí)
    if (dentro && !dentroSala6 && jugador.enJuego && window.contarPergaminos() < 6) {
        mostrarAvisoCentro(TEXTO_SALA6, 4500);
    }
    dentroSala6 = dentro;
}

// ==========================================
// DIARIO DEL EXPLORADOR: REQUISITOS PARA LA ESPADA DE BOLÍVAR
// ==========================================
// Para abrir la carta (ID 42) se necesitan 6 pergaminos + 5 piezas de oro examinadas
window.puedeAbrirEspada = function() {
    return window.contarPergaminos() >= 6 &&
           window.contarPiezasExaminadas() >= window.MINIMO_PIEZAS_ESPADA;
};

// Destino de la historia: el otro museo
window.URL_MUSEO_SIGUIENTE = 'https://ximenaflechas8a.github.io/museo-colombia/';

// La carta solo invita a cruzar el umbral cuando se tienen los 7 secretos (6 pergaminos + la Espada)
window.puedeContinuarHistoria = function() {
    return window.contarSecretos() >= window.TOTAL_SECRETOS;
};

window.avisarEspadaBloqueada = function() {
    if (window.contarPiezasExaminadas() < window.MINIMO_PIEZAS_ESPADA) {
        mostrarAvisoCentro("Sientes que te falta entender el contexto. Debes examinar al menos 5 piezas de oro antes de comprender el verdadero valor de esta espada.", 6500);
    } else {
        mostrarAvisoCentro("Sientes que aún faltan fragmentos de la verdad. Reúne los 6 pergaminos para comprender esta espada.", 6500);
    }
};

// ==========================================
// SALIDA CON "PERMISO BREVE Y RETORNO"
// ==========================================
// Con la puerta abierta (pergamino 6/6) el jugador puede asomarse al exterior, pero al pasar el margen
// la puerta se cierra, la cámara lo devuelve suavemente adentro y aparece un mensaje burlón.
const TEXTOS_SALIDA = [
    "Qué curioso: sabes de sobra cómo seguir recorriendo la historia de tu país, pero prefieres buscar la salida más cercana. Como si cerrar una puerta alcanzara para dar por terminado todo lo que viene después."
];
// Con los 7 secretos se usa el mismo texto
const TEXTOS_SALIDA_COMPLETO = TEXTOS_SALIDA;
let intentosSalida = 0;
let ultimoTextoSalida = -1;

function elegirTextoSalida(completo) {
    const lista = completo ? TEXTOS_SALIDA_COMPLETO : TEXTOS_SALIDA;
    let i;
    if (intentosSalida <= lista.length) {
        i = intentosSalida - 1;                       // primero en orden, de menos a más sarcasmo
    } else {
        i = Math.floor(Math.random() * lista.length);
        if (i === ultimoTextoSalida) i = (i + 1) % lista.length;
    }
    ultimoTextoSalida = i;
    return lista[i];
}

function verificarSalidaExterior() {
    const S = window.SALIDA_EXTERIOR;
    const pp = window.puertaPrincipal;
    if (!S || !pp || !jugador.enJuego || jugador.retorno) return;

    const p = jugador.pos;
    if (p.z <= S.umbralZ + 0.4) return;                                   // todavía no cruza el umbral
    if (Math.hypot(p.x - S.centro.x, p.z - S.centro.z) < S.radio) return; // sigue dentro del margen permitido

    const completo = !!(window.puedeContinuarHistoria && window.puedeContinuarHistoria());

    intentosSalida++;
    pp.enfriar(10); // la puerta no se reabre sola hasta pasados unos segundos

    let puertaCerrada = false;
    jugador.retornarSuave(
        [{ x: S.paso.x, z: S.paso.z }, { x: S.destinoInterior.x, z: S.destinoInterior.z }],
        0, // yaw 0 = mirando hacia el interior del museo
        3.0,
        {
            alProgreso: () => {
                // La puerta se cierra cuando el jugador ya está adentro
                if (!puertaCerrada && jugador.pos.z < 38.8) { puertaCerrada = true; pp.cerrar(); }
            },
            alTerminar: () => { pp.cerrar(); }
        }
    );
    mostrarAvisoCentro(elegirTextoSalida(completo), 9000);
}

// ==========================================
// BUCLE DE ANIMACIÓN
// ==========================================
const reloj = new THREE.Clock();

function animar() {
    requestAnimationFrame(animar);
    const delta = reloj.getDelta();
    const dt = Math.min(delta, 0.1); 
    monitorear(delta);

    const piVisible = panelInfoVisible();
    if (estabaMostrandoInfo && !piVisible && !pausado && !jugador.enJuego) {
        if (enMuseoActivo()) {
            jugador.enJuego = true;
            bloquearPuntero();
        }
    }
    estabaMostrandoInfo = piVisible;

    if (MOVIL) sincronizarControlesTactiles();

    if (window.objetosFlotantes && window.objetosFlotantes.length) {
        const time = reloj.getElapsedTime();
        const lista = window.objetosFlotantes;
        for (let i = 0; i < lista.length; i++) {
            const obj = lista[i];
            obj.mesh.rotation.y = time * obj.speedY;
            obj.mesh.rotation.x = time * obj.speedX;
            obj.mesh.position.y = obj.baseY + Math.sin(time * obj.floatSpeed + obj.offset) * 0.15;
        }
    }

    jugador.actualizar(dt);
    verificarEntradaSala6();
    if (window.puertaPrincipal) window.puertaPrincipal.actualizar(dt, jugador.pos);
    verificarSalidaExterior();

    if (gestorSonido) {
        gestorSonido.actualizar(jugador.pos.x, jugador.pos.z, dt);
    }

    renderer.render(scene, camera);
}

window.addEventListener('resize', () => {
    ajustarFOV();
    renderer.setSize(window.innerWidth, window.innerHeight);
});

// En móviles, innerWidth/innerHeight tardan un instante en actualizarse al girar la pantalla
window.addEventListener('orientationchange', () => {
    setTimeout(() => window.dispatchEvent(new Event('resize')), 250);
});

animar();