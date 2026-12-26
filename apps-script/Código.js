/**
 * NODO (folios FO) · servidor en Apps Script                            versión 0.54.0
 * Pega este archivo en el Apps Script del Sheets (Extensiones > Apps Script).
 * La app web manda aquí los folios y este código los escribe en "Hoja 1".
 *
 * Índice:  1. Constantes   2. Menú y preparación   3. Entrada de la app (doPost)
 *          4. Configuración   5. Folios   6. Sugerencias   7. Usuarios   8. Reporte semanal   9. Ayudantes
 */

const HOJA_FOLIOS = 'Hoja 1';
const HORAS_EDICION = 48;            // mismo valor que en la app
const COLUMNAS_NUEVAS = ['ID', 'CUADRILLA', 'REGISTRADO_POR', 'FECHA_REGISTRO', 'ULTIMA_EDICION', 'EDITADO_POR', 'VERSION', 'SEMANA'];
const CAMPOS_FECHA = ['FECHA Y HORA DE ASIGNACIÓN', 'FECHA Y HORA DE LLEGADA', 'HORA FINAL'];
const CAMPOS_TEXTO = ['FOLIO/OS', 'OT', 'QR SEGUNDO NIVEL', 'COORDENADAS', 'POTENCIA INICIAL', 'POTENCIA FINAL', 'NÚMERO DEL TECNICO '];
// Causas de daño vigentes (menú NODO > Actualizar causas de daño las copia a la hoja LISTAS)
const CAUSAS_OPERACION = ['SATURACIÓN', 'RFC'];   // operación diaria (capacidad / mejora), no aplican en masivas
const CAUSAS_VIGENTES = ["MALA MANIPULACIÓN", "ACCIDENTE VEHICULAR", "VANDALISMO", "TRABAJOS DE CFE", "INDUCCIÓN ELECTRICA", "PODA DE ARBOLES", "SPLITTER DAÑADO", "FACTOR CLIMATICO", "OBRA PÚBLICA", "INCENDIO", "VEHICULO CON EXCESO DE DIMENSIONES", "MORDEDURA DE ROEDOR", "FALTA DE ENERGÍA", "INTERMITENCIA", "FOLIO DUPLICADO", "DAÑO INTERNO EN FO", "BOTE EN MAL ESTADO", "ACOMETIDA ROTA", "FOLIO MAL ASIGNADO", "FO SUELTA U HOLGADA", "EMPALME DEGRADADO", "FALLA EN JUMPER", "NO DETERMINADA POR PERSONAL", "FALLA HARDWARE", "POR VM EXTENDIDA", "AFECTACIÓN POR TRABAJOS DE OS", "MANIPULACIÓN DE EMPRESARIAL", "FENOMENO NATURAL HURACAN", "FENOMENO NATURAL SISMO", "TRABAJOS DE CARRIER TELMEX", "TRABAJOS DE CARRIER ATT", "TRABAJOS DE CARRIER BESTEL", "TRABAJOS DE CARRIER MEGACABLE", "TRABAJOS DE CARRIER SKY", "TRABAJOS DE CARRIER OTROS", "TRABAJOS DE CARRIER AXTEL", "TRABAJOS DE CARRIER IZZI", "VM MANDATORIA", "FALLA POR RED DE DISTRITO", "FALLA POR RED DE TX", "CRECIMIENTO DE RED OP"];
const ROLES = ['TECNICO', 'AUXILIAR', 'SUPERVISOR', 'ADMIN', 'EXTERNO', 'DEMO', 'INGRED', 'COORD', 'SUPINT', 'DESPACHO', 'GERENCIA'];   // DESPACHO = despacho (oficina, 0.50.0); INGRED = ingeniero de red, COORD = coordinador (oficina), SUPERVISOR = supervisor GTB (proveedor), SUPINT = supervisor interno
/* ---- 0.47 · Permisos por usuario (el mismo bloque va en Code.gs y en la app) ----
 * Cada cuenta tiene un nivel por permiso (0 = nada). El rol solo SUGIERE: su plantilla da el punto de partida y la
 * columna PERMISOS de USUARIOS guarda solo lo que se le cambió a esa persona. TOPES_ROL pone el máximo que un rol puede tener. */
const PERMISOS = [   // [clave, grupo, nombre, opciones (el índice es el nivel)]
  ['folVer', 'Folios', 'Ver folios', ['Su cuadrilla', 'Todos']],
  ['folCap', 'Folios', 'Capturar folios', ['No', 'Sí']],
  ['folCor', 'Folios', 'Corregir folios', ['No', 'Propios en plazo', 'Todos']],
  ['folBor', 'Folios', 'Borrar folios', ['No', 'Sí']],
  ['folXls', 'Folios', 'Descargar Excel', ['No', 'Sí']],
  ['desc', 'Folios', 'Descargar y compartir', ['Nada', 'Solo compartir', 'Descargar y compartir']],   // 0.50.1
  ['mas', 'Masivas', 'Masivas y meta del mes', ['No', 'Ver', 'Editar']],
  ['masAdm', 'Masivas', 'Ajustes de la meta e importar', ['No', 'Sí']],
  ['mdr', 'Masivas', 'Panel MDR', ['No', 'Sí']],
  ['masCond', 'Masivas', 'Condonados, índice y meta', ['No', 'Sí']],          // 0.51.1: solo sup. interno y administrador
  ['masPau', 'Masivas', 'Pausas de masivas', ['No', 'Ver y registrar']],          // 0.51.1: sup. interno, despacho, ing. de red y administrador
  ['docCap', 'Documentación', 'Documentar 2N', ['No', 'Sí']],
  ['docVer', 'Documentación', 'Ver lo documentado', ['Solo pendientes', 'Ver', 'Ver y descargar KMZ']],
  ['docEdit', 'Documentación', 'Corregir, borrar y cargar KMZ', ['No', 'Sí']],
  ['mapa', 'Documentación', 'Mapa', ['No', 'Sí']],
  ['proy', 'Proyectos', 'Proyectos y validación', ['No', 'Ver', 'Descargar', 'Editar']],
  ['prevVer', 'Preventivo', 'Ver preventivo', ['Su cuadrilla', 'Todo', 'Todo y descargar', 'Descargar y cargar ID']],
  ['prevCap', 'Preventivo', 'Registrar OTs y recorrido', ['No', 'Su cuadrilla', 'Todas y crear recorridos']],
  ['idrVer', 'Preventivo', 'Ver IDR', ['Los suyos', 'Todos']],
  ['idrCap', 'Preventivo', 'Reportar IDR', ['No', 'Reportar', 'Reportar y atender']],
  ['inv', 'Inventario', 'Inventario', ['No', 'Su cuadrilla', 'Ver todo', 'Todo (mover y mínimos)']],
  ['semanal', 'Reportes', 'Reporte semanal GTB', ['No', 'Sí']],
  ['repCoord', 'Reportes', 'Reportes de coordinación', ['No', 'Ver', 'Descargar']],
  ['lev', 'Campo', 'Levantamientos', ['No', 'Sí']],
  ['jump', 'Campo', 'Jumpeos', ['No', 'Ver', 'Editar']],
  ['tg', 'Campo', 'TENGIGA (cambio de GBIC)', ['No', 'Ver', 'Ver y corregir OT/OS', 'Stock y portal', 'Todo']],
  ['det', 'Despacho', 'Detenciones', ['No', 'Ver', 'Capturar']],
  ['detAdm', 'Despacho', 'Semáforo e importar (detenciones y RFC)', ['No', 'Sí']],   // 0.50.1
  ['cli', 'Despacho', 'Datos del cliente (nombre y teléfono)', ['No', 'Sí']],         // 0.50.1: solo despacho, ing. de red y administrador
  ['rfc', 'Despacho', 'RFC (ventanas de mantenimiento)', ['No', 'Ver', 'Asignar cuadrilla', 'Capturar']],
  ['ubi', 'Despacho', 'Ubicar falla y reincidencias', ['No', 'Ver', 'Cargar archivos']],   // 0.51.14
  ['sal1n', 'Documentación', 'Salidas del 1N', ['No', 'Ver', 'Validar']],
  ['infGer', 'Reportes', 'Informe del gerente', ['No', 'Lo publicado (gerencia)', 'Revisar y publicar']],   // 0.51.7: 1 = gerencia, 2 = administrador
  ['cat', 'Campo', 'Catálogos', ['No', 'Sí']],
  ['tablero', 'Pantalla', 'Tablero de escritorio', ['No', 'Sí']],
  ['usr', 'Administración', 'Usuarios', ['No', 'Gente de campo', 'Todos']],
  ['usrPerm', 'Administración', 'Ajustar permisos de otros', ['No', 'Sí']],
  ['usrDesp', 'Administración', 'Usuarios de despacho', ['No', 'Sí']],          // 0.51.6: solo ing. de red (y administrador)
  ['seg', 'Administración', 'Seguridad de cuentas', ['No', 'Sí']],
  ['avisos', 'Administración', 'Avisos de la app', ['No', 'Sí']]
];
const PERM_CLAVES = PERMISOS.map(p => p[0]);
const PERM_MAX = PERMISOS.reduce((o, p) => (o[p[0]] = p[3].length - 1, o), {});
const PLANTILLAS = {   // lo que cada rol hacía en la 0.46.1 (y lo que confirmó Patho el 29 nov 2026); 0.47.1: Mapa solo admin y sup. interno; 0.47.2: sup. interno edita masivas; 0.47.3: coordinador sin documentación ni proyectos; 0.48.0: TENGIGA (coordinador stock y portal, ing. de red OT/OS)
  ADMIN: PERM_MAX,
  SUPINT: { folVer: 1, folCap: 1, folCor: 2, folBor: 0, folXls: 1, mas: 2, mdr: 1, masCond: 1, masPau: 1, docCap: 1, docVer: 2, docEdit: 1, proy: 3, prevVer: 3, prevCap: 2,
    idrVer: 1, idrCap: 2, inv: 3, semanal: 1, repCoord: 2, lev: 1, jump: 2, cat: 1, tablero: 1, usr: 1, usrPerm: 1, mapa: 1, det: 1, rfc: 1, sal1n: 1, ubi: 2 },
  SUPERVISOR: { folVer: 1, folCap: 1, folCor: 1, folXls: 1, docCap: 1, prevVer: 2, idrVer: 1, inv: 3, semanal: 1, tablero: 1, rfc: 2 },   // 0.50.0: sup. GTB asigna la cuadrilla de las RFC   // 0.48.6: sin jumpeos (se le manda la info)
  INGRED: { folVer: 1, folXls: 1, mas: 1, mdr: 1, masPau: 1, docCap: 1, docVer: 2, docEdit: 1, proy: 3, prevVer: 3, idrVer: 1, inv: 2, semanal: 1, repCoord: 2, jump: 2, cat: 1, tablero: 1, tg: 2, det: 2, rfc: 3, sal1n: 2, detAdm: 1, cli: 1, usrDesp: 1, ubi: 2 },   // 0.51.6: administra los usuarios de despacho
  // 0.50.0: despacho (oficina, todo el distrito, abajo de ing. de red): detenciones, RFC, salidas del 1N y seguimiento de masivas
  DESPACHO: { folVer: 0, mas: 1, mdr: 1, masPau: 1, docVer: 1, prevVer: 1, idrVer: 1, jump: 1, tg: 2, tablero: 1, det: 2, rfc: 3, sal1n: 2, cli: 1, desc: 0, ubi: 1 },   // 0.50.1: sin descargas ni compartir (salvo mensaje al cliente y RFC)
  // 0.51.7: gerencia (escritorio, solo lectura, todo el distrito): masivas para ver, MDR e informe del gerente con lo publicado
  GERENCIA: { mas: 1, mdr: 1, infGer: 1, tablero: 1, desc: 0, ubi: 1 },
  COORD: { folVer: 1, folXls: 1, mdr: 1, prevVer: 3, idrVer: 1, inv: 2, semanal: 1, repCoord: 2, tablero: 1, tg: 3, det: 1, detAdm: 1, rfc: 1, ubi: 1 },   // 0.50.1: detenciones ver + semáforo e importar
  TECNICO: { folCap: 1, folCor: 1, docCap: 1, idrCap: 1, inv: 1, rfc: 1 },   // 0.50.0: la cuadrilla ve las RFC que le asignaron
  AUXILIAR: { folCap: 1, folCor: 1, docCap: 1, idrCap: 1, inv: 1, rfc: 1 },
  EXTERNO: { docCap: 1 },
  DEMO: PERM_MAX
};
const AREA_PREVENTIVO = { prevCap: 1, idrVer: 1, idrCap: 2 };   // cuadrillas de preventivo: sus OTs, su recorrido mensual y atender IDR
// 0.47.2: técnico y auxiliar de preventivo tienen plantilla propia: preventivo, recorrido e IDR (sin documentación ni folios)
const PLANTILLA_PREV = { prevCap: 1, idrVer: 1, idrCap: 2, inv: 1 };   // 0.47.3: preventivo solo registra OTs (sin folios)
const ROLES_AREA = ['TECNICO', 'AUXILIAR', 'SUPERVISOR'];
const SOLO_ADMIN = { usr: 1, seg: 0, avisos: 0, masAdm: 0, infGer: 0, folBor: 0 };   // 0.50.1: solo el administrador borra folios (los demás solicitan)   // 0.50.0: informe del gerente solo administrador    // máximo para quien no es administrador
const SIN_FOLIOS = ['folVer', 'folCap', 'folCor', 'folBor', 'folXls'];   // 0.51.7
const sinFolios_ = u => !!u && u.rol === 'DESPACHO';   // 0.52.0: gerencia ya puede entrar a Folios si el administrador se lo ajusta
function topesRol_(rol) {
  if (rol === 'ADMIN' || rol === 'DEMO') return PERM_MAX;
  if (rol === 'EXTERNO') return { docCap: 1, desc: 2 };         // póliza: solo documenta 2N
  const t = Object.assign({}, PERM_MAX, SOLO_ADMIN);
  if (['SUPINT', 'INGRED', 'COORD', 'DESPACHO', 'GERENCIA'].indexOf(rol) < 0) { t.usr = 0; t.usrPerm = 0; }   // 0.51.5: el administrador elige quién da de alta gente de campo (sup. interno por omisión; también ing. de red, coordinación o despacho si se le ajusta)
  if (rol === 'SUPERVISOR') t.jump = 0;                          // 0.48.6: supervisor GTB sin jumpeos
  if (rol === 'DESPACHO') SIN_FOLIOS.forEach(k => { t[k] = 0; });   // 0.51.7: despacho no entra a Folios
  if (rol === 'GERENCIA') t.infGer = 1;   // 0.52.0: gerencia sin candado de solo lectura; arranca con su plantilla y el administrador decide qué más (Puebla: el gerente de PE hace de coordinador)
  if (['DESPACHO', 'INGRED', 'COORD', 'GERENCIA'].indexOf(rol) < 0) t.cli = 0;       // 0.50.1: datos del cliente solo despacho, ing. de red y administrador
  if (rol !== 'INGRED') t.usrDesp = 0;                           // 0.51.6: usuarios de despacho: solo ing. de red y administrador
  if (rol !== 'SUPINT') t.masCond = 0;                           // 0.51.1: condonados solo sup. interno y administrador
  if (['SUPINT', 'DESPACHO', 'INGRED', 'COORD', 'GERENCIA'].indexOf(rol) < 0) t.masPau = 0;   // 0.51.1: pausas: quien las registra, sup. interno y administrador
  return t;
}
function plantillaRol_(rol, area) {
  const prevCampo = area === 'PREVENTIVO' && (rol === 'TECNICO' || rol === 'AUXILIAR');
  const b = Object.assign({}, prevCampo ? PLANTILLA_PREV : (PLANTILLAS[rol] || {}));
  if (!prevCampo && area === 'PREVENTIVO' && ROLES_AREA.indexOf(rol) >= 0) Object.keys(AREA_PREVENTIVO).forEach(k => { b[k] = Math.max(b[k] || 0, AREA_PREVENTIVO[k]); });
  if (b.desc === undefined) b.desc = 2;                          // 0.50.1: descargar y compartir como antes (despacho: nada)
  const out = {}; PERM_CLAVES.forEach(k => { out[k] = b[k] || 0; }); return out;
}
// Ajustes guardados antes de la 0.47 (oficina: folios, docs, proyectos, prev, inventario, reporte, masivas en 0-3) al formato nuevo
function ajustesViejos_(ex, rol) {
  const o = {}, n = k => Math.max(0, Math.min(3, Number(ex[k]) || 0)), h = k => ex[k] !== undefined;
  if (h('folios')) { o.folVer = n('folios') >= 1 ? 1 : 0; o.folXls = n('folios') >= 2 ? 1 : 0; }
  if (h('docs')) { const d = n('docs'); o.docCap = d >= 1 ? 1 : 0; o.docVer = Math.min(d, 2); o.docEdit = d >= 3 ? 1 : 0; if (rol === 'INGRED') o.jump = d >= 3 ? 2 : d >= 1 ? 1 : 0; }
  if (h('proyectos')) o.proy = n('proyectos');
  if (h('prev')) { o.prevVer = n('prev') >= 2 ? 3 : n('prev'); o.idrVer = n('prev') >= 1 ? 1 : 0; }
  if (h('inventario')) o.inv = n('inventario') === 0 ? 0 : n('inventario') < 3 ? 2 : 3;
  if (h('reporte')) { o.semanal = n('reporte') >= 2 ? 1 : 0; o.repCoord = n('reporte'); if (o.repCoord > 2) o.repCoord = 2; }
  if (h('masivas')) o.mas = Math.min(n('masivas'), 1);
  return o;
}
function leerAjustes_(u) {
  let ex = {};
  try { ex = typeof u.permisosExtra === 'string' ? JSON.parse(u.permisosExtra || '{}') : (u.permisosExtra || {}); } catch (e) {}
  if (!ex || typeof ex !== 'object') ex = {};
  const viejo = ['folios', 'docs', 'proyectos', 'prev', 'inventario', 'reporte', 'masivas'].some(k => ex[k] !== undefined);
  const aj = viejo ? ajustesViejos_(ex, u.rol) : {};
  PERM_CLAVES.forEach(k => { if (!viejo && ex[k] !== undefined && isFinite(Number(ex[k]))) aj[k] = Number(ex[k]); });
  return aj;
}
// Permisos finales de una cuenta: plantilla de su rol + sus ajustes, sin pasar el tope del rol
function permisos_(u) {
  if (!u) return {};
  const base = plantillaRol_(u.rol, u.area), aj = leerAjustes_(u), tope = topesRol_(u.rol), out = {};
  PERM_CLAVES.forEach(k => { const v = aj[k] !== undefined ? aj[k] : base[k]; out[k] = Math.max(0, Math.min(tope[k] || 0, Math.round(v) || 0)); });
  return out;
}
// Solo lo distinto de la plantilla (lo que se guarda en la columna PERMISOS)
function ajustesDe_(rol, area, perm) {
  const base = plantillaRol_(rol, area), tope = topesRol_(rol), out = {};
  PERM_CLAVES.forEach(k => { if (!perm || perm[k] === undefined || !isFinite(Number(perm[k]))) return;
    const v = Math.max(0, Math.min(tope[k] || 0, Math.round(Number(perm[k])))); if (v !== base[k]) out[k] = v; });
  return out;
}
const nivel_ = (u, k) => ((u && (u.permisos && u.permisos.folVer !== undefined ? u.permisos : permisos_(u))) || {})[k] || 0;
/* ---- fin del bloque de permisos ---- */
const oficina_ = u => u.rol === 'INGRED' || u.rol === 'COORD' || u.rol === 'DESPACHO';
const puede_ = (u, k, n) => nivel_(u, k) >= (n === undefined ? 1 : n);
function exige_(u, k, n, msg) { if (!puede_(u, k, n)) throw new Error(msg || 'Tu usuario no tiene permiso para esto.'); }   // DEMO = ve todo, no guarda nada   // EXTERNO = póliza / proveedores: solo documentan 2N
const PREFIJOS = { TECNICO: 'T', AUXILIAR: 'AX', SUPERVISOR: 'S', ADMIN: 'A', EXTERNO: 'E', DEMO: 'D', INGRED: 'IR', COORD: 'C', SUPINT: 'SI', DESPACHO: 'DS', GERENCIA: 'G' };   // para el ID de usuarios nuevos
const MAX_INTENTOS = 5;          // PIN incorrecto: después de estos intentos se bloquea 15 minutos
const DIAS_FOLIOS = 30;          // la app muestra los folios de estos últimos días
const MAX_FOLIOS = 400;          // y como máximo estos

// Reporte semanal de material (formato GTB "Sem NN - <distrito> AAAA"). 0.51.15: el distrito sale de Datos del distrito (Catálogos), ya no del código.
const CARPETA_REPORTES = 'Folios FO · Reportes semanales';
// [columna del reporte, encabezado en Hoja 1]   (caja = cierre: MEXFO = Caja 1N, MINI MEXFO = Caja 12H 24H)
const MATERIAL_REPORTE = [['FO 24H', 'FO 24H'], ['FO 96H', 'FO 96'], ['Acero', 'ACERO'], ['Caja 2N', 'CIERRE 2N'],
  ['Caja 1N', 'CIERRE TIPO MEXFO'], ['Caja 12H 24H', 'CIERRE TIPO MINI MEXFO'], ['Splitter 1N 1X8', 'SP 1N 1:8'],
  ['Splitter 2N 1X8', 'SP 2N 1:8'], ['Splitter 2N 1X16', 'SP 2N 1:16'], ['Raquetas', 'RAQUETAS'], ['Etiquetas', 'ETIQUETAS'], ['Acopladores', 'ACOPLADORES']];
// Causas escritas distinto en el catálogo del reporte (lo demás solo pierde acentos)
const FALLA_REPORTE = { 'BOTE EN MALA ESTADO': 'BOTE EN MAL ESTADO', 'FALLA DE ENERGIA': 'FALTA DE ENERGIA', 'TRABAJOS DE OTRO CARRIER': 'TRABAJO DE OTRO CARRIER (OTROS)',
  'NO DETERMINADA POR PERSONAL': 'NO DETERMINADO POR EL PERSONAL', 'FENOMENO NATURAL HURACAN': 'FENOMENO NATURAL (HURACAN)', 'FENOMENO NATURAL SISMO': 'FENOMENO NATURAL (SISMO)',
  'TRABAJOS DE CARRIER TELMEX': 'TRABAJO DE OTRO CARRIER (TELMEX)', 'TRABAJOS DE CARRIER ATT': 'TRABAJO DE OTRO CARRIER (ATT)', 'TRABAJOS DE CARRIER BESTEL': 'TRABAJO DE OTRO CARRIER (BESTEL)',
  'TRABAJOS DE CARRIER MEGACABLE': 'TRABAJO DE OTRO CARRIER (MEGACABLE)', 'TRABAJOS DE CARRIER SKY': 'TRABAJO DE OTRO CARRIER (SKY)', 'TRABAJOS DE CARRIER OTROS': 'TRABAJO DE OTRO CARRIER (OTROS)',
  'TRABAJOS DE CARRIER AXTEL': 'TRABAJO DE OTRO CARRIER (OTROS)', 'TRABAJOS DE CARRIER IZZI': 'TRABAJO DE OTRO CARRIER (OTROS)', 'FALLA POR RED DE DISTRITO': 'FALLA POR RED DE DTTO' };
// Rango de columnas de Hoja 1 con trabajos (conceptos) y materiales, para las sugerencias
const PRIMER_TRABAJO = 'CAB-024 (MANTENIMINETO A CIERRE AEREO)', ULTIMO_TRABAJO = 'ACO010 (EMPALMES)';
const PRIMER_MATERIAL = 'FO 96', ULTIMO_MATERIAL = 'HERRAJES TIPO "TANJENTE"';

/* ---------- Menú en el Sheets ---------- */
function onOpen() {
  SpreadsheetApp.getUi().createMenu('NODO')
    .addItem('1. Preparar hojas (solo la primera vez)', 'prepararHojas')
    .addItem('Generar PIN para usuarios sin PIN', 'generarPines')
    .addItem('Actualizar causas de daño a la lista vigente', 'actualizarCausas')
    .addSeparator()
    .addItem('Generar reporte de la semana pasada', 'reporteSemanaPasada')
    .addItem('Enviarme el reporte cada lunes por correo', 'activarReporteLunes')
    .addSeparator()
    .addItem('Telegram: 1. Conectar el bot', 'telegramConectar')
    .addItem('Telegram: 2. Elegir el chat y probar', 'telegramProbar')
    .addItem('Telegram: 3. Avisos de material (bajo mínimo, negativo y viernes)', 'telegramDiario')
    .addSeparator()
    .addItem('Documentación: escribir direcciones que falten', 'rellenarDirecciones')
    .addItem('Detenciones: borrar cada día los datos de clientes vencidos (7 días)', 'activarBorradoClientes')
    .addSeparator()
    .addItem('Logotipo de la app: abrir la carpeta', 'carpetaMarca')
    .addSeparator()
    .addItem('Respaldar ahora', 'respaldarAhora')
    .addItem('Respaldar cada domingo (guarda 12 copias)', 'activarRespaldo')
    .addSeparator()
    .addItem('Seguridad: proteger todos los PIN', 'protegerPines')
    .addItem('Seguridad: reiniciar verificación en dos pasos de alguien', 'reiniciarDosPasos')
    .addItem('Seguridad: avisos a mi chat privado de Telegram', 'telegramChatSeguridad')
    .addItem('Seguridad: resumen diario por Telegram', 'activarResumenSeguridad')
    .addItem('Fotos: dejar privadas las nuevas', 'fotosPrivadas')
    .addItem('Fotos: volver a compartir las nuevas por enlace', 'fotosConEnlace')
    .addItem('Fotos: hacer privadas las que ya están en Drive', 'privatizarFotosViejas')
    .addToUi();
}

/* ---------- Preparación ---------- */
// Columnas de datos al final de Hoja 1 que no son de control: se agregan solas la primera vez que llegan
const COLUMNAS_DATO_ = ['CLUSTER EXACTO', 'DETENCION'];   // 0.50.0: DETENCION = SI cuando el folio viene de una detención   // 0.47.3: BRAZO e ID IDR ya no (preventivo no llena folios); si ya existen en la hoja se quedan vacías
function prepararHojas() {
  const ss = SpreadsheetApp.getActive();
  const hoja = ss.getSheetByName(HOJA_FOLIOS);
  if (!hoja) throw new Error('No encuentro la hoja "' + HOJA_FOLIOS + '"');

  // 1) Columnas nuevas al final de Hoja 1
  let enc = encabezados_(hoja);
  const faltan = COLUMNAS_NUEVAS.filter(c => indice_(enc, c) < 0);
  if (faltan.length) hoja.getRange(1, enc.length + 1, 1, faltan.length).setValues(seguro_([faltan]));
  enc = encabezados_(hoja);
  const faltanDato = COLUMNAS_DATO_.filter(c => indice_(enc, c) < 0);   // 0.47.2: columnas de datos que la app llena (preventivo)
  if (faltanDato.length) { hoja.getRange(1, enc.length + 1, 1, faltanDato.length).setValues(seguro_([faltanDato])).setFontWeight('bold'); enc = encabezados_(hoja); }

  // 2) ID único para los folios que ya existen (también sirve como llave en AppSheet)
  const n = hoja.getLastRow() - 1;
  if (n > 0) {
    const cId = indice_(enc, 'ID') + 1, cFol = indice_(enc, 'FOLIO/OS') + 1;
    const ids = hoja.getRange(2, cId, n, 1).getValues(), fol = hoja.getRange(2, cFol, n, 1).getValues();
    for (let i = 0; i < n; i++) if (!ids[i][0] && fol[i][0] !== '') ids[i][0] = Utilities.getUuid();
    hoja.getRange(2, cId, n, 1).setValues(seguro_(ids));
  }

  // 3) USUARIOS, sembrada con los técnicos de DESPLEGABLES y su último teléfono usado
  if (!ss.getSheetByName('USUARIOS')) {
    const u = ss.insertSheet('USUARIOS');
    u.getRange(1, 1, 1, 7).setValues(seguro_([['ID', 'NOMBRE', 'ROL', 'CUADRILLA', 'TELEFONO', 'PIN', 'ACTIVO']]));
    const nombres = columnaDe_(ss.getSheetByName('DESPLEGABLES'), 'TECNICO QUE ATIENDE');
    const tel = telefonosHistoricos_(hoja);
    const filas = nombres.map((nom, i) => ['T' + ('0' + (i + 1)).slice(-2), nom.toUpperCase(), 'TECNICO', '', tel[nom] || '', pin_(), 'SI']);
    filas.push(['S01', 'SUPERVISOR PROVEEDOR', 'SUPERVISOR', '', '', pin_(), 'SI']);
    filas.push(['A01', 'ADMINISTRADOR', 'ADMIN', '', '', pin_(), 'SI']);
    u.getRange(2, 1, filas.length, 7).setValues(seguro_(filas));
    u.getRange('E:F').setNumberFormat('@');
    u.setFrozenRows(1);
  }

  // 4) LISTAS para los desplegables de la app (se editan aquí, sin tocar código)
  if (!ss.getSheetByName('LISTAS')) {
    const l = ss.insertSheet('LISTAS');
    const d = ss.getSheetByName('DESPLEGABLES');
    const causas = CAUSAS_VIGENTES.concat(CAUSAS_OPERACION);
    const listas = {
      AREA: ['DISTRITO', 'CORE'],
      FALLA: ['AFECTACIÓN MASIVA', 'SATURACIÓN', 'ATENUACIÓN', 'SPLITTER SIN POTENCIA', 'PUERTOS DAÑADOS', 'RFC'],
      CAUSA: causas,
      TIPO_MANT: ['CORRECTIVO', 'PREVENTIVO'],
      PROVEEDOR: columnaDe_(d, 'PROVEEDOR'),
      POTENCIA: ['Low', 'Sin potencia', 'Activos', 'Atenuado']
    };
    const filas = [];
    Object.keys(listas).forEach(k => listas[k].forEach(v => filas.push([k, v])));
    l.getRange(1, 1, 1, 2).setValues(seguro_([['LISTA', 'VALOR']]));
    l.getRange(2, 1, filas.length, 2).setValues(seguro_(filas));
    l.setFrozenRows(1);
  }

  // 5) Historial de cambios
  if (!ss.getSheetByName('LOG_CAMBIOS')) {
    const g = ss.insertSheet('LOG_CAMBIOS');
    g.getRange(1, 1, 1, 8).setValues(seguro_([['FECHA', 'ID_FOLIO', 'FOLIO/OS', 'USUARIO', 'ACCION', 'CAMPO', 'ANTES', 'DESPUES']]));
    g.setFrozenRows(1);
  }
  SpreadsheetApp.getUi().alert('Listo. Revisa la hoja USUARIOS: asigna CUADRILLA, corrige nombres y reparte los PIN.');
}

function actualizarCausas() {           // reemplaza las filas CAUSA de LISTAS por la lista vigente
  const l = hoja_('LISTAS'), v = l.getDataRange().getValues();
  const otras = v.slice(1).filter(r => r[0] !== 'CAUSA' && r[0] !== '');
  const filas = otras.concat(CAUSAS_VIGENTES.concat(CAUSAS_OPERACION).map(c => ['CAUSA', c]));
  l.getRange(2, 1, Math.max(v.length - 1, 1), 2).clearContent();
  l.getRange(2, 1, filas.length, 2).setValues(seguro_(filas));
  CacheService.getScriptCache().remove('sugerencias_v3');
  SpreadsheetApp.getUi().alert('Listo: ' + CAUSAS_VIGENTES.length + ' causas vigentes + SATURACIÓN y RFC en LISTAS.');
}
function generarPines() {             // 0.53.0: el PIN nuevo se muestra una vez y en la hoja queda solo su huella
  const u = SpreadsheetApp.getActive().getSheetByName('USUARIOS');
  const v = u.getDataRange().getValues(), dados = [];
  for (let i = 1; i < v.length; i++) if (v[i][0] && !v[i][5]) { const p = pinAzar_(String(v[i][2]).toUpperCase()); u.getRange(i + 1, 6).setNumberFormat('@').setValue(seguro_(huellaPin_(String(v[i][0]), p))); dados.push(v[i][0] + ' · ' + v[i][1] + ': ' + p); }
  SpreadsheetApp.getUi().alert(dados.length ? 'Anota y entrega estos PIN (no se vuelven a mostrar; en la hoja queda solo su huella):\n\n' + dados.join('\n') : 'Todos los usuarios ya tienen PIN.');
}

/* ---------- Puerta de entrada de la app ---------- */
function doGet() {
  return json_({ ok: true, mensaje: 'Servidor de NODO activo' });
}

// 0.51.7: gerencia es solo de consulta (lista cerrada de acciones); despacho y gerencia no tocan folios
const ACCIONES_GERENCIA = ['config', 'registrar', 'privacidad', 'prefs', 'guardarPrefs', 'guardarReporte', 'cambiarPin', 'mdr', 'masivas', 'coberturas', 'infGer', 'reincidencias', 'cuentasQrInfo', 'cuentasQrBuscar', 'redIndice', 'cierresRed', 'resolverMapa'];   // 0.51.14: + ubicar falla y reincidencias (solo consulta)
const ACCIONES_FOLIOS = ['folios', 'guardarFolio', 'foliosRango', 'borrarFolio', 'solicitarBorrado', 'masivaParaFolio'];
let TOKEN_NUEVO_ = null;                   // llave renovada que viaja en la respuesta
function doPost(e) {
  TOKEN_NUEVO_ = null;
  try {
    const crudo = (e && e.postData && e.postData.contents) || '';
    const req = JSON.parse(crudo); limiteTamano_(req, crudo);
    if (req.accion === 'config' && !req.token) return json_({ ok: true, config: configPublica_() });
    if (req.accion === 'marca' && !req.token) return json_(marca_(String(req.v || '')));
    if (verMenor_(req.version, VERSION_MINIMA)) throw errorCod_('Hay una versión nueva de la app: ciérrala y vuelve a abrirla para actualizar.', 'version');
    if (req.accion === 'login') return json_(login_(req));
    const user = sesion_(req);
    user.permisos = permisos_(user);
    if (user.rol === 'GERENCIA' && !Object.keys(leerAjustes_(user)).length && ACCIONES_GERENCIA.indexOf(String(req.accion)) < 0) throw new Error('Gerencia es solo de consulta.');   // 0.51.7; 0.52.0: solo mientras el administrador no le ajuste permisos
    if (sinFolios_(user) && ACCIONES_FOLIOS.indexOf(String(req.accion)) >= 0) throw new Error('Tu perfil no entra a Folios.');      // 0.51.7: despacho
    if (user.renovar) TOKEN_NUEVO_ = emitirToken_(user, String(req.disp), false);
    if (req.accion === 'config') return json_({ ok: true, config: leerConfig_(user), servidor: VERSION_SERVIDOR });   // 0.51.10: la app avisa si el Code.gs publicado está atrasado
    if (req.accion === 'registrar') return json_(registrarEvento_(user, req));
    if (req.accion === 'privacidad') { props_().setProperty('PRIV_' + user.id, PRIVACIDAD_VERSION); bitacora_(user, 'PRIVACIDAD', 'Aceptó el aviso de privacidad v' + PRIVACIDAD_VERSION, req.disp, req.version); return json_({ ok: true }); }
    if (req.accion === 'prefs') return json_({ ok: true, prefs: leerPrefs_(user) });
    if (req.accion === 'guardarPrefs') return json_(guardarPrefs_(user, req.prefs));
    if (req.accion === 'foto') return json_(fotoSegura_(user, req.id));
    if (req.accion === 'dispositivos') { soloAdmin_(user); return json_({ ok: true, dispositivos: leerDisp_() }); }
    if (req.accion === 'estadoDispositivo') return json_(cambiarEstadoDisp_(user, String(req.dispositivo || ''), String(req.id || ''), String(req.estado || '')));
    if (req.accion === 'cerrarSesiones') return json_(cerrarSesiones_(user, String(req.id || ''), !!req.borrar));
    if (req.accion === 'reiniciarDosPasos') return json_(reiniciarDosPasos_(user, String(req.id || '')));
    if (req.accion === 'reportes') return json_({ ok: true, reportes: listarReportes_(user) });
    if (req.accion === 'guardarReporte') return json_(guardarReporte_(user, req.reporte || {}, req.foto));
    if (req.accion === 'cambiarPin') return json_(cambiarPin_(user, req));
    if (req.accion === 'proyectos') { exige_(user, 'proy', 1, 'Tu usuario no tiene acceso a proyectos.'); return json_({ ok: true, proyectos: leerJson_(hojaProy_(), 6), incidencias: leerJson_(hojaInc_(), 12) }); }
    if (req.accion === 'guardarProyecto') { exige_(user, 'proy', 3, 'Tu usuario no puede modificar proyectos.'); return json_(guardarProyecto_(req.proyecto || {})); }
    if (req.accion === 'guardarIncidencia') { exige_(user, 'proy', 3, 'Tu usuario no puede modificar proyectos.'); return json_(guardarIncidencia_(req.incidencia || {}, req.foto, req.fotoCorr)); }
    if (req.accion === 'fotosInc') { exige_(user, 'proy', 1, 'Tu usuario no tiene acceso a proyectos.'); return json_({ ok: true, fotos: (req.ids || []).slice(0, 60).map(id => ({ id: id, b64: esArchivoNodo_(id) ? b64DeArchivo_(id) : '' })) }); }
    if (req.accion === 'adjuntarActa') { exige_(user, 'proy', 3, 'Tu usuario no puede modificar proyectos.'); return json_(adjuntarActa_(req)); }
    if (req.accion === 'condMarcar') { exige_(user, 'masCond', 1, 'Solo el supervisor interno y el administrador deciden las posibles condonadas.'); return json_(condMarcar_(req, user)); }   // 0.51.14
    if (req.accion === 'condonacionReal') { exige_(user, 'masCond', 1, 'Solo el supervisor interno y el administrador capturan condonados.'); return json_(condonacionReal_(req, user)); }   // 0.51.13
    if (req.accion === 'mdr') { exige_(user, 'mdr', 1, 'Tu usuario no ve el MDR.'); return json_(mdr_(String(req.anio || ''), user)); }
    if (req.accion === 'importarMasivas') { exige_(user, 'masAdm', 1, 'Solo el administrador puede hacer esto.'); return json_(importarMasivas_(req.masivas || [])); }
    if (req.accion === 'masivaParaFolio') return json_(masivaParaFolio_(String(req.folio || '')));
    if (req.accion === 'jumpeos') return json_(listarJumpeos_(user));
    if (req.accion === 'guardarJumpeo') return json_(guardarJumpeo_(user, req.jumpeo || {}, req.foto));
    if (req.accion === 'tengiga') return json_(listarTengiga_(user, req.desde));
    if (req.accion === 'detenciones') return json_(listarDetenciones_(user));
    if (req.accion === 'detencionesRango') return json_(detencionesRango_(user, req));   // 0.51.10: Ver anteriores
    if (req.accion === 'guardarDetenciones') return json_(guardarDetenciones_(user, req));
    if (req.accion === 'rfc') return json_(listarRfc_(user));
    if (req.accion === 'importarRfc') return json_(importarRfc_(user, req));                 // 0.50.1
    if (req.accion === 'detSemaforo') return json_(guardarSemaforoDet_(user, req));          // 0.50.1
    if (req.accion === 'verCliente') return json_(verCliente_(user, req));                   // 0.50.1
    if (req.accion === 'porAtender') return json_(listarPa_(user));                          // 0.50.1
    if (req.accion === 'folioHallazgo') return json_(folioHallazgo_(user, req));             // 0.50.1
    if (req.accion === 'solicitarBorrado') return json_(solicitarBorrado_(user, req));       // 0.50.1
    if (req.accion === 'solicitudesBorrado') return json_(listarSolBorrado_(user));          // 0.50.1
    if (req.accion === 'resolverBorrado') return json_(resolverBorrado_(user, req));         // 0.50.1
    if (req.accion === 'guardarRfc') return json_(guardarRfc_(user, req));
    if (req.accion === 'salidas1n') return json_(listarSalidas_(user));
    if (req.accion === 'guardarSalidas1n') return json_(guardarSalidas_(user, req));
    if (req.accion === 'dfo') return json_(listarDfo_(user, String(req.qrVer || '')));
    if (req.accion === 'guardarDfo') return json_(guardarDfo_(user, req));
    if (req.accion === 'notaDfo') return json_(notaDfo_(user, req));       // 0.52.0
    if (req.accion === 'importarDfo') return json_(importarDfo_(user, req));
    if (req.accion === 'importarQr') return json_(importarQr_(user, req));
    if (req.accion === 'cuentasQrSubir') { exige_(user, 'ubi', 2, 'Tu usuario no carga el archivo de cuentas.'); return json_(cuentasQrSubir_(user, req)); }   // 0.51.14
    if (req.accion === 'cuentasQrBuscar') { exige_(user, 'ubi', 1, 'Tu usuario no usa Ubicar falla.'); return json_(cuentasQrBuscar_(req)); }          // 0.51.14
    if (req.accion === 'cuentasQrInfo') { exige_(user, 'ubi', 1, 'Tu usuario no usa Ubicar falla.'); return json_(cuentasQrInfo_()); }                // 0.51.14
    if (req.accion === 'soportesSubir') { exige_(user, 'ubi', 2, 'Tu usuario no carga soportes.'); return json_(soportesSubir_(user, req)); }         // 0.51.14
    if (req.accion === 'reincidencias') { exige_(user, 'ubi', 1, 'Tu usuario no ve reincidencias.'); return json_(reincidencias_(req)); }             // 0.51.14
    if (req.accion === 'guardarDistrito') { soloAdmin_(user); return json_(guardarDistrito_(user, req.distrito || {})); }   // 0.51.15
    if (req.accion === 'redSubir') { soloAdmin_(user); return json_(redSubir_(user, req)); }                                // 0.51.15
    if (req.accion === 'redIndice') return json_(redIndice_(String(req.ver || '')));                                     // 0.51.15
    if (req.accion === 'cierresRed') return json_(cierresRed_(user));                                                     // 0.53.0
    if (req.accion === 'guardarCierreRed') return json_(guardarCierreRed_(user, req));                                    // 0.53.0
    if (req.accion === 'resolverMapa') return json_(resolverMapa_(req));                                                   // 0.53.0
    if (req.accion === 'colonias') return json_(colonias_(user));
    if (req.accion === 'guardarTengiga') return json_(guardarTengiga_(user, req));
    if (req.accion === 'tgAplicarCliente') return json_(tgAplicarCliente_(user, req));      // 0.51.2
    if (req.accion === 'direccion') return json_({ ok: true, direccion: direccion_(req.coords) });
    if (req.accion === 'docs') return json_(docsPara_(user));
    if (req.accion === 'guardarDoc') return json_(guardarDoc_(user, req.doc || {}, req.foto));
    if (req.accion === 'porDocumentar') return json_(porDocumentar_(user));
    if (req.accion === 'documentarDeFolios') return json_(documentarDeFolios_(user, req.ids || [], req.ajustes || {}));
    if (req.accion === 'descartarDeFolio') return json_(descartarDeFolio_(user, req.id, req.motivo));
    if (req.accion === 'levantamientos') return json_(levantamientos_(user));
    if (req.accion === 'levantamiento') return json_(levantamiento_(user, req.id));
    if (req.accion === 'guardarLev') return json_(guardarLev_(user, req.lev || {}));
    if (req.accion === 'fotoLev') return json_(fotoLev_(user, req.id, req.punto, req.foto));
    if (req.accion === 'borrarLev') return json_(borrarLev_(user, req.id));
    if (req.accion === 'guardarRutaGps') return json_(guardarRutaGps_(user, req.ruta || {}));   // 0.51.16
    if (req.accion === 'rutasGps') return json_(rutasGps_(user, req));                         // 0.51.16
    if (req.accion === 'guardarRutas') return json_(guardarRutas_(user, req.capa, req.rutas));
    if (req.accion === 'guardarIng') return json_(guardarIng_(user, req.id, req.ing || {}));
    if (req.accion === 'borrarDoc') return json_(borrarDoc_(user, req.id, req.motivo));
    if (req.accion === 'capaDatos') return json_(capaDatos_(user, req.capa, req.archivo));
    if (req.accion === 'cargarCapa') return json_(cargarCapa_(user, req));
    if (user.rol === 'EXTERNO') throw new Error('Tu usuario solo puede documentar 2N.');
    if (req.accion === 'inventario') return json_(inventario_(user));
    if (req.accion === 'guardarMov') return json_(guardarMov_(user, req.mov || {}));
    if (req.accion === 'guardarMinimos') return json_(guardarMinimos_(user, req.minimos || {}));
    if (req.accion === 'confirmarMov') return json_(confirmarMov_(user, req.id));
    if (req.accion === 'foliosRango') return json_(foliosRango_(user, String(req.desde || ''), String(req.hasta || '')));   // 0.51.5: Excel completo
    if (req.accion === 'folios') return json_({ ok: true, folios: listarFolios_(user), borrados: idsBorrados_(), solBorrado: idsSolBorrado_() });
    if (req.accion === 'borrarFolio') { exige_(user, 'folBor', 1, 'Solo el administrador borra folios; pide el borrado.'); return json_(borrarFolio_(user, req.id, req.motivo, { regresarPI: !!req.regresarPI, motivoPI: req.motivoPI })); }
    if (req.accion === 'preventivo') return json_({ ok: true, ots: listarPrev_(user) });
    if (req.accion === 'guardarPrev') return json_(guardarPrev_(user, req.ot || {}, req.fotos || {}));
    if (req.accion === 'recorridos') return json_({ ok: true, lista: leerRec_() });
    if (req.accion === 'guardarRecorrido') return json_(guardarRecorrido_(user, req.recorrido || {}));
    if (req.accion === 'marcarBrazo') return json_(marcarBrazo_(user, req.id, req.brazo, req.estado, req.cuando));
    if (req.accion === 'cierreRecorrido') return json_(cierreRecorrido_(user, req.id));
    if (req.accion === 'idsRecorrido') return json_(idsRecorrido_(user, req.id, req.ids || {}, req.orden || []));
    if (req.accion === 'miniaturas') return json_(miniaturas_(user, req.ids || []));
    if (req.accion === 'idr') { if (!reportaIdr_(user) && !puede_(user, 'idrVer', 1)) throw new Error('No tienes acceso a IDR.'); return json_({ ok: true, lista: leerIdr_().filter(i => atiendeIdr_(user) || puede_(user, 'idrVer', 1) || i.capturo === user.id) }); }
    if (req.accion === 'guardarIdr') return json_(guardarIdr_(user, req.idr || {}, req.foto));
    if (req.accion === 'guardarLista') { exigeCatalogo_(user); return json_(guardarLista_(req.clave, req.valores)); }
    if (req.accion === 'guardarListas') return json_(guardarListas_(user, req.cambios || {}));
    if (req.accion === 'renombrarLista') return json_(renombrarLista_(user, req));            // 0.51.16
    if (req.accion === 'guardarClusters') return json_(guardarClusters_(user, req.clusters || {}));
    if (req.accion === 'guardarCoberturas') return json_(guardarCoberturas_(user, req));
    if (req.accion === 'coberturas') return json_(coberturas_());
    if (req.accion === 'masivas') { exige_(user, 'mas', 1, 'Tu usuario no tiene acceso a masivas.'); return json_({ ok: true, masivas: listarMasivas_(user) }); }
    if (req.accion === 'guardarMasiva') { exige_(user, 'mas', 1, 'Tu usuario no tiene acceso a masivas.'); return json_(guardarMasiva_(req.masiva, user)); }   // 0.51.1: con mas 1 solo pausas (masPau)
    if (req.accion === 'difMasivas') return json_(difMasivas_(user));                        // 0.51.1
    if (req.accion === 'descartarDifMasiva') return json_(descartarDifMasiva_(user, req));   // 0.51.7
    if (req.accion === 'infGer') return json_(infGer_(user));                                // 0.51.7
    if (req.accion === 'infGerPublicar') return json_(infGerPublicar_(user, req));           // 0.51.7
    if (req.accion === 'notaDifMasiva') return json_(notaDifMasiva_(user, req));             // 0.51.1
    if (req.accion === 'reporteSemanal') { exige_(user, 'semanal', 1, 'Tu usuario no ve el reporte semanal.'); return json_(reporteSemanal_(req.anio, req.semana, true)); }
    if (req.accion === 'guardarFolio') return json_(guardarFolio_(user, req.folio));
    if (req.accion === 'usuarios') {
      if (puede_(user, 'usr', 2) && user.rol === 'ADMIN') return json_({ ok: true, usuarios: usuariosAdmin_() });
      const roles = rolesQueAdministra_(user); if (!roles.length) throw new Error('Solo el administrador puede hacer esto.');   // sup. interno: gente de campo; ing. de red: despacho (0.51.6); sin seguridad ni teléfonos
      return json_({ ok: true, usuarios: usuarios_().filter(u => roles.indexOf(u.rol) >= 0)
        .map(u => Object.assign({ ...publico_(u), activo: u.activo, tienePin: !!u.pin, pinProtegido: String(u.pin).indexOf('H1$') === 0 },
          u.rol === 'DESPACHO' ? { dosPasos: !!props_().getProperty('TOTP_' + u.id) } : {})) }); }
    if (req.accion === 'guardarUsuario') return json_(guardarUsuario_(user, req.datos || {}));
    return json_({ ok: false, error: 'Acción desconocida' });
  } catch (err) {
    return json_(Object.assign({ ok: false, error: String(err.message || err), codigo: err.codigo || '' }, err.extra || {}));
  }
}

/* ---------- Configuración que descarga la app ---------- */
function configPublica_() {              // sin sesión: solo nombres para la pantalla de entrada
  const d = datosDistrito_();
  return { usuarios: [], publica: true, distrito: { nombre: d.nombre || '', encabezado: d.encabezado || '' } };     // desde la 0.41 no hay lista: cada quien escribe su usuario; 0.51.15: el nombre del distrito para la entrada
}
function leerConfig_(viewer) {
  const listas = {};
  hoja_('LISTAS').getDataRange().getValues().slice(1).forEach(r => {
    if (r[0] && r[1] !== '') (listas[r[0]] = listas[r[0]] || []).push(String(r[1]));
  });
  if (listas.CAUSA) listas.CAUSA = [...new Set(listas.CAUSA.map(c => c.toUpperCase()))];
  const clusters = {};
  hoja_('CATALOGOS ENUM').getDataRange().getValues().slice(1).forEach(r => {
    const [estado, ciudad, cluster, olt, siglas] = r;
    if (!cluster) return;
    const c = clusters[cluster] = clusters[cluster] || { ciudad: ciudad, estado: estado, olts: [], siglas: {} };
    if (olt && c.olts.indexOf(olt) < 0) c.olts.push(olt);
    if (olt && siglas) c.siglas[olt] = String(siglas).trim().toUpperCase();      // 0.48.3: siglas de la ingeniería (columna E)
  });
  // Sin PIN ni huella del PIN: la lista es pública para la pantalla de entrada
  const ve = viewer.rol === 'ADMIN' || esJefe_(viewer), ofi = oficina_(viewer);
  const usuarios = usuarios_().filter(u => u.activo && u.rol !== 'DEMO').map(u => u.id === viewer.id || ve ? publico_(u)
    : Object.assign({ id: u.id, nombre: u.nombre.toUpperCase(), rol: u.rol, cuadrilla: u.cuadrilla, area: u.area, activo: true }, ofi ? { plataforma: u.plataforma || '', noEmpleado: u.noEmpleado || '' } : {}));
  return { listas: listas, clusters: clusters, usuarios: usuarios, supervisorDefault: (listas.SUPERVISOR || [''])[0], sugerencias: sugerencias_(), coberturas: props_().getProperty('COB_VER') || '', distrito: datosDistrito_(), redIndice: redInfo_().ver || '' };
}

/* ---------- Guardar o corregir un folio ---------- */
// Topes de material por trabajo (igual que en la app); el administrador los cambia en Catálogos (lista TOPE_MAT: "MATERIAL|máximo")
const TOPES_MAT = {'FO 96': 1500, 'FO 24H': 1500, 'ACERO': 1500, 'CIERRE 2N': 6, 'CIERRE TIPO MEXFO': 4, 'CIERRE TIPO MINI MEXFO': 4,
  'SP 1N 1:8': 4, 'SP 1N 1:16': 4, 'SP 2N 1:8': 6, 'SP 2N 1:16': 6, 'RAQUETAS': 30, 'ETIQUETAS': 30, 'ACOPLADORES': 30, 'CINCHOS': 300,
  'PREFORMADO 300MM': 40, 'PREFORMADO 600MM': 40, 'PREFORMADO 900MM': 40, 'FLEJE (METROS)': 300, 'HEBILLAS': 100,
  'HERRAJES TIPO "D"': 60, 'HERRAJES TIPO "J"': 60, 'HERRAJES TIPO "TANJENTE"': 60};
function topesMat_() {
  const t = Object.assign({}, TOPES_MAT), h = SpreadsheetApp.getActive().getSheetByName('LISTAS'); if (!h) return t;
  h.getDataRange().getValues().slice(1).forEach(r => { if (r[0] !== 'TOPE_MAT') return; const [a, b] = String(r[1]).split('|'), n = parseInt(b); if (a && n > 0) t[invClave_(a)] = n; });
  return t;
}
// Fechas en orden y cantidades posibles. Al administrador y al supervisor se les deja guardar casos raros.
function revisarFolio_(user, c) {
  if (puede_(user, 'folVer', 1)) return;      // quien ve los folios de todos (administrador, supervisores) puede guardar casos raros
  const f = k => aFecha_(c[k]), a = f('FECHA Y HORA DE ASIGNACIÓN'), l = f('FECHA Y HORA DE LLEGADA'), h = f('HORA FINAL'), lim = Date.now() + 12 * 3600e3;   // 12 h por si la zona horaria del script es otra
  [[a, 'La asignación'], [l, 'La llegada'], [h, 'La hora final']].forEach(([d, n]) => { if (d && d.getTime() > lim) throw new Error(n + ' está en el futuro; revisa la fecha.'); });
  if (a && l && l < a) throw new Error('La llegada es antes que la asignación; revisa las fechas.');
  if (l && h && h < l) throw new Error('La hora final es antes que la llegada; revisa las fechas.');
  if (a && h && h < a) throw new Error('La hora final es antes que la asignación; revisa las fechas.');
  let topes = null;
  Object.keys(c).forEach(k => {
    const s = String(c[k] === null || c[k] === undefined ? '' : c[k]).trim(); if (s === '') return;
    const clave = invClave_(k); if (!(clave in TOPES_MAT)) return;
    topes = topes || topesMat_();
    const v = Number(s);
    if (!isFinite(v) || v < 0 || Math.round(v) !== v) throw new Error(k + ': solo números enteros, sin negativos.');
    if (topes[clave] && v > topes[clave]) throw new Error(k + ': máximo ' + topes[clave] + ' por trabajo. Si de verdad fue más, avisa al administrador.');
  });
}
function guardarFolio_(user, folio) {
  pordocViejo_();
  if (!folio || !folio.campos || !/^[\w-]{6,60}$/.test(String(folio.id || ''))) throw new Error('Folio incompleto');
  revisarFolio_(user, folio.campos);
  // La dirección (Google Maps) se busca antes de apartar la hoja, para que los demás no esperen
  const dirPrevia = !folio.campos['UBICACIÓN DEL DAÑO'] && folio.campos['COORDENADAS'] ? direccion_(folio.campos['COORDENADAS']) : '';
  const lock = candado_();
  try {
    const hoja = hoja_(HOJA_FOLIOS);
    let enc = encabezados_(hoja);
    COLUMNAS_DATO_.forEach(c => { if (folio.campos[c] !== undefined && indice_(enc, c) < 0) { hoja.getRange(1, enc.length + 1).setValue(c).setFontWeight('bold'); enc = encabezados_(hoja); } });
    const cId = indice_(enc, 'ID'), cVer = indice_(enc, 'VERSION'), cFol = indice_(enc, 'FOLIO/OS');
    if (cId < 0) throw new Error('Falta preparar las hojas (menú NODO)');
    const borrado = buscarBorrado_(folio.id);
    if (borrado) throw new Error('Este folio fue borrado por ' + borrado.por + ' (' + borrado.motivo + '); ya no se envía.');
    const ultima = hoja.getLastRow();

    // Busca el folio por su ID solo en la columna ID (rápido, sin leer toda la hoja)
    let nFila = -1;
    if (ultima > 1) {
      const hit = hoja.getRange(2, cId + 1, ultima - 1, 1).createTextFinder(folio.id).matchEntireCell(true).findNext();
      if (hit) nFila = hit.getRow();
    }
    let actual = nFila > 0 ? hoja.getRange(nFila, 1, 1, enc.length).getValues()[0] : new Array(enc.length).fill('');
    // VERSION 0 = fila apartada en un intento anterior que no terminó: se completa como alta.
    // VERSION vacía = folio anterior a la app (capturado en AppSheet): existe, versión 0.
    const existe = nFila > 0 && String(actual[cVer]) !== '0';

    // Las columnas de control (ID, dueño, versión...) solo las escribe el servidor
    const c = {};
    Object.keys(folio.campos).forEach(k => { if (indice_(COLUMNAS_NUEVAS, k) < 0) c[k] = folio.campos[k]; });
    ['CAUSA DE DAÑO', 'TECNICO QUE ATIENDE', 'QR SEGUNDO NIVEL'].forEach(k => { if (c[k]) c[k] = String(c[k]).toUpperCase(); });
    let ubicacion = '';
    const ahora = new Date();
    const asign = aFecha_(c['FECHA Y HORA DE ASIGNACIÓN']);
    if (asign) c['SEMANA'] = semanaISO_(asign);

    if (existe) {
      const vPrev = Number(actual[cVer]) || 0;
      if ((folio.version || 1) <= vPrev) return { ok: true, id: folio.id, ubicacion: '', aviso: '' }; // ya estaba guardado (reintento)
      if (!puede_(user, 'folCor', 2)) {   // "propios en plazo": los suyos o de su cuadrilla, dentro de las 48 h
        if (!puede_(user, 'folCor', 1)) throw new Error('Tu usuario no corrige folios.');
        const esDueno = actual[indice_(enc, 'REGISTRADO_POR')] === user.id;
        const suCuadrilla = !!user.cuadrilla && String(actual[indice_(enc, 'CUADRILLA')]) === user.cuadrilla;
        const fReg = actual[indice_(enc, 'FECHA_REGISTRO')];
        const enPlazo = fReg instanceof Date && (ahora - fReg) < HORAS_EDICION * 3600e3;
        if (!((esDueno || suCuadrilla) && enPlazo)) throw new Error('Ya no puedes corregir este folio; pide al supervisor.');
      }
      c['ULTIMA_EDICION'] = ahora; c['EDITADO_POR'] = user.id;
    } else {
      exige_(user, 'folCap', 1, 'Tu usuario no captura folios.');
      c['ID'] = folio.id; c['REGISTRADO_POR'] = user.id; c['FECHA_REGISTRO'] = ahora;
      c['CUADRILLA'] = user.cuadrilla || '';
      if (nFila < 0) {
        // Primero se aparta la fila escribiendo solo el ID: si después algo falla, el reintento
        // encuentra esta misma fila y no crea un duplicado.
        nFila = ultima + 1;
        hoja.getRange(nFila, cId + 1).setValue(seguro_(folio.id));
        hoja.getRange(nFila, cVer + 1).setValue(seguro_(0));
      }
    }
    c['VERSION'] = folio.version || 1;
    if (!c['UBICACIÓN DEL DAÑO'] && c['COORDENADAS']) {
      ubicacion = dirPrevia;
      if (ubicacion) c['UBICACIÓN DEL DAÑO'] = ubicacion;
    }

    const cambios = [];
    Object.keys(c).forEach(k => {
      const i = indice_(enc, k);
      if (i < 0) return;
      const nuevo = convertir_(k, c[k]);
      const antes = actual[i];
      if (existe && COLUMNAS_NUEVAS.indexOf(k) < 0 && String(texto_(antes)) !== String(texto_(nuevo)))
        cambios.push([ahora, folio.id, c['FOLIO/OS'], user.nombre, 'CORRECCION', k, texto_(antes), texto_(nuevo)]);
      actual[i] = nuevo;
    });

    // Formato texto para folio, OT, QR... (una sola llamada para todas las celdas)
    const celdasTexto = CAMPOS_TEXTO.map(k => indice_(enc, k)).filter(i => i >= 0).map(i => hoja.getRange(nFila, i + 1).getA1Notation());
    if (celdasTexto.length) hoja.getRangeList(celdasTexto).setNumberFormat('@');
    // Las listas desplegables de Hoja 1 rechazan valores que no están en su lista (un nombre
    // escrito distinto, una OLT nueva, dos técnicos juntos...). En la fila que se escribe se
    // cambian a "solo advertir": el desplegable sigue, pero ya no bloquea el guardado.
    const rango = hoja.getRange(nFila, 1, 1, enc.length);
    try { permitirValoresFueraDeLista_(rango); } catch (e) {}
    try {
      rango.setValues(seguro_([actual]));
    } catch (e) {
      if (!/valida/i.test(String(e.message))) throw e;
      rango.clearDataValidations();               // último recurso: quita los desplegables de esa fila
      try { rango.setValues(seguro_([actual])); } catch (e2) { throw new Error(explicar_(e2, enc, actual)); }
    }

    const log = hoja_('LOG_CAMBIOS');
    if (!existe) log.appendRow(seguro_([ahora, folio.id, c['FOLIO/OS'], user.nombre, 'ALTA', '', '', '']));
    if (cambios.length) log.getRange(log.getLastRow() + 1, 1, cambios.length, 8).setValues(seguro_(cambios));

    // Aviso si el mismo número de folio ya existe en otra fila
    let aviso = '';
    if (String(c['FOLIO/OS']) !== 'N/A') {
      const iguales = hoja.getRange(2, cFol + 1, Math.max(hoja.getLastRow() - 1, 1), 1)
        .createTextFinder(String(c['FOLIO/OS'])).matchEntireCell(true).findAll().filter(r => r.getRow() !== nFila);
      if (iguales.length) aviso = 'Ojo: este número de folio ya estaba registrado.';
    }
    const ex = folio.extra && typeof folio.extra === 'object' ? folio.extra : {};      // 0.50.1: lo que no va en Hoja 1 (folio por atender, RFC y lo que se hizo en la detención)
    let paHecho = null;
    if (ex.pa) { try { paHecho = paHecho_(String(ex.pa), folio.id, user); } catch (eP) { console.log('porAtender', eP); } }
    if (String(c['DETENCION'] || '') === 'SI' && c['HORA FINAL']) { try { detPorFolio_(c, folio.id, user, { hecho: ex.hecho, qr2n: ex.qr2n, detId: ex.detId || (paHecho && paHecho.detId) }); } catch (eD) { console.log('detencion', eD); } }   // 0.50.0
    if (ex.rfcId) { try { rfcPorFolio_(String(ex.rfcId), folio.id, user); } catch (eR) { console.log('rfc', eR); } }
    return { ok: true, id: folio.id, ubicacion: ubicacion, aviso: aviso };
  } finally {
    lock.releaseLock();
  }
}

/* ---------- Folios recientes para la app ----------
 * ADMIN y SUPERVISOR ven todos; técnicos y auxiliares, los de su cuadrilla (y los suyos).
 */
function listarFolios_(user) {
  const v = hoja_(HOJA_FOLIOS).getDataRange().getValues(), enc = v[0].map(String), col = n => indice_(enc, n);
  const iId = col('ID'), iVer = col('VERSION'), iReg = col('REGISTRADO_POR'), iCua = col('CUADRILLA'), iFR = col('FECHA_REGISTRO'),
        iLleg = col('FECHA Y HORA DE LLEGADA'), iEd = col('ULTIMA_EDICION'), iFol = col('FOLIO/OS');
  const desde = Date.now() - DIAS_FOLIOS * 864e5, tz = Session.getScriptTimeZone(), jefe = puede_(user, 'folVer', 1), out = [];
  const colsCampos = enc.map((h, j) => j).filter(j => indice_(COLUMNAS_NUEVAS, enc[j]) < 0);   // columnas de control fuera, una sola vez
  for (let r = v.length - 1; r >= 1 && out.length < MAX_FOLIOS; r--) {
    const f = v[r];
    if (!f[iId] || f[iFol] === '' || String(f[iVer]) === '0') continue;
    const fecha = f[iFR] instanceof Date ? f[iFR] : (f[iLleg] instanceof Date ? f[iLleg] : null);
    if (!fecha || fecha.getTime() < desde) continue;
    if (!jefe && f[iReg] !== user.id && !(user.cuadrilla && String(f[iCua]) === user.cuadrilla)) continue;
    const campos = {};
    for (const j of colsCampos) {
      const x = f[j];
      if (x === '' || x === null) continue;
      campos[enc[j]] = x instanceof Date ? Utilities.formatDate(x, tz, "yyyy-MM-dd'T'HH:mm") : String(x);
    }
    out.push({ id: String(f[iId]), version: Number(f[iVer]) || 0, registradoPor: String(f[iReg] || ''), cuadrilla: String(f[iCua] || ''),
               creado: fecha.toISOString(), editado: f[iEd] instanceof Date ? f[iEd].toISOString() : '', campos: campos });
  }
  return out;
}

// 0.51.5 · Excel completo: TODAS las filas de Hoja 1 en un rango (también las de AppSheet o sin ID), por fecha de asignación,
// llegada o registro. Sin columnas de control salvo ID, CUADRILLA y REGISTRADO_POR. Quien no ve todo, solo su cuadrilla.
function foliosRango_(user, desde, hasta) {
  exige_(user, 'folXls', 1, 'Tu usuario no descarga folios.');
  if (!puede_(user, 'desc', 2)) throw new Error('Tu usuario no descarga archivos.');
  if (!/^\d{4}-\d{2}-\d{2}$/.test(desde) || !/^\d{4}-\d{2}-\d{2}$/.test(hasta) || hasta < desde) throw new Error('Revisa las fechas.');
  if ((new Date(hasta) - new Date(desde)) / 864e5 > 400) throw new Error('El rango máximo es de 400 días.');
  const v = hoja_(HOJA_FOLIOS).getDataRange().getValues(), enc = v[0].map(String), col = n => indice_(enc, n), tz = Session.getScriptTimeZone();
  const iA = col('FECHA Y HORA DE ASIGNACIÓN'), iL = col('FECHA Y HORA DE LLEGADA'), iR = col('FECHA_REGISTRO'), iFol = col('FOLIO/OS'), iCua = col('CUADRILLA'), iReg = col('REGISTRADO_POR');
  const quita = ['FECHA_REGISTRO', 'ULTIMA_EDICION', 'EDITADO_POR', 'VERSION'];
  const cols = enc.map((h, j) => j).filter(j => String(enc[j]).trim() !== '' && quita.indexOf(norm_(enc[j])) < 0);
  const todo = puede_(user, 'folVer', 1), txt = x => x instanceof Date ? Utilities.formatDate(x, tz, 'yyyy-MM-dd HH:mm') : (x === null || x === undefined ? '' : String(x));
  const dia = x => x instanceof Date ? Utilities.formatDate(x, tz, 'yyyy-MM-dd') : (/^\d{4}-\d{2}-\d{2}/.test(String(x || '')) ? String(x).slice(0, 10) : '');
  const filas = [];
  for (let r = 1; r < v.length; r++) {
    const f = v[r]; if (iFol < 0 || String(f[iFol]).trim() === '') continue;
    const d = (iA >= 0 && dia(f[iA])) || (iL >= 0 && dia(f[iL])) || (iR >= 0 && dia(f[iR])) || '';
    if (!d || d < desde || d > hasta) continue;
    if (!todo && String(f[iReg]) !== user.id && !(user.cuadrilla && iCua >= 0 && String(f[iCua]) === user.cuadrilla)) continue;
    filas.push(cols.map(j => txt(f[j])));
  }
  return { ok: true, cab: cols.map(j => String(enc[j]).trim()), filas: filas };
}

/* ---------- Sugerencias de trabajos y materiales por causa ----------
 * Para cada causa con 8 folios o más: los trabajos/materiales que aparecen en 40% o más
 * de esos folios, con su cantidad típica (mediana). Se recalcula sola cada 6 horas con
 * los folios nuevos, así que mejora con el uso.
 */
function sugerencias_() {
  const cache = CacheService.getScriptCache(), guardado = cache.get('sugerencias_v3');
  if (guardado) return JSON.parse(guardado);
  const v = hoja_(HOJA_FOLIOS).getDataRange().getValues(), enc = v[0].map(String);
  const iT0 = indice_(enc, PRIMER_TRABAJO), iT1 = indice_(enc, ULTIMO_TRABAJO), iM0 = indice_(enc, PRIMER_MATERIAL), iM1 = indice_(enc, ULTIMO_MATERIAL);
  if ([iT0, iT1, iM0, iM1].some(i => i < 0)) return { porCausa: {}, frecuentes: [], causasPorFalla: {} };
  const cols = [];
  for (let i = iT0; i <= iT1; i++) cols.push(i);
  for (let i = iM0; i <= iM1; i++) cols.push(i);
  const iCausa = indice_(enc, 'CAUSA DE DAÑO'), iFol = indice_(enc, 'FOLIO/OS');
  const filas = v.slice(1).filter(r => r[iFol] !== '');
  const calc = (rs, umbral) => cols.map(i => {
    const xs = rs.map(r => r[i]).filter(x => typeof x === 'number' && x > 0).sort((a, b) => a - b);
    if (!rs.length || !xs.length) return null;
    const med = xs.length % 2 ? xs[(xs.length - 1) / 2] : (xs[xs.length / 2 - 1] + xs[xs.length / 2]) / 2;
    return [enc[i], med, xs.length / rs.length];
  }).filter(x => x && x[2] >= umbral).sort((a, b) => b[2] - a[2]);
  const grupos = {};
  filas.forEach(r => { const k = String(r[iCausa] || '').toUpperCase(); if (k) (grupos[k] = grupos[k] || []).push(r); });
  const porCausa = {};
  Object.keys(grupos).forEach(k => { if (grupos[k].length >= 8) porCausa[k] = calc(grupos[k], 0.4).map(x => [x[0], x[1]]); });
  porCausa._GENERAL = calc(filas, 0.4).map(x => [x[0], x[1]]);
  // causas más comunes para cada falla reportada (2 casos o más y 2% o más de esa falla)
  const iFalla = indice_(enc, 'FALLA REPORTADA'), cpf = {};
  filas.forEach(r => { const f = String(r[iFalla] || '').toUpperCase(), c = String(r[iCausa] || '').toUpperCase();
    if (f && c) { cpf[f] = cpf[f] || {}; cpf[f][c] = (cpf[f][c] || 0) + 1; } });
  const causasPorFalla = {};
  Object.keys(cpf).forEach(f => { const tot = Object.values(cpf[f]).reduce((a, b) => a + b, 0);
    causasPorFalla[f] = Object.keys(cpf[f]).filter(c => cpf[f][c] >= 2 && cpf[f][c] / tot >= 0.02).sort((a, b) => cpf[f][b] - cpf[f][a]); });
  const res = { porCausa: porCausa, frecuentes: calc(filas, 0).map(x => x[0]), causasPorFalla: causasPorFalla };
  try { cache.put('sugerencias_v3', JSON.stringify(res), 21600); } catch (e) {}
  return res;
}

/* ---------- Gestión de usuarios (solo ADMIN, desde la app) ---------- */
function soloAdmin_(user) { if (user.rol !== 'ADMIN') throw new Error('Solo el administrador puede hacer esto.'); }
const exigeLev_ = u => exige_(u, 'lev', 1, 'Tu usuario no tiene acceso a levantamientos.');
// 0.46: el supervisor interno da de alta y cambia solo usuarios de campo (no administradores, oficina ni otros internos)
const ROLES_CAMPO = ['TECNICO', 'AUXILIAR', 'SUPERVISOR', 'EXTERNO'];
// 0.51.6: roles que administra quien no es administrador: gente de campo (Usuarios ≥ 1) y despacho (Usuarios de despacho)
function rolesQueAdministra_(u) {
  if (u.rol === 'ADMIN') return ROLES.slice();
  return (puede_(u, 'usr', 1) ? ROLES_CAMPO : []).concat(puede_(u, 'usrDesp', 1) ? ['DESPACHO'] : []);
}
function guardarUsuario_(admin, u) {
  const esAdm = admin.rol === 'ADMIN';
  const puedeRoles = rolesQueAdministra_(admin);
  if (!esAdm) { if (!puedeRoles.length) throw new Error('Solo el administrador puede hacer esto.');
    if (puedeRoles.indexOf(String(u.rol || '').toUpperCase()) < 0) throw new Error(puedeRoles.indexOf('TECNICO') >= 0
      ? 'Solo puedes dar de alta técnicos, auxiliares, supervisores ' + provDiario_() + ' y externos' + (puedeRoles.indexOf('DESPACHO') >= 0 ? ' y despacho.' : '.') : 'Solo puedes dar de alta usuarios de despacho.'); }
  const lock = candado_();
  try {
    const hoja = hoja_('USUARIOS');
    const v = hoja.getDataRange().getValues();
    const nombre = String(u.nombre || '').trim().replace(/\s+/g, ' ').toUpperCase();
    const rol = String(u.rol || '').toUpperCase(), cuadrilla = String(u.cuadrilla || '').trim().replace(/\s+/g, ' ').toUpperCase();
    const tel = String(u.telefono || '').replace(/\D/g, ''), activo = u.activo === false ? 'NO' : 'SI';
    const area = String(u.area || '').toUpperCase() === 'PREVENTIVO' ? 'PREVENTIVO' : 'CORRECTIVO', noEmp = String(u.noEmpleado || '').trim().toUpperCase();
    const plataforma = String(u.plataforma || '').trim().toUpperCase().slice(0, 40);
    if (String(hoja.getRange(1, 8).getValue()) !== 'AREA') hoja.getRange(1, 8, 1, 2).setValues(seguro_([['AREA', 'NO_EMPLEADO']])).setFontWeight('bold');
    if (String(hoja.getRange(1, 10).getValue()) !== 'PERMISOS') hoja.getRange(1, 10, 1, 2).setValues(seguro_([['PERMISOS', 'USUARIO_PLATAFORMA']])).setFontWeight('bold');
    if (String(hoja.getRange(1, 12).getValue()) !== 'USUARIO_ACCESO') hoja.getRange(1, 12).setValue('USUARIO_ACCESO').setFontWeight('bold');
    if (!nombre) throw new Error('Escribe el nombre.');
    if (ROLES.indexOf(rol) < 0) throw new Error('Rol no válido.');
    let fila = -1;
    for (let i = 1; i < v.length; i++) {
      if (u.id && String(v[i][0]) === u.id) fila = i;
      else if (String(v[i][1]).trim().toUpperCase() === nombre) throw new Error('Ya existe un usuario con ese nombre (' + v[i][0] + ').');
    }
    if (u.id && fila < 0) throw new Error('No encontré ese usuario; recarga la lista.');
    if (!esAdm && fila > 0 && puedeRoles.indexOf(String(v[fila][2]).toUpperCase()) < 0) throw new Error('Ese usuario solo lo cambia el administrador.');
    if (!esAdm && fila > 0 && String(v[fila][2]).toUpperCase() !== rol && (rol === 'DESPACHO' || String(v[fila][2]).toUpperCase() === 'DESPACHO')) throw new Error('El cambio de rol de despacho solo lo hace el administrador.');   // 0.51.6
    // 0.47 · permisos por usuario: el rol sugiere; se guarda solo lo distinto de su plantilla
    const extraAntes = fila > 0 ? String(v[fila][9] || '') : '';
    const antesP = fila > 0 ? permisos_({ rol: String(v[fila][2]).toUpperCase(), area: String(v[fila][7] || ''), permisosExtra: extraAntes }) : null;
    let extraTxt = extraAntes;
    const pide = u.permisos && typeof u.permisos === 'object' && !Array.isArray(u.permisos);
    if (pide && u.id && u.id === admin.id) throw new Error('No puedes cambiar tus propios permisos.');
    if (pide && !esAdm && !puede_(admin, 'usrPerm', 1) && !(rol === 'DESPACHO' && puede_(admin, 'usrDesp', 1))) throw new Error('Tu usuario no ajusta permisos; pídelo al administrador.');   // 0.51.6: despacho con "Usuarios de despacho"
    if (pide) {
      const quiere = permisos_({ rol: rol, area: area, permisosExtra: extraAntes });
      PERM_CLAVES.forEach(k => { const n = Number(u.permisos[k]); if (u.permisos[k] !== undefined && isFinite(n)) quiere[k] = Math.max(0, Math.round(n)); });
      if (!esAdm) PERM_CLAVES.forEach(k => {   // nadie da un permiso que no tiene
        if (quiere[k] > nivel_(admin, k) && quiere[k] !== (antesP ? antesP[k] : plantillaRol_(rol, area)[k]))
          throw new Error('No puedes dar "' + PERMISOS[PERM_CLAVES.indexOf(k)][2] + ': ' + PERMISOS[PERM_CLAVES.indexOf(k)][3][Math.min(quiere[k], PERM_MAX[k])] + '" porque tú no lo tienes.'); });
      const aj = ajustesDe_(rol, area, quiere);
      extraTxt = Object.keys(aj).length ? JSON.stringify(aj) : '';
    } else if (fila > 0 && extraAntes) {   // sin cambios de permisos: lo ajustado se conserva (pasado al formato nuevo)
      const aj = ajustesDe_(rol, area, permisos_({ rol: String(v[fila][2]).toUpperCase(), area: String(v[fila][7] || ''), permisosExtra: extraAntes }));
      extraTxt = Object.keys(aj).length ? JSON.stringify(aj) : '';
    }
    if (u.id === admin.id && (rol !== 'ADMIN' || activo === 'NO')) throw new Error('No puedes quitarte el rol de administrador ni desactivarte a ti mismo.');
    const id = u.id || nuevoId_(v, rol);
    let pin = fila > 0 ? String(v[fila][5]) : '', pinCambio = false, plano = '';
    if (u.pinNuevo) { plano = u.pinNuevo === 'auto' ? pinAzar_(rol) : String(u.pinNuevo); if (u.pinNuevo !== 'auto') pinNuevoValido_(id, rol, plano); pinCambio = true; }
    if (!pin && !plano) { plano = pinAzar_(rol); pinCambio = true; }
    if (pinCambio) { pin = huellaPin_(id, plano); if (fila > 0) props_().setProperty('SG_' + id, String(generacion_(id) + 1)); }   // PIN nuevo: se cierran sus sesiones
    if (pinCambio && fila > 0) desbloquearPin_(id, admin);   // 0.51.16: el PIN nuevo quita el bloqueo por intentos fallidos
    const acceso = normAcceso_(u.acceso) || (fila > 0 ? normAcceso_(v[fila][11]) : '') || normAcceso_(noEmp) || id;
    if (!/^[A-Z0-9._-]{3,30}$/.test(acceso)) throw new Error('El usuario de acceso debe tener de 3 a 30 letras, números, punto, guion o guion bajo.');
    for (let i = 1; i < v.length; i++) { if (i === fila || !v[i][0]) continue;
      if ([v[i][11], v[i][0], v[i][8], v[i][10]].map(normAcceso_).indexOf(acceso) >= 0) throw new Error('El usuario de acceso "' + acceso + '" ya lo usa ' + v[i][1] + ' (' + v[i][0] + ').'); }
    const nueva = [id, nombre, rol, cuadrilla, tel, pin, activo, area, noEmp, extraTxt, plataforma, acceso];
    const n = fila > 0 ? fila + 1 : hoja.getLastRow() + 1;
    hoja.getRange(n, 5, 1, 2).setNumberFormat('@'); hoja.getRange(n, 9, 1, 4).setNumberFormat('@');
    hoja.getRange(n, 1, 1, 12).setValues(seguro_([nueva]));
    const res = r => r ? [r[1], r[2], r[3] || 'sin cuadrilla', r[4] || 'sin teléfono', r[6] === 'NO' ? 'INACTIVO' : 'ACTIVO'].join(' · ') : '';
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), '', '', admin.nombre, fila > 0 ? 'USUARIO CAMBIO' : 'USUARIO ALTA', id,
      fila > 0 ? res(v[fila].map(String)) : '', res(nueva) + (pinCambio ? ' · PIN nuevo' : '')]));
    const despuesP = permisos_({ rol: rol, area: area, permisosExtra: extraTxt });
    const dif = PERM_CLAVES.filter(k => antesP && antesP[k] !== despuesP[k]).map(k => PERMISOS[PERM_CLAVES.indexOf(k)][2] + ': ' + PERMISOS[PERM_CLAVES.indexOf(k)][3][antesP[k]] + ' → ' + PERMISOS[PERM_CLAVES.indexOf(k)][3][despuesP[k]]);
    if (dif.length || (!antesP && extraTxt)) hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), '', '', admin.nombre, 'USUARIO PERMISOS', id, '', dif.join(' · ') || ('Ajustes: ' + extraTxt)]));
    const pub = { id: id, nombre: nombre, rol: rol, cuadrilla: cuadrilla, telefono: tel, pin: plano, activo: activo !== 'NO', area: area, noEmpleado: noEmp, plataforma: plataforma, acceso: acceso, permisosExtra: extraTxt };
    pub.permisos = permisos_(pub);
    return { ok: true, usuario: pub };
  } finally { lock.releaseLock(); }
}
function nuevoId_(v, rol) {
  const pre = PREFIJOS[rol];
  let max = 0;
  v.slice(1).forEach(r => { const m = String(r[0]).match(new RegExp('^' + pre + '(\\d+)$')); if (m) max = Math.max(max, +m[1]); });
  return pre + ('0' + (max + 1)).slice(-2);
}

/* ---- Documentación de 2N: reglas compartidas (las usa el servidor y el modo demo de la app) ---- */
const RADIO_CAPA_ = 20;    // m: al cargar un KMZ, un 2N ya documentado a esta distancia de un 2N del KMZ se liga a él
function docNorm_(s) { return String(s || '').toUpperCase().replace(/[\s-]/g, ''); }
// Ingeniería de cada cierre (la llena el administrador o viene en el KMZ)
const ING_CAMPOS_ = ['titulo', 'ingenieria', 'olt', 'frame', 'slot', 'puerto', 'core', 'pos', 'fibra', 'cap1n'];
function potNorm_(v) {
  const t = String(v == null ? '' : v).trim().replace(',', '.').replace(/\s*dbm?$/i, '');
  if (t === '') return '';
  if (!/^[-+]?\d{1,2}(\.\d{1,2})?$/.test(t) || Number(t) < -50 || Number(t) > 10) throw new Error('La potencia (POT) no es válida: escribe los dBm, por ejemplo -19.');
  return String(Number(t));
}
const docAdmin_ = u => nivel_(u, 'docEdit') >= 1;    // corregir, borrar y cargar KMZ (administrador, interno, ing. de red)
function ingAplicar_(lista, id, ing, user) {
  if (!docAdmin_(user)) throw new Error('Solo el administrador puede hacer esto.');
  const r = lista.find(x => x.id === String(id));
  if (!r) throw new Error('No encontré ese cierre; recarga la lista.');
  ING_CAMPOS_.forEach(k => { if (ing && ing[k] !== undefined) r[k] = String(ing[k] == null ? '' : ing[k]).trim().toUpperCase().slice(0, 80); });
  if (r.cap1n && ['8', '16'].indexOf(r.cap1n) < 0) r.cap1n = '';
  return r;
}
function docMetros_(a, b, c, d) { const R = 6371000, r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r; return Math.sqrt(x * x + y * y) * R; }
// Guarda una captura en la lista (objetos). Regresa el registro guardado o lanza un error con la explicación.
function docAplicar_(lista, doc, user, ahora, out) {
  if (!/^[\w-]{6,60}$/.test(String(doc.id || ''))) throw new Error('Registro incompleto');
  const qr = docNorm_(doc.qr), lat = Number(doc.lat), lng = Number(doc.lng), admin = docAdmin_(user);
  const tipo = ['1N', 'DERIVACION'].indexOf(String(doc.tipo || '')) >= 0 ? String(doc.tipo) : '2N';   // 1N y derivación no llevan QR
  if (!qr && tipo === '2N') throw new Error('Falta el QR');
  if (!isFinite(lat) || !isFinite(lng) || !lat || !lng) throw new Error('Faltan las coordenadas');
  let r = lista.find(x => x.id === doc.id);
  const otro = qr && lista.find(x => x !== r && x.id !== doc.liga && x.estado === 'DOCUMENTADO' && docNorm_(x.qr) === qr);
  if (otro && doc.deFolio && !(admin && doc.forzar)) {   // 0.47.1: el folio tocó un 2N ya documentado: solo se completan los datos que le falten
    ['ingenieria', 'fibra'].forEach(k => { if (doc[k] && !otro[k]) otro[k] = String(doc[k]).trim().toUpperCase().slice(0, 80); });
    if (doc.foto && !otro.foto) otro.foto = String(doc.foto);
    if (!otro.capacidad && doc.capacidad) otro.capacidad = String(doc.capacidad);
    if (!otro.brazo && doc.brazo) otro.brazo = String(doc.brazo).toUpperCase().trim();
    otro.actualizado = ahora; if (out) out.yaEstaba = true;
    return otro;
  }
  if (otro && !(admin && doc.forzar)) throw new Error('El QR ' + qr + ' ya está documentado (' + (otro.quien || '') + ', ' + String(otro.fecha || '').slice(0, 10) + ').');
  if (r && r.estado === 'DOCUMENTADO' && !admin && r.registradoPor !== user.id && (r.empresa || '') !== (user.cuadrilla || '-'))
    throw new Error('Ese 2N ya lo documentó ' + r.quien + '. Solo el administrador puede cambiarlo.');
  const p = doc.liga ? lista.find(x => x.id === doc.liga && x.estado === 'PENDIENTE') : null;
  if (!r && p) { r = p; r.id = doc.id; }
  else if (r && p && p !== r) {                 // al corregir: se liga a ese 2N del KMZ y el pendiente sale de la lista
    if (r.capa && r.pm !== '' && r.pm !== undefined) {      // estaba ligado a otro 2N del KMZ: ese regresa a pendiente en su lugar original
      let kl = null, t = ''; try { const e = JSON.parse(r.extra || '{}'); kl = e.kl; t = e.t || ''; } catch (e) {}
      const libre = { id: r.capa + '-' + Date.now().toString(36) + '-' + r.pm, qr: '', estado: 'PENDIENTE', capacidad: '', brazo: '', lat: kl ? kl[0] : r.lat, lng: kl ? kl[1] : r.lng,
        cluster: r.cluster || '', origen: 'KMZ', capa: r.capa, pm: r.pm, nombreKmz: r.nombreKmz || '', carpeta: r.carpeta || '', registradoPor: '', quien: '', empresa: '', fecha: '',
        actualizado: ahora, notas: '', tipo: t, extra: r.extra || '', pot: '', direccion: '' };
      ING_CAMPOS_.forEach(k => { libre[k] = r[k] || ''; r[k] = ''; });
      lista.push(libre); if (out) out.liberado = libre;
    }
    Object.assign(r, { capa: p.capa, pm: p.pm, nombreKmz: p.nombreKmz || '', carpeta: p.carpeta || '', extra: p.extra || '' });
    ING_CAMPOS_.forEach(k => { if (p[k]) r[k] = p[k]; });
    lista.splice(lista.indexOf(p), 1);
    if (out) out.ligado = p.id;
  }
  if (!r) { r = { id: doc.id, capa: '', pm: '', nombreKmz: '', carpeta: '' }; lista.push(r); }
  const nuevo = r.estado !== 'DOCUMENTADO', pot = doc.pot === undefined ? String(r.pot || '') : potNorm_(doc.pot);
  if (admin) ING_CAMPOS_.forEach(k => { if (doc[k] !== undefined) r[k] = String(doc[k] == null ? '' : doc[k]).trim().toUpperCase().slice(0, 80); });
  else if (doc.deFolio) ['ingenieria', 'fibra'].forEach(k => { if (doc[k] && (!r[k] || r.registradoPor === user.id)) r[k] = String(doc[k]).trim().toUpperCase().slice(0, 80); });   // 0.47.1: fibra y saltos del cierre del folio
  Object.assign(r, { pot: pot, qr: qr, estado: 'DOCUMENTADO', capacidad: String(doc.capacidad || ''), brazo: String(doc.brazo || '').toUpperCase().trim(),
    lat: lat, lng: lng, cluster: String(doc.cluster || ''), origen: String(doc.origen || 'DOCUMENTACIÓN'), notas: String(doc.notas || ''), actualizado: ahora,
    tipo: tipo, foto: String(doc.foto || r.foto || ''), proyecto: String(doc.proyecto || r.proyecto || '') });
  if (!r.ingenieria && tipo !== 'DERIVACION') {           // 0.48.4: el título del 2N en el proyecto (KMZ) es su ingeniería
    const t = String(r.nombreKmz || '').trim().toUpperCase();
    if (/^([A-Z]{2,6})[\s-]*([0-9A-Z]{1,3})-(\d+)((?:\/\d+)+)(?:-(\d+)-(\d+))?((?:\/\d+)*)$/.test(t)) r.ingenieria = t;
  }
  if (nuevo) { r.registradoPor = user.id; r.quien = user.nombre; r.empresa = user.cuadrilla || user.rol; r.fecha = ahora; }
  return r;
}
// Carga (o vuelve a cargar) los 2N de un KMZ: quedan PENDIENTE, y lo ya documentado que esté cerca se liga a ellos.
function capaAplicar_(lista, capa, puntos, ahora) {
  const quedan = lista.filter(x => !(x.capa === capa && x.estado === 'PENDIENTE'));
  const libres = quedan.filter(x => x.estado === 'DOCUMENTADO' && (x.capa === capa || !x.capa));
  libres.forEach(x => { x.pm = ''; });
  const usados = new Set(), pre = capa + '-' + Date.now().toString(36) + '-';
  let ligados = 0, pendientes = 0;
  const conKl = (ex, p) => { let e = {}; try { e = JSON.parse(ex || '{}') || {}; } catch (er) {} e.kl = [p.lat, p.lng]; return JSON.stringify(e); };
  const porNombre = {};                           // nombres que no se repiten en el KMZ
  puntos.forEach(p => { const k = docNorm_(p.nombre); porNombre[k] = (porNombre[k] || 0) + 1; });
  puntos.forEach(p => {
    p.extra = conKl(p.extra, p);
    let mejor = null, dm = RADIO_CAPA_;
    const k = docNorm_(p.nombre);
    if (k && porNombre[k] === 1) mejor = libres.find(x => !usados.has(x) && x.capa === capa && docNorm_(x.nombreKmz) === k) || null;
    if (!mejor) libres.forEach(x => { if (usados.has(x)) return; const m = docMetros_(p.lat, p.lng, Number(x.lat), Number(x.lng)); if (m < dm) { dm = m; mejor = x; } });
    if (mejor) { usados.add(mejor); Object.assign(mejor, { capa: capa, pm: p.pm, nombreKmz: p.nombre || '', carpeta: p.carpeta || '', extra: p.extra || '' });
      ING_CAMPOS_.forEach(k => { if (!mejor[k] && p[k]) mejor[k] = p[k]; }); ligados++; }
    else {
      const n = { id: pre + p.pm, qr: '', estado: 'PENDIENTE', capacidad: p.capacidad || '', brazo: '', lat: p.lat, lng: p.lng, cluster: p.cluster || '', origen: 'KMZ',
        capa: capa, pm: p.pm, nombreKmz: p.nombre || '', carpeta: p.carpeta || '', registradoPor: '', quien: '', empresa: '', fecha: '', actualizado: ahora, notas: '', tipo: p.tipo || '', extra: p.extra || '' };
      ING_CAMPOS_.forEach(k => { n[k] = p[k] || ''; });
      quedan.push(n);
      pendientes++;
    }
  });
  lista.length = 0; quedan.forEach(x => lista.push(x));
  return { pendientes: pendientes, ligados: ligados };
}
/* ---- fin de reglas compartidas ---- */

/* ---------- Documentación de 2N ----------
 * Hoja DOCUMENTACION: un renglón por 2N (DOCUMENTADO, o PENDIENTE si viene de un KMZ y nadie lo ha documentado).
 * Hoja DOC_CAPAS: los KMZ cargados por el administrador; el archivo original se guarda en Drive y no se modifica.
 */
const CARPETA_DOC = 'Folios FO · Documentación 2N';
const DOC_COLS = [['id', 'ID'], ['qr', 'QR'], ['estado', 'ESTADO'], ['capacidad', 'CAPACIDAD'], ['brazo', 'BRAZO'], ['lat', 'LAT'], ['lng', 'LNG'],
  ['cluster', 'CLUSTER'], ['origen', 'ORIGEN'], ['capa', 'CAPA'], ['pm', 'PM'], ['nombreKmz', 'NOMBRE_EN_KMZ'], ['carpeta', 'CARPETA_EN_KMZ'],
  ['registradoPor', 'REGISTRADO_POR'], ['quien', 'QUIEN'], ['empresa', 'EMPRESA'], ['fecha', 'FECHA'], ['actualizado', 'ACTUALIZADO'], ['notas', 'NOTAS'],
  ['tipo', 'TIPO'], ['foto', 'FOTO'], ['proyecto', 'PROYECTO'],
  ['pot', 'POT'], ['direccion', 'DIRECCION'], ['titulo', 'TITULO'], ['ingenieria', 'INGENIERIA'], ['olt', 'OLT'], ['frame', 'FRAME'], ['slot', 'SLOT'], ['puerto', 'PUERTO'],
  ['core', 'DIR_CORE'], ['pos', 'POS'], ['fibra', 'FIBRA_QUE_CONECTA'], ['cap1n', 'POSICIONES_1N'], ['extra', 'DATOS_KMZ']];
function hojaDoc_() {
  const ss = SpreadsheetApp.getActive();
  let h = ss.getSheetByName('DOCUMENTACION');
  if (!h) {
    h = ss.insertSheet('DOCUMENTACION');
    h.getRange(1, 1, 1, DOC_COLS.length).setValues(seguro_([DOC_COLS.map(c => c[1])])).setFontWeight('bold');
    h.setFrozenRows(1); h.getRange(1, 1, h.getMaxRows(), DOC_COLS.length).setNumberFormat('@');
  } else if (h.getLastColumn() < DOC_COLS.length) {      // hoja de una versión anterior: agrega TIPO y FOTO
    h.getRange(1, 1, 1, DOC_COLS.length).setValues(seguro_([DOC_COLS.map(c => c[1])])).setFontWeight('bold');
  }
  return h;
}
function hojaCapas_() {
  const ss = SpreadsheetApp.getActive();
  let h = ss.getSheetByName('DOC_CAPAS');
  if (!h) {
    h = ss.insertSheet('DOC_CAPAS');
    h.getRange(1, 1, 1, 8).setValues(seguro_([['ID', 'NOMBRE', 'ARCHIVO', 'RUTAS', 'PUNTOS', 'ACTUALIZADO', 'POR', 'TIPO']])).setFontWeight('bold');
    h.setFrozenRows(1); h.getRange(1, 1, h.getMaxRows(), 8).setNumberFormat('@');
  }
  return h;
}
function leerDocs_() {
  const h = hojaDoc_(), n = h.getLastRow();
  if (n < 2) return [];
  return h.getRange(2, 1, n - 1, DOC_COLS.length).getValues().filter(r => r[0]).map(r => {
    const o = {}; DOC_COLS.forEach((c, i) => { o[c[0]] = r[i] instanceof Date ? r[i].toISOString() : String(r[i]); }); return o;
  });
}
const filaDoc_ = o => DOC_COLS.map(c => (o[c[0]] === undefined || o[c[0]] === null) ? '' : String(o[c[0]]));
function escribirDocs_(lista) {
  pordocViejo_();
  const h = hojaDoc_(), n = h.getLastRow();
  if (n > 1) h.getRange(2, 1, n - 1, DOC_COLS.length).clearContent();
  if (lista.length) h.getRange(2, 1, lista.length, DOC_COLS.length).setNumberFormat('@').setValues(seguro_(lista.map(filaDoc_)));
}
function listarCapas_() {
  const h = hojaCapas_();
  return h.getLastRow() < 2 ? [] : h.getRange(2, 1, h.getLastRow() - 1, 8).getValues().filter(r => r[0])
    .map(r => ({ id: String(r[0]), nombre: String(r[1]), puntos: Number(r[4]) || 0, actualizado: String(r[5]), tipo: String(r[7]) }));
}
// Qué documentación ve cada quien: el administrador todo. Los demás, solo los KMZ de proyectos activos (no validados)
// con sus 2N, y de lo demás únicamente lo que cada uno capturó en el mes. Nadie más descarga KMZ.
function proyActivos_() {
  const h = SpreadsheetApp.getActive().getSheetByName('PROYECTOS_VALIDACION');
  return (h ? leerJson_(h, 6) : []).filter(p => p.estado !== 'VALIDADO');
}
function capasActivas_() { return new Set(proyActivos_().filter(p => p.capa).map(p => String(p.capa))); }
function docsPara_(user) {
  if (puede_(user, 'docVer', 1)) return { ok: true, lista: leerDocs_(), capas: listarCapas_() };
  const pa = proyActivos_(), act = new Set(pa.filter(p => p.capa).map(p => String(p.capa))), ids = new Set(pa.map(p => String(p.id)));
  const mes = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM');
  // 0.46: las cuadrillas (técnicos, auxiliares, póliza y supervisor GTB) documentan pero no ven lo ya documentado:
  // solo reciben los puntos pendientes de los proyectos activos y las rutas, para ubicarse en el mapa.
  // 0.47.1: también lo que documentó esa persona o su cuadrilla (lo ven en lista)
  const mio = x => x.estado === 'DOCUMENTADO' && (x.registradoPor === user.id || (user.cuadrilla && x.empresa === user.cuadrilla));
  const lista = leerDocs_().filter(x => mio(x) || (x.estado === 'PENDIENTE' && (act.has(String(x.capa)) || ids.has(String(x.proyecto)))));
  return { ok: true, lista: lista, capas: listarCapas_().filter(c => act.has(c.id)), soloPendientes: true };
}
function guardarDoc_(user, doc, foto) {
  pordocViejo_();
  exige_(user, 'docCap', 1, 'Tu usuario no documenta 2N.');
  if (foto) {                              // foto del cierre: fuera del candado, puede tardar
    const it = carpetaDoc_().getFoldersByName('Fotos'), c = it.hasNext() ? it.next() : carpetaDoc_().createFolder('Fotos');
    doc.foto = subirArchivo_(c, foto, 'image/jpeg', [doc.tipo || '2N', docNorm_(doc.qr) || doc.brazo || '', String(doc.id).slice(0, 8)].filter(String).join('_') + '.jpg').url;
  }
  const dir = direccionDe_(doc.lat, doc.lng);      // dirección de calle (Google Maps), fuera del candado
  const lock = candado_();
  try {
    const lista = leerDocs_(), ya = lista.some(x => x.id === doc.id && x.estado === 'DOCUMENTADO'), out = {};
    const r = docAplicar_(lista, doc, user, new Date().toISOString(), out);
    if (dir && !(out.yaEstaba && r.direccion)) r.direccion = dir;
    const i = lista.indexOf(r), h = hojaDoc_();
    if (out.ligado) escribirDocs_(lista);          // al corregir se ligó a un 2N del KMZ: cambian varios renglones
    else h.getRange(i + 2, 1, 1, DOC_COLS.length).setNumberFormat('@').setValues(seguro_([filaDoc_(r)]));
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), r.id, r.qr, user.nombre, ya || out.yaEstaba ? 'DOC 2N CAMBIO' : 'DOC 2N ALTA', 'QR', '', [r.qr, r.capacidad, r.brazo, r.lat + ',' + r.lng].join(' · ') + (out.ligado ? ' · ligado a ' + r.nombreKmz : '')]));
    return { ok: true, doc: r, liberado: out.liberado || null, yaEstaba: !!out.yaEstaba };
  } finally { lock.releaseLock(); }
}
/* ---------- 0.47.1 · Por documentar desde folios ----------
 * Folios de Hoja 1 (también los viejos) con QR de 2N y coordenadas cuyo QR todavía no está en DOCUMENTACION.
 * El administrador los da por documentados con un toque: se ligan al 2N pendiente del KMZ que esté a 30 m o menos.
 */
const RADIO_LIGA_SRV_ = 30;
const coordsTxt_ = s => { const m = String(s || '').replace(/[°º]/g, ' ').match(/(-?\d{1,3}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)/);
  if (!m) return null; const la = parseFloat(m[1]), lo = parseFloat(m[2]); return Math.abs(la) <= 90 && Math.abs(lo) <= 180 && la && lo ? [la, lo] : null; };
const qrDeFolioOk_ = q => !!q && q !== 'N/A' && q !== 'NA' && !/^NAMAS/.test(q) && /\d{3,}/.test(q) && q.length <= 20;
function porDocumentarLista_(docsYa) {
  const docs = docsYa || leerDocs_(), hechos = new Set(docs.filter(x => x.estado === 'DOCUMENTADO').map(x => docNorm_(x.qr)).filter(String)), ids = new Set(docs.map(x => x.id));
  const hf = hoja_(HOJA_FOLIOS), nF = hf.getLastRow(), nC = hf.getLastColumn(); if (nF < 2) return [];
  const enc = hf.getRange(1, 1, 1, nC).getValues()[0].map(String), col = n => indice_(enc, n);
  const iId = col('ID'), iQr = col('QR SEGUNDO NIVEL'), iCo = col('COORDENADAS'), iFol = col('FOLIO/OS'), iCl = col('CLUSTER'), iTec = col('TECNICO QUE ATIENDE'),
        iLl = col('FECHA Y HORA DE LLEGADA'), iCua = col('CUADRILLA'), iVer = col('VERSION'), iUb = col('UBICACIÓN DEL DAÑO'), iCa = col('CAUSA DE DAÑO');
  if (iQr < 0 || iCo < 0) return [];
  const fuera = descartadosDoc_();
  const tz = Session.getScriptTimeZone(), vistos = new Set(), out = [];
  // 0.49.2: de abajo hacia arriba en bloques de 1500 renglones; se detiene al juntar 300
  let v = [], base = 0;
  for (let r = nF; r >= 2 && out.length < 300; r--) {
    if (r - 1 < base || !v.length) { const ini = Math.max(2, r - 1499); v = hf.getRange(ini, 1, r - ini + 1, nC).getValues(); base = ini - 1; }
    const f = v[r - 1 - base], q = docNorm_(f[iQr]);
    if (!qrDeFolioOk_(q) || hechos.has(q) || vistos.has(q) || (iVer >= 0 && String(f[iVer]) === '0')) continue;
    const id = String(iId >= 0 && f[iId] ? f[iId] : 'h1-' + r);
    if (ids.has('fol-' + id) || fuera.has(id)) continue;
    const c = coordsTxt_(f[iCo]); if (!c) continue;
    vistos.add(q);
    const fe = iLl >= 0 && f[iLl] instanceof Date ? Utilities.formatDate(f[iLl], tz, 'yyyy-MM-dd') : '';
    out.push({ id: id, folio: String(f[iFol] || ''), qr: q, lat: c[0], lng: c[1], cluster: String(iCl >= 0 ? f[iCl] || '' : ''), tecnicos: String(iTec >= 0 ? f[iTec] || '' : ''),
               cuadrilla: String(iCua >= 0 ? f[iCua] || '' : ''), fecha: fe, ubicacion: String(iUb >= 0 ? f[iUb] || '' : ''), causa: String(iCa >= 0 ? f[iCa] || '' : '') });
  }
  return out;
}
// 0.49.2: cualquier cambio en documentación o folios invalida la lista guardada de "Por documentar"
function pordocViejo_() { try { CacheService.getScriptCache().put('pordoc_gen', String(Date.now()), 21600); } catch (e) {} }
function porDocumentar_(user) {
  exige_(user, 'docEdit', 1, 'Tu usuario no corrige la documentación.');
  // 0.49.2: guardado 5 min; la llave cambia cuando se guarda o borra un folio o un cierre, o crecen las hojas
  const llave = 'pordoc_' + (CacheService.getScriptCache().get('pordoc_gen') || '0') + '_' + hojaDoc_().getLastRow() + '_' + hoja_(HOJA_FOLIOS).getLastRow() + '_' + hojaDescDoc_().getLastRow(), cache = CacheService.getScriptCache();
  try { const n = Number(cache.get(llave + '_n')); if (n) { const p = cache.getAll(Array.from({ length: n }, (_, i) => llave + '_' + i)), txt = Array.from({ length: n }, (_, i) => p[llave + '_' + i]);
    if (txt.every(x => x != null)) return { ok: true, lista: JSON.parse(txt.join('')), cache: true }; } } catch (e) {}
  const docs = leerDocs_(), pend = docs.filter(x => x.estado === 'PENDIENTE' && isFinite(Number(x.lat)) && Number(x.lat));
  const PASO = 0.002, celda = (la, lo) => Math.floor(la / PASO) + ',' + Math.floor(lo / PASO), rej = {};   // ~220 m; se miran la celda y sus vecinas
  pend.forEach(y => { const k = celda(Number(y.lat), Number(y.lng)); (rej[k] = rej[k] || []).push(y); });
  const lista = porDocumentarLista_(docs).map(x => {
    const ci = Math.floor(x.lat / PASO), cj = Math.floor(x.lng / PASO), cand = [];
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) (rej[(ci + i) + ',' + (cj + j)] || []).forEach(y => cand.push(y));
    const cerca = cand.map(y => ({ id: y.id, nombre: y.nombreKmz || '', m: Math.round(docMetros_(x.lat, x.lng, Number(y.lat), Number(y.lng))) }))
      .filter(z => z.m <= RADIO_CERCA_SRV_).sort((a, b) => a.m - b.m).slice(0, 6);
    const p = cerca[0] && cerca[0].m <= RADIO_LIGA_SRV_ ? cerca[0] : null;
    return Object.assign(x, { cerca: cerca }, p ? { liga: p.id, ligaNombre: p.nombre, ligaM: p.m } : {}); });
  try { const txt = JSON.stringify(lista), partes = {}, T = 90000, n = Math.ceil(txt.length / T) || 1;
    for (let i = 0; i < n; i++) partes[llave + '_' + i] = txt.slice(i * T, (i + 1) * T); partes[llave + '_n'] = String(n); cache.putAll(partes, 300); } catch (e) {}
  return { ok: true, lista: lista };
}
function documentarDeFolios_(user, ids, ajustes) {
  pordocViejo_();
  exige_(user, 'docEdit', 1, 'Tu usuario no corrige la documentación.');
  const quiero = new Set((ids || []).map(String)); if (!quiero.size) throw new Error('Elige al menos un folio.');
  ajustes = ajustes && typeof ajustes === 'object' ? ajustes : {};
  const cand = porDocumentarLista_().filter(x => quiero.has(x.id));
  const lock = candado_();
  try {
    const lista = leerDocs_(), ahora = new Date().toISOString(), hechos = [], log = hoja_('LOG_CAMBIOS'); let qrMapa = null;
    cand.forEach(x => {
      const aj = ajustes[x.id] || null, orig = x.qr + ' ' + x.lat + ',' + x.lng;   // 0.48.0: lo revisado en la ficha (QR, coordenadas y liga)
      if (aj) {
        const q = docNorm_(aj.qr || x.qr), la = Number(aj.lat), lo = Number(aj.lng);
        if (!qrDeFolioOk_(q)) return;
        x.qr = q; if (isFinite(la) && isFinite(lo) && la && lo && Math.abs(la) <= 90 && Math.abs(lo) <= 180) { x.lat = la; x.lng = lo; }
      }
      let m = RADIO_LIGA_SRV_ + 1, p = null;
      if (aj && aj.liga !== undefined && aj.liga !== 'auto') p = aj.liga ? lista.find(y => y.id === String(aj.liga) && y.estado === 'PENDIENTE') || null : null;
      else lista.forEach(y => { if (y.estado !== 'PENDIENTE') return; const d = docMetros_(x.lat, x.lng, Number(y.lat), Number(y.lng)); if (d < m) { m = d; p = y; } });
      try {
        const r = docAplicar_(lista, { id: 'fol-' + x.id, qr: x.qr, lat: x.lat, lng: x.lng, cluster: x.cluster, origen: 'FOLIO ' + x.folio, tipo: '2N', liga: p ? p.id : '', deFolio: true }, user, ahora, {});
        if (x.tecnicos) r.quien = String(x.tecnicos).split(' , ')[0];
        if (x.cuadrilla) r.empresa = x.cuadrilla;
        if (aj && aj.ing && typeof aj.ing === 'object')       // 0.48.3: ingeniería, OLT y F/S/P capturados en la ficha
          ['ingenieria', 'olt', 'frame', 'slot', 'puerto', 'core', 'pos', 'fibra'].forEach(k => { let v = String(aj.ing[k] == null ? '' : aj.ing[k]).trim().toUpperCase().slice(0, 80);
            if (k === 'olt') v = v.replace(/[\s_\-]+$/, ''); if (v) r[k] = v; });
        if (!r.olt || r.slot === '' || r.slot === undefined) {      // 0.48.6: OLT y F/S/P del KMZ de QR por el código del QR
          if (!qrMapa) { qrMapa = {}; leerQr_().forEach(z => { if (z[1] && fspOk_(z[2])) qrMapa[docNorm_(z[0])] = z; }); }
          const z = qrMapa[docNorm_(r.qr)]; if (z && (!r.olt || oltN_(r.olt) === z[1])) { const p = z[2].split('/'); r.olt = z[1]; r.frame = p[0]; r.slot = p[1]; r.puerto = p[2]; }
        }
        hechos.push(r);
        log.appendRow(seguro_([new Date(), r.id, r.qr, user.nombre, aj ? 'DOC 2N DESDE FOLIO (REVISADO)' : 'DOC 2N DESDE FOLIO', 'QR', aj && orig !== x.qr + ' ' + x.lat + ',' + x.lng ? orig : '', 'Folio ' + x.folio + (p ? ' · ligado a ' + (p.nombreKmz || p.id) : ' · cierre nuevo')]));
      } catch (e) { /* QR repetido u otro problema: se queda en la lista */ }
    });
    if (hechos.length) escribirDocs_(lista);
    return { ok: true, hechos: hechos.length, docs: hechos };
  } finally { lock.releaseLock(); }
}
// 0.48.0: folios que el administrador descarta de "Por documentar" (QR mal capturado, no es un 2N real…). No se borran del folio.
const RADIO_CERCA_SRV_ = 200;
const hojaDescDoc_ = () => hojaCon_('DOC_DESCARTADOS', ['ID FOLIO', 'FOLIO', 'QR', 'MOTIVO', 'QUIEN', 'FECHA']);
function descartadosDoc_() { const h = hojaDescDoc_(), n = h.getLastRow(); return new Set(n < 2 ? [] : h.getRange(2, 1, n - 1, 1).getValues().map(r => String(r[0]))); }
function descartarDeFolio_(user, id, motivo) {
  pordocViejo_();
  exige_(user, 'docEdit', 1, 'Tu usuario no corrige la documentación.');
  const x = porDocumentarLista_().find(y => y.id === String(id || ''));
  if (!x) throw new Error('Ese folio ya no está por documentar.');
  const lock = candado_();
  try {
    hojaDescDoc_().appendRow(seguro_([x.id, x.folio, x.qr, String(motivo || '').slice(0, 200), user.nombre, new Date()]));
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), 'fol-' + x.id, x.qr, user.nombre, 'DESCARTADO DE POR DOCUMENTAR', '', '', 'Folio ' + x.folio + (motivo ? ' · ' + String(motivo).slice(0, 200) : '')]));
    return { ok: true };
  } finally { lock.releaseLock(); }
}
/* ---------- Levantamientos (solo administrador) ----------
 * Hoja LEVANTAMIENTOS: un renglón por levantamiento (resumen). El levantamiento completo (puntos y conexiones) va en un
 * archivo JSON en Drive (carpeta "NODO · Levantamientos"); las fotos en su subcarpeta Fotos. Gana el cambio más reciente.
 */
const CARPETA_LEV = 'NODO · Levantamientos';
const ENC_LEV = ['ID', 'NOMBRE', 'POSTES', 'REGISTROS', 'OTROS', 'CONEXIONES', 'CREADO', 'ACTUALIZADO', 'ARCHIVO'];
function carpetaLev_(sub) {
  const it = DriveApp.getFoldersByName(CARPETA_LEV), raiz = it.hasNext() ? it.next() : DriveApp.createFolder(CARPETA_LEV);
  if (!sub) return raiz;
  const s = raiz.getFoldersByName(sub); return s.hasNext() ? s.next() : raiz.createFolder(sub);
}
function levantamientos_(user) {
  exigeLev_(user);
  const h = hojaCon_('LEVANTAMIENTOS', ENC_LEV), n = h.getLastRow();
  return { ok: true, lista: n < 2 ? [] : h.getRange(2, 1, n - 1, ENC_LEV.length).getValues().filter(r => r[0]).map(r => ({ id: String(r[0]), nombre: String(r[1]), actualizado: String(r[7]) })) };
}
function levantamiento_(user, id) {
  exigeLev_(user);
  const h = hojaCon_('LEVANTAMIENTOS', ENC_LEV), n = h.getLastRow();
  const r = n < 2 ? null : h.getRange(2, 1, n - 1, ENC_LEV.length).getValues().find(x => String(x[0]) === String(id));
  if (!r) throw new Error('No encontré ese levantamiento.');
  return { ok: true, lev: JSON.parse(DriveApp.getFileById(String(r[8])).getBlob().getDataAsString()) };
}
function guardarLev_(user, L) {
  exigeLev_(user);
  if (!/^[\w-]{6,60}$/.test(String(L.id || '')) || !Array.isArray(L.puntos) || !Array.isArray(L.conex)) throw new Error('Levantamiento incompleto');
  L.puntos.forEach(p => { delete p._fotoPend; delete p.mini; });
  const lock = candado_();
  try {
    const h = hojaCon_('LEVANTAMIENTOS', ENC_LEV), n = h.getLastRow(), v = n < 2 ? [] : h.getRange(2, 1, n - 1, ENC_LEV.length).getValues();
    const i = v.findIndex(r => String(r[0]) === String(L.id));
    if (i >= 0 && String(v[i][7]) > String(L.actualizado || '')) return { ok: true, viejo: true };
    const txt = JSON.stringify(L), nombre = String(L.nombre || 'LEVANTAMIENTO').slice(0, 80) + '.json';
    let archivo = i >= 0 ? String(v[i][8]) : '';
    if (archivo) { try { const f = DriveApp.getFileById(archivo); f.setContent(txt); f.setName(nombre); } catch (e) { archivo = ''; } }
    if (!archivo) archivo = carpetaLev_().createFile(nombre, txt, 'application/json').getId();
    const cuenta = t => L.puntos.filter(p => p.tipo === t).length;
    const fila = [L.id, L.nombre, cuenta('POSTE'), cuenta('REGISTRO'), cuenta('OTRO'), L.conex.length, L.creado, L.actualizado, archivo].map(x => String(x == null ? '' : x));
    h.getRange(i >= 0 ? i + 2 : n + 1, 1, 1, fila.length).setNumberFormat('@').setValues(seguro_([fila]));
    return { ok: true };
  } finally { lock.releaseLock(); }
}
/* 0.51.16: ruta GPS de la cuadrilla al documentar. La graba el teléfono (puntos cada 5 m o más) y la sube aquí.
   Puntos en texto compacto "lat,lng,seg;…" (seg = segundos desde el inicio), máximo RUTA_MAX_PTS_ puntos
   (si llegan más, se adelgazan). La ven quien la grabó, su cuadrilla y quien corrige la documentación. */
const ENC_RUTAS_ = ['ID', 'CUADRILLA', 'POR', 'NOMBRE', 'INICIO', 'FIN', 'METROS', 'PUNTOS', 'ACTUALIZADO', 'DATOS'];
const RUTA_MAX_PTS_ = 1800;
function puntosRuta_(txt) {
  return String(txt || '').split(';').map(t => t.split(',').map(Number)).filter(p => p.length >= 2 && isFinite(p[0]) && isFinite(p[1]) && Math.abs(p[0]) <= 90 && Math.abs(p[1]) <= 180 && (p[0] || p[1]));
}
function textoRuta_(pts) {
  let l = pts; while (l.length > RUTA_MAX_PTS_) l = l.filter((p, i) => i % 2 === 0 || i === l.length - 1);
  return l.map(p => [Number(p[0]).toFixed(6), Number(p[1]).toFixed(6), Math.max(0, Math.round(Number(p[2]) || 0))].join(',')).join(';');
}
function metrosRuta_(pts) { let m = 0; for (let i = 1; i < pts.length; i++) m += docMetros_(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1]); return Math.round(m); }
function guardarRutaGps_(user, r) {
  exige_(user, 'docCap', 1, 'Tu usuario no documenta 2N.');
  if (!/^[\w-]{6,60}$/.test(String(r.id || ''))) throw new Error('Ruta incompleta');
  const pts = puntosRuta_(r.puntos); if (pts.length < 2) throw new Error('La ruta necesita al menos 2 puntos');
  const lock = candado_();
  try {
    const h = hojaCon_('RUTAS_GPS', ENC_RUTAS_), n = h.getLastRow();
    const viejo = n < 2 ? null : h.getRange(2, 1, n - 1, ENC_RUTAS_.length).getValues().map((f, i) => ({ f: f, fila: i + 2 })).find(x => String(x.f[0]) === String(r.id));
    if (viejo) { const o = JSON.parse(String(viejo.f[9]) || '{}'); if (o.porId && o.porId !== user.id && !docAdmin_(user)) throw new Error('Esa ruta es de otra persona.'); }
    const txt = textoRuta_(pts), lp = puntosRuta_(txt);
    const o = { id: String(r.id), cuadrilla: user.cuadrilla || '', porId: user.id, por: user.nombre || '', nombre: String(r.nombre || '').trim().toUpperCase().slice(0, 80),
      inicio: String(r.inicio || '').slice(0, 30), fin: String(r.fin || '').slice(0, 30), metros: metrosRuta_(lp), n: lp.length,
      nota: String(r.nota || '').trim().slice(0, 300), actualizado: String(r.actualizado || new Date().toISOString()).slice(0, 30), puntos: txt };
    if (viejo && String(viejo.f[8]) > o.actualizado) return { ok: true, viejo: true };
    guardarFilaJson_(h, o, [o.id, o.cuadrilla, o.por, o.nombre, o.inicio, o.fin, o.metros, o.n, o.actualizado, JSON.stringify(o)], 8);
    if (!viejo) bitacora_(user, 'RUTA_GPS', (o.nombre || 'Ruta') + ' · ' + o.metros + ' m · ' + o.n + ' puntos', '', '');
    return { ok: true, metros: o.metros, n: o.n };
  } finally { lock.releaseLock(); }
}
function rutasGps_(user, req) {
  if (!puede_(user, 'docCap', 1) && !puede_(user, 'docVer', 1)) throw new Error('Tu usuario no usa documentación.');
  const todas = docAdmin_(user), dias = Math.min(365, Math.max(1, Number(req && req.dias) || 60));
  const desde = new Date(Date.now() - dias * 864e5).toISOString();
  const l = leerJson_(hojaCon_('RUTAS_GPS', ENC_RUTAS_), 9).filter(o => String(o.fin || o.actualizado) >= desde &&
    (todas || o.porId === user.id || (user.cuadrilla && o.cuadrilla === user.cuadrilla)));
  return { ok: true, lista: l.sort((a, b) => String(b.inicio).localeCompare(String(a.inicio))).slice(0, 300) };
}
function fotoLev_(user, id, punto, foto) {
  exigeLev_(user);
  if (!foto) throw new Error('Falta la foto');
  return { ok: true, foto: subirArchivo_(carpetaLev_('Fotos'), foto, 'image/jpeg', 'LEV_' + String(punto || '').replace(/\W+/g, '_') + '_' + String(id).slice(0, 8) + '_' + Date.now() + '.jpg') };
}
function borrarLev_(user, id) {
  exigeLev_(user);
  const lock = candado_();
  try {
    const h = hojaCon_('LEVANTAMIENTOS', ENC_LEV), n = h.getLastRow(), v = n < 2 ? [] : h.getRange(2, 1, n - 1, ENC_LEV.length).getValues();
    const i = v.findIndex(r => String(r[0]) === String(id)); if (i < 0) return { ok: true };
    try { DriveApp.getFileById(String(v[i][8])).setTrashed(true); } catch (e) {}
    h.deleteRow(i + 2);
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), id, v[i][1], user.nombre, 'LEVANTAMIENTO BORRADO', '', '', v[i][2] + ' postes · ' + v[i][3] + ' registros']));
    return { ok: true };
  } finally { lock.releaseLock(); }
}
// Rutas del KMZ editadas en la app (mover/borrar puntos, rutas nuevas): reemplazan el archivo de rutas del KMZ.
// El KMZ original no se toca: los cambios se escriben al descargar el "KMZ actualizado".
function guardarRutas_(user, id, rutas) {
  exige_(user, 'docEdit', 1, 'Tu usuario no puede modificar la documentación.');
  if (!Array.isArray(rutas) || rutas.length > 6000) throw new Error('Rutas inválidas.');
  const num = v => Math.round(Number(v) * 1e6) / 1e6;
  const limpias = rutas.map(r => {
    const o = { n: String(r.n || '').slice(0, 120), f: String(r.f || '').slice(0, 300), color: /^#[0-9a-f]{6}$/i.test(String(r.color || '')) ? String(r.color) : '',
      c: (Array.isArray(r.c) ? r.c : []).slice(0, 5000).map(p => [num(p[0]), num(p[1])]).filter(p => isFinite(p[0]) && isFinite(p[1])) };
    ['pm', 'li', 'o'].forEach(k => { if (r[k] !== undefined && r[k] !== null && isFinite(Number(r[k]))) o[k] = Number(r[k]); });
    ['nueva', 'ed', 'borrada', 'hist'].forEach(k => { if (r[k]) o[k] = true; });
    if (r.hist) { o.rfc = String(r.rfc || '').replace(/[^\w.\-]/g, '').slice(0, 20); o.fecha = String(r.fecha || '').slice(0, 10); }      // 0.51.2: ruta reemplazada por una RFC (historial)
    else if (r.rfc) { o.rfc = String(r.rfc).replace(/[^\w.\-]/g, '').slice(0, 20); o.fecha = String(r.fecha || '').slice(0, 10); }
    return o;
  });
  const lock = candado_();
  try {
    const hc = hojaCapas_(), vc = hc.getDataRange().getValues(), fila = vc.findIndex((r, i) => i > 0 && String(r[0]) === String(id));
    if (fila < 1) throw new Error('No encontré ese KMZ; recarga la lista.');
    DriveApp.getFileById(String(vc[fila][3])).setContent(JSON.stringify(limpias));
    const ahora = new Date().toISOString();
    hc.getRange(fila + 1, 6).setValue(seguro_(ahora));
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), id, vc[fila][1], user.nombre, 'DOC RUTAS EDITADAS', '', '',
      limpias.filter(r => r.ed).length + ' editadas · ' + limpias.filter(r => r.borrada).length + ' borradas · ' + limpias.filter(r => r.nueva).length + ' nuevas · ' + limpias.filter(r => r.hist).length + ' en historial']));
    return { ok: true, capa: { id: String(id), nombre: String(vc[fila][1]), puntos: Number(vc[fila][4]) || 0, actualizado: ahora, tipo: String(vc[fila][7]) } };
  } finally { lock.releaseLock(); }
}
// Ingeniería de un cierre (OLT, puerto, título…): solo el administrador
function guardarIng_(user, id, ing) {
  pordocViejo_();
  const lock = candado_();
  try {
    const lista = leerDocs_(), r = ingAplicar_(lista, id, ing, user), i = lista.indexOf(r);
    hojaDoc_().getRange(i + 2, 1, 1, DOC_COLS.length).setNumberFormat('@').setValues(seguro_([filaDoc_(r)]));
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), r.id, r.qr, user.nombre, 'DOC INGENIERIA', '', '', ING_CAMPOS_.map(k => r[k]).filter(String).join(' · ')]));
    return { ok: true, doc: r };
  } finally { lock.releaseLock(); }
}
// Dirección de calle de unas coordenadas, como la escribe Google ("Calle 268, Colonia, 48000 Ciudad, Edo.")
function direccionDe_(lat, lng) {
  lat = Number(lat); lng = Number(lng);
  if (!isFinite(lat) || !isFinite(lng) || !lat || !lng) return '';
  try {
    const g = Maps.newGeocoder().setLanguage('es').reverseGeocode(lat, lng);
    const r = g && g.status === 'OK' && g.results && g.results[0];
    return r ? String(r.formatted_address).replace(/,\s*(M[eé]xico|Mexico|M[eé]x\.)\s*$/i, '').trim() : '';
  } catch (e) { return ''; }
}
// Menú: escribe la dirección a lo documentado que no la tiene (hasta 150 por vez)
function rellenarDirecciones() {
  const h = hojaDoc_(), lista = leerDocs_(), col = DOC_COLS.findIndex(c => c[0] === 'direccion') + 1;
  let n = 0, faltan = 0;
  lista.forEach((x, i) => {
    if (x.estado !== 'DOCUMENTADO' || x.direccion) return;
    if (n >= 150) { faltan++; return; }
    const d = direccionDe_(x.lat, x.lng); if (d) { h.getRange(i + 2, col).setValue(seguro_(d)); n++; }
    Utilities.sleep(120);
  });
  SpreadsheetApp.getUi().alert(n + ' dirección(es) escrita(s).' + (faltan ? ' Faltan ' + faltan + ': vuelve a correrlo.' : ''));
}
// Borrar un cierre documentado (solo administrador). Si era un 2N del KMZ regresa a PENDIENTE en su lugar;
// si no, sale de la hoja. Lo borrado queda en DOC_BORRADOS con quién, cuándo y por qué (la foto se queda en Drive).
function borrarDoc_(user, id, motivo) {
  pordocViejo_();
  exige_(user, 'docEdit', 1, 'Tu usuario no puede modificar la documentación.');
  motivo = String(motivo || '').trim();
  if (motivo.length < 4) throw new Error('Escribe el motivo.');
  const lock = candado_();
  try {
    const lista = leerDocs_(), i = lista.findIndex(x => x.id === String(id));
    if (i < 0) return { ok: true, noEstaba: true };
    const x = lista[i], h = hojaDoc_(), ss = SpreadsheetApp.getActive();
    let hb = ss.getSheetByName('DOC_BORRADOS');
    if (!hb) { hb = ss.insertSheet('DOC_BORRADOS'); hb.getRange(1, 1, 1, DOC_COLS.length + 3).setValues(seguro_([['BORRADO_POR', 'FECHA_BORRADO', 'MOTIVO'].concat(DOC_COLS.map(c => c[1]))])).setFontWeight('bold'); hb.setFrozenRows(1); }
    hb.appendRow(seguro_([user.nombre, new Date(), motivo].concat(filaDoc_(x))));
    let queda = null;
    if (x.capa && x.pm !== '' && x.estado === 'DOCUMENTADO') {
      let t = ''; try { t = JSON.parse(x.extra || '{}').t || ''; } catch (e) {}
      queda = Object.assign({}, x, { qr: '', estado: 'PENDIENTE', capacidad: '', brazo: '', origen: 'KMZ', registradoPor: '', quien: '', empresa: '', fecha: '',
        notas: '', tipo: t, foto: '', pot: '', direccion: '', actualizado: new Date().toISOString() });
      h.getRange(i + 2, 1, 1, DOC_COLS.length).setNumberFormat('@').setValues(seguro_([filaDoc_(queda)]));
    } else h.deleteRow(i + 2);
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), x.id, x.qr, user.nombre, 'DOC BORRADO', '', [x.qr || x.tipo, x.brazo].join(' · '), motivo]));
    return { ok: true, doc: queda };
  } finally { lock.releaseLock(); }
}
function carpetaDoc_() {
  const it = DriveApp.getFoldersByName(CARPETA_DOC);
  return it.hasNext() ? it.next() : DriveApp.createFolder(CARPETA_DOC);
}
function capaDatos_(user, id, conArchivo) {
  if (!puede_(user, 'docVer', 1) && !capasActivas_().has(String(id))) throw new Error('Ese KMZ no es de un proyecto activo.');
  const c = hojaCapas_().getDataRange().getValues().find(r => String(r[0]) === String(id));
  if (!c) throw new Error('No encontré ese KMZ; recarga la lista.');
  const res = { ok: true, tipo: String(c[7]), rutas: JSON.parse(DriveApp.getFileById(String(c[3])).getBlob().getDataAsString() || '[]') };
  if (conArchivo) { exige_(user, 'docVer', 2, 'Tu usuario no descarga KMZ.'); exige_(user, 'desc', 2, 'Tu usuario no descarga archivos.'); res.archivo = Utilities.base64Encode(DriveApp.getFileById(String(c[2])).getBlob().getBytes()); }
  return res;
}
function cargarCapa_(user, d) {
  exige_(user, 'docEdit', 1, 'Tu usuario no puede modificar la documentación.');
  const nombre = String(d.nombre || '').trim().replace(/\s+/g, ' ');
  if (!nombre || !d.archivo) throw new Error('Falta el archivo KMZ.');
  const txt = (v, n) => String(v == null ? '' : v).slice(0, n || 80);
  const puntos = (d.puntos || []).map(p => { const o = { pm: Number(p.pm), nombre: txt(p.nombre, 120), carpeta: txt(p.carpeta, 300), lat: Number(p.lat), lng: Number(p.lng), cluster: txt(p.cluster),
      tipo: ['1N', 'DERIVACION', '2N'].indexOf(String(p.tipo)) >= 0 ? String(p.tipo) : '', capacidad: txt(p.capacidad, 10), extra: txt(p.extra, 4000) };
    ING_CAMPOS_.forEach(k => { o[k] = txt(p[k]).toUpperCase(); }); return o; })
    .filter(p => isFinite(p.lat) && isFinite(p.lng) && isFinite(p.pm));
  const lock = candado_();
  try {
    const hc = hojaCapas_(), vc = hc.getDataRange().getValues(), carpeta = carpetaDoc_(), ahora = new Date().toISOString();
    const fila = vc.findIndex((r, i) => i > 0 && norm_(r[1]) === norm_(nombre));
    const id = fila > 0 ? String(vc[fila][0]) : 'K' + Utilities.getUuid().replace(/-/g, '').slice(0, 6);
    if (fila > 0) [2, 3].forEach(c => { try { DriveApp.getFileById(String(vc[fila][c])).setTrashed(true); } catch (e) {} });
    const tipo = d.tipo === 'kml' ? 'kml' : 'kmz';
    const fa = carpeta.createFile(Utilities.newBlob(Utilities.base64Decode(d.archivo), tipo === 'kml' ? 'application/vnd.google-earth.kml+xml' : 'application/vnd.google-earth.kmz', nombre + '.' + tipo));
    const fr = carpeta.createFile(nombre + ' (rutas).json', JSON.stringify(d.rutas || []), 'application/json');
    const lista = leerDocs_(), r = capaAplicar_(lista, id, puntos, ahora);
    escribirDocs_(lista);
    hc.getRange(fila > 0 ? fila + 1 : hc.getLastRow() + 1, 1, 1, 8).setValues(seguro_([[id, nombre, fa.getId(), fr.getId(), puntos.length, ahora, user.nombre, tipo]]));
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), id, nombre, user.nombre, 'DOC KMZ CARGADO', '', '', puntos.length + ' 2N · ' + r.pendientes + ' pendientes · ' + r.ligados + ' ligados']));
    return { ok: true, capa: { id: id, nombre: nombre, actualizado: ahora, puntos: puntos.length, tipo: tipo }, pendientes: r.pendientes, ligados: r.ligados };
  } finally { lock.releaseLock(); }
}

/* ---------- Proyectos y validación (solo administrador) ----------
 * PROYECTOS_VALIDACION: un renglón por proyecto; INCIDENCIAS: un renglón por incidencia del recorrido.
 * Las columnas de la izquierda son para leer rápido en el Sheets; DATOS guarda todo (JSON). Gana el cambio más reciente.
 * Fotos y actas van a Drive: carpeta "Folios FO · Proyectos" / nombre del proyecto.
 */
const CARPETA_PROY = 'Folios FO · Proyectos';
function hojaCon_(nombre, enc) {
  const ss = SpreadsheetApp.getActive();
  let h = ss.getSheetByName(nombre);
  if (!h) { h = ss.insertSheet(nombre); h.getRange(1, 1, 1, enc.length).setValues(seguro_([enc])).setFontWeight('bold'); h.setFrozenRows(1); h.getRange(1, 1, h.getMaxRows(), enc.length).setNumberFormat('@'); }
  return h;
}
const hojaProy_ = () => hojaCon_('PROYECTOS_VALIDACION', ['ID', 'NOMBRE', 'CLUSTER', 'PROVEEDOR', 'ESTADO', 'ACTUALIZADO', 'DATOS']);
const hojaInc_ = () => hojaCon_('INCIDENCIAS', ['ID', 'PROYECTO', 'TIPO', 'ESTADO', 'LAT', 'LNG', 'DETALLE', 'FOTO', 'FOTO_CORRECCION', 'FECHA', 'QUIEN', 'ACTUALIZADO', 'DATOS']);
function leerJson_(h, colDatos) {
  const n = h.getLastRow(); if (n < 2) return [];
  return h.getRange(2, colDatos + 1, n - 1, 1).getValues().map(r => { try { return JSON.parse(r[0]); } catch (e) { return null; } }).filter(Boolean);
}
function guardarFilaJson_(h, o, fila, colAct) {      // alta o cambio por ID; si en la hoja hay algo más nuevo, se queda
  if (!/^[\w-]{6,60}$/.test(String(o.id || ''))) throw new Error('Registro incompleto');
  const n = h.getLastRow(); let r = -1;
  if (n > 1) { const hit = h.getRange(2, 1, n - 1, 1).createTextFinder(o.id).matchEntireCell(true).findNext(); if (hit) r = hit.getRow(); }
  if (r > 0 && String(h.getRange(r, colAct + 1).getValue()) > String(o.actualizado || '')) return false;
  h.getRange(r > 0 ? r : n + 1, 1, 1, fila.length).setNumberFormat('@').setValues(seguro_([fila.map(x => x === undefined || x === null ? '' : String(x))]));
  return true;
}
function guardarProyecto_(p) {
  const lock = candado_();
  try {
    guardarFilaJson_(hojaProy_(), p, [p.id, p.nombre, p.cluster, p.proveedor, p.estado, p.actualizado, JSON.stringify(p)], 5);
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function carpetaProyecto_(nombre) {
  const it = DriveApp.getFoldersByName(CARPETA_PROY), raiz = it.hasNext() ? it.next() : DriveApp.createFolder(CARPETA_PROY);
  const nom = String(nombre || 'SIN PROYECTO').replace(/[\\/]/g, '-'), sub = raiz.getFoldersByName(nom);
  return sub.hasNext() ? sub.next() : raiz.createFolder(nom);
}
function nombreProyecto_(id) {
  const p = leerJson_(hojaProy_(), 6).find(x => x.id === id); return p ? p.nombre : 'SIN PROYECTO';
}
function subirArchivo_(carpeta, b64, mime, nombre) {
  const f = carpeta.createFile(Utilities.newBlob(Utilities.base64Decode(b64), mime, nombre));
  if (fotosPublicas_()) try { f.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW); } catch (e) {}   // solo si elegiste fotos con enlace (menú NODO)
  return { id: f.getId(), url: f.getUrl() };
}
function guardarIncidencia_(i, foto, fotoCorr) {
  if (!i.proyecto) throw new Error('Incidencia sin proyecto');
  if ((foto && !(i.foto && i.foto.id)) || (fotoCorr && !(i.fotoCorr && i.fotoCorr.id))) {    // fotos fuera del candado: pueden tardar
    const c = carpetaProyecto_(nombreProyecto_(i.proyecto)), base = String(i.tipo || 'INCIDENCIA').replace(/\W+/g, '_') + '_' + String(i.fecha || '').slice(0, 19).replace(/\D/g, '');
    if (foto && !(i.foto && i.foto.id)) i.foto = subirArchivo_(c, foto, 'image/jpeg', base + '.jpg');
    if (fotoCorr && !(i.fotoCorr && i.fotoCorr.id)) i.fotoCorr = subirArchivo_(c, fotoCorr, 'image/jpeg', base + '_CORREGIDO.jpg');
  }
  const lock = candado_();
  try {
    guardarFilaJson_(hojaInc_(), i, [i.id, nombreProyecto_(i.proyecto), i.tipo, i.estado, i.lat, i.lng, i.desc, i.foto ? i.foto.url : '', i.fotoCorr ? i.fotoCorr.url : '',
      String(i.fecha || '').replace('T', ' ').slice(0, 19), i.quien, i.actualizado, JSON.stringify(i)], 11);
    return { ok: true, incidencia: { id: i.id, foto: i.foto || null, fotoCorr: i.fotoCorr || null } };
  } finally { lock.releaseLock(); }
}
function b64DeArchivo_(id) { try { return Utilities.base64Encode(DriveApp.getFileById(String(id)).getBlob().getBytes()); } catch (e) { return ''; } }
function adjuntarActa_(d) {
  if (!d.archivo) throw new Error('Falta el archivo');
  const f = subirArchivo_(carpetaProyecto_(d.nombreProyecto || nombreProyecto_(d.proyecto)), d.archivo, d.mime || 'application/octet-stream', String(d.nombre || 'acta'));
  return { ok: true, acta: { id: f.id, url: f.url, nombre: String(d.nombre || 'acta'), fecha: new Date().toISOString() } };
}

/* ---------- Preventivo: OTs de mantenimiento preventivo ----------
 * PREVENTIVO: un renglón por OT (la OT son 8 números). DATOS guarda todo. Fotos de antes, durante y después en Drive:
 * carpeta "NODO · Preventivo" / AAAA-MM. Su material (raquetas, etiquetas y acero) sale del stock de la cuadrilla
 * y entra al reporte semanal como MANTENIMIENTO PREVENTIVO; los cinchos los pone el proveedor y solo van en el script.
 */
const CARPETA_PREV = 'NODO · Preventivo', FOTOS_PREV = ['antes', 'durante', 'despues'];
const ENC_PREV = ['ID', 'OT', 'FECHA_TERMINO', 'BRAZO', 'INCIDENCIA', 'CUADRILLA', 'TECNICO', 'AUXILIAR', 'LAT', 'LNG', 'UBICACION', 'CLUSTER', 'ORIGEN',
  'FOTO_ANTES', 'FOTO_DURANTE', 'FOTO_DESPUES', 'QUIEN', 'ACTUALIZADO', 'DATOS'];
const hojaPrev_ = () => hojaCon_('PREVENTIVO', ENC_PREV);
function leerPrev_() {                   // sin crear la hoja si todavía no existe
  const h = SpreadsheetApp.getActive().getSheetByName('PREVENTIVO');
  return h ? leerJson_(h, ENC_PREV.length - 1) : [];
}
function listarPrev_(user) {
  const t = leerPrev_();
  return puede_(user, 'prevVer', 1) ? t : t.filter(o => user.cuadrilla && o.cuadrilla === user.cuadrilla);
}
function carpetaPrev_(mes) {
  const it = DriveApp.getFoldersByName(CARPETA_PREV), raiz = it.hasNext() ? it.next() : DriveApp.createFolder(CARPETA_PREV);
  const sub = raiz.getFoldersByName(mes);
  return sub.hasNext() ? sub.next() : raiz.createFolder(mes);
}
function otRepetida_(h, o) {
  const n = h.getLastRow(); if (n < 2) return false;
  return h.getRange(2, 2, n - 1, 1).createTextFinder(String(o.ot)).matchEntireCell(true).findAll()
    .some(c => String(h.getRange(c.getRow(), 1).getValue()) !== String(o.id));
}
function guardarPrev_(user, o, fotos) {
  if (!/^\d{8}$/.test(String(o.ot || ''))) throw new Error('La OT debe tener 8 números.');
  if (!puede_(user, 'prevCap', 1)) throw new Error('Solo las cuadrillas de preventivo registran OTs preventivas.');
  if (!puede_(user, 'prevCap', 2) && (!user.cuadrilla || o.cuadrilla !== user.cuadrilla)) throw new Error('Solo puedes registrar OTs de tu cuadrilla.');
  o.riesgo = ['PODA', 'CONSTRUCCIÓN'].indexOf(String(o.riesgo || '')) >= 0 ? String(o.riesgo) : '';      // 0.51.2: riesgo para la red (de ahí sale la RFC de cambio de ruta)
  const h = hojaPrev_();
  if (otRepetida_(h, o)) throw new Error('La OT ' + o.ot + ' ya está registrada.');
  o.fotos = o.fotos || {};
  const faltan = FOTOS_PREV.filter(k => fotos[k] && !(o.fotos[k] && o.fotos[k].id));
  if (faltan.length) {                    // fotos fuera del candado: pueden tardar
    const c = carpetaPrev_(String(o.termino || o.inicio || '').slice(0, 7) || 'SIN FECHA');
    faltan.forEach(k => { o.fotos[k] = subirArchivo_(c, fotos[k], 'image/jpeg', 'OT' + o.ot + '_' + k.toUpperCase() + '.jpg'); });
  }
  const lock = candado_();
  try {
    if (otRepetida_(h, o)) throw new Error('La OT ' + o.ot + ' ya está registrada.');
    const f = o.fotos;
    if (String(h.getRange(1, ENC_PREV.length + 1).getValue()) !== 'CLUSTER EXACTO') h.getRange(1, ENC_PREV.length + 1).setValue('CLUSTER EXACTO').setFontWeight('bold');
    guardarFilaJson_(h, o, [o.id, o.ot, String(o.termino || '').replace('T', ' '), o.brazo, o.incidencia, o.cuadrilla, o.tecnico, o.auxiliar, o.lat, o.lng,
      o.ubicacion, o.cluster, o.origen].concat(FOTOS_PREV.map(k => f[k] ? f[k].url : ''), [user.nombre, o.actualizado, JSON.stringify(o), o.clusterExacto || '']), ENC_PREV.length - 2);
    return { ok: true, ot: { id: o.id, fotos: o.fotos } };
  } finally { lock.releaseLock(); }
}
// Material de las OTs de preventivo posterior al conteo de su cuadrilla
function consumosPrev_(t0, soloCua) {
  return leerPrev_().filter(o => o.cuadrilla && t0[o.cuadrilla] && (!soloCua || o.cuadrilla === soloCua) && o.fin && String(o.fin) >= t0[o.cuadrilla])
    .map(o => ({ cuadrilla: o.cuadrilla, fecha: String(o.fin), folio: 'OT ' + o.ot, items: o.mat || {} }))
    .filter(c => Object.keys(c.items).length);
}
/* ---------- Recorrido mensual de preventivo ----------
 * RECORRIDOS: un renglón por KMZ de brazos del mes (DATOS guarda los brazos con su trazo). La cuadrilla marca cada brazo como concluido.
 */
const ENC_REC = ['ID', 'MES', 'NOMBRE', 'BRAZOS', 'CONCLUIDOS', 'ACTUALIZADO', 'DATOS'];
function leerRec_() { const h = SpreadsheetApp.getActive().getSheetByName('RECORRIDOS'); return h ? leerJson_(h, ENC_REC.length - 1) : []; }
function filaRec_(x) { return [x.id, x.mes, x.nombre, x.brazos.length, x.brazos.filter(b => b.estado === 'CONCLUIDO').length, x.actualizado, JSON.stringify(x)]; }
// 0.47.3: el recorrido lo cargan quien crea recorridos o quien descarga y carga ID (coordinador e ing. de red)
const cargaRec_ = u => puede_(u, 'prevCap', 2) || puede_(u, 'prevVer', 3);
function guardarRecorrido_(user, x) {
  if (!cargaRec_(user)) throw new Error('Tu usuario no crea recorridos.');
  if (!/^\d{4}-\d{2}$/.test(String(x.mes || '')) || !(x.brazos || []).length) throw new Error('Recorrido incompleto');
  if (JSON.stringify(x).length > 49000) throw new Error('El KMZ es demasiado grande para un solo recorrido; divídelo en dos.');
  const lock = candado_();
  try { guardarFilaJson_(hojaCon_('RECORRIDOS', ENC_REC), x, filaRec_(x), 5); return { ok: true }; } finally { lock.releaseLock(); }
}
function marcarBrazo_(user, id, brazo, estado, cuando) {
  if (!puede_(user, 'prevCap', 1)) throw new Error('Solo las cuadrillas de preventivo marcan brazos.');
  const lock = candado_();
  try {
    const h = hojaCon_('RECORRIDOS', ENC_REC), n = h.getLastRow();
    const hit = n > 1 ? h.getRange(2, 1, n - 1, 1).createTextFinder(String(id)).matchEntireCell(true).findNext() : null;
    if (!hit) throw new Error('No encontré ese recorrido; actualiza la lista.');
    const x = JSON.parse(h.getRange(hit.getRow(), ENC_REC.length).getValue()), b = x.brazos.find(y => y.n === brazo);
    if (!b) throw new Error('Ese brazo no está en el recorrido.');
    if (estado === 'CONCLUIDO') Object.assign(b, { estado: 'CONCLUIDO', por: user.cuadrilla || user.nombre, quienId: user.id, cuando: String(cuando || new Date().toISOString()) });
    else { b.estado = 'PENDIENTE'; b.por = ''; b.cuando = ''; b.quienId = ''; }
    x.actualizado = new Date().toISOString();
    h.getRange(hit.getRow(), 1, 1, ENC_REC.length).setNumberFormat('@').setValues(seguro_([filaRec_(x).map(String)]));
    return { ok: true, brazo: b, actualizado: x.actualizado };
  } finally { lock.releaseLock(); }
}
const normBrazo_ = s => String(s || '').toUpperCase().replace(/[\s-]/g, '');
// Reportes de coordinación: ID de cada brazo (Excel mensual de la coordinadora) y fotos chicas para el reporte semanal
function idsRecorrido_(user, id, ids, orden) {
  if (!puede_(user, 'prevCap', 2) && !puede_(user, 'prevVer', 3)) throw new Error('Tu usuario no carga los ID de brazos.');
  const lock = candado_();
  try {
    const h = hojaCon_('RECORRIDOS', ENC_REC), n = h.getLastRow();
    const hit = n > 1 ? h.getRange(2, 1, n - 1, 1).createTextFinder(String(id)).matchEntireCell(true).findNext() : null;
    if (!hit) throw new Error('No encontré ese recorrido; actualiza la lista.');
    const x = JSON.parse(h.getRange(hit.getRow(), ENC_REC.length).getValue()); let ligados = 0;
    x.brazos.forEach(b => { const d = ids[normBrazo_(b.n)]; if (!d) return; b.gid = String(d.gid || '').slice(0, 30); if (d.med !== '' && d.med !== undefined && isFinite(Number(d.med))) b.med = Number(d.med); ligados++; });
    const tiene = new Set(x.brazos.map(b => normBrazo_(b.n)));      // los del Excel que no vienen en el KMZ también salen en el avance
    x.extra = Object.keys(ids).filter(k => !tiene.has(k)).slice(0, 500).map(k => ({ n: String(ids[k].n || k).slice(0, 60), gid: String(ids[k].gid || '').slice(0, 30), med: isFinite(Number(ids[k].med)) && ids[k].med !== '' ? Number(ids[k].med) : '', troncal: String(ids[k].troncal || '').slice(0, 30) }));
    x.orden = (orden || []).map(String).slice(0, 2000); x.actualizado = new Date().toISOString();
    h.getRange(hit.getRow(), 1, 1, ENC_REC.length).setNumberFormat('@').setValues(seguro_([filaRec_(x).map(String)]));
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), '', '', user.nombre, 'RECORRIDO ID BRAZOS', x.nombre, '', ligados + ' brazos con ID']));
    return { ok: true, recorrido: x, ligados: ligados };
  } finally { lock.releaseLock(); }
}
function miniaturas_(user, ids) {
  if (!puede_(user, 'prevVer', 1) && !puede_(user, 'prevCap', 1)) throw new Error('No tienes acceso a las fotos de preventivo.');
  return { ok: true, fotos: ids.slice(0, 60).map(id => { id = String(id);
    try { if (!esArchivoNodo_(id)) return { id: id, b64: '' }; const f = DriveApp.getFileById(id); let b = null;
      try { b = f.getThumbnail(); } catch (e) {}
      if (!b || b.getBytes().length < 200) b = f.getBlob();
      return { id: id, b64: Utilities.base64Encode(b.getBytes()) };
    } catch (e) { return { id: id, b64: '' }; } }) };
}
// Excel de cierre con el formato del layout: TRONCAL, BRAZO, MEDIDAS, OT REALIZADAS (+ ESTADO)
function cierreRecorrido_(user, id) {
  if (!puede_(user, 'prevVer', 2)) throw new Error('Tu usuario no descarga el cierre del recorrido.');
  const x = leerRec_().find(y => y.id === id); if (!x) throw new Error('No encontré ese recorrido.');
  const ots = leerPrev_().filter(o => o.origen !== 'IDR' && o.origen !== 'FUERA' && String(o.termino || '').slice(0, 7) === x.mes);
  const filas = x.brazos.map(b => [b.t, b.n, b.km, ots.filter(o => normBrazo_(o.brazo) === normBrazo_(b.n)).length, b.estado === 'CONCLUIDO' ? 'CONCLUIDO ' + String(b.cuando).slice(0, 10) + ' · ' + b.por : 'PENDIENTE']);
  const nombre = 'LAYOUT ' + x.nombre + ' (cierre)', ss = SpreadsheetApp.create(nombre), h = ss.getSheets()[0];
  h.setName('Hoja1');
  h.getRange(1, 1, 1, 5).setValues(seguro_([[' TRONCAL', 'BRAZO', 'MEDIDAS', 'OT REALIZADAS', 'ESTADO']])).setFontWeight('bold');
  h.getRange(2, 1, filas.length, 5).setValues(seguro_(filas)); h.autoResizeColumns(1, 5);
  SpreadsheetApp.flush();
  const xlsx = UrlFetchApp.fetch('https://docs.google.com/spreadsheets/d/' + ss.getId() + '/export?format=xlsx', { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } }).getBlob().getBytes();
  DriveApp.getFileById(ss.getId()).moveTo(carpetaPrev_(x.mes));
  return { ok: true, nombre: nombre, xlsx: Utilities.base64Encode(xlsx), url: ss.getUrl() };
}

/* ---------- IDR (inspector de red): anomalías que cualquiera reporta y preventivo atiende fuera de su recorrido ----------
 * Hoja IDR: un renglón por reporte. Prioridad CRITICA (24 h), MEDIA (72 h) o NORMAL (1 semana). Gana el cambio más reciente.
 */
const ENC_IDR = ['ID', 'TIPO', 'PRIORIDAD', 'ESTADO', 'LAT', 'LNG', 'BRAZO', 'REPORTO', 'ATIENDE', 'OT', 'FECHA', 'LIMITE', 'FOTO', 'ACTUALIZADO', 'DATOS'];
function leerIdr_() { const h = SpreadsheetApp.getActive().getSheetByName('IDR'); return h ? leerJson_(h, ENC_IDR.length - 1) : []; }
// IDR: lo reportan técnicos y auxiliares (GTB) y lo ven solo ellos; lo atienden preventivo, supervisor y administrador
const atiendeIdr_ = u => puede_(u, 'idrCap', 2);   // administrador, interno y cuadrillas de preventivo
const reportaIdr_ = u => puede_(u, 'idrCap', 1);
function guardarIdr_(user, i, foto) {
  if (!reportaIdr_(user)) throw new Error('No tienes acceso a IDR.');
  if (!i.tipo || !isFinite(Number(i.lat)) || !isFinite(Number(i.lng))) throw new Error('Reporte incompleto');
  const ya = leerIdr_().find(x => x.id === i.id);
  if (ya && ya.capturo && !i.capturo) i.capturo = ya.capturo;          // quien lo reportó no se pierde al atenderlo
  if (!atiendeIdr_(user)) {
    if (ya && ya.capturo !== user.id) throw new Error('Ese reporte es de otra persona.');
    if (ya && (i.estado !== ya.estado || String(i.atiende || '') !== String(ya.atiende || '') || String(i.ot || '') !== String(ya.ot || ''))) throw new Error('Solo preventivo atiende los IDR.');
    if (!ya) { i.capturo = user.id; i.estado = 'PENDIENTE'; i.atiende = ''; i.ot = ''; }
  }
  if (foto && !(i.foto && i.foto.id)) i.foto = subirArchivo_(carpetaPrev_('IDR'), foto, 'image/jpeg', 'IDR_' + String(i.tipo).replace(/\W+/g, '_') + '_' + String(i.fecha || '').slice(0, 19).replace(/\D/g, '') + '.jpg');
  const lock = candado_();
  try {
    guardarFilaJson_(hojaCon_('IDR', ENC_IDR), i, [i.id, i.tipo, i.prioridad, i.estado, i.lat, i.lng, i.brazo, i.reporto, i.atiende, i.ot, String(i.fecha || '').replace('T', ' ').slice(0, 19),
      String(i.limite || '').replace('T', ' ').slice(0, 19), i.foto ? i.foto.url : '', i.actualizado, JSON.stringify(i)], ENC_IDR.length - 2);
    return { ok: true, idr: { id: i.id, foto: i.foto || null } };
  } finally { lock.releaseLock(); }
}
// Reemplaza una lista de la hoja LISTAS (ej. INC_PREV: incidencias de preventivo) desde la app
/* ---------- Catálogos: el administrador y el ingeniero de red los editan desde la app ---------- */
const LISTAS_EDITABLES = ['FALLA', 'CAUSA', 'TIPO_MANT', 'PROVEEDOR', 'SUPERVISOR', 'POTENCIA', 'INC_PREV', 'IDR_TIPOS', 'INC_PROY', 'META_MDR', 'TOPE_MAT', 'COND_CAUSAS', 'COND_PCT', 'UBI_UMBRAL',   // 0.51.14: causas condonables, % máximo y alarmas para masiva
  'PRIO_IDR', 'DET_TIPOS', 'DET_HECHO', 'DET_HECHO_TG', 'PROV_DIARIO', 'PROV_CUADRILLA', 'MAS_PLANT'];   // 0.52.0: horas de prioridad IDR, listas de detenciones, proveedores y plantillas de masivas
const LISTAS_SIN_MAY_ = ['POTENCIA', 'PRIO_IDR', 'MAS_PLANT'];      // 0.52.0: se guardan tal cual (nombres con acentos y JSON)
const LISTAS_VACIAS_OK_ = ['PROV_CUADRILLA', 'MAS_PLANT'];          // 0.52.0: pueden quedar vacías
const puedeCatalogo_ = u => puede_(u, 'cat', 1);
// 0.52.0: proveedor de operación diaria (Catálogos > Proveedores); sin marcar = el primero de la lista, como antes; sin lista = GTB
function provDiario_() {
  const h = SpreadsheetApp.getActive().getSheetByName('LISTAS'), l = {}; if (!h) return 'GTB';
  h.getDataRange().getValues().slice(1).forEach(r => { if (r[0] === 'PROVEEDOR' || r[0] === 'PROV_DIARIO') (l[r[0]] = l[r[0]] || []).push(String(r[1]).trim()); });
  const act = l.PROVEEDOR || [], d = (l.PROV_DIARIO || [])[0];
  return d && (!act.length || act.indexOf(d) >= 0) ? d : (act[0] || 'GTB');
}
function exigeCatalogo_(u) { if (!puedeCatalogo_(u)) throw new Error('Solo el administrador o el ingeniero de red editan catálogos.'); }
function causasGtb_() {                    // CAUSA_GTB en LISTAS: "CAUSA|NOMBRE EN EL CATÁLOGO DE GTB"
  const out = {}; const h = SpreadsheetApp.getActive().getSheetByName('LISTAS'); if (!h) return out;
  h.getDataRange().getValues().slice(1).forEach(r => { if (r[0] === 'CAUSA_GTB') { const [a, b] = String(r[1]).split('|'); if (a && b) out[sinAcentos_(a)] = b.trim(); } });
  return out;
}
function guardarListas_(user, cambios) {
  exigeCatalogo_(user);
  const claves = Object.keys(cambios);
  claves.forEach(k => { const base = k === 'CAUSA_GTB' ? 'CAUSA' : k === 'INC_PREV_GTB' ? 'INC_PREV' : k.replace(/_INACTIVO$/, ''); if (LISTAS_EDITABLES.indexOf(base) < 0) throw new Error('La lista ' + k + ' no se edita desde la app.'); });
  const limpia = (k, xs) => [...new Set((xs || []).map(x => String(x).replace(/\s+/g, ' ').trim()).map(x => LISTAS_SIN_MAY_.indexOf(k.replace(/_INACTIVO$/, '')) >= 0 ? x : x.toUpperCase()).filter(String))].slice(0, 400);
  claves.forEach(k => { if (LISTAS_EDITABLES.indexOf(k) >= 0 && LISTAS_VACIAS_OK_.indexOf(k) < 0 && !limpia(k, cambios[k]).length) throw new Error('La lista ' + k + ' no puede quedar vacía.'); });
  const lock = candado_();
  try {
    const l = hoja_('LISTAS'), v = l.getDataRange().getValues();
    const filas = v.slice(1).filter(r => r[0] !== '' && claves.indexOf(String(r[0])) < 0).map(r => [r[0], r[1]]);
    claves.forEach(k => limpia(k, cambios[k]).forEach(x => filas.push([k, x])));
    l.getRange(2, 1, Math.max(v.length - 1, 1), 2).clearContent();
    if (filas.length) l.getRange(2, 1, filas.length, 2).setValues(seguro_(filas));
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), '', '', user.nombre, 'CATALOGO LISTAS', claves.join(', '), '', '']));
    try { CacheService.getScriptCache().remove('sugerencias_v3'); } catch (e) {}
    return { ok: true };
  } finally { lock.releaseLock(); }
}
/* 0.51.16 · Corregir el nombre de un elemento de una lista (ej. "BOTE EN MALA ESTADO" → "BOTE EN MAL ESTADO").
   Cambia el nombre en la lista (activas y desactivadas), en sus nombres GTB y condonadas, y en los registros que ya lo tienen:
   folios (Hoja 1), masivas, OTs de preventivo e incidencias de proyectos, según la lista. Con probar:true solo cuenta. */
const RENOMBRA_ = {
  CAUSA: { hoja1: ['CAUSA DE DAÑO'], masivas: ['causa'], gtb: ['CAUSA_GTB', 'MAS_PLANT'], otras: ['COND_CAUSAS'] },   // 0.52.0: + plantillas de masivas
  FALLA: { hoja1: ['FALLA REPORTADA'] },
  TIPO_MANT: { hoja1: ['TIPO DE MANTENIMIENTO'] },
  PROVEEDOR: { hoja1: ['PROVEEDOR'], masivas: ['proveedor'], proy: true, gtb: 'PROV_CUADRILLA', otras: ['PROV_DIARIO'] },   // 0.52.0: también su cuadrilla y el de operación diaria
  SUPERVISOR: { hoja1: ['SUPERVISOR DISTRITO'] },
  POTENCIA: {},
  INC_PREV: { prev: true, gtb: 'INC_PREV_GTB' },
  INC_PROY: { inc: true }
};
function renombrarLista_(user, req) {
  exigeCatalogo_(user);
  const clave = String(req.clave || ''), R = RENOMBRA_[clave]; if (!R) throw new Error('Esa lista no se corrige desde la app.');
  const t = x => String(x == null ? '' : x).replace(/\s+/g, ' ').trim(), may = x => clave === 'POTENCIA' ? t(x) : t(x).toUpperCase();
  const antes = may(req.antes), despues = may(req.despues), probar = !!req.probar;
  if (!antes || !despues) throw new Error('Falta el nombre.'); if (antes === despues) throw new Error('El nombre nuevo es igual al anterior.');
  if (despues.length > 120) throw new Error('El nombre es muy largo.');
  const igual = v => may(v) === antes, cuenta = { lista: 0, folios: 0, masivas: 0, preventivo: 0, incidencias: 0, proyectos: 0 };
  const lock = probar ? null : candado_();
  try {
    // 1) la lista y lo que cuelga de ella
    const l = hoja_('LISTAS'), lv = l.getDataRange().getValues(), claves = [clave, clave + '_INACTIVO'].concat(R.otras || []);
    let vistos = {};
    const nuevas = lv.slice(1).map(r => { const k = String(r[0]); let v = r[1];
      if (claves.indexOf(k) >= 0 && igual(v)) { v = despues; cuenta.lista++; }
      else if (R.gtb && [].concat(R.gtb).indexOf(k) >= 0) { const i = String(v).indexOf('|'); if (i > 0 && igual(String(v).slice(0, i))) { v = despues + String(v).slice(i); cuenta.lista++; } }
      if (claves.indexOf(k) < 0) return [r[0], v];
      const id = k + '\u0001' + may(v); if (vistos[id]) return null; vistos[id] = 1; return [r[0], v]; }).filter(Boolean);
    if (!probar && cuenta.lista) { l.getRange(2, 1, Math.max(lv.length - 1, 1), 2).clearContent(); if (nuevas.length) l.getRange(2, 1, nuevas.length, 2).setValues(seguro_(nuevas)); }
    // 2) folios (Hoja 1): solo la columna que toca
    const h1 = SpreadsheetApp.getActive().getSheetByName(HOJA_FOLIOS);
    if (h1 && (R.hoja1 || []).length && h1.getLastRow() > 1) {
      const enc = h1.getRange(1, 1, 1, h1.getLastColumn()).getValues()[0].map(String);
      R.hoja1.forEach(nom => { const c = indice_(enc, nom); if (c < 0) return;
        const rg = h1.getRange(2, c + 1, h1.getLastRow() - 1, 1), v = rg.getValues(); let n = 0;
        v.forEach(r => { if (r[0] !== '' && igual(r[0])) { r[0] = despues; n++; } });
        if (n) { cuenta.folios += n; if (!probar) rg.setValues(seguro_(v)); } });
    }
    // 3) registros guardados como JSON (campo en DATOS y, si la hay, su columna)
    const json = (h, colDatos, campos, col, k) => { const n = h.getLastRow(); if (n < 2) return;
      const v = h.getRange(2, 1, n - 1, Math.max(colDatos, col) + 1).getValues();
      v.forEach((r, i) => { let o; try { o = JSON.parse(r[colDatos]); } catch (e) { return; } if (!o) return; let tocado = false;
        campos.forEach(f => { if (o[f] != null && igual(o[f])) { o[f] = despues; tocado = true; } });
        if (!tocado && !(col >= 0 && igual(r[col]))) return;
        cuenta[k]++; if (probar) return;                       // solo las celdas que cambian
        h.getRange(i + 2, colDatos + 1).setValue(celda_(JSON.stringify(o)));
        if (col >= 0 && igual(r[col])) h.getRange(i + 2, col + 1).setValue(celda_(despues)); }); };
    if (R.masivas) json(hojaMasivas_(), 8, R.masivas, -1, 'masivas');
    if (R.prev) json(hojaPrev_(), ENC_PREV.length - 1, ['incidencia'], 4, 'preventivo');
    if (R.inc) json(hojaInc_(), 12, ['tipo'], 2, 'incidencias');
    if (R.proy) json(hojaProy_(), 6, ['proveedor'], 3, 'proyectos');
    const reg = cuenta.folios + cuenta.masivas + cuenta.preventivo + cuenta.incidencias + cuenta.proyectos;
    if (!probar) {
      hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), '', '', user.nombre, 'CATALOGO RENOMBRAR', clave, antes, despues]));
      bitacora_(user, 'CATALOGO_RENOMBRAR', clave + ': ' + antes + ' → ' + despues + ' · ' + reg + ' registro(s)', '', '');
      try { CacheService.getScriptCache().remove('sugerencias_v3'); } catch (e) {}
    }
    return { ok: true, probar: probar, antes: antes, despues: despues, cuenta: cuenta, registros: reg };
  } finally { if (lock) lock.releaseLock(); }
}
function guardarClusters_(user, clusters) {   // reescribe CATALOGOS ENUM: ESTADO, CIUDAD, CLUSTER, OLT, SIGLAS ING (0.48.3)
  exigeCatalogo_(user);
  const t = x => String(x || '').replace(/\s+/g, ' ').trim().toUpperCase(), filas = [];
  Object.keys(clusters).map(t).filter(String).sort().forEach(nom => { const c = clusters[Object.keys(clusters).find(k => t(k) === nom)] || {};
    const olts = [...new Set((c.olts || []).map(t).filter(String))];
    const sg = {}; Object.keys(c.siglas || {}).forEach(k => { sg[t(k)] = t(c.siglas[k]).replace(/[^A-Z]/g, '').slice(0, 6); });
    (olts.length ? olts : ['']).forEach(o => filas.push([t(c.estado), t(c.ciudad), nom, o, o ? sg[o] || '' : ''])); });
  if (!filas.length) throw new Error('Debe quedar al menos un cluster.');
  const lock = candado_();
  try {
    const h = hoja_('CATALOGOS ENUM'), n = h.getLastRow();
    if (n > 1) h.getRange(2, 1, n - 1, 5).clearContent();
    if (!String(h.getRange(1, 5).getValue())) h.getRange(1, 5).setValue('SIGLAS ING');
    h.getRange(2, 1, filas.length, 5).setValues(seguro_(filas));
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), '', '', user.nombre, 'CATALOGO CLUSTERS', filas.length + ' renglones', '', '']));
    return { ok: true };
  } finally { lock.releaseLock(); }
}
const CARPETA_COB = 'NODO · Coberturas';
function guardarCoberturas_(user, d) {        // zonas del KMZ de coberturas: {zona, cluster, p:[[lon, lat]...]}
  exigeCatalogo_(user);
  const zonas = (d.zonas || []).map(z => ({ zona: String(z.zona || '').trim().slice(0, 80), cluster: String(z.cluster || '').replace(/\s+/g, ' ').trim().toUpperCase().slice(0, 60),
    p: (z.p || []).filter(x => Array.isArray(x) && isFinite(x[0]) && isFinite(x[1])).map(x => [Math.round(x[0] * 1e5) / 1e5, Math.round(x[1] * 1e5) / 1e5]) }))
    .filter(z => z.zona && z.cluster && z.p.length >= 3);
  if (!zonas.length) throw new Error('El KMZ no trae zonas con contorno.');
  const it = DriveApp.getFoldersByName(CARPETA_COB), c = it.hasNext() ? it.next() : DriveApp.createFolder(CARPETA_COB);
  const ver = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH.mm');
  const f = c.createFile(Utilities.newBlob(JSON.stringify(zonas), 'application/json', 'Coberturas ' + ver + '.json'));
  if (d.kmz) { try { c.createFile(Utilities.newBlob(Utilities.base64Decode(d.kmz), 'application/vnd.google-earth.kmz', String(d.nombre || 'coberturas').replace(/[\\/]/g, '-') + ' · ' + ver + '.kmz')); } catch (e) {} }
  props_().setProperty('COB_ARCHIVO', f.getId()); props_().setProperty('COB_VER', ver);
  hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), '', '', user.nombre, 'CATALOGO COBERTURAS', zonas.length + ' zonas', '', ver]));
  return { ok: true, version: ver, zonas: zonas.length };
}
function coberturas_() {
  const id = props_().getProperty('COB_ARCHIVO'); if (!id) return { ok: true, version: '', zonas: [] };
  return { ok: true, version: props_().getProperty('COB_VER') || '', zonas: JSON.parse(DriveApp.getFileById(id).getBlob().getDataAsString()) };
}
function guardarLista_(clave, valores) {
  if (['INC_PREV', 'IDR_TIPOS'].indexOf(clave) < 0) throw new Error('Esa lista no se edita desde la app.');
  valores = [...new Set((valores || []).map(x => String(x).trim().toUpperCase()).filter(String))];
  if (!valores.length) throw new Error('La lista no puede quedar vacía.');
  const lock = candado_();
  try {
    const l = hoja_('LISTAS'), v = l.getDataRange().getValues();
    const filas = v.slice(1).filter(r => r[0] !== clave && r[0] !== '').map(r => [r[0], r[1]]).concat(valores.map(x => [clave, x]));
    l.getRange(2, 1, Math.max(v.length - 1, 1), 2).clearContent();
    l.getRange(2, 1, filas.length, 2).setValues(seguro_(filas));
    return { ok: true };
  } finally { lock.releaseLock(); }
}

/* ---- Inventario: reglas compartidas (servidor y app) ---- */
function invClave_(s) { return String(s || '').replace(/\s+/g, ' ').trim().toUpperCase(); }
// Stock de una ubicación = último conteo + lo que entró (ya confirmado) − lo que salió − lo consumido en folios (todo después del conteo).
// "hasta" (opcional) calcula el stock como estaba en esa fecha.
function invStock_(movs, consumos, u, hasta) {
  const vivos = movs.filter(m => !m.anulado && (!hasta || String(m.fecha) < String(hasta)));
  let base = null;
  vivos.forEach(m => { if (m.tipo === 'CONTEO' && m.a === u && (!base || String(m.fecha) > String(base.fecha))) base = m; });
  const s = {}, t0 = base ? String(base.fecha) : '';
  const suma = (items, signo) => Object.keys(items || {}).forEach(k => { s[k] = (s[k] || 0) + signo * (Number(items[k]) || 0); });
  if (base) suma(base.items, 1);
  // Entregas y traspasos: salen del origen al registrarse y entran al destino hasta que la cuadrilla confirma (mientras, van "por confirmar")
  const porConf = {};
  vivos.forEach(m => { if (m.tipo === 'CONTEO' || String(m.fecha) < t0) return;
    if (m.de === u) suma(m.items, -1);
    if (m.a !== u) return;
    if ((m.tipo === 'ENTREGA' || m.tipo === 'TRASPASO') && !m.conf) Object.keys(m.items || {}).forEach(k => { porConf[k] = (porConf[k] || 0) + (Number(m.items[k]) || 0); });
    else suma(m.items, 1); });
  if (base) (consumos || []).forEach(c => { if (c.cuadrilla === u && String(c.fecha) >= t0 && (!hasta || String(c.fecha) < String(hasta))) suma(c.items, -1); });
  Object.keys(s).forEach(k => { s[k] = Math.round(s[k] * 100) / 100; });
  return { stock: s, conteo: t0, sinConteo: !base, porConfirmar: porConf };
}
/* ---- fin de reglas compartidas ---- */

/* ---------- Inventario ----------
 * INV_MOVIMIENTOS: un renglón por conteo o movimiento (entrada, entrega, traspaso, devolución, merma), con una columna por material.
 * INV_MINIMOS: stock mínimo de cada material para el almacén y para cada cuadrilla.
 * El stock no se guarda: la app lo calcula con el último conteo, los movimientos y el material de los folios (Hoja 1).
 * Se corrige desde la app (la columna DATOS es la que manda); nada se borra, lo anulado queda marcado.
 */
const ALMACEN = 'ALMACÉN';
const TIPOS_MOV = ['CONTEO', 'ENTRADA', 'ENTREGA', 'TRASPASO', 'DEVOLUCION', 'MERMA', 'PEDIDO'];   // 0.51.0: PEDIDO = pedido de reserva SAP (no mueve stock: sin DE ni A)
const INV_FIJAS = ['ID', 'FECHA', 'TIPO', 'DE', 'A', 'RESERVA', 'NOTA', 'USUARIO', 'CONFIRMADO', 'ANULADO', 'ACTUALIZADO', 'DATOS'];
const hojaInvMov_ = () => hojaCon_('INV_MOVIMIENTOS', INV_FIJAS);
const hojaInvMin_ = () => hojaCon_('INV_MINIMOS', ['MATERIAL', 'MIN_ALMACEN', 'MIN_CUADRILLA']);
const resumenMov_ = items => Object.keys(items || {}).map(k => items[k] + ' ' + k).join(', ');
function materialesHoja1_() {
  const enc = encabezados_(hoja_(HOJA_FOLIOS)), a = indice_(enc, PRIMER_MATERIAL), b = indice_(enc, ULTIMO_MATERIAL);
  return a < 0 || b < 0 ? [] : enc.slice(a, b + 1).map(invClave_);
}
function filaMov_(h, id) {
  const n = h.getLastRow(); if (n < 2) return -1;
  const hit = h.getRange(2, 1, n - 1, 1).createTextFinder(id).matchEntireCell(true).findNext();
  return hit ? hit.getRow() : -1;
}
function escribirMov_(h, r, m) {
  let enc = h.getRange(1, 1, 1, h.getLastColumn()).getValues()[0].map(String);
  const faltan = Object.keys(m.items).filter(k => enc.indexOf(k) < 0);
  if (faltan.length) { h.getRange(1, enc.length + 1, 1, faltan.length).setValues(seguro_([faltan])).setFontWeight('bold'); enc = enc.concat(faltan); }
  const fila = enc.map((c, i) => i < INV_FIJAS.length ? '' : (m.items[c] || ''));
  [m.id, Utilities.formatDate(new Date(m.fecha), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm'), m.tipo, m.de || '', m.a || '', m.reserva || '', m.nota || '', m.usuario || '',
    m.conf ? m.conf.nombre + ' · ' + String(m.conf.fecha).slice(0, 10) : '', m.anulado ? 'SI' : '', String(m.actualizado || ''), JSON.stringify(m)].forEach((x, i) => { fila[i] = String(x); });
  h.getRange(r > 0 ? r : h.getLastRow() + 1, 1, 1, fila.length).setValues(seguro_([fila]));
}
function guardarMov_(user, m) {
  // Administrador y supervisor: todo. La cuadrilla: solo dar de alta traspasos de su propio material a otra cuadrilla (no corrige ni anula).
  exige_(user, 'inv', 1, 'Tu usuario no tiene acceso al inventario.');
  const jefe = puede_(user, 'inv', 3);
  if (!jefe && !(m.tipo === 'TRASPASO' && user.cuadrilla && m.de === user.cuadrilla && m.a && m.a !== m.de && m.a !== ALMACEN && !m.anulado))
    throw new Error('Tu cuadrilla solo puede registrar traspasos de su propio material a otra cuadrilla.');
  if (!jefe) delete m.conf;
  if (!/^[\w-]{6,60}$/.test(String(m.id || '')) || TIPOS_MOV.indexOf(m.tipo) < 0 || !/^\d{4}-\d{2}-\d{2}T/.test(String(m.fecha || ''))) throw new Error('Movimiento incompleto');
  const items = {}; Object.keys(m.items || {}).forEach(k => { const q = Number(m.items[k]); if (q > 0) items[invClave_(k)] = q; });
  m.items = items;
  if (m.tipo === 'PEDIDO') { m.de = ''; m.a = ''; delete m.conf; }
  if (m.tipo !== 'CONTEO' && !Object.keys(items).length) throw new Error('El movimiento no tiene material.');
  const lock = candado_();
  try {
    const h = hojaInvMov_(), r = filaMov_(h, m.id);
    let antes = null;
    if (r > 0 && !jefe) return { ok: true, viejo: true };          // reintento del mismo traspaso: ya estaba guardado
    if (r > 0) {
      const v = h.getRange(r, 1, 1, INV_FIJAS.length).getValues()[0];
      if (String(v[10]) > String(m.actualizado || '')) return { ok: true, viejo: true };
      try { antes = JSON.parse(v[11]); } catch (e) {}
    }
    // la confirmación de la cuadrilla se conserva mientras no cambie lo entregado
    if (antes && antes.conf && !m.conf && antes.a === m.a && JSON.stringify(antes.items) === JSON.stringify(items)) m.conf = antes.conf;
    m.usuario = (antes && antes.usuario) || m.usuario || user.nombre; m.editadoPor = user.nombre;
    escribirMov_(h, r, m);
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), m.id, m.tipo, user.nombre, m.anulado ? 'INVENTARIO ANULADO' : antes ? 'INVENTARIO CAMBIO' : 'INVENTARIO ALTA',
      [m.de, m.a].filter(String).join(' → '), antes ? resumenMov_(antes.items) : '', resumenMov_(items)]));
    return { ok: true };
  } finally { lock.releaseLock(); }
}
function confirmarMov_(user, id) {
  const lock = candado_();
  try {
    const h = hojaInvMov_(), r = filaMov_(h, String(id || ''));
    if (r < 0) throw new Error('No encontré esa entrega; actualiza la pantalla.');
    const m = JSON.parse(h.getRange(r, INV_FIJAS.length).getValue());
    if (!puede_(user, 'inv', 3) && !(puede_(user, 'inv', 1) && user.cuadrilla && user.cuadrilla === m.a)) throw new Error('Solo la cuadrilla que recibe puede confirmar.');
    if (m.anulado) throw new Error('Ese movimiento fue anulado.');
    const ahora = new Date().toISOString();
    m.conf = { por: user.id, nombre: user.nombre, fecha: ahora }; m.actualizado = ahora;
    escribirMov_(h, r, m);
    return { ok: true, mov: m };
  } finally { lock.releaseLock(); }
}
function leerMinimos_() {
  const h = hojaInvMin_(), n = h.getLastRow(), r = { alm: {}, cua: {} };
  if (n > 1) h.getRange(2, 1, n - 1, 3).getValues().forEach(f => { const k = invClave_(f[0]); if (!k) return;
    if (Number(f[1]) > 0) r.alm[k] = Number(f[1]); if (Number(f[2]) > 0) r.cua[k] = Number(f[2]); });
  return r;
}
function guardarMinimos_(user, min) {
  exige_(user, 'inv', 3, 'Solo administrador o supervisor.');
  const alm = min.alm || {}, cua = min.cua || {}, claves = materialesHoja1_();
  Object.keys(alm).concat(Object.keys(cua)).forEach(k => { if (claves.indexOf(invClave_(k)) < 0) claves.push(invClave_(k)); });
  const lock = candado_();
  try {
    const h = hojaInvMin_(), n = h.getLastRow();
    if (n > 1) h.getRange(2, 1, n - 1, 3).clearContent();
    if (claves.length) h.getRange(2, 1, claves.length, 3).setValues(seguro_(claves.map(k => [k, Number(alm[k]) > 0 ? String(Number(alm[k])) : '', Number(cua[k]) > 0 ? String(Number(cua[k])) : ''])));
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), '', '', user.nombre, 'INVENTARIO MINIMOS', '', '', 'Almacén: ' + resumenMov_(alm) + ' | Cuadrilla: ' + resumenMov_(cua)]));
    return { ok: true };
  } finally { lock.releaseLock(); }
}
// Material de cada folio posterior al último conteo de su cuadrilla (lo que la app descuenta del stock)
function consumosFolios_(t0, soloCua) {
  if (!Object.keys(t0).length) return [];
  return consumosHoja1_(t0, soloCua).concat(consumosPrev_(t0, soloCua));
}
function consumosHoja1_(t0, soloCua) {
  const v = hoja_(HOJA_FOLIOS).getDataRange().getValues(), enc = v[0].map(String), col = n => indice_(enc, n);
  const iM0 = col(PRIMER_MATERIAL), iM1 = col(ULTIMO_MATERIAL), iCua = col('CUADRILLA'), iTec = col('TECNICO QUE ATIENDE'), iFol = col('FOLIO/OS'), iVer = col('VERSION');
  const iEst = col('ESTATUS FOLIO');   // 0.51.0: el material se descuenta al cerrar; un folio EN PROCESO (masiva abierta) todavía no
  const iF = [col('HORA FINAL'), col('FECHA Y HORA DE LLEGADA'), col('FECHA_REGISTRO')].filter(i => i >= 0);
  if (iM0 < 0 || iM1 < 0) return [];
  const claves = enc.map(invClave_), cuaDe = {};
  usuarios_().forEach(u => { if (u.cuadrilla) cuaDe[u.nombre.toUpperCase()] = u.cuadrilla; });
  const out = [];
  for (let r = v.length - 1; r >= 1; r--) {
    const f = v[r];
    if (f[iFol] === '' || String(f[iVer]) === '0') continue;
    if (iEst >= 0 && String(f[iEst]).trim().toUpperCase() === 'EN PROCESO') continue;
    const cua = String(f[iCua] || '') || cuaDe[String(f[iTec] || '').split(',')[0].trim().toUpperCase()] || '';
    if (!cua || !t0[cua] || (soloCua && cua !== soloCua)) continue;
    const fecha = iF.map(i => f[i]).filter(x => x instanceof Date)[0];
    if (!fecha || fecha.toISOString() < t0[cua]) continue;
    const items = {};
    for (let i = iM0; i <= iM1; i++) if (typeof f[i] === 'number' && f[i] > 0) items[claves[i]] = f[i];
    if (Object.keys(items).length) out.push({ cuadrilla: cua, fecha: fecha.toISOString(), folio: String(f[iFol]), items: items });
  }
  return out;
}
function inventario_(user) {
  exige_(user, 'inv', 1, 'Tu usuario no tiene acceso al inventario.');
  const jefe = puede_(user, 'inv', 2);
  let movs = leerJson_(hojaInvMov_(), INV_FIJAS.length - 1);
  if (!jefe) movs = movs.filter(m => user.cuadrilla && (m.de === user.cuadrilla || m.a === user.cuadrilla));
  // desde cuándo mandar consumos de cada cuadrilla: su primer conteo, pero no más de 120 días atrás si ya tiene conteos más nuevos
  const viejo = {}, nuevo = {}, t0 = {}, lim = new Date(Date.now() - 120 * 864e5).toISOString();
  movs.forEach(m => { if (m.tipo !== 'CONTEO' || m.anulado || m.a === ALMACEN) return; const f = String(m.fecha);
    if (!viejo[m.a] || f < viejo[m.a]) viejo[m.a] = f; if (!nuevo[m.a] || f > nuevo[m.a]) nuevo[m.a] = f; });
  Object.keys(viejo).forEach(c => { t0[c] = nuevo[c] < lim ? nuevo[c] : (viejo[c] > lim ? viejo[c] : lim); });
  return { ok: true, movs: movs, minimos: leerMinimos_(), consumos: consumosFolios_(t0, jefe ? null : user.cuadrilla) };
}

/* ---------- Usuario de demostración ----------
 * Solo lectura: ve lo mismo que el administrador (sin PIN de nadie) y cualquier intento de guardar se rechaza aquí,
 * aunque la app lo intente. El reporte semanal se calcula pero no se crea archivo en Drive.
 */
function hojaBorrados_(enc) {
  const ss = SpreadsheetApp.getActive();
  let h = ss.getSheetByName('FOLIOS_BORRADOS');
  if (!h) { h = ss.insertSheet('FOLIOS_BORRADOS'); h.getRange(1, 1, 1, enc.length + 3).setValues(seguro_([['BORRADO_POR', 'FECHA_BORRADO', 'MOTIVO'].concat(enc)])).setFontWeight('bold'); h.setFrozenRows(1); }
  return h;
}
function buscarBorrado_(id) {
  const h = SpreadsheetApp.getActive().getSheetByName('FOLIOS_BORRADOS'); if (!h || h.getLastRow() < 2) return null;
  const enc = h.getRange(1, 1, 1, h.getLastColumn()).getValues()[0].map(String), c = enc.indexOf('ID');
  if (c < 0) return null;
  const hit = h.getRange(2, c + 1, h.getLastRow() - 1, 1).createTextFinder(String(id)).matchEntireCell(true).findNext();
  if (!hit) return null;
  const r = h.getRange(hit.getRow(), 1, 1, 3).getValues()[0];
  return { por: String(r[0]), motivo: String(r[2]) };
}
function idsBorrados_() {
  const h = SpreadsheetApp.getActive().getSheetByName('FOLIOS_BORRADOS'); if (!h || h.getLastRow() < 2) return [];
  const enc = h.getRange(1, 1, 1, h.getLastColumn()).getValues()[0].map(String), c = enc.indexOf('ID'), n = h.getLastRow() - 1;
  return c < 0 ? [] : h.getRange(Math.max(2, n - 499 + 1), c + 1, Math.min(n, 500), 1).getValues().map(r => String(r[0])).filter(String);
}
function borrarFolio_(user, id, motivo, opc) {
  pordocViejo_();
  motivo = String(motivo || '').trim();
  if (!/^[\w-]{6,60}$/.test(String(id || ''))) throw new Error('Folio no válido');
  if (motivo.length < 4) throw new Error('Escribe el motivo.');
  const lock = candado_();
  try {
    const hoja = hoja_(HOJA_FOLIOS), enc = encabezados_(hoja), cId = indice_(enc, 'ID'), n = hoja.getLastRow();
    const hit = n > 1 ? hoja.getRange(2, cId + 1, n - 1, 1).createTextFinder(String(id)).matchEntireCell(true).findNext() : null;
    if (!hit) return { ok: true, noEstaba: true };                      // nunca llegó al Sheets: solo se quita del teléfono
    const r = hit.getRow(), fila = hoja.getRange(r, 1, 1, enc.length).getValues()[0];
    const hb = hojaBorrados_(enc), encB = hb.getRange(1, 1, 1, hb.getLastColumn()).getValues()[0].map(String).slice(3);
    const copia = encB.map(c => { const i = enc.indexOf(c); return i < 0 ? '' : fila[i]; });
    hb.appendRow(seguro_([user.nombre, new Date(), motivo].concat(copia)));
    hoja.deleteRow(r);
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), id, String(fila[indice_(enc, 'FOLIO/OS')]), user.nombre, 'FOLIO BORRADO', 'MOTIVO', '', motivo]));
    try { CacheService.getScriptCache().remove('sugerencias_v3'); } catch (e) {}
    let deshecho = {};
    try { deshecho = deshacerFolio_(id, user, opc || {}); } catch (eD) { console.log('deshacer', eD); }   // 0.50.1: la RFC y la detención que cerró regresan
    return { ok: true, deshecho: deshecho };
  } finally { lock.releaseLock(); }
}

/* ---------- Reportes de problemas ----------
 * Hoja REPORTES: lo que avisa cualquier usuario desde Ajustes. Al darse de alta se manda un correo al dueño del Sheets.
 * Solo el administrador cambia el estado y escribe la respuesta; cada quien ve los suyos.
 */
const hojaRep_ = () => hojaCon_('REPORTES', ['ID', 'FECHA', 'NOMBRE', 'ROL', 'CUADRILLA', 'PROBLEMA', 'ESTADO', 'RESPUESTA', 'CAPTURA', 'VERSION', 'EQUIPO', 'ACTUALIZADO', 'DATOS']);
function listarReportes_(user) {
  const todos = leerJson_(hojaRep_(), 12);
  return puede_(user, 'avisos', 1) ? todos.slice(-300) : todos.filter(r => r.usuario === user.id).slice(-50);
}
function guardarReporte_(user, r, foto) {
  if (!/^[\w-]{6,60}$/.test(String(r.id || ''))) throw new Error('Reporte incompleto');
  const antes = leerJson_(hojaRep_(), 12).find(x => x.id === r.id), ahora = new Date().toISOString();
  let nuevo;
  if (antes) {
    if (!puede_(user, 'avisos', 1)) return { ok: true, reporte: antes };          // quien reporta no cambia lo ya enviado
    nuevo = Object.assign({}, antes, { estado: ['NUEVO', 'EN REVISIÓN', 'RESUELTO'].indexOf(r.estado) >= 0 ? r.estado : antes.estado,
      respuesta: String(r.respuesta || ''), respondio: user.nombre, actualizado: ahora });
  } else {
    if (!String(r.texto || '').trim()) throw new Error('Escribe qué pasó.');
    nuevo = { id: r.id, texto: String(r.texto).slice(0, 2000), fecha: r.fecha || ahora, actualizado: ahora, usuario: user.id, nombre: user.nombre, rol: user.rol, cuadrilla: user.cuadrilla || '',
      estado: 'NUEVO', respuesta: '', version: String(r.version || ''), equipo: String(r.equipo || ''), senal: String(r.senal || ''), porEnviar: String(r.porEnviar || ''), errores: (r.errores || []).slice(0, 5).map(String) };
    if (foto) {
      const it = DriveApp.getFoldersByName('Folios FO · Reportes'), c = it.hasNext() ? it.next() : DriveApp.createFolder('Folios FO · Reportes');
      nuevo.foto = subirArchivo_(c, foto, 'image/jpeg', 'reporte_' + user.nombre.replace(/\W+/g, '_') + '_' + ahora.slice(0, 19).replace(/\D/g, '') + '.jpg');
    }
  }
  const lock = candado_();
  try {
    const tz = Session.getScriptTimeZone();
    guardarFilaJson_(hojaRep_(), Object.assign({}, nuevo, { actualizado: 'z' }), [nuevo.id, Utilities.formatDate(new Date(nuevo.fecha), tz, 'yyyy-MM-dd HH:mm'), nuevo.nombre, nuevo.rol, nuevo.cuadrilla, nuevo.texto,
      nuevo.estado, nuevo.respuesta, nuevo.foto ? nuevo.foto.url : '', nuevo.version, nuevo.equipo, nuevo.actualizado, JSON.stringify(nuevo)], 11);
  } finally { lock.releaseLock(); }
  if (!antes) {
    try {
      MailApp.sendEmail(Session.getEffectiveUser().getEmail(), 'NODO · reporte de ' + nuevo.nombre,
        nuevo.texto + '\n\n' + [nuevo.nombre, nuevo.rol, nuevo.cuadrilla].filter(String).join(' · ') + '\nVersión ' + nuevo.version + ' · ' + nuevo.equipo + '\n' + nuevo.senal + ' · por enviar: ' + nuevo.porEnviar +
        (nuevo.errores.length ? '\nErrores de envío:\n' + nuevo.errores.join('\n') : '') + (nuevo.foto ? '\nCaptura: ' + nuevo.foto.url : '') + '\n\nRespóndelo en la app: Inicio > Reportes.');
    } catch (e) {}
  }
  return { ok: true, reporte: nuevo };
}

/* ---------- Seguimiento de afectaciones masivas (sección del administrador) ----------
 * Hoja MASIVAS: una fila por masiva; las columnas de la izquierda para leer rápido y DATOS con todo (JSON).
 */
function hojaMasivas_() {
  const ss = SpreadsheetApp.getActive();
  let h = ss.getSheetByName('MASIVAS');
  if (!h) {
    h = ss.insertSheet('MASIVAS');
    h.getRange(1, 1, 1, 10).setValues(seguro_([['ID', 'FOLIO', 'ESTADO', 'ASIGNACION', 'OLT', 'CLUSTER', 'TECNICOS', 'ACTUALIZADO', 'DATOS', 'CLUSTER EXACTO']])).setFontWeight('bold');
    h.setFrozenRows(1); h.getRange('B:B').setNumberFormat('@'); h.getRange('D:D').setNumberFormat('@');
  } else if (String(h.getRange(1, 10).getValue()) !== 'CLUSTER EXACTO') h.getRange(1, 10).setValue('CLUSTER EXACTO').setFontWeight('bold');
  return h;
}
/* 0.51.1 · Reglas de masivas: condonados solo sup. interno y administrador (masCond); pausas solo quien las registra
 * (sup. interno, despacho, ing. de red) y administrador (masPau); cierre con datos obligatorios (el administrador puede cerrar con motivo). */
const CAMPOS_COND = ['condonada', 'condClientes', 'condRev', 'condPend', 'condEst', 'condReal'];   // 0.51.13: pendiente hasta fin de mes, estimado y captura real
const CAMPOS_PAUSA = ['pausas', 'pausaIni', 'pausaFin', 'motivoPausa'];
function masivaPara_(user, m) {             // lo que cada quien puede ver de una masiva
  if (!m) return m;
  const o = Object.assign({}, m);
  if (!puede_(user, 'masCond', 1)) CAMPOS_COND.forEach(k => { delete o[k]; });
  if (!puede_(user, 'masPau', 1)) CAMPOS_PAUSA.forEach(k => { delete o[k]; });
  return o;
}
const completa_ = v => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}/.test(String(v || ''));
function faltanCierre_(m) {                 // los mismos que la app (faltanCierre)
  const t = k => String(m[k] == null ? '' : m[k]).trim(), f = [];
  const cli = (Number(m.clientesTP) || 0) + (Number(m.clientesEnlace) || 0) + (Number(m.clientesTFE) || 0);
  if (!(cli > 0)) f.push('Clientes afectados');
  // 0.51.14: los condonados ya no son requisito para cerrar (se deciden en Meta de masivas → Posibles condonadas)
  if (!t('causa')) f.push('Causa del daño');
  if (!completa_(m.llegada)) f.push('Hora de llegada');
  if (!completa_(m.horaFinal)) f.push('Hora final de reparación');
  if (!t('potFin')) f.push('Potencia final');
  if (!t('cluster')) f.push('Cluster');
  if (!t('ot') && !t('folio') && !(m.folios || []).some(x => x && String(x.folio || '').trim())) f.push('OT o SD/OS');
  if (!t('coordDanio')) f.push('Coordenadas del daño');
  return f;
}
// 0.51.14: seguimiento de la masiva con los pegados del gestor. Solo llaves OLT|F/S/P|ONUID (o P = puerto entero), tipo, hora y conteos:
// sin cuentas ni nombres. Despacho e ing. de red (Ubicar falla) también lo actualizan aunque solo registren pausas.
function limpiaUbi_(u) {
  if (!u || typeof u !== 'object') return undefined;
  const t = (v, n) => String(v == null ? '' : v).slice(0, n), fila = (r, n) => Array.isArray(r) ? r.slice(0, n).map((v, i) => i === 4 ? (v ? 1 : 0) : t(v, 60)) : null;
  const base = (Array.isArray(u.base) ? u.base : []).slice(0, 2000).map(r => fila(r, 4)).filter(r => r && /^[\w.\-/]{1,40}\|\d{1,2}\/\d{1,2}\/\d{1,3}\|(P|\d{1,4})$/.test(r[0]));
  const lev = {}; Object.keys(u.lev || {}).slice(0, 2000).forEach(k => { if (/^[\w.\-/]{1,40}\|[\d/]{5,10}\|(P|\d{1,4})$/.test(k)) lev[k] = t(u.lev[k], 16); });
  const nuevas = (Array.isArray(u.nuevas) ? u.nuevas : []).slice(0, 500).map(r => fila(r, 5)).filter(r => r && /^[\w.\-/]{1,40}\|[\d/]{5,10}\|(P|\d{1,4})$/.test(r[0]));
  const pegados = (Array.isArray(u.pegados) ? u.pegados : []).slice(-60).map(p => ({ f: t(p && p.f, 16), act: Number(p && p.act) || 0, lev: Number(p && p.lev) || 0, nue: Number(p && p.nue) || 0 }));
  return { base: base, lev: lev, nuevas: nuevas, pegados: pegados };
}
function guardarMasiva_(m, user, opc) {
  if (!m || !/^[\w-]{6,60}$/.test(String(m.id || ''))) throw new Error('Masiva incompleta');
  opc = opc || {}; user = user || { rol: 'ADMIN' };
  const soloPausas = !opc.importar && !puede_(user, 'mas', 2);
  if (soloPausas && !puede_(user, 'masPau', 1)) throw new Error('Tu usuario solo ve las masivas.');
  const lock = candado_();
  try {
    const h = hojaMasivas_(), n = h.getLastRow();
    let fila = -1, ant = null;
    if (n > 1) { const hit = h.getRange(2, 1, n - 1, 1).createTextFinder(m.id).matchEntireCell(true).findNext(); if (hit) fila = hit.getRow(); }
    if (fila > 0 && String(h.getRange(fila, 8).getValue()) > String(m.actualizado || '')) return { ok: true, viejo: true };   // ya había algo más nuevo
    if (fila > 0) { try { ant = JSON.parse(String(h.getRange(fila, 9).getValue() || '{}')); } catch (e) { ant = {}; } }
    if (soloPausas) {                       // 0.51.1: despacho e ing. de red solo registran pausas; lo demás se queda como está
      if (!ant) throw new Error('La masiva aún no llega al Sheets.');
      const antP = {}; (ant.pausas || []).forEach(p => { if (p && p.id) antP[p.id] = p; });
      const ps = (Array.isArray(m.pausas) ? m.pausas : []).slice(0, 30).map(p => ({ id: detTxt_(p && p.id, 60), ini: detTxt_(p && p.ini, 16), fin: detTxt_(p && p.fin, 16), motivo: detTxt_(p && p.motivo, 80).toUpperCase(),
        eta: detTxt_(p && p.eta, 30), regreso: detTxt_(p && p.regreso, 16), contexto: detTxt_(p && p.contexto, 300), alternativa: detTxt_(p && p.alternativa, 120), redundancia: detTxt_(p && p.redundancia, 120),
        portal: detTxt_(p && p.portal, 120), enviado: detTxt_(p && p.enviado, 30), avisoReg: detTxt_(p && p.avisoReg, 30),
        por: detTxt_((p && p.por) || (antP[p && p.id] ? antP[p.id].por || '' : user.nombre), 60) })).filter(p => p.ini);
      if (ps.some(p => !p.motivo)) throw new Error('Cada pausa necesita su motivo.');
      const nuevo = Object.assign({}, ant, { pausas: ps, pausaIni: detTxt_(m.pausaIni, 16), pausaFin: detTxt_(m.pausaFin, 16), motivoPausa: detTxt_(m.motivoPausa, 300), actualizado: String(m.actualizado || new Date().toISOString()) });
      if (m.ubi && ant.ubi && puede_(user, 'ubi', 1)) nuevo.ubi = limpiaUbi_(m.ubi);   // 0.51.14: seguimiento con pegados del gestor
      m = nuevo;
    } else if (ant) {                       // lo que ya estaba guardado no se borra porque otro teléfono lo mande vacío (ej. coordenadas)
      Object.keys(ant).forEach(k => { if (typeof ant[k] === 'string' && ant[k] && (m[k] === undefined || m[k] === '') && !/^pausa|^motivoPausa$/.test(k)) m[k] = ant[k]; });
      if (!opc.importar && !puede_(user, 'masCond', 1)) CAMPOS_COND.forEach(k => { if (ant[k] !== undefined) m[k] = ant[k]; else delete m[k]; });   // quien no ve condonados no los cambia
      if (!opc.importar && !puede_(user, 'masPau', 1)) CAMPOS_PAUSA.forEach(k => { if (ant[k] !== undefined) m[k] = ant[k]; else delete m[k]; });
    } else if (!opc.importar) {
      if (!puede_(user, 'masCond', 1)) CAMPOS_COND.forEach(k => { delete m[k]; });
      if (!puede_(user, 'masPau', 1)) CAMPOS_PAUSA.forEach(k => { delete m[k]; });
    }
    // 0.51.13: condonados pendientes hasta fin de mes. Al capturar lo real queda en LOG_CAMBIOS (estimado contra real) y en condReal quién y cuándo.
    if (!opc.importar && puede_(user, 'masCond', 1)) {
      if (m.condPend && m.condonada) m.condPend = false;
      if (!m.condPend) m.condEst = null;
      else if (m.condEst != null && m.condEst !== '') m.condEst = Math.max(0, Math.round(Number(m.condEst)) || 0);
      if (ant && ant.condPend && !m.condPend && (m.condonada || m.condRev)) {
        const est = ant.condEst == null || ant.condEst === '' ? '' : String(ant.condEst);
        m.condReal = { q: user.nombre || '', f: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm"), est: est };
        try { hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), m.id, String(m.folio || ''), user.nombre || '', 'MASIVA CONDONACION REAL', 'Estimado → real',
          est || 'sin estimado', m.condonada ? 'Condonada: ' + (String(m.condClientes || '').trim() || 'todos') + ' clientes' : 'No condonada'])); } catch (e) {}
      } else if (ant && ant.condReal && !m.condReal) m.condReal = ant.condReal;
    }
    // 0.51.1: cierre con los datos obligatorios; el administrador puede cerrar con faltantes si da el motivo
    if (!opc.importar && m.estado === 'CERRADA' && (!ant || ant.estado !== 'CERRADA')) {
      const f = faltanCierre_(m);
      if (f.length) {
        const mot = detTxt_(m.motivoCierre, 300);
        if (!puede_(user, 'masAdm', 1) || mot.length < 4) throw new Error('No se puede cerrar la masiva: falta ' + f.join(', ') + '.');
        m.motivoCierre = mot; m.cierreForzado = { q: user.nombre || '', f: new Date().toISOString(), faltan: f };
        try { hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), m.id, String(m.folio || ''), user.nombre || '', 'MASIVA CERRADA CON FALTANTES', '', f.join(', '), mot])); } catch (e) {}
      } else { delete m.motivoCierre; delete m.cierreForzado; }
    }
    if (m.ubi) m.ubi = limpiaUbi_(m.ubi);
    ['alarma', 'generada'].forEach(k => { if (m[k] != null) m[k] = detTxt_(m[k], 16); });
    const fila_ = [m.id, String(m.folio || ''), m.estado || 'ABIERTA', String(m.asignacion || '').replace('T', ' '), m.olt || '', m.cluster || '',
                   (m.tecnicos || []).join(', '), String(m.actualizado || ''), JSON.stringify(m), m.clusterExacto || ''];
    // 0.50.0: ASIGNACION como texto (si Sheets la vuelve fecha, el MDR del año no la encontraba)
    h.getRange(fila > 0 ? fila : n + 1, 4).setNumberFormat('@');
    h.getRange(fila > 0 ? fila : n + 1, 1, 1, 10).setValues(seguro_([fila_]));
    return soloPausas ? { ok: true, masiva: masivaPara_(user, m) } : { ok: true };
  } finally { lock.releaseLock(); }
}
// El técnico llena su folio con la masiva que hizo el supervisor: solo por el número exacto del folio,
// solo de los últimos 30 días y solo con los datos que van en el folio (sin meta, condonadas ni material).
const CAMPOS_MASIVA_FOLIO = ['folio', 'punto', 'coordPunto', 'proveedor', 'tecnicos', 'causa', 'accion', 'etr', 'calibre', 'coordDanio', 'varios', 'qr', 'ciudad', 'edo',
  'cluster', 'clusterExacto', 'olt', 'clientesTP', 'clientesEnlace', 'clientesTFE', 'asignacion', 'llegada', 'medicion', 'ubicacion', 'descripcion', 'potIni', 'potFin', 'horaFinal', 'tipo'];
function masivaParaFolio_(folio) {
  folio = folio.replace(/\s+/g, '');
  if (!/^\d{5,12}$/.test(folio)) throw new Error('Escribe el número de folio completo.');
  const h = hojaMasivas_(); if (h.getLastRow() < 2) return { ok: true, masiva: null };
  const desde = Date.now() - 30 * 864e5, v = h.getRange(2, 1, h.getLastRow() - 1, 9).getValues();
  for (let i = v.length - 1; i >= 0; i--) {
    let m; try { m = JSON.parse(v[i][8]); } catch (e) { continue; }
    if (!m) continue;
    const propio = (m.folios || []).find(f => String(f.folio || '').replace(/\s+/g, '') === folio);
    if (String(m.folio || '').replace(/\s+/g, '') !== folio && !propio) continue;
    const t = Math.max(+(aFecha_(m.asignacion) || 0), Date.parse(m.actualizado || '') || 0);
    if (t < desde) continue;
    const out = {}; CAMPOS_MASIVA_FOLIO.forEach(k => { if (m[k] !== undefined && m[k] !== '') out[k] = m[k]; });
    if (propio) ['olt', 'clientesTP', 'clientesEnlace', 'clientesTFE'].forEach(k => { if (propio[k] !== undefined && propio[k] !== '') out[k] = propio[k]; });
    out.folio = folio;
    return { ok: true, masiva: out };
  }
  return { ok: true, masiva: null };
}
function listarMasivas_(user) {
  const h = hojaMasivas_(), desde = new Date(Date.now() - DIAS_FOLIOS * 864e5).toISOString();
  return h.getLastRow() < 2 ? [] : h.getRange(2, 1, h.getLastRow() - 1, 9).getValues()
    .filter(r => r[0] && (r[2] !== 'CERRADA' || String(r[7]) >= desde))
    .map(r => { try { return JSON.parse(r[8]); } catch (e) { return null; } }).filter(Boolean).map(m => masivaPara_(user, m));
}

/* ---------- Reporte semanal de material (formato GTB) ----------
 * Un renglón por folio cerrado en la semana (lunes a domingo, por la HORA FINAL del folio),
 * con las mismas columnas del archivo "Sem 45 - <distrito> 2026". Se guarda en Drive y la app
 * lo descarga como Excel. Una segunda hoja "Totales" suma cada material.
 */
function reporteSemanal_(anio, semana, conArchivo) {
  anio = Number(anio); semana = Number(semana);
  if (!anio || !semana || semana < 1 || semana > 53) throw new Error('Semana no válida.');
  const ini = lunesISO_(anio, semana), fin = new Date(ini.getTime() + 7 * 864e5);
  const v = hoja_(HOJA_FOLIOS).getDataRange().getValues(), enc = v[0].map(String), col = n => indice_(enc, n);
  const iFin = col('HORA FINAL'), iLleg = col('FECHA Y HORA DE LLEGADA'), iFol = col('FOLIO/OS'), iOT = col('OT'), iCl = col('CLUSTER'),
        iProv = col('PROVEEDOR'), iFalla = col('FALLA REPORTADA'), iCausa = col('CAUSA DE DAÑO'), iTipo = col('TIPO DE MANTENIMIENTO'), iEst = col('ESTATUS FOLIO');
  const iMat = MATERIAL_REPORTE.map(([, h]) => col(h)), gtb = causasGtb_();
  const filas = [], sinHoraFinal = [], enProceso = [];
  v.slice(1).forEach(r => {
    if (r[iFol] === '' || r[iFol] === null) return;
    if (iEst >= 0 && r[iEst] === 'EN PROCESO') {            // folio de masiva aún abierto: no se reporta todavía
      const f = r[iLleg] instanceof Date ? r[iLleg] : null;
      if (f && f >= ini && f < fin) enProceso.push(String(r[iFol]));
      return;
    }
    let fecha = r[iFin] instanceof Date ? r[iFin] : null;
    if (!fecha && r[iLleg] instanceof Date) { fecha = r[iLleg]; }
    if (!fecha || fecha < ini || fecha >= fin) return;
    if (!(r[iFin] instanceof Date)) sinHoraFinal.push(String(r[iFol]));
    const num = x => (x === '' || x === null || isNaN(Number(x)) ? '' : Number(x));
    const tipo = String(r[iTipo]).toUpperCase() === 'PREVENTIVO' ? 'MANTENIMIENTO PREVENTIVO'
      : sinAcentos_(r[iFalla]) === 'AFECTACION MASIVA' ? 'FALLAS MASIVAS' : 'CAPACIDAD';
    const causa = sinAcentos_(r[iCausa]);
    filas.push([fecha, num(r[iOT]), num(r[iFol]), distritoReporte_(), String(r[iCl] || '').trim(), String(r[iProv] || ''), tipo, gtb[causa] || FALLA_REPORTE[causa] || causa]
      .concat(iMat.map(i => (i < 0 ? '' : num(r[i]) || ''))));
  });
  const provD = provDiario_();
  leerPrev_().forEach(o => {                                   // OTs de mantenimiento preventivo
    const fecha = o.fin ? new Date(o.fin) : null;
    if (!fecha || isNaN(fecha) || fecha < ini || fecha >= fin) return;
    const m = o.mat || {};
    filas.push([fecha, Number(o.ot) || String(o.ot || ''), '', distritoReporte_(), String(o.cluster || '').trim(), String(o.proveedor || provD), 'MANTENIMIENTO PREVENTIVO',
      sinAcentos_(o.incidencia)].concat(MATERIAL_REPORTE.map(([, h]) => Number(m[invClave_(h)]) || '')));
  });
  filas.sort((a, b) => a[0] - b[0]);
  const totales = MATERIAL_REPORTE.map(([n], k) => [n, filas.reduce((s, f) => s + (Number(f[8 + k]) || 0), 0)]);
  const nombre = 'Sem ' + semana + ' - ' + (datosDistrito_().corto || datosDistrito_().nombre || 'Distrito') + ' ' + anio;
  const tz = Session.getScriptTimeZone(), fmt = d => Utilities.formatDate(d, tz, 'dd/MM/yyyy');
  const res = { ok: true, nombre: nombre, desde: fmt(ini), hasta: fmt(new Date(fin.getTime() - 864e5)), folios: filas.length,
                totales: totales, sinHoraFinal: sinHoraFinal, enProceso: enProceso };
  if (!conArchivo) return res;

  // Archivo en Drive (si ya existía el de esa semana, se reemplaza)
  const carpetas = DriveApp.getFoldersByName(CARPETA_REPORTES);
  const carpeta = carpetas.hasNext() ? carpetas.next() : DriveApp.createFolder(CARPETA_REPORTES);
  const viejos = carpeta.getFilesByName(nombre); while (viejos.hasNext()) viejos.next().setTrashed(true);
  const ss = SpreadsheetApp.create(nombre), h1 = ss.getSheets()[0];
  h1.setName('Hoja1');
  const cab = ['Fecha Cierre', 'Folio OTS', 'Folio SD', 'Distrito', 'Cluster', 'Proveedor', 'Tipo de Orden', 'Tipo de Falla'].concat(MATERIAL_REPORTE.map(m => m[0]));
  h1.getRange(1, 1, 1, cab.length).setValues(seguro_([cab])).setFontWeight('bold').setBackground('#d9e1f2');
  if (filas.length) {
    h1.getRange(2, 1, filas.length, cab.length).setValues(seguro_(filas));
    h1.getRange(2, 1, filas.length, 1).setNumberFormat('mm-dd-yy');
    h1.getRange(2, 2, filas.length, 2).setNumberFormat('0');
  }
  h1.setFrozenRows(1); h1.autoResizeColumns(1, cab.length);
  const ht = ss.insertSheet('Totales');
  ht.getRange(1, 1, 1, 2).setValues(seguro_([['Material', 'Total semana ' + semana]])).setFontWeight('bold').setBackground('#d9e1f2');
  ht.getRange(2, 1, totales.length, 2).setValues(seguro_(totales));
  ht.getRange(totales.length + 3, 1, 1, 2).setValues(seguro_([['Folios', filas.length]]));
  ht.autoResizeColumns(1, 2);
  SpreadsheetApp.flush();
  DriveApp.getFileById(ss.getId()).moveTo(carpeta);
  const xlsx = UrlFetchApp.fetch('https://docs.google.com/spreadsheets/d/' + ss.getId() + '/export?format=xlsx',
    { headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } }).getBlob().getBytes();
  res.url = ss.getUrl();
  res.xlsx = Utilities.base64Encode(xlsx);
  return res;
}
function lunesISO_(anio, semana) {      // lunes de la semana ISO (la misma numeración que la columna SEMANA)
  const d = new Date(anio, 0, 4), dia = d.getDay() || 7;
  return new Date(anio, 0, 4 - dia + 1 + (semana - 1) * 7);
}
function semanaPasada_() {
  const d = new Date(Date.now() - 7 * 864e5), j = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 3 - ((d.getDay() + 6) % 7));
  return { anio: j.getFullYear(), semana: semanaISO_(d) };
}
// Desde el menú del Sheets (también sirve para autorizar Drive la primera vez)
function reporteSemanaPasada() {
  const s = semanaPasada_(), r = reporteSemanal_(s.anio, s.semana, true);
  SpreadsheetApp.getUi().alert(r.nombre + ': ' + r.folios + ' folios. Quedó en Drive, carpeta "' + CARPETA_REPORTES + '".\n' + r.url);
}
function activarReporteLunes() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'enviarReporteLunes_').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('enviarReporteLunes_').timeBased().onWeekDay(ScriptApp.WeekDay.MONDAY).atHour(7).create();
  SpreadsheetApp.getUi().alert('Listo: cada lunes a las 7 am te llegará por correo el reporte de la semana anterior.');
}
function enviarReporteLunes_() {
  const s = semanaPasada_(), r = reporteSemanal_(s.anio, s.semana, true);
  const blob = Utilities.newBlob(Utilities.base64Decode(r.xlsx), MimeType.MICROSOFT_EXCEL, r.nombre + '.xlsx');
  const avisos = r.sinHoraFinal.length ? '\n\nFolios sin hora final (se usó la llegada): ' + r.sinHoraFinal.join(', ') : '';
  MailApp.sendEmail(Session.getEffectiveUser().getEmail(), r.nombre, r.nombre + ' (' + r.desde + ' al ' + r.hasta + '): ' + r.folios + ' folios.\n' + r.url + avisos, { attachments: [blob] });
}

/* ---------- Respaldo: copia completa del Sheets en Drive, carpeta "NODO · Respaldos" (se conservan las 12 más nuevas) ---------- */
const CARPETA_RESPALDOS = 'NODO · Respaldos', RESPALDOS_MAX = 12;
function respaldo_() {
  const ss = SpreadsheetApp.getActive(), it = DriveApp.getFoldersByName(CARPETA_RESPALDOS), c = it.hasNext() ? it.next() : DriveApp.createFolder(CARPETA_RESPALDOS);
  const nombre = 'Respaldo ' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH.mm') + ' · ' + ss.getName();
  try { c.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE); } catch (e) {}
  const copia = DriveApp.getFileById(ss.getId()).makeCopy(nombre, c);
  try { copia.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE); } catch (e) {}
  const copias = []; const fs = c.getFiles(); while (fs.hasNext()) { const f = fs.next(); if (f.getName().indexOf('Respaldo ') === 0) copias.push(f); }
  copias.sort((a, b) => b.getDateCreated() - a.getDateCreated()).slice(RESPALDOS_MAX).forEach(f => f.setTrashed(true));
  return nombre;
}
function respaldarAhora() { SpreadsheetApp.getUi().alert('Listo: "' + respaldo_() + '" en Drive, carpeta "' + CARPETA_RESPALDOS + '".'); }
function activarRespaldo() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'respaldo_').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('respaldo_').timeBased().onWeekDay(ScriptApp.WeekDay.SUNDAY).atHour(23).create();
  SpreadsheetApp.getUi().alert('Listo: cada domingo en la noche se guarda una copia en Drive, carpeta "' + CARPETA_RESPALDOS + '". Se conservan las ' + RESPALDOS_MAX + ' más nuevas (3 meses).');
}

/* ---------- Avisos por Telegram (gratis): material bajo mínimo cada mañana ----------
 * 1) En Telegram, con @BotFather: /newbot y copia el token. 2) Crea un grupo con el bot, tú y el supervisor y escribe algo.
 * 3) Menú NODO > Telegram: conectar, elegir chat y avisar cada mañana. El token queda en las propiedades del script, no en la hoja.
 */
function tg_(metodo, datos) {
  const t = PropertiesService.getScriptProperties().getProperty('TG_TOKEN');
  if (!t) throw new Error('Falta conectar el bot (menú NODO > Telegram: 1).');
  const r = UrlFetchApp.fetch('https://api.telegram.org/bot' + t + '/' + metodo, { method: 'post', contentType: 'application/json', payload: JSON.stringify(datos || {}), muteHttpExceptions: true });
  const j = JSON.parse(r.getContentText() || '{}');
  if (!j.ok) throw new Error('Telegram respondió: ' + (j.description || r.getResponseCode()));
  return j.result;
}
function telegramConectar() {
  const ui = SpreadsheetApp.getUi(), r = ui.prompt('Token del bot', 'Pega el token que te dio @BotFather (ej. 123456:ABC...)', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const t = r.getResponseText().trim();
  if (!/^\d+:[\w-]{20,}$/.test(t)) return ui.alert('Ese no parece un token de bot.');
  PropertiesService.getScriptProperties().setProperty('TG_TOKEN', t);
  ui.alert('Bot conectado: ' + tg_('getMe').first_name + '. Ahora agrégalo a un grupo contigo y el supervisor, escribe cualquier mensaje ahí y usa "Telegram: 2".');
}
function telegramProbar() {
  const ui = SpreadsheetApp.getUi(), ups = tg_('getUpdates', {}), chats = ups.map(u => (u.message || u.my_chat_member || {}).chat).filter(Boolean);
  if (!chats.length) return ui.alert('No veo mensajes. Escribe algo en el grupo donde está el bot (o mándale /start) y vuelve a intentar.');
  const c = chats[chats.length - 1];
  PropertiesService.getScriptProperties().setProperty('TG_CHAT', String(c.id));
  tg_('sendMessage', { chat_id: c.id, text: '✅ NODO conectado. Aquí llegarán los avisos de material bajo mínimo.' });
  ui.alert('Listo: los avisos llegarán a "' + (c.title || c.first_name || c.id) + '".');
}
// Stock calculado de cada ubicación con conteo (lo usan el aviso diario y el de stock negativo)
function stocksInv_() {
  const movs = leerJson_(hojaInvMov_(), INV_FIJAS.length - 1), t0 = {};
  const us = {}; us[ALMACEN] = 1; movs.forEach(m => { if (m.anulado) return; if (m.de) us[m.de] = 1; if (m.a) us[m.a] = 1;
    if (m.tipo === 'CONTEO' && m.a !== ALMACEN && (!t0[m.a] || String(m.fecha) < t0[m.a])) t0[m.a] = String(m.fecha); });
  const cons = consumosFolios_(t0, null), out = {};
  Object.keys(us).sort().forEach(u => { const st = invStock_(movs, cons, u); if (!st.sinConteo) out[u] = st; });
  return { stocks: out, consumos: cons };
}
function textoBajoMinimo_(stocks) {
  const min = leerMinimos_(), bloques = [], S = stocks || stocksInv_().stocks;
  Object.keys(S).sort().forEach(u => {
    const st = S[u], mm = u === ALMACEN ? min.alm : min.cua, l = Object.keys(mm).filter(k => (st.stock[k] || 0) < mm[k]).map(k => '• ' + k + ': hay ' + (st.stock[k] || 0) + ', mínimo ' + mm[k]);
    if (l.length) bloques.push(u + '\n' + l.join('\n'));
  });
  return bloques.length ? '⚠️ NODO · material bajo mínimo\n\n' + bloques.join('\n\n') : '';
}
// 0.51.0: el viernes se repone el almacén desde reservas de SAP
function textoViernes_(d) { return (d || new Date()).getDay() === 5 ? '🛒 Es viernes: arma el pedido de reserva SAP en NODO > Inventario > Pedido del viernes.' : ''; }
function avisoStockTelegram_() {
  const chat = PropertiesService.getScriptProperties().getProperty('TG_CHAT'), txt = [textoBajoMinimo_(), textoViernes_()].filter(String).join('\n\n');
  if (chat && txt) tg_('sendMessage', { chat_id: chat, text: txt });      // si todo está sobre el mínimo (y no es viernes), no manda nada
}
// 0.51.0: stock negativo (se cerró un folio con más material del que tenía la cuadrilla). Avisa una sola vez por cuadrilla y material;
// si el stock vuelve a cero o más y luego baja otra vez, avisa de nuevo. Corre cada hora (Telegram: 3).
function textoNegativos_(S, cons, yaAvisados) {
  const nuevos = {}, bloques = [];
  Object.keys(S).sort().forEach(u => {
    const neg = Object.keys(S[u].stock).filter(k => S[u].stock[k] < 0); if (!neg.length) return;
    const l = [];
    neg.forEach(k => { const c = u + '|' + k; nuevos[c] = 1; if (yaAvisados[c]) return;
      const ult = (cons || []).filter(x => x.cuadrilla === u && x.items[k] > 0).sort((a, b) => String(b.fecha).localeCompare(String(a.fecha)))[0];
      l.push('• ' + k + ': ' + S[u].stock[k] + (ult ? ' (último folio ' + ult.folio + ')' : '')); });
    if (l.length) bloques.push(u + '\n' + l.join('\n'));
  });
  return { texto: bloques.length ? '🔴 NODO · stock negativo\n\n' + bloques.join('\n\n') + '\n\nRevisa la reposición en Inventario > Por reponer.' : '', avisados: nuevos };
}
function avisoNegativoTelegram_() {
  const pr = PropertiesService.getScriptProperties(), chat = pr.getProperty('TG_CHAT'); if (!chat) return;
  let ya = {}; try { ya = JSON.parse(pr.getProperty('INV_NEG_AVISADOS') || '{}'); } catch (e) {}
  const r = stocksInv_(), n = textoNegativos_(r.stocks, r.consumos, ya);
  if (n.texto) tg_('sendMessage', { chat_id: chat, text: n.texto });
  pr.setProperty('INV_NEG_AVISADOS', JSON.stringify(n.avisados));
}
function telegramDiario() {
  if (!PropertiesService.getScriptProperties().getProperty('TG_CHAT')) return SpreadsheetApp.getUi().alert('Primero usa "Telegram: 2. Elegir el chat y probar".');
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'avisoStockTelegram_' || t.getHandlerFunction() === 'avisoNegativoTelegram_').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('avisoStockTelegram_').timeBased().everyDays(1).atHour(8).create();
  ScriptApp.newTrigger('avisoNegativoTelegram_').timeBased().everyHours(1).create();
  SpreadsheetApp.getUi().alert('Listo: cada mañana (8 am) llega a Telegram el material bajo mínimo (y el viernes, el recordatorio del pedido de reserva). Cada hora revisa si alguna cuadrilla quedó en negativo y avisa una vez.');
}

/* ---------- Ayudantes ---------- */
function sinAcentos_(s) {
  return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, ' ').trim().toUpperCase();
}
function hoja_(nombre) {                // hoja por nombre, con un error claro si no existe
  const h = SpreadsheetApp.getActive().getSheetByName(nombre);
  if (!h) throw new Error('Falta la hoja "' + nombre + '" en el Sheets. Usa el menú NODO > Preparar hojas.');
  return h;
}
function candado_() {                   // evita que dos envíos escriban la misma fila a la vez
  const lock = LockService.getScriptLock();
  if (!lock.tryLock(25000)) throw new Error('El servidor está ocupado; se reintentará en un momento.');
  return lock;
}
function explicar_(e, enc, fila) {     // traduce "celda AG701" al nombre de la columna
  const m = String(e.message).match(/\b([A-Z]{1,3})(\d+)\b/);
  if (!m) return String(e.message);
  let c = 0; for (const ch of m[1]) c = c * 26 + ch.charCodeAt(0) - 64;
  return 'La columna ' + (enc[c - 1] || m[1]) + ' no aceptó "' + (fila[c - 1] === undefined ? '' : fila[c - 1]) + '". ' + String(e.message);
}
function permitirValoresFueraDeLista_(rango) {
  const reglas = rango.getDataValidations().map(fila => fila.map(r => r ? r.copy().setAllowInvalid(true).build() : null));
  rango.setDataValidations(reglas);
}
function usuarios_() {
  return hoja_('USUARIOS').getDataRange().getValues().slice(1)
    .filter(r => r[0])
    .map(r => ({ id: String(r[0]), nombre: String(r[1]), rol: String(r[2]).toUpperCase(), cuadrilla: String(r[3]),
                 telefono: String(r[4]), pin: String(r[5]), activo: String(r[6]).toUpperCase() !== 'NO',
                 area: String(r[7] || '').toUpperCase() === 'PREVENTIVO' ? 'PREVENTIVO' : 'CORRECTIVO', noEmpleado: String(r[8] || ''),
                 permisosExtra: String(r[9] || ''), plataforma: String(r[10] || ''), acceso: String(r[11] || '') }));
}
const esJefe_ = u => u.rol === 'ADMIN' || u.rol === 'SUPERVISOR' || u.rol === 'SUPINT';   // ven todo lo de campo
const publico_ = u => ({ id: u.id, nombre: u.nombre.toUpperCase(), rol: u.rol, cuadrilla: u.cuadrilla, telefono: u.telefono, area: u.area, noEmpleado: u.noEmpleado,
  plataforma: u.plataforma || '', acceso: u.acceso || '', permisos: permisos_(u), permisosExtra: u.permisosExtra || '' });
function encabezados_(hoja) {
  return hoja.getRange(1, 1, 1, hoja.getLastColumn()).getValues()[0].map(String);
}
const norm_ = s => String(s).replace(/\s+/g, ' ').trim().toUpperCase();
function indice_(enc, nombre) {
  const n = norm_(nombre);
  for (let i = 0; i < enc.length; i++) if (norm_(enc[i]) === n) return i;
  return -1;
}
function columnaDe_(hoja, titulo) {
  if (!hoja) return [];
  const v = hoja.getDataRange().getValues(), i = v[0].map(String).indexOf(titulo);
  return i < 0 ? [] : v.slice(1).map(r => r[i]).filter(x => x !== '' && x !== null).map(String);
}
function telefonosHistoricos_(hoja) {
  const v = hoja.getDataRange().getValues(), enc = v[0].map(String);
  const iT = indice_(enc, 'TECNICO QUE ATIENDE'), iN = indice_(enc, 'NÚMERO DEL TECNICO');
  const out = {};
  if (iT < 0 || iN < 0) return out;
  v.slice(1).forEach(r => { const t = String(r[iT]).trim(); if (t && t.indexOf(',') < 0 && r[iN]) out[t] = String(r[iN]); });
  return out;
}
function convertir_(k, v) {
  if (v === '' || v === null || v === undefined) return '';
  if (CAMPOS_FECHA.indexOf(k) >= 0) return aFecha_(v) || v;
  if (CAMPOS_TEXTO.indexOf(k) >= 0) return String(v);
  if (typeof v === 'string' && /^-?\d+(\.\d+)?$/.test(v.trim())) return Number(v);
  return v;
}
function aFecha_(s) {
  if (s instanceof Date) return s;
  const m = String(s || '').match(/^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})/);
  return m ? new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5]) : null;
}
function texto_(v) {
  return v instanceof Date ? Utilities.formatDate(v, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm') : (v === null ? '' : v);
}
function semanaISO_(f) {
  const d = new Date(Date.UTC(f.getFullYear(), f.getMonth(), f.getDate()));
  const dia = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dia);
  const inicio = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  return Math.ceil(((d - inicio) / 864e5 + 1) / 7);
}
function direccion_(coords) {
  try {
    const m = String(coords).replace(/[°º]/g, ' ').match(/(-?\d{1,3}(?:\.\d+)?)\s*[,;\s]\s*(-?\d{1,3}(?:\.\d+)?)/);
    if (!m) return '';
    const c = CacheService.getScriptCache(), k = 'dir_' + (+m[1]).toFixed(5) + ',' + (+m[2]).toFixed(5), g = c.get(k); if (g !== null) return g;
    const r = Maps.newGeocoder().setLanguage('es').reverseGeocode(+m[1], +m[2]);
    const d = r.results && r.results.length ? r.results[0].formatted_address : '';
    c.put(k, d, 21600); return d;
  } catch (e) { return ''; }
}
function pin_() { return String(Math.floor(1000 + Math.random() * 9000)); }
function json_(o) {
  if (TOKEN_NUEVO_ && o && o.ok !== false && !o.token) o.token = TOKEN_NUEVO_;
  return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON);
}

/* =====================================================================================
 * 10. Seguridad (servidor 0.36)
 *  · Sesiones: con el PIN (y el código de 6 dígitos en Admin, Ing. de red y Coordinación) se entrega una llave
 *    firmada que vence. El teléfono ya no guarda el PIN. El administrador puede cerrar las sesiones de alguien
 *    y ordenar que se borren los datos de sus teléfonos.
 *  · PIN guardado como huella (HMAC con una clave secreta del script); nadie lo puede leer en la hoja.
 *  · Teléfonos: cada uno queda registrado en DISPOSITIVOS; uno nuevo espera aprobación del administrador.
 *  · Bitácora en la hoja SEGURIDAD, avisos por Telegram y resumen diario.
 *  · Todo lo que se escribe en las hojas pasa por celda_() para que nadie pueda meter fórmulas.
 * ===================================================================================== */
const VERSION_SERVIDOR = '0.54.0';   // 0.51.10: versión de este Code.gs (súbela en cada entrega que cambie Code.gs)
const VERSION_MINIMA = '0.51.7';   // 0.51.7: gerencia y despacho sin folios; 0.51.5: los teléfonos con versiones anteriores tienen que actualizar antes de enviar                // la app más vieja que se acepta
const ROLES_2PASOS = ['ADMIN', 'INGRED', 'COORD', 'DESPACHO', 'SUPINT', 'GERENCIA'];   // 0.51.5: también el supervisor interno (PIN de 6 y autenticador)
const ROLES_OFICINA_SES = ['ADMIN', 'INGRED', 'COORD', 'DESPACHO', 'GERENCIA'];          // sesión corta (7 días) y aviso de entrada nocturna
const DIAS_SESION_CAMPO = 30, DIAS_SESION_OFICINA = 7;
const MAX_FALLOS_GLOBAL = 25;                   // intentos fallidos de todos en 15 min: se pausa la entrada nueva
const MAX_PETICIONES_MIN = 150;                 // por usuario y minuto
const MAX_CUERPO = 30000000;                    // caracteres por petición (fotos en base64 incluidas)
const MAX_FOTO = 9000000;                       // ~6.5 MB por foto o archivo
const PRIVACIDAD_VERSION = '1';
const EVENTOS_ALERTA = ['BLOQUEO_USUARIO', 'BLOQUEO_GLOBAL', 'DISPOSITIVO_PENDIENTE', 'BORRADO_REMOTO', 'LIMITE_PETICIONES', 'DESCARGAS_MUCHAS', 'ENTRADA_NOCTURNA', 'FALLO_CODIGO'];

const props_ = () => PropertiesService.getScriptProperties();
function secreto_(nombre) { const p = props_(); let s = p.getProperty(nombre); if (!s) { s = Utilities.getUuid() + Utilities.getUuid(); p.setProperty(nombre, s); } return s; }
const hex_ = b => b.map(x => ('0' + (x & 255).toString(16)).slice(-2)).join('');
const hmacTxt_ = (txt, clave) => Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_256, txt, clave, Utilities.Charset.UTF_8);
const b64u_ = s => Utilities.base64EncodeWebSafe(s).replace(/=+$/, '');
function deB64u_(s) { s = String(s || ''); while (s.length % 4) s += '='; return Utilities.base64DecodeWebSafe(s).map(b => String.fromCharCode(b & 255)).join(''); }   // solo ASCII
function errorCod_(msg, codigo, extra) { const e = new Error(msg); e.codigo = codigo; e.extra = extra; return e; }
const esOficinaOAdmin_ = u => ROLES_OFICINA_SES.indexOf(u.rol) >= 0;
function verMenor_(a, b) { const x = String(a || '0').split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < 3; i++) { if ((x[i] || 0) !== (y[i] || 0)) return (x[i] || 0) < (y[i] || 0); } return false; }

/* --- Escritura segura en hojas: un texto que empieza con = + - @ se guarda como texto, no como fórmula --- */
function celda_(x) {
  if (typeof x !== 'string') return x;
  if (x.length > 49000) x = x.slice(0, 49000);
  return /^[=+\-@\t\r]/.test(x) && !/^-?\d+(\.\d+)?$/.test(x.trim()) ? "'" + x : x;
}
const seguro_ = v => Array.isArray(v) ? v.map(r => Array.isArray(r) ? r.map(celda_) : celda_(r)) : celda_(v);

/* --- PIN guardado como huella --- */
const huellaPin_ = (id, pin) => 'H1$' + hex_(hmacTxt_(String(id) + ':' + String(pin), secreto_('PIMIENTA')));
function pinOk_(u, pin) {
  pin = String(pin || ''); if (!/^\d{4,6}$/.test(pin) || !u.pin) return false;
  if (u.pin.indexOf('H1$') === 0) return u.pin === huellaPin_(u.id, pin);
  if (u.pin !== pin) return false;
  escribirPin_(u.id, pin);              // PIN viejo en claro: se cambia por su huella al entrar
  return true;
}
function escribirPin_(id, pin) {
  const h = hoja_('USUARIOS'), v = h.getRange(1, 1, h.getLastRow(), 1).getValues();
  const i = v.findIndex((r, k) => k > 0 && String(r[0]) === id); if (i < 0) return;
  h.getRange(i + 1, 6).setNumberFormat('@').setValue(seguro_(huellaPin_(id, pin)));
  const hist = JSON.parse(props_().getProperty('PH_' + id) || '[]'); hist.unshift(huellaPin_(id, pin)); props_().setProperty('PH_' + id, JSON.stringify(hist.slice(0, 3)));
}
function protegerPines() {                // menú: cambia todos los PIN en claro por su huella
  const h = hoja_('USUARIOS'), v = h.getDataRange().getValues(); let n = 0;
  for (let i = 1; i < v.length; i++) { const p = String(v[i][5]); if (v[i][0] && /^\d{4,6}$/.test(p)) { h.getRange(i + 1, 6).setNumberFormat('@').setValue(seguro_(huellaPin_(String(v[i][0]), p))); n++; } }
  SpreadsheetApp.getUi().alert(n + ' PIN protegidos. Ya no se pueden leer en la hoja; si alguien olvida el suyo, dale uno nuevo desde la app (Usuarios).');
}
function pinDebil_(pin, rol) {
  pin = String(pin);
  if (ROLES_2PASOS.indexOf(rol) >= 0 && pin.length < 6) return 'Tu perfil necesita un PIN de 6 números.';
  if (/^(\d)\1+$/.test(pin) || '01234567890'.indexOf(pin) >= 0 || '09876543210'.indexOf(pin) >= 0) return 'Ese PIN es muy fácil de adivinar.';
  if (/^(19[4-9]\d|20[0-3]\d)$/.test(pin)) return 'No uses un año como PIN.';
  if (/^(\d\d)\1+$/.test(pin) || /^(\d{3})\1$/.test(pin)) return 'Ese PIN se repite; elige otro.';
  if (['1004', '2000', '6969', '2580', '0852', '1470', '3690', '7410', '9630', '1379', '7931', '1122', '112233', '121212', '123123', '654321', '159753', '147258', '000000', '123321'].indexOf(pin) >= 0) return 'Ese PIN es de los más usados.';
  return '';
}
function pinNuevoValido_(id, rol, pin) {
  if (!/^\d{4,6}$/.test(pin)) throw new Error('El PIN debe ser de 4 a 6 números.');
  const d = pinDebil_(pin, rol); if (d) throw new Error(d);
  if (JSON.parse(props_().getProperty('PH_' + id) || '[]').indexOf(huellaPin_(id, pin)) >= 0) throw new Error('Ya usaste ese PIN; elige uno distinto.');
}
function pinAzar_(rol) { let p; do { p = String(Math.floor((ROLES_2PASOS.indexOf(rol) >= 0 ? 100000 : 1000) * (1 + Math.random() * 9))); } while (pinDebil_(p, rol)); return p; }

/* --- Verificación en dos pasos (TOTP, compatible con Google Authenticator) --- */
const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';
function base32Nuevo_() { let s = ''; const r = Utilities.getUuid().replace(/-/g, '') + Utilities.getUuid().replace(/-/g, ''); for (let i = 0; i < 32; i++) s += B32[parseInt(r.substr(i * 2, 2), 16) % 32]; return s; }
function base32Bytes_(s) { let bits = '', out = []; String(s).toUpperCase().replace(/[^A-Z2-7]/g, '').split('').forEach(c => bits += ('0000' + B32.indexOf(c).toString(2)).slice(-5));
  for (let i = 0; i + 8 <= bits.length; i += 8) { const n = parseInt(bits.substr(i, 8), 2); out.push(n > 127 ? n - 256 : n); } return out; }
function totpEn_(secreto, paso) {
  const msg = []; let x = paso; for (let i = 7; i >= 0; i--) { msg[i] = x & 255; x = Math.floor(x / 256); }
  const h = Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_1, msg.map(b => b > 127 ? b - 256 : b), base32Bytes_(secreto)).map(b => b & 255);
  const o = h[19] & 15, n = ((h[o] & 127) << 24) | (h[o + 1] << 16) | (h[o + 2] << 8) | h[o + 3];
  return ('000000' + (n % 1000000)).slice(-6);
}
function totpOk_(id, secreto, codigo) {
  codigo = String(codigo || '').replace(/\D/g, ''); if (codigo.length !== 6) return false;
  const paso = Math.floor(Date.now() / 30000), c = CacheService.getScriptCache();
  for (let d = -1; d <= 1; d++) if (totpEn_(secreto, paso + d) === codigo) {
    if (c.get('totp_' + id + '_' + (paso + d))) return false;       // el mismo código no sirve dos veces
    c.put('totp_' + id + '_' + (paso + d), '1', 120); return true;
  }
  return false;
}
function reiniciarDosPasos() {           // menú: por si alguien (incluido tú) pierde el teléfono con el autenticador
  const ui = SpreadsheetApp.getUi(), r = ui.prompt('Reiniciar verificación en dos pasos', 'ID del usuario (columna A de USUARIOS, ej. A01):', ui.ButtonSet.OK_CANCEL);
  if (r.getSelectedButton() !== ui.Button.OK) return;
  const id = r.getResponseText().trim().toUpperCase(); props_().deleteProperty('TOTP_' + id); props_().deleteProperty('TOTP_P_' + id);
  bitacora_({ id: id, nombre: '' }, 'DOS_PASOS_REINICIO', 'Desde el menú del Sheets', '', '');
  ui.alert('Listo. La próxima vez que ' + id + ' entre, la app le mostrará un código QR nuevo para su autenticador.');
}

/* --- Llave de sesión firmada --- */
const generacion_ = id => Number(props_().getProperty('SG_' + id) || 0);
function emitirToken_(u, disp, cambiarPin) {
  const p = { u: u.id, d: disp, e: Date.now() + (esOficinaOAdmin_(u) ? DIAS_SESION_OFICINA : DIAS_SESION_CAMPO) * 864e5, g: generacion_(u.id) };
  if (cambiarPin) p.c = 1;
  const c = b64u_(JSON.stringify(p));
  return c + '.' + b64u_(hmacTxt_(c, secreto_('FIRMA')));
}
function leerToken_(t) {
  const [c, f] = String(t || '').split('.'); if (!c || !f) return null;
  if (b64u_(hmacTxt_(c, secreto_('FIRMA'))) !== f) return null;
  try { return JSON.parse(deB64u_(c)); } catch (e) { return null; }
}

/* --- Teléfonos (dispositivos) --- */
const ENC_DISP = ['DISPOSITIVO', 'USUARIO', 'NOMBRE', 'ESTADO', 'ALTA', 'ULTIMO_USO', 'VERSION', 'TELEFONO'];
const hojaDisp_ = () => hojaCon_('DISPOSITIVOS', ENC_DISP);
function leerDisp_() { const h = SpreadsheetApp.getActive().getSheetByName('DISPOSITIVOS'); return h ? h.getDataRange().getValues().slice(1).filter(r => r[0]).map(r => r.map(String)) : []; }
function estadoDisp_(disp, id) {
  const c = CacheService.getScriptCache(), k = 'ed_' + disp + '_' + id, g = c.get(k); if (g) return g;
  const r = leerDisp_().find(x => x[0] === disp && x[1] === id), e = r ? r[3] : 'NUEVO';
  c.put(k, e, 300); return e;
}
function dispBorrar_(disp) {              // ¿teléfono dado de baja? Se guarda 5 min; al cambiar su estado se limpia al momento
  if (!disp) return false;
  const c = CacheService.getScriptCache(), k = 'db_' + disp, g = c.get(k); if (g) return g === '1';
  const b = leerDisp_().some(r => r[0] === disp && r[3] === 'BORRAR');
  c.put(k, b ? '1' : '0', 300); return b;
}
function limpiarCacheDisp_(disp, id) { const c = CacheService.getScriptCache(); c.remove('ed_' + disp + '_' + id); c.remove('db_' + disp); }
function registrarDisp_(u, disp, nombre, version, conDosPasos) {
  const filas = leerDisp_(), mia = filas.find(r => r[0] === disp && r[1] === u.id);
  if (mia) return mia[3];
  const primero = !filas.some(r => r[1] === u.id && r[3] === 'APROBADO'), estado = primero || conDosPasos ? 'APROBADO' : 'PENDIENTE';
  hojaDisp_().appendRow(seguro_([disp, u.id, u.nombre, estado, new Date(), new Date(), version || '', String(nombre || '').slice(0, 120)]));
  limpiarCacheDisp_(disp, u.id);
  bitacora_(u, estado === 'APROBADO' ? 'DISPOSITIVO_NUEVO' : 'DISPOSITIVO_PENDIENTE', String(nombre || '').slice(0, 120) + (primero ? ' · primer teléfono de este usuario' : conDosPasos ? ' · aprobado con verificación en dos pasos' : ' · espera tu aprobación en Usuarios'), disp, version);
  return estado;
}
function usoDisp_(disp, u, version, tel) {        // última vez que se usó: se escribe a lo más cada hora (y al momento si cambió la versión o el modelo)
  tel = String(tel || '').replace(/[^\w .·()+\/-]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 80);      // 0.54.0: modelo del teléfono (TELEFONO), también para los ya registrados
  const c = CacheService.getScriptCache(), k = 'ud_' + disp + '_' + u.id + '_' + String(version || '').slice(0, 12) + '_' + tel.replace(/[^\w]/g, ''); if (c.get(k)) return; c.put(k, '1', 3600);
  const h = hojaDisp_(), v = h.getDataRange().getValues(), i = v.findIndex((r, n) => n > 0 && String(r[0]) === disp && String(r[1]) === u.id);
  if (i < 1) return;
  const antes = String(v[i][7] || ''), generico = /^(K|Navegador)?( · app)?$/.test(tel);      // "K" o vacío no borra un modelo que ya se sabía
  h.getRange(i + 1, 6, 1, 3).setValues(seguro_([[new Date(), version || '', generico && antes ? antes : tel || antes]]));
}
function cambiarEstadoDisp_(admin, disp, id, estado) {
  soloAdmin_(admin);
  if (['APROBADO', 'BLOQUEADO', 'BORRAR'].indexOf(estado) < 0) throw new Error('Estado no válido.');
  const h = hojaDisp_(), v = h.getDataRange().getValues(); let n = 0;
  v.forEach((r, i) => { if (i > 0 && String(r[0]) === disp && (!id || String(r[1]) === id)) { h.getRange(i + 1, 4).setValue(seguro_(estado)); limpiarCacheDisp_(disp, String(r[1])); n++; } });
  if (!n) throw new Error('No encontré ese teléfono.');
  bitacora_(admin, 'DISPOSITIVO_' + estado, 'Teléfono de ' + id, disp, '');
  return { ok: true, dispositivos: leerDisp_() };
}
function cerrarSesiones_(admin, id, borrar) {
  soloAdmin_(admin);
  if (id === admin.id && borrar) throw new Error('No puedes borrar tus propios teléfonos desde aquí.');
  props_().setProperty('SG_' + id, String(generacion_(id) + 1));
  if (borrar) { const h = hojaDisp_(), v = h.getDataRange().getValues();
    v.forEach((r, i) => { if (i > 0 && String(r[1]) === id) { h.getRange(i + 1, 4).setValue(seguro_('BORRAR')); limpiarCacheDisp_(String(r[0]), id); } }); }
  bitacora_(admin, borrar ? 'BORRADO_REMOTO' : 'SESIONES_CERRADAS', 'Usuario ' + id, '', '');
  return { ok: true, dispositivos: leerDisp_() };
}
function dk_(disp) {                       // secreto de cada teléfono: abre los datos cifrados del teléfono con señal
  const k = 'DK_' + disp; let s = props_().getProperty(k);
  if (!s) { s = Utilities.base64Encode(Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, Utilities.getUuid() + Utilities.getUuid())); props_().setProperty(k, s); }
  return s;
}

/* --- Límites --- */
function contar_(clave, seg) { const c = CacheService.getScriptCache(), n = Number(c.get(clave) || 0) + 1; c.put(clave, String(n), seg); return n; }
function limitePeticiones_(u, req) {
  const n = contar_('rq_' + u.id + '_' + Math.floor(Date.now() / 60000), 120);
  if (n === MAX_PETICIONES_MIN + 1) bitacora_(u, 'LIMITE_PETICIONES', 'Más de ' + MAX_PETICIONES_MIN + ' peticiones en un minuto', req.disp, req.version);
  if (n > MAX_PETICIONES_MIN) throw new Error('Demasiadas peticiones seguidas; espera un minuto.');
}
const ventanaGlobal_ = () => 'fg_' + Math.floor(Date.now() / 900000);
function falloEntrada_(id, req, evento) {
  const c = CacheService.getScriptCache(), clave = 'fallos_' + id, n = Number(c.get(clave) || 0) + 1;
  if (id) c.put(clave, String(n), 900);
  const g = contar_(ventanaGlobal_(), 960), u = usuarios_().find(x => x.id === id) || { id: id, nombre: '' };
  bitacora_(u, evento, 'Intento ' + n + (n >= MAX_INTENTOS ? ' · usuario bloqueado 15 min' : ''), req.disp, req.version);
  if (n === MAX_INTENTOS) bitacora_(u, 'BLOQUEO_USUARIO', MAX_INTENTOS + ' intentos fallidos; bloqueado 15 minutos', req.disp, req.version);
  if (g === MAX_FALLOS_GLOBAL) bitacora_({ id: '', nombre: 'TODOS' }, 'BLOQUEO_GLOBAL', g + ' intentos fallidos en 15 min: se pausa la entrada nueva', req.disp, req.version);
}
// 0.51.16 · Al asignar un PIN nuevo desde Usuarios se borra el contador de intentos fallidos de ese usuario (entra de inmediato)
function desbloquearPin_(id, admin) {
  const c = CacheService.getScriptCache(), clave = 'fallos_' + id, n = Number(c.get(clave) || 0);
  c.remove(clave);
  if (n > 0) bitacora_({ id: id, nombre: (usuarios_().find(x => x.id === id) || {}).nombre || '' }, 'DESBLOQUEO_PIN',
    (n >= MAX_INTENTOS ? 'Estaba bloqueado' : n + ' intento(s) fallido(s)') + ' · PIN nuevo asignado por ' + (admin && admin.nombre || 'el administrador'), '', '');
  return n;
}
function limiteTamano_(req, crudo) {
  if (crudo.length > MAX_CUERPO) throw new Error('El envío es demasiado grande.');
  const revisa = (v, k) => { if (typeof v === 'string' && v.length > MAX_FOTO) throw new Error('Un archivo es demasiado grande (' + k + ').'); if (v && typeof v === 'object') Object.keys(v).forEach(x => revisa(v[x], x)); };
  revisa(req, 'envío');
}

/* --- Entrada (login) --- */
const normAcceso_ = s => String(s || '').trim().toUpperCase().replace(/\s+/g, '');
function buscarAcceso_(txt) {               // el usuario escribe su usuario de acceso, su ID, su no. de empleado o su usuario de plataforma
  const t = normAcceso_(txt); if (!t) return null;
  const us = usuarios_().filter(u => u.activo);
  return us.find(u => normAcceso_(u.acceso) === t) || us.find(u => normAcceso_(u.id) === t) || us.find(u => normAcceso_(u.noEmpleado) === t) || us.find(u => normAcceso_(u.plataforma) === t) || null;
}
function login_(req) {
  const ident = normAcceso_(req.usuario).slice(0, 40), u0 = buscarAcceso_(ident), id = u0 ? u0.id : 'X:' + ident;
  const disp = String(req.disp || '').slice(0, 64), c = CacheService.getScriptCache();
  if (!/^[a-f0-9]{16,64}$/.test(disp)) throw new Error('Actualiza la app para entrar.');
  if (dispBorrar_(disp)) throw errorCod_('Este teléfono fue dado de baja.', 'borrar');
  if (Number(c.get(ventanaGlobal_()) || 0) >= MAX_FALLOS_GLOBAL) throw new Error('La entrada está pausada unos minutos por demasiados intentos fallidos. Si ya habías entrado, sigue funcionando.');
  if (Number(c.get('fallos_' + id) || 0) >= MAX_INTENTOS) throw new Error('Demasiados intentos con PIN incorrecto. Espera 15 minutos o pide al administrador que revise tu PIN.');
  const u = u0;
  if (!u || !pinOk_(u, req.pin)) { falloEntrada_(id, req, 'FALLO_PIN'); throw new Error('Usuario o PIN incorrecto.'); }
  try { protegerPinesAuto_(); } catch (e) {}           // 0.53.0
  if (u.rol === 'DEMO') throw new Error('El usuario de demostración ya no entra al servidor real: usa la demo de la app, con datos de ejemplo.');
  let dosPasos = false;
  if (ROLES_2PASOS.indexOf(u.rol) >= 0) {
    const sec = props_().getProperty('TOTP_' + u.id);
    if (!sec) {
      let pend = props_().getProperty('TOTP_P_' + u.id); if (!pend) { pend = base32Nuevo_(); props_().setProperty('TOTP_P_' + u.id, pend); }
      if (!req.codigo) throw errorCod_('Activa la verificación en dos pasos.', 'totp_alta', { secreto: pend, uri: 'otpauth://totp/NODO:' + encodeURIComponent(u.nombre) + '?secret=' + pend + '&issuer=NODO&digits=6&period=30' });
      if (!totpOk_(u.id, pend, req.codigo)) { falloEntrada_(id, req, 'FALLO_CODIGO'); throw errorCod_('El código no coincide. Revisa que la hora del teléfono sea automática.', 'totp_alta', { secreto: pend, uri: 'otpauth://totp/NODO:' + encodeURIComponent(u.nombre) + '?secret=' + pend + '&issuer=NODO&digits=6&period=30' }); }
      props_().setProperty('TOTP_' + u.id, pend); props_().deleteProperty('TOTP_P_' + u.id); bitacora_(u, 'DOS_PASOS_ALTA', '', disp, req.version);
    } else {
      if (!req.codigo) throw errorCod_('Escribe el código de tu autenticador.', 'totp');
      if (!totpOk_(u.id, sec, req.codigo)) { falloEntrada_(id, req, 'FALLO_CODIGO'); throw errorCod_('Código incorrecto o vencido.', 'totp'); }
    }
    dosPasos = true;
  }
  const est = registrarDisp_(u, disp, req.dispNombre, req.version, dosPasos);
  if (est === 'PENDIENTE') throw errorCod_('Este teléfono es nuevo para tu usuario: espera a que el administrador lo apruebe.', 'aprobacion');
  if (est === 'BLOQUEADO') throw new Error('Este teléfono está bloqueado para tu usuario. Habla con el administrador.');
  if (est === 'BORRAR') throw errorCod_('Este teléfono fue dado de baja.', 'borrar');
  c.remove('fallos_' + id);
  const debil = pinDebil_(req.pin, u.rol), hora = Number(Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'H'));
  bitacora_(u, esOficinaOAdmin_(u) && (hora >= 23 || hora < 5) ? 'ENTRADA_NOCTURNA' : 'ENTRADA', debil ? 'Debe cambiar su PIN' : '', disp, req.version);
  u.permisos = permisos_(u);
  return { ok: true, usuario: publico_(u), token: emitirToken_(u, disp, !!debil), ks: dk_(disp), cambiarPin: debil || '',
    privacidad: props_().getProperty('PRIV_' + u.id) === PRIVACIDAD_VERSION };
}
const ACCIONES_CON_PIN_PENDIENTE = ['cambiarPin', 'config', 'registrar', 'privacidad'];
function sesion_(req) {
  const disp = String(req.disp || '');
  if (dispBorrar_(disp)) throw errorCod_('Este teléfono fue dado de baja; sus datos se borran.', 'borrar');
  const p = leerToken_(req.token);
  if (!p || p.d !== disp) throw errorCod_('Vuelve a entrar con tu PIN.', 'sesion');
  if (p.e < Date.now()) throw errorCod_('Tu sesión venció; vuelve a entrar con tu PIN.', 'sesion');
  const u = usuarios_().find(x => x.id === p.u && x.activo);
  if (!u) throw errorCod_('Tu usuario está desactivado.', 'sesion');
  if (p.g !== generacion_(u.id)) throw errorCod_('El administrador cerró tu sesión; vuelve a entrar.', 'sesion');
  if (estadoDisp_(disp, u.id) !== 'APROBADO') throw errorCod_('Este teléfono ya no está autorizado para tu usuario.', 'sesion');
  if (p.c && ACCIONES_CON_PIN_PENDIENTE.indexOf(req.accion) < 0) throw errorCod_('Antes de seguir, cambia tu PIN.', 'cambiarPin');
  limitePeticiones_(u, req); usoDisp_(disp, u, req.version, req.tel);
  u.renovar = p.e - Date.now() < (esOficinaOAdmin_(u) ? DIAS_SESION_OFICINA : DIAS_SESION_CAMPO) * 864e5 / 2 && !p.c;
  return u;
}
function cambiarPin_(user, req) {
  if (!pinOk_(user, req.pinActual)) throw new Error('El PIN actual no es correcto.');
  const nuevo = String(req.pinNuevo || ''); pinNuevoValido_(user.id, user.rol, nuevo);
  const lock = candado_();
  try { escribirPin_(user.id, nuevo); } finally { lock.releaseLock(); }
  hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), '', '', user.nombre, 'USUARIO PIN', user.id, '', 'Cambió su PIN desde la app']));
  bitacora_(user, 'CAMBIO_PIN', '', req.disp, req.version);
  return { ok: true, token: emitirToken_(user, String(req.disp || ''), false) };
}

/* --- Bitácora de seguridad y avisos --- */
const hojaSeg_ = () => hojaCon_('SEGURIDAD', ['FECHA', 'USUARIO', 'NOMBRE', 'EVENTO', 'DETALLE', 'DISPOSITIVO', 'VERSION']);
function bitacora_(u, evento, detalle, disp, version) {
  try { hojaSeg_().appendRow(seguro_([new Date(), u.id || '', u.nombre || '', evento, String(detalle || '').slice(0, 500), String(disp || '').slice(0, 12), version || ''])); } catch (e) {}
  if (EVENTOS_ALERTA.indexOf(evento) >= 0) avisoSeg_('🔐 NODO · ' + evento.replace(/_/g, ' ').toLowerCase() + '\n' + [u.nombre || u.id, detalle].filter(String).join(' · '), evento + (u.id || ''));
}
function avisoSeg_(txt, clave) {
  const c = CacheService.getScriptCache(); if (c.get('al_' + clave)) return; c.put('al_' + clave, '1', 1800);   // el mismo aviso, a lo más cada 30 min
  try { const chat = props_().getProperty('TG_CHAT_SEG') || props_().getProperty('TG_CHAT'); if (chat) tg_('sendMessage', { chat_id: chat, text: txt }); } catch (e) {}
}
function registrarEvento_(u, req) {         // la app avisa de descargas (KMZ, Excel, reportes)
  const ev = String(req.evento || '').toUpperCase();
  if (['DESCARGA', 'PRIVACIDAD'].indexOf(ev) < 0) throw new Error('Evento no válido.');
  if (ev === 'DESCARGA' && !puede_(u, 'desc', 2)) throw new Error('Tu usuario no descarga archivos.');   // 0.50.1
  bitacora_(u, ev, String(req.detalle || '').slice(0, 300), req.disp, req.version);
  if (ev === 'DESCARGA' && contar_('dl_' + u.id + '_' + Math.floor(Date.now() / 3600000), 3700) === 11) bitacora_(u, 'DESCARGAS_MUCHAS', 'Más de 10 descargas en una hora', req.disp, req.version);
  return { ok: true };
}
function resumenSeguridad_() {             // cada mañana por Telegram: lo que pasó en las últimas 24 h
  const h = SpreadsheetApp.getActive().getSheetByName('SEGURIDAD'); if (!h) return;
  const desde = Date.now() - 864e5, v = h.getDataRange().getValues().slice(1).filter(r => r[0] instanceof Date && r[0].getTime() >= desde), cuenta = {};
  v.forEach(r => cuenta[r[3]] = (cuenta[r[3]] || 0) + 1);
  const tx = Object.keys(cuenta).sort().map(k => '· ' + k.replace(/_/g, ' ').toLowerCase() + ': ' + cuenta[k]).join('\n') || '· sin movimientos';
  const pend = leerDisp_().filter(r => r[3] === 'PENDIENTE').length;
  try { const chat = props_().getProperty('TG_CHAT_SEG') || props_().getProperty('TG_CHAT'); if (chat) tg_('sendMessage', { chat_id: chat, text: '🔐 NODO · seguridad, últimas 24 h\n' + tx + (pend ? '\n\n⚠️ ' + pend + ' teléfono(s) esperan tu aprobación' : '') }); } catch (e) {}
  // retención: la bitácora guarda 12 meses
  const datos = h.getDataRange().getValues(), corte = Date.now() - 365 * 864e5; let viejas = 0;
  for (let i = 1; i < datos.length; i++) { if (datos[i][0] instanceof Date && datos[i][0].getTime() < corte) viejas++; else break; }
  if (viejas) h.deleteRows(2, viejas);
}
function telegramChatSeguridad() {       // menú: los avisos de seguridad a tu chat privado con el bot (no al grupo)
  const ui = SpreadsheetApp.getUi(), ups = tg_('getUpdates', {}), chats = ups.map(u => (u.message || u.my_chat_member || {}).chat).filter(c => c && c.type === 'private');
  if (!chats.length) return ui.alert('Abre el chat privado con tu bot en Telegram, mándale /start y vuelve a usar esta opción.');
  const c = chats[chats.length - 1]; props_().setProperty('TG_CHAT_SEG', String(c.id));
  tg_('sendMessage', { chat_id: c.id, text: '🔐 NODO: aquí llegarán los avisos de seguridad (entradas, bloqueos, teléfonos nuevos, descargas).' });
  ui.alert('Listo: los avisos de seguridad llegarán a tu chat privado con el bot.');
}
function activarResumenSeguridad() {
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'resumenSeguridad_').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('resumenSeguridad_').timeBased().everyDays(1).atHour(7).create();
  SpreadsheetApp.getUi().alert('Listo: cada mañana a las 7 llega a Telegram el resumen de seguridad. Los avisos urgentes (bloqueos, teléfonos nuevos, descargas en exceso) llegan al momento.');
}

/* --- Archivos de Drive: solo los de las carpetas de NODO, y privados salvo que se elija lo contrario --- */
const CARPETAS_NODO = () => [CARPETA_DOC, CARPETA_LEV, CARPETA_PROY, CARPETA_PREV, CARPETA_REPORTES, 'Folios FO · Reportes', CARPETA_JUMP, CARPETA_CIE];
function archivoNodo_(id) {
  const f = DriveApp.getFileById(String(id)), nombres = CARPETAS_NODO();
  let nivel = [f.getParents()];
  for (let k = 0; k < 5 && nivel.length; k++) {
    const sig = [];
    nivel.forEach(it => { while (it.hasNext()) { const c = it.next(); if (nombres.indexOf(c.getName()) >= 0) throw 'ok'; sig.push(c.getParents()); } });
    nivel = sig;
  }
  throw new Error('Ese archivo no es de NODO.');
}
function esArchivoNodo_(id) { try { archivoNodo_(id); return false; } catch (e) { if (e === 'ok') return true; return false; } }
const fotosPublicas_ = () => props_().getProperty('FOTOS_PUBLICAS') === 'SI';
function fotosPrivadas() { props_().setProperty('FOTOS_PUBLICAS', 'NO'); SpreadsheetApp.getUi().alert('Listo: las fotos nuevas quedan privadas. En la app se ven igual; los enlaces solo abren con tu cuenta de Google.'); }
function fotosConEnlace() { props_().setProperty('FOTOS_PUBLICAS', 'SI'); SpreadsheetApp.getUi().alert('Las fotos nuevas se podrán abrir con el enlace (como antes de la 0.38).'); }
function privatizarFotosViejas() {        // menú: quita "cualquiera con el enlace" a las fotos ya subidas (por tandas de 5 min)
  const t0 = Date.now(); let n = 0, pend = false;
  const recorre = c => { const fs = c.getFiles(); while (fs.hasNext()) { if (Date.now() - t0 > 300000) { pend = true; return; } const f = fs.next();
      try { if (f.getSharingAccess() !== DriveApp.Access.PRIVATE) { f.setSharing(DriveApp.Access.PRIVATE, DriveApp.Permission.NONE); n++; } } catch (e) {} }
    const ds = c.getFolders(); while (ds.hasNext() && !pend) recorre(ds.next()); };
  CARPETAS_NODO().forEach(nom => { const it = DriveApp.getFoldersByName(nom); while (it.hasNext() && !pend) recorre(it.next()); });
  SpreadsheetApp.getUi().alert(n + ' archivo(s) quedaron privados.' + (pend ? ' Faltan más: vuelve a usar esta opción.' : ' Ya no queda ninguno con enlace público.'));
}
function fotoSegura_(user, id) {            // la app ve las fotos a través del servidor
  if (!id || !esArchivoNodo_(id)) throw new Error('No se encontró la foto.');
  return { ok: true, b64: b64DeArchivo_(id) };
}

/* --- Usuarios: lo que ve el administrador (sin PIN) --- */
function usuariosAdmin_() {
  const p = props_(), disp = leerDisp_();
  return usuarios_().map(u => ({ ...publico_(u), activo: u.activo, tienePin: !!u.pin, pinProtegido: String(u.pin).indexOf('H1$') === 0,
    dosPasos: !!p.getProperty('TOTP_' + u.id), privacidad: p.getProperty('PRIV_' + u.id) === PRIVACIDAD_VERSION,
    dispositivos: disp.filter(r => r[1] === u.id).map(r => ({ id: r[0], estado: r[3], alta: r[4], ultimo: r[5], version: r[6], nombre: r[7] })) }));
}
function reiniciarDosPasos_(admin, id) {
  if (admin.rol !== 'ADMIN') {   // 0.51.6: ing. de red con "Usuarios de despacho" reinicia solo a despacho
    const u = usuarios_().find(x => x.id === id);
    if (!u || u.rol !== 'DESPACHO' || !puede_(admin, 'usrDesp', 1)) throw new Error('Solo el administrador puede hacer esto.');
  }
  props_().deleteProperty('TOTP_' + id); props_().deleteProperty('TOTP_P_' + id); props_().setProperty('SG_' + id, String(generacion_(id) + 1)); bitacora_(admin, 'DOS_PASOS_REINICIO', 'Usuario ' + id, '', ''); return { ok: true }; }

/* 0.51.15: las coberturas ya no vienen en el código: se cargan desde la app (Catálogos > Coberturas) y se guardan en el Drive de cada distrito. */


/* ---------- Jumpeos en OLT (0.40): qué hilo (troncal y posición en DFO) tiene qué F/S/P, y para qué ----------
 * Hoja JUMPEOS (una fila por jumpeo, DATOS con todo) y fotos del medidor en Drive, carpeta "NODO · Jumpeos".
 * Registran el administrador y el ingeniero de red; consulta quien tenga Documentación. */
const ENC_JUMP = ['ID', 'FECHA', 'OLT', 'F/S/P', 'TRONCAL', 'POSICION DFO', 'POTENCIA DBM', 'TRAZO', 'PARA QUE', 'ESTADO', 'REGISTRO', 'FOTO', 'ACTUALIZADO', 'DATOS'];
const CARPETA_JUMP = 'NODO · Jumpeos';
const hojaJump_ = () => hojaCon_('JUMPEOS', ENC_JUMP);
const puedeJump_ = (u, escribir) => puede_(u, 'jump', escribir ? 2 : 1);
function listarJumpeos_(user) {
  if (!puedeJump_(user, false) && !puede_(user, 'sal1n', 1)) throw new Error('Tu usuario no tiene acceso a jumpeos.');   // 0.51.15: Salidas del 1N también los lee
  return { ok: true, jumpeos: leerJson_(hojaJump_(), ENC_JUMP.length - 1) };
}
function guardarJumpeo_(user, j, foto) {
  if (!puedeJump_(user, true)) throw new Error('Tu usuario no registra jumpeos.');
  j.fsp = String(j.fsp || '').replace(/\s+/g, '');
  ['olt', 'para', 'trazo', 'pot', 'estado', 'nota', 'troncal', 'sitio', 'hoja', 'fechaProg'].forEach(k => { j[k] = String(j[k] == null ? '' : j[k]).slice(0, 200); });
  j.olt = oltN_(j.olt); j.sitio = j.sitio.toUpperCase(); j.troncal = j.troncal.toUpperCase().slice(0, 40); j.reserva = !!j.reserva;   // 0.49.3: jumpeo en reserva
  if (j.estado === 'PROGRAMADO' || j.estado === 'QUITADO') {          // 0.48.6: por registrar: basta el "para qué"; lo demás lo completa el ing. de red
    if (!j.para.trim()) throw new Error('Falta para qué es el jumpeo.');
    if (j.fsp && !/^\d{1,2}\/\d{1,2}\/\d{1,3}$/.test(j.fsp)) throw new Error('F/S/P no válido (ej. 0/3/7).');
    if (j.pos && !/^\d{1,3}$/.test(String(j.pos))) throw new Error('La posición en DFO es un número.');
  } else {
    if (!/^\d{1,2}\/\d{1,2}\/\d{1,3}$/.test(j.fsp)) throw new Error('F/S/P no válido (ej. 0/3/7).');
    if (!j.olt) throw new Error('Falta la OLT.');
    if (!j.troncal.trim()) throw new Error('Falta la troncal.');
    if (!/^\d{1,3}$/.test(String(j.pos || ''))) throw new Error('La posición en DFO es un número.');
  }
  const lock = candado_();
  try {
    if (foto && !(j.foto && j.foto.id)) {
      const it = DriveApp.getFoldersByName(CARPETA_JUMP), c = it.hasNext() ? it.next() : DriveApp.createFolder(CARPETA_JUMP);
      j.foto = subirArchivo_(c, foto, 'image/jpeg', 'JUMPEO_' + String(j.olt).replace(/\W+/g, '_') + '_' + j.fsp.replace(/\//g, '-') + '_' + Date.now() + '.jpg');
    }
    if (!j.registroId) { j.registroId = user.id; j.registro = user.nombre; }
    const viejo = leerJson_(hojaJump_(), ENC_JUMP.length - 1).find(x => x.id === j.id) || null;
    if (viejo && String(viejo.actualizado || '') > String(j.actualizado || '')) return { ok: true, foto: viejo.foto || null };
    guardarFilaJson_(hojaJump_(), j, [j.id, String(j.fecha || '').replace('T', ' '), j.olt, j.fsp, j.troncal, j.pos, j.pot, j.trazo, j.para, j.estado || 'ACTIVO', j.registro,
      j.foto ? j.foto.url : '', j.actualizado, JSON.stringify(j)], ENC_JUMP.indexOf('ACTUALIZADO'));
    try { dfoJumpeo_(viejo, j, user); } catch (e) { console.log('dfo jumpeo', e); }      // 0.48.6: el hilo cambia también en el DFO
    return { ok: true, foto: j.foto || null };
  } finally { lock.releaseLock(); }
}

/* ---------- 0.48.6 · DFO, QR y puertos de la OLT ----------
 * DFO: un renglón por hilo (sitio = libro, hoja = troncal, posición), con su F/S/P, estado, trazo, nota y marca (por revisar o dañado).
 * QR: el KMZ de QR por OLT (código, OLT, F/S/P, coordenadas, capacidad, tipo, nombre SP, registro). Se reemplaza completo al cargar uno nuevo.
 * OLT_PUERTOS: puertos marcados "En corte" (a mano). Las tarjetas agregadas a mano van en la propiedad OLT_TARJETAS.
 * Ven quien tenga Jumpeos; editan los de Jumpeos = Editar; cargan libros y KMZ solo el administrador. */
const ENC_DFO = ['ID', 'SITIO', 'HOJA', 'POSICION', 'SECUNDARIA', 'OLT', 'F/S/P', 'ESTADO', 'TRAZO', 'TX', 'MARCA', 'NOTA', 'ACTUALIZADO', 'DATOS'];
const ENC_QR = ['CODIGO QR', 'OLT', 'F/S/P', 'LAT', 'LNG', 'CAPACIDAD', 'TIPO', 'NOMBRE SP', 'REGISTRO'];
const ENC_PTO = ['ID', 'OLT', 'F/S/P', 'EN CORTE', 'NOTA', 'ACTUALIZADO', 'DATOS'];
const hojaDfo_ = () => hojaCon_('DFO', ENC_DFO);
const hojaQr_ = () => hojaCon_('QR', ENC_QR);
const hojaPto_ = () => hojaCon_('OLT_PUERTOS', ENC_PTO);
const oltN_ = v => String(v == null ? '' : v).toUpperCase().trim().replace(/\s+/g, '_').replace(/[\s_\-]+$/, '').replace(/^(.*)_(JAL|NAY)_(\d+)$/, '$1_$3_$2');
const fspOk_ = v => /^\d{1,2}\/\d{1,2}\/\d{1,3}$/.test(String(v || ''));
const idDfo = (sitio, hoja, pos) => 'dfo-' + String(sitio + '-' + hoja).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 44) + '-' + (+pos || 0);
const filaDfo_ = f => [f.id, f.sitio, f.hoja, f.pos, f.sec, f.olt, f.fsp, f.estado, f.trazo, f.tx ? 'SI' : '', f.aviso, f.nota, f.actualizado, JSON.stringify(f)];
function limpiaDfo_(f, ahora) {
  const t = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 80);
  const o = { sitio: t(f.sitio).toUpperCase(), hoja: t(f.hoja, 60), pos: Math.max(0, Math.round(Number(f.pos) || 0)), sec: Math.round(Number(f.sec)) || ((Math.max(1, Math.round(Number(f.pos) || 1)) - 1) % 24) + 1,
    olt: oltN_(f.olt), fsp: String(f.fsp || '').replace(/\s+/g, ''), estado: ['ACTIVO', 'RESERVA'].indexOf(f.estado) >= 0 ? f.estado : 'DISPONIBLE', trazo: t(f.trazo, 30), tx: !!f.tx,
    aviso: ['REVISAR', 'DANADO'].indexOf(f.aviso) >= 0 ? f.aviso : '', motivo: t(f.motivo, 120), nota: t(f.nota, 200), va: t(f.va, 120), cluster: t(f.cluster), cms: t(f.cms, 30), origen: t(f.origen, 80),
    hist: (Array.isArray(f.hist) ? f.hist : []).slice(-30), actualizado: String(f.actualizado || ahora) };
  if (f.np && typeof f.np === 'object' && String(f.np.t || '').trim()) o.np = { t: t(f.np.t, 300), q: t(f.np.q, 60), f: t(f.np.f, 30) };   // 0.52.0: nota de la posición
  if (!o.sitio || !o.hoja || !o.pos) throw new Error('Hilo sin sitio, troncal o posición.');
  if (o.fsp && !fspOk_(o.fsp)) throw new Error('F/S/P no válido en ' + o.hoja + ' pos ' + o.pos + '.');
  if (o.estado === 'RESERVA' && !o.fsp) o.estado = 'DISPONIBLE';      // 0.49.2: la reserva siempre está jumpeada a un puerto
  o.id = idDfo(o.sitio, o.hoja, o.pos);
  return o;
}
function qrVer_() { return props_().getProperty('QR_VER') || ''; }
function leerQr_() {
  const h = hojaQr_(), n = h.getLastRow(); if (n < 2) return [];
  return h.getRange(2, 1, n - 1, ENC_QR.length).getValues().filter(r => r[0]).map(r => [String(r[0]), String(r[1]), String(r[2]), Number(r[3]), Number(r[4]), String(r[5]), String(r[6]), String(r[7]), String(r[8])]);
}
function listarDfo_(user, qrVer) {
  if (!puede_(user, 'jump', 1) && !puede_(user, 'sal1n', 1)) throw new Error('Tu usuario no tiene acceso a jumpeos.');   // 0.51.15: Salidas del 1N también lee el DFO
  let tar = {}, aj = {}; try { tar = JSON.parse(props_().getProperty('OLT_TARJETAS') || '{}'); aj = JSON.parse(props_().getProperty('OLT_AJUSTES') || '{}'); } catch (e) {}
  const v = qrVer_(), out = { ok: true, filas: leerJson_(hojaDfo_(), ENC_DFO.length - 1), puertos: leerJson_(hojaPto_(), ENC_PTO.length - 1), tarjetas: tar, ajustes: aj, qrVer: v };
  if (qrVer !== v) out.qr = leerQr_();
  out.col = leerColonias_();
  return out;
}
function guardarDfo_(user, req) {
  exige_(user, 'jump', 2, 'Tu usuario no edita el DFO.');
  const filas = Array.isArray(req.filas) ? req.filas.slice(0, 300) : [], puertos = Array.isArray(req.puertos) ? req.puertos.slice(0, 300) : [];
  const lock = candado_();
  try {
    const ahora = new Date().toISOString(), out = { ok: true, filas: [], puertos: [], rechazos: [] }, hd = hojaDfo_(), hp = hojaPto_();
    filas.forEach(f => { try { const o = limpiaDfo_(f, ahora); if (o.id !== f.id) throw new Error('ID de hilo no coincide.');
      const np = npDfo_(hd, o.id); if (np) o.np = np; else delete o.np;      // 0.52.0: la nota solo la cambia notaDfo (un teléfono atrasado no la borra)
      if (guardarFilaJson_(hd, o, filaDfo_(o), ENC_DFO.indexOf('ACTUALIZADO'))) out.filas.push(o.id); else out.filas.push(o.id); } catch (e) { out.rechazos.push({ id: f && f.id, error: e.message }); } });
    puertos.forEach(p => { try {
      const o = { id: String(p.id || ''), olt: oltN_(p.olt), fsp: String(p.fsp || '').replace(/\s+/g, ''), corte: !!p.corte, nota: String(p.nota || '').slice(0, 200), n1: [8, 16].includes(Number(p.n1)) ? Number(p.n1) : 0, err: !!p.err, sinQr: !!p.sinQr, hist: (Array.isArray(p.hist) ? p.hist : []).slice(-30), actualizado: String(p.actualizado || ahora) };
      if (!fspOk_(o.fsp) || !o.olt) throw new Error('Puerto no válido.');
      guardarFilaJson_(hp, o, [o.id, o.olt, o.fsp, o.corte ? 'SI' : '', o.nota, o.actualizado, JSON.stringify(o)], ENC_PTO.indexOf('ACTUALIZADO')); out.puertos.push(o.id);
    } catch (e) { out.rechazos.push({ id: p && p.id, error: e.message }); } });
    if (req.tarjetas && typeof req.tarjetas === 'object') {
      const t = {}; Object.keys(req.tarjetas).slice(0, 60).forEach(k => { const l = (Array.isArray(req.tarjetas[k]) ? req.tarjetas[k] : []).map(String).filter(x => /^\d{1,2}\/\d{1,2}$/.test(x)).slice(0, 40); if (l.length) t[oltN_(k)] = l; });
      props_().setProperty('OLT_TARJETAS', JSON.stringify(t)); out.tarjetas = t;
    }
    if (req.ajustes && typeof req.ajustes === 'object' && String(user.rol).toUpperCase() === 'ADMIN') {          // 0.49.0: umbrales de saturación (Catálogos, solo administrador)
      const a = { pct: Math.min(100, Math.max(50, Math.round(Number(req.ajustes.pct) || 85))), n1: Number(req.ajustes.n1) === 16 ? 16 : 8 };
      props_().setProperty('OLT_AJUSTES', JSON.stringify(a)); out.ajustes = a;
    }
    return out;
  } finally { lock.releaseLock(); }
}
function npDfo_(h, id) {                     // nota guardada de un hilo (o null)
  const n = h.getLastRow(); if (n < 2) return null;
  const hit = h.getRange(2, 1, n - 1, 1).createTextFinder(id).matchEntireCell(true).findNext(); if (!hit) return null;
  try { const o = JSON.parse(h.getRange(hit.getRow(), ENC_DFO.length).getValue()); return o && o.np && o.np.t ? o.np : null; } catch (e) { return null; }
}
/* 0.52.0 · Nota de una posición de troncal: la escriben el administrador, el supervisor interno y el ing. de red (con Jumpeos). Guarda quién y cuándo. */
const ROLES_NOTA_DFO = ['ADMIN', 'SUPINT', 'INGRED'];
function notaDfo_(user, req) {
  if (ROLES_NOTA_DFO.indexOf(user.rol) < 0 || !puede_(user, 'jump', 1)) throw new Error('Las notas de las troncales las escriben el administrador, el supervisor interno y el ingeniero de red.');
  const id = String(req.id || ''), txt = String(req.texto || '').replace(/[ \t]+/g, ' ').trim().slice(0, 300);
  if (!/^dfo-[\w-]{3,60}$/.test(id)) throw new Error('Hilo no válido.');
  const lock = candado_();
  try {
    const h = hojaDfo_(), n = h.getLastRow(); if (n < 2) throw new Error('No hay DFO cargado.');
    const hit = h.getRange(2, 1, n - 1, 1).createTextFinder(id).matchEntireCell(true).findNext(); if (!hit) throw new Error('No encontré ese hilo en el DFO.');
    const f = JSON.parse(h.getRange(hit.getRow(), ENC_DFO.length).getValue()), ahora = new Date().toISOString();
    if (txt) f.np = { t: txt, q: String(user.nombre || '').slice(0, 60), f: ahora }; else delete f.np;
    f.hist = (Array.isArray(f.hist) ? f.hist : []).concat([{ f: ahora, q: user.nombre, t: txt ? 'Nota: ' + txt : 'Quitó la nota' }]).slice(-30);
    f.actualizado = ahora;
    h.getRange(hit.getRow(), 1, 1, ENC_DFO.length).setNumberFormat('@').setValues(seguro_([filaDfo_(f).map(x => x === undefined || x === null ? '' : String(x))]));
    return { ok: true, fila: f };
  } finally { lock.releaseLock(); }
}
function escribirDfoTodo_(lista) {            // reescribe la hoja completa (al cargar libros)
  const h = hojaDfo_(), n = h.getLastRow();
  if (n > 1) h.getRange(2, 1, n - 1, ENC_DFO.length).clearContent();
  if (lista.length) h.getRange(2, 1, lista.length, ENC_DFO.length).setNumberFormat('@').setValues(seguro_(lista.map(f => filaDfo_(f).map(x => x === undefined || x === null ? '' : String(x)))));
}
function importarDfo_(user, req) {
  if (user.rol !== 'ADMIN') throw new Error('Solo el administrador carga libros del DFO.');
  const sitio = String(req.sitio || '').trim().toUpperCase(), filas = Array.isArray(req.filas) ? req.filas : [];
  if (!sitio) throw new Error('Falta el sitio.'); if (!filas.length || filas.length > 6000) throw new Error('El libro no trae hilos (o trae demasiados).');
  const lock = candado_();
  try {
    const ahora = new Date().toISOString(), nuevas = [], vistos = {};
    filas.forEach(f => { const o = limpiaDfo_(Object.assign({}, f, { sitio: sitio }), ahora); if (!vistos[o.id]) { vistos[o.id] = 1; nuevas.push(o); } });
    const todas = leerJson_(hojaDfo_(), ENC_DFO.length - 1), npV = {};
    todas.forEach(f => { if (f.sitio === sitio && f.np) npV[f.id] = f.np; });   // 0.52.0: las notas de las posiciones se quedan al volver a cargar el libro
    nuevas.forEach(o => { if (npV[o.id]) o.np = npV[o.id]; });
    const resto = todas.filter(f => f.sitio !== sitio);
    escribirDfoTodo_(resto.concat(nuevas));
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), 'DFO', sitio, user.nombre, 'DFO CARGADO', '', '', nuevas.length + ' hilos']));
    return { ok: true, hilos: nuevas.length };
  } finally { lock.releaseLock(); }
}
function importarQr_(user, req) {
  if (user.rol !== 'ADMIN') throw new Error('Solo el administrador carga el KMZ de QR.');
  const filas = Array.isArray(req.filas) ? req.filas.slice(0, 5000) : [], parte = Number(req.parte) || 0, partes = Number(req.partes) || 1;
  const lock = candado_();
  try {
    const h = hojaQr_();
    if (parte === 0 && h.getLastRow() > 1) h.getRange(2, 1, h.getLastRow() - 1, ENC_QR.length).clearContent();
    const v = filas.map(r => [String(r[0] || '').toUpperCase().slice(0, 30), oltN_(r[1]), fspOk_(r[2]) ? String(r[2]) : '', Number(r[3]) || '', Number(r[4]) || '', String(r[5] || '').slice(0, 10), String(r[6] || '').slice(0, 30), String(r[7] || '').slice(0, 60), String(r[8] || '').slice(0, 20)]).filter(r => r[0]);
    if (v.length) h.getRange(h.getLastRow() + 1, 1, v.length, ENC_QR.length).setNumberFormat('@').setValues(seguro_(v.map(r => r.map(String))));
    const out = { ok: true, guardados: v.length };
    if (parte >= partes - 1) { out.qrVer = new Date().toISOString(); props_().setProperty('QR_VER', out.qrVer);
      hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), 'QR', 'KMZ', user.nombre, 'QR CARGADOS', '', '', (h.getLastRow() - 1) + ' QR'])); }
    return out;
  } finally { lock.releaseLock(); }
}
/* 0.48.7 · Colonias por zona de los QR. Celdas de 0.004° (~440 m): cada celda con QR se consulta una vez a Google Maps
 * y se guarda en la hoja COLONIAS. Un puerto toma las colonias de las celdas de sus QR (la app las ordena por número de QR).
 * La app pide tandas mientras falten; cada tanda para antes de 4 min o si se acaba la cuota diaria. */
const ENC_COL = ['CELDA', 'LAT', 'LNG', 'COLONIA', 'ACTUALIZADO'];
const COL_PASO = 0.004;
const hojaCol_ = () => hojaCon_('COLONIAS', ENC_COL);
const celdaCol_ = (lat, lng) => Math.round(lat / COL_PASO) + ',' + Math.round(lng / COL_PASO);
function leerColonias_() {
  const h = hojaCol_(), n = h.getLastRow(), o = {}; if (n < 2) return o;
  h.getRange(2, 1, n - 1, 4).getValues().forEach(r => { if (r[0]) o[String(r[0])] = String(r[3] || ''); });
  return o;
}
function coloniaDe_(lat, lng) {
  const r = Maps.newGeocoder().setLanguage('es').setRegion('mx').reverseGeocode(lat, lng), res = (r && r.results) || [];
  for (const tipo of ['neighborhood', 'sublocality_level_1', 'sublocality']) {
    for (const x of res) { const c = (x.address_components || []).find(a => (a.types || []).indexOf(tipo) >= 0); if (c) return String(c.long_name || '').slice(0, 80); }
  }
  return '';
}
function colonias_(user) {
  exige_(user, 'jump', 2, 'Tu usuario no edita el DFO.');
  const t0 = Date.now(), hechas = leerColonias_(), faltan = {};
  leerQr_().forEach(q => { if (!isFinite(q[3]) || !isFinite(q[4]) || !q[3]) return; const k = celdaCol_(q[3], q[4]); if (!(k in hechas) && !faltan[k]) faltan[k] = 1; });
  const lista = Object.keys(faltan), nuevas = []; let cuota = false;
  const lock = candado_();
  try {
    for (const k of lista) {
      if (Date.now() - t0 > 240000 || nuevas.length >= 150) break;
      const [a, b] = k.split(',').map(Number), lat = +(a * COL_PASO).toFixed(5), lng = +(b * COL_PASO).toFixed(5);
      let c; try { c = coloniaDe_(lat, lng); } catch (e) { if (/quota|cuota|too many|demasiad/i.test(String(e))) { cuota = true; break; } c = ''; }
      nuevas.push([k, lat, lng, c, new Date().toISOString()]); hechas[k] = c;
    }
    if (nuevas.length) { const h = hojaCol_(); h.getRange(h.getLastRow() + 1, 1, nuevas.length, ENC_COL.length).setNumberFormat('@').setValues(seguro_(nuevas.map(r => r.map(String)))); }
  } finally { lock.releaseLock(); }
  return { ok: true, col: hechas, nuevas: nuevas.length, faltan: lista.length - nuevas.length, cuota: cuota };
}
// Al registrar, mover o liberar un jumpeo, el hilo del DFO cambia igual (mismo criterio que dfoAplicarJumpeo en la app)
function dfoJumpeo_(viejo, j, user) {
  const h = hojaDfo_(), filas = leerJson_(h, ENC_DFO.length - 1), ahora = new Date().toISOString(), hoy = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm");
  const hilo = (x, crear) => { if (!x || !x.sitio || !x.hoja || !x.pos) return null; const id = idDfo(String(x.sitio).toUpperCase(), x.hoja, x.pos); let f = filas.find(y => y.id === id);
    if (!f && crear && filas.some(y => y.sitio === String(x.sitio).toUpperCase())) { f = { id: id, sitio: String(x.sitio).toUpperCase(), hoja: x.hoja, pos: +x.pos, sec: ((+x.pos - 1) % 24) + 1, olt: oltN_(x.olt), fsp: '', estado: 'DISPONIBLE', trazo: '', tx: /\bTX\b/i.test(x.hoja), aviso: '', motivo: '', nota: '', hist: [] }; filas.push(f); }
    return f; };
  const poner = (f, c, t) => { const nom = e => e === 'ACTIVO' ? 'Activo ' : e === 'RESERVA' ? 'Reserva ' : 'Disponible ', de = nom(f.estado) + (f.fsp || ''); Object.assign(f, c); const a = nom(f.estado) + (f.fsp || '');
    f.hist = (f.hist || []).concat([{ f: hoy, q: user.nombre, t: t + (de.trim() !== a.trim() ? ' (' + de.trim() + ' → ' + a.trim() + ')' : '') }]).slice(-30); f.actualizado = ahora;
    guardarFilaJson_(h, f, filaDfo_(f), ENC_DFO.indexOf('ACTUALIZADO')); };
  const a = viejo && viejo.estado === 'ACTIVO' ? hilo(viejo) : null, b = j.estado === 'ACTIVO' ? hilo(j, true) : null;
  if (a && a !== b && a.fsp === viejo.fsp) poner(a, { estado: 'DISPONIBLE', fsp: '' }, j.estado === 'ACTIVO' ? 'El jumpeo se movió a ' + j.hoja + ' pos ' + j.pos : 'Hilo liberado');
  const meta = j.reserva ? 'RESERVA' : 'ACTIVO', para = j.para && j.para !== 'RESERVA' ? j.para : '';     // 0.49.3: el jumpeo puede dejar el hilo en reserva
  if (b && (b.fsp !== j.fsp || b.estado !== meta || b.olt !== oltN_(j.olt))) poner(b, { estado: meta, fsp: j.fsp, olt: oltN_(j.olt), trazo: j.trazo || b.trazo, va: para || b.va || '' }, (j.reserva ? 'Jumpeo en reserva' : 'Jumpeo') + (para ? ' para ' + para : ''));
}
// TENGIGA: migración de puerto hecha. Si el destino ya está ocupado es intercambio (origen → destino y destino → origen).
function aplicarMigracion_(c, user) {      // 0.49.2: el destino puede estar en otra OLT del mismo sitio (oltDest)
  const o = oltN_(c.olt), od = oltN_(c.oltDest || c.olt), a = String(c.fsp), b = String(c.fspDest), ahora = new Date().toISOString(), hoy = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm");
  if (!fspOk_(a) || !fspOk_(b) || !o || !od || (o === od && a === b)) return false;
  const A = o + '|' + a, B = od + '|' + b;
  const hd = hojaDfo_(), filas = leerJson_(hd, ENC_DFO.length - 1), qr = hojaQr_(), nq = qr.getLastRow(), qv = nq > 1 ? qr.getRange(2, 1, nq - 1, 3).getValues() : [];
  const hp = hojaPto_(), pts = leerJson_(hp, ENC_PTO.length - 1);
  const inter = filas.some(f => f.olt === od && f.estado !== 'DISPONIBLE' && f.fsp === b) || qv.some(r => oltN_(r[1]) === od && String(r[2]) === b) || pts.some(p => p.olt === od && p.fsp === b);
  const cambia = k => k === A ? B : (inter && k === B ? A : k), parte = k => k.split('|'), ren = { dfo: [], qr: [] };      // 0.51.2: renglones que cambiaron, para pasarlos a mano al Sheets del DFO
  filas.forEach(f => { const k = f.olt + '|' + f.fsp, n = cambia(k); if (!f.fsp || n === k) return; const [no, nf] = parte(n); ren.dfo.push({ sitio: f.sitio, hoja: f.hoja, pos: f.pos, de: k.replace('|', ' '), a: n.replace('|', ' ') }); f.olt = no; f.fsp = nf; f.actualizado = ahora;
    f.hist = (f.hist || []).concat([{ f: hoy, q: user.nombre, t: 'TENGIGA: ' + (k === A ? 'migración ' : 'intercambio ') + k.replace('|', ' ') + ' → ' + n.replace('|', ' ') }]).slice(-30); guardarFilaJson_(hd, f, filaDfo_(f), ENC_DFO.indexOf('ACTUALIZADO')); });
  let qc = false; qv.forEach(r => { const k = oltN_(r[1]) + '|' + String(r[2]), n = cambia(k); if (n !== k) { const [no, nf] = parte(n); ren.qr.push({ qr: String(r[0]), de: k.replace('|', ' '), a: n.replace('|', ' ') }); r[1] = no; r[2] = nf; qc = true; } });
  if (qc) { qr.getRange(2, 2, qv.length, 2).setNumberFormat('@').setValues(qv.map(r => [String(r[1]), String(r[2])])); props_().setProperty('QR_VER', ahora); }
  pts.forEach(p => { const k = p.olt + '|' + p.fsp, n = cambia(k); if (n !== k) { const [no, nf] = parte(n); p.olt = no; p.fsp = nf; p.actualizado = ahora; guardarFilaJson_(hp, p, [p.id, p.olt, p.fsp, p.corte ? 'SI' : '', p.nota || '', p.actualizado, JSON.stringify(p)], ENC_PTO.indexOf('ACTUALIZADO')); } });
  const docs = leerDocs_(); let dc = 0;
  docs.forEach(d => { if (!d.olt || d.slot === '' || d.puerto === '') return; const k = oltN_(d.olt) + '|' + (d.frame || 0) + '/' + d.slot + '/' + d.puerto, n = cambia(k);
    if (n !== k) { const [no, nf] = parte(n), p = nf.split('/'); if (no !== oltN_(d.olt)) d.olt = no; d.frame = p[0]; d.slot = p[1]; d.puerto = p[2]; d.actualizado = ahora; dc++; } });
  if (dc) escribirDocs_(docs);
  hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), c.id, o, user.nombre, inter ? 'TENGIGA INTERCAMBIO' : 'TENGIGA MIGRACION', 'OLT F/S/P', A.replace('|', ' '), B.replace('|', ' ') + ' · ' + dc + ' cierre(s)']));
  return { intercambio: inter, cierres: dc, renglones: limpiaRenglonesTg_(ren) };
}
// 0.51.2: lo que cambió en el DFO y en los QR (para pasarlo a mano al Sheets del DFO)
function limpiaRenglonesTg_(r) {
  const t = (v, n) => String(v == null ? '' : v).replace(/[\r\n\t]+/g, ' ').trim().slice(0, n || 60);
  r = r && typeof r === 'object' ? r : {};
  return { dfo: (Array.isArray(r.dfo) ? r.dfo : []).slice(0, 150).map(x => ({ sitio: t(x.sitio), hoja: t(x.hoja), pos: Math.max(0, Math.round(Number(x.pos) || 0)), de: t(x.de, 40), a: t(x.a, 40) })),
    qr: (Array.isArray(r.qr) ? r.qr : []).slice(0, 200).map(x => ({ qr: t(x.qr, 40), de: t(x.de, 40), a: t(x.a, 40) })), nota: t(r.nota, 200) };
}
// 0.51.2 TENGIGA → QR: migración solo del cliente. El 2N del QR nuevo queda en el puerto destino (el QR viejo se queda: puede tener más clientes).
function tgAplicarCliente_(user, req) {
  exige_(user, 'tg', 4, 'Solo el administrador aplica la migración al QR.');
  const id = String(req.id || ''), lock = candado_();
  try {
    const hc = hojaTg_(), c = leerJson_(hc, ENC_TG.length - 1).find(x => x.id === id);
    if (!c) throw new Error('No encontré ese cambio.');
    if (c.tipo !== 'MIGRACION' || c.caso !== 'CLIENTE') throw new Error('Esto es para la migración solo del cliente.');
    if (c.estado === 'SOLICITADO') throw new Error('Primero atiende la solicitud.');
    if (c.clienteAplicado) throw new Error('Ya se aplicó el ' + String(c.clienteAplicado).slice(0, 10) + '.');
    const od = oltN_(c.oltDest || c.olt), b = String(c.fspDest || ''), qn = tgTxt_(c.qrNuevo, 40).toUpperCase(), qv = tgTxt_(c.qr, 40).toUpperCase();
    if (!fspOk_(b) || !od) throw new Error('Falta la OLT o el F/S/P destino.');
    if (!qn) throw new Error('Falta el QR nuevo del cliente.');
    const hq = hojaQr_(), nq = hq.getLastRow(), filas = nq > 1 ? hq.getRange(2, 1, nq - 1, ENC_QR.length).getValues() : [], i = filas.findIndex(r => String(r[0]).toUpperCase() === qn), ahora = new Date().toISOString();
    let de = '(no estaba en el KMZ de QR)', fila;
    if (i >= 0) { de = oltN_(filas[i][1]) + ' ' + String(filas[i][2]); hq.getRange(i + 2, 2, 1, 2).setNumberFormat('@').setValues([[od, b]]); fila = filas[i].slice(); fila[1] = od; fila[2] = b; }
    else { fila = [qn, od, b, '', '', '', '', '', 'TENGIGA']; hq.getRange(nq + 1, 1, 1, ENC_QR.length).setNumberFormat('@').setValues(seguro_([fila.map(String)])); }
    props_().setProperty('QR_VER', ahora);
    c.clienteAplicado = ahora; c.renglones = limpiaRenglonesTg_({ dfo: [], qr: [{ qr: qn, de: de, a: od + ' ' + b }], nota: qv ? 'El QR ' + qv + ' pierde una salida: revisa si se quedó sin clientes (QR a dar de baja).' : '' });
    c.historial = (Array.isArray(c.historial) ? c.historial : []).concat([{ f: ahora, q: user.nombre, t: 'Aplicado al QR: ' + qn + ' → ' + od + ' ' + b }]).slice(-30);
    c.actualizado = ahoraDe_(c.actualizado);
    guardarFilaJson_(hc, c, filaTg_(c), ENC_TG.indexOf('ACTUALIZADO'));
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), c.id, od, user.nombre, 'TENGIGA CLIENTE', 'QR', qn, de + ' → ' + od + ' ' + b]));
    return { ok: true, cambio: c, qr: fila };
  } finally { lock.releaseLock(); }
}

/* ---------- 0.48.0 · TENGIGA: cambio de GBIC en OLT por uno clase D ----------
 * TENGIGA (un renglón por cambio), TENGIGA_GBIC (stock por número de serie, con su reserva) y TENGIGA_SITIOS (sitio, CMS y sus OLTs).
 * Estados del cambio: SOLICITADO → COLOCADO → PORTAL (uso registrado en el portal) → REGRESADO (el GBIC retirado volvió al almacén principal).
 * Permiso tg: 1 ver · 2 corrige OT y OS · 3 stock, llegadas, entregas y portal/regresado · 4 todo (solicitudes, cambios, sitios e historial).
 */
const ENC_TG = ['ID', 'ESTADO', 'RFC', 'SITIO', 'CMS', 'OLT', 'F/S/P', 'OT', 'OS', 'SERIE', 'FECHA SOLICITUD', 'FECHA CAMBIO', 'PORTAL', 'REGRESADO', 'REGISTRO', 'ACTUALIZADO', 'DATOS'];
const ENC_TGG = ['ID', 'SERIE', 'RESERVA', 'LLEGADA', 'ENTREGADO A', 'NOTA', 'ACTUALIZADO', 'DATOS'];
const ENC_TGS = ['ID', 'SITIO', 'CMS', 'OLTS', 'ACTUALIZADO', 'DATOS'];
const ESTADOS_TG = ['SOLICITADO', 'COLOCADO', 'PORTAL', 'REGRESADO'];
const hojaTg_ = () => hojaCon_('TENGIGA', ENC_TG), hojaTgg_ = () => hojaCon_('TENGIGA_GBIC', ENC_TGG), hojaTgs_ = () => hojaCon_('TENGIGA_SITIOS', ENC_TGS);
const tgSerie_ = v => String(v || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const tgTxt_ = (v, n) => String(v == null ? '' : v).trim().slice(0, n || 80);
function listarTengiga_(user, desde) {
  exige_(user, 'tg', 1, 'Tu usuario no tiene acceso a TENGIGA.');
  const t = new Date().toISOString(), c = leerJson_(hojaTg_(), ENC_TG.length - 1), g = leerJson_(hojaTgg_(), ENC_TGG.length - 1), s = leerJson_(hojaTgs_(), ENC_TGS.length - 1);
  // 0.49.3: con "desde" solo manda lo que cambió (y los ID de todo, para saber qué se borró)
  if (desde && /^\d{4}-\d\d-\d\dT/.test(String(desde))) {
    const nuevo = l => l.filter(x => String(x.actualizado || '') > String(desde)), ids = l => l.map(x => x.id);
    return { ok: true, parcial: true, t: t, cambios: nuevo(c), gbics: nuevo(g), sitios: nuevo(s), ids: { cambios: ids(c), gbics: ids(g), sitios: ids(s) }, ajustes: tgAjustes_() };
  }
  return { ok: true, t: t, cambios: c, gbics: g, sitios: s, ajustes: tgAjustes_() };
}
// 0.48.1: ing. ejecutor del script (siempre el mismo); vive en las propiedades del script, no en el código
function tgAjustes_() { try { return JSON.parse(props_().getProperty('TG_AJUSTES') || '{}'); } catch (e) { return {}; } }
function tgHist_(viejo, nuevo, user, ahora) {          // lo que cambió, para el historial del registro
  const campos = ['estado', 'rfc', 'sitio', 'cms', 'olt', 'fsp', 'tipo', 'oltDest', 'fspDest', 'ot', 'os', 'serie'], dif = campos.filter(k => String((viejo || {})[k] || '') !== String(nuevo[k] || ''));
  const h = Array.isArray((viejo || {}).historial) ? viejo.historial.slice(-29) : [];
  if (!viejo) h.push({ f: ahora, q: user.nombre, t: 'Alta (' + (nuevo.estado || '') + ')' });
  else if (dif.length) h.push({ f: ahora, q: user.nombre, t: dif.map(k => k.toUpperCase() + ': ' + (viejo[k] || '—') + ' → ' + (nuevo[k] || '—')).join(' · ') });
  return h;
}
function guardarTengiga_(user, req) {
  exige_(user, 'tg', 2, 'Tu usuario no modifica TENGIGA.');
  const nv = nivel_(user, 'tg'), cambios = Array.isArray(req.cambios) ? req.cambios.slice(0, 400) : [], gbics = Array.isArray(req.gbics) ? req.gbics.slice(0, 400) : [],
        sitios = Array.isArray(req.sitios) ? req.sitios.slice(0, 200) : [];
  if (gbics.length && nv < 3) throw new Error('Tu usuario no mueve el stock de GBIC.');
  if (sitios.length && nv < 4) throw new Error('Solo el administrador edita los sitios.');
  const quitar = Array.isArray(req.quitarSitios) ? req.quitarSitios.map(String).slice(0, 50) : [];
  if (quitar.length && nv < 4) throw new Error('Solo el administrador quita sitios.');
  if (req.ajustes) {
    if (nv < 4) throw new Error('Solo el administrador cambia el ing. ejecutor.');
    props_().setProperty('TG_AJUSTES', JSON.stringify({ ingNombre: tgTxt_(req.ajustes.ingNombre).toUpperCase(), ingTel: String(req.ajustes.ingTel || '').replace(/\D/g, '').slice(-10) }));
  }
  const lock = candado_();
  try {
    const ahora = new Date().toISOString(), out = { ok: true, cambios: [], gbics: [], sitios: [], quitados: [], rechazos: [] };
    if (quitar.length) {          // 0.48.2: quitar sitios (de abajo hacia arriba para no mover los renglones)
      const hq = hojaTgs_(), nq = hq.getLastRow(), ids = nq < 2 ? [] : hq.getRange(2, 1, nq - 1, 2).getValues();
      for (let i = ids.length - 1; i >= 0; i--) if (quitar.indexOf(String(ids[i][0])) >= 0) {
        hq.deleteRow(i + 2); out.quitados.push(String(ids[i][0]));
        hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), String(ids[i][0]), 'TENGIGA', user.nombre, 'SITIO QUITADO', '', '', String(ids[i][1])]));
      }
    }
    const hc = hojaTg_(), actuales = leerJson_(hc, ENC_TG.length - 1), porId = {};
    actuales.forEach(c => { porId[c.id] = c; });
    cambios.forEach(c => {
      try {
        const viejo = porId[String(c.id || '')] || null; let n;
        if (nv >= 4) {
          n = Object.assign({}, viejo || {}, c);
          if (!viejo) { n.registro = user.nombre; n.registroId = user.id; }
        } else if ((!viejo || viejo.estado === 'SOLICITADO') && String(c.estado || 'SOLICITADO') === 'SOLICITADO') {   // 0.48.1: 2 y 3 crean y corrigen solicitudes
          n = Object.assign({}, viejo || {}, { id: c.id, actualizado: c.actualizado, estado: 'SOLICITADO', serie: '', fecha: '' });
          ['rfc', 'sitio', 'cms', 'olt', 'fsp', 'ot', 'os', 'nota', 'fechaSol', 'tipo', 'fspDest', 'oltDest', 'intercambio', 'caso', 'rfcFecha', 'qrNuevo'].forEach(k => { if (c[k] !== undefined) n[k] = c[k]; });
          if (!viejo) { n.registro = user.nombre; n.registroId = user.id; n.incompleto = false; }
          if (!tgTxt_(n.rfc)) throw new Error('Falta el RFC.');
        } else {                                       // 2 y 3: ya hecho el cambio, solo OT y OS (y 3 portal/regresado)
          if (!viejo) throw new Error('Solo el administrador registra cambios hechos.');
          n = Object.assign({}, viejo, { actualizado: c.actualizado }); ['ot', 'os'].forEach(k => { if (c[k] !== undefined) n[k] = c[k]; });
          if (nv >= 3 && ESTADOS_TG.indexOf(String(c.estado)) >= 1 && viejo.estado !== 'SOLICITADO')
            ['estado', 'portalPor', 'portalFecha', 'regresadoPor', 'regresadoFecha'].forEach(k => { n[k] = c[k]; });
        }
        n.estado = ESTADOS_TG.indexOf(String(n.estado)) >= 0 ? String(n.estado) : 'SOLICITADO';
        n.fsp = String(n.fsp || '').replace(/\s+/g, '');
        if (!/^\d{1,2}\/\d{1,2}\/\d{1,3}$/.test(n.fsp) && !n.incompleto) throw new Error('F/S/P no válido (ej. 0/11/6).');
        if (!tgTxt_(n.olt) && !n.incompleto) throw new Error('Falta la OLT.');
        ['rfc', 'sitio', 'cms', 'olt', 'ot', 'os', 'nota'].forEach(k => { n[k] = tgTxt_(n[k], k === 'nota' ? 300 : 80).toUpperCase(); });
        n.olt = n.olt.replace(/[\s_\-]+$/, '');        // 0.48.2: sin "_" ni guiones sobrantes al final
        n.serie = tgSerie_(n.serie);
        if (n.detId) {             // 0.50.1: solicitud que viene de una detención; el ing. de red elige el caso al atenderla
          n.caso = ['GBIC', 'PUERTO', 'CLIENTE'].indexOf(String(n.caso)) >= 0 ? String(n.caso) : (n.tipo === 'MIGRACION' ? 'PUERTO' : 'GBIC');
          n.tipo = n.caso === 'GBIC' ? 'GBIC' : 'MIGRACION'; n.rfcFecha = String(n.rfcFecha || '').slice(0, 10); n.qrNuevo = tgTxt_(n.qrNuevo, 40).toUpperCase();
          n.incompleto = !(fspOk_(String(n.fsp || '').replace(/\s+/g, '')) && tgTxt_(n.olt)); n.faltaRfc = !tgTxt_(n.rfc);
          if (n.caso === 'CLIENTE' && n.estado !== 'SOLICITADO' && !n.qrNuevo) throw new Error('Falta el QR nuevo del cliente.');
        }
        n.tipo = n.tipo === 'MIGRACION' ? 'MIGRACION' : 'GBIC'; n.fspDest = n.tipo === 'MIGRACION' ? String(n.fspDest || '').replace(/\s+/g, '') : '';      // 0.48.6
        n.oltDest = n.tipo === 'MIGRACION' ? tgTxt_(n.oltDest || n.olt).toUpperCase().replace(/[\s_\-]+$/, '') : '';      // 0.49.2: migración entre OLT del sitio
        if (n.tipo === 'MIGRACION' && !n.incompleto && (!fspOk_(n.fspDest) || (n.fspDest === n.fsp && oltN_(n.oltDest) === oltN_(n.olt)))) throw new Error('F/S/P destino no válido.');
        if (n.estado !== 'SOLICITADO' && !n.serie) throw new Error('Falta el número de serie del GBIC.');
        if (n.serie) { const otro = actuales.find(x => x.id !== n.id && tgSerie_(x.serie) === n.serie); if (otro) throw new Error('El GBIC ' + n.serie + ' ya está en otro cambio (' + (otro.olt || '') + ' ' + (otro.fsp || '') + ').'); }
        n.historial = tgHist_(viejo, n, user, ahora);
        if (n.tipo === 'MIGRACION' && n.caso !== 'CLIENTE' && n.estado !== 'SOLICITADO' && !(viejo && viejo.migrado)) {   // 0.50.1: "solo del cliente" no mueve el puerto completo      // 0.48.6: el DFO, los QR, los puertos y los cierres pasan al destino
          const m = aplicarMigracion_(n, user); if (m) { n.migrado = ahora; n.intercambio = m.intercambio; n.renglones = m.renglones; }
        } else if (viejo && viejo.migrado) n.migrado = viejo.migrado;
        if (viejo && viejo.clienteAplicado) { n.clienteAplicado = viejo.clienteAplicado; n.renglones = viejo.renglones; }      // 0.51.2: lo aplica solo tgAplicarCliente
        else if (!viejo || !viejo.migrado) { delete n.clienteAplicado; if (!n.migrado) delete n.renglones; }
        if (n.renglones) n.renglones = limpiaRenglonesTg_(n.renglones);
        if (!guardarFilaJson_(hc, n, [n.id, n.estado, n.rfc, n.sitio, n.cms, n.olt, n.fsp, n.ot, n.os, n.serie, String(n.fechaSol || '').replace('T', ' '), String(n.fecha || '').replace('T', ' '),
          String(n.portalFecha || '').slice(0, 10), String(n.regresadoFecha || '').slice(0, 10), n.registro || '', n.actualizado, JSON.stringify(n)], ENC_TG.indexOf('ACTUALIZADO'))) throw new Error('En el Sheets hay una versión más nueva.');
        if (viejo) Object.assign(viejo, n); else { actuales.push(n); porId[n.id] = n; }
        if (n.detId) { try { const rid = n.rfcId; tgADet_(n, user); if (n.rfcId !== rid) guardarFilaJson_(hc, n, filaTg_(n), ENC_TG.indexOf('ACTUALIZADO')); } catch (eD) { console.log('tg→det', eD); } }   // 0.50.1
        out.cambios.push(n.id);
      } catch (e) { out.rechazos.push({ id: c && c.id, tipo: 'cambio', error: e.message }); }
    });
    const hg = hojaTgg_();
    gbics.forEach(g => {
      try {
        g.serie = tgSerie_(g.serie); if (g.serie.length < 6 || g.serie.length > 40) throw new Error('Número de serie no válido.');
        g.id = 'g-' + g.serie; ['reserva', 'entregadoA', 'nota'].forEach(k => { g[k] = tgTxt_(g[k], k === 'nota' ? 300 : 80).toUpperCase(); });
        g.tablilla = tgTxt_(g.tablilla, 40).toUpperCase().replace(/[^A-Z0-9-]/g, ''); g.qty = Math.max(0, Math.min(200, Math.floor(Number(g.qty) || 0))) || '';   // 0.53.0: tablilla (Carton ID) y cuántos trae
        g.llegada = String(g.llegada || '').slice(0, 10);
        if (!guardarFilaJson_(hg, g, [g.id, g.serie, g.reserva, g.llegada, g.entregadoA, g.nota, g.actualizado, JSON.stringify(g)], ENC_TGG.indexOf('ACTUALIZADO'))) throw new Error('En el Sheets hay una versión más nueva.');
        out.gbics.push(g.id);
      } catch (e) { out.rechazos.push({ id: g && g.id, tipo: 'gbic', error: e.message }); }
    });
    // 0.53.0: quitar GBIC del stock (serie mal capturada o que no llegó); solo si no se ha usado en un cambio
    const quitarG = Array.isArray(req.quitarGbics) ? req.quitarGbics.map(String).slice(0, 200) : [];
    if (quitarG.length) {
      if (nv < 3) throw new Error('Tu usuario no mueve el stock de GBIC.');
      const usadas = {}; leerJson_(hojaTg_(), ENC_TG.length - 1).forEach(c => { if (c.serie && c.estado !== 'SOLICITADO') usadas[String(c.serie)] = 1; });
      out.quitadosG = [];
      const ng = hg.getLastRow(), ids = ng < 2 ? [] : hg.getRange(2, 1, ng - 1, 2).getValues();
      for (let i = ids.length - 1; i >= 0; i--) if (quitarG.indexOf(String(ids[i][0])) >= 0) {
        if (usadas[String(ids[i][1])]) { out.rechazos.push({ id: String(ids[i][0]), tipo: 'gbic', error: 'El GBIC ' + ids[i][1] + ' ya se usó en un cambio: no se quita.' }); continue; }
        hg.deleteRow(i + 2); out.quitadosG.push(String(ids[i][0]));
        hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), String(ids[i][0]), 'TENGIGA', user.nombre, 'GBIC QUITADO DEL STOCK', '', '', String(ids[i][1])]));
      }
    }
    const hs = hojaTgs_();
    sitios.forEach(x => {
      try {
        x.sitio = tgTxt_(x.sitio).toUpperCase(); x.cms = tgTxt_(x.cms).toUpperCase(); if (!x.sitio) throw new Error('Falta el nombre del sitio.');
        x.olts = (Array.isArray(x.olts) ? x.olts : []).map(o => tgTxt_(o).toUpperCase().replace(/[\s_\-]+$/, '')).filter(Boolean).slice(0, 6);
        if (!guardarFilaJson_(hs, x, [x.id, x.sitio, x.cms, x.olts.join(', '), x.actualizado, JSON.stringify(x)], ENC_TGS.indexOf('ACTUALIZADO'))) throw new Error('En el Sheets hay una versión más nueva.');
        out.sitios.push(x.id);
      } catch (e) { out.rechazos.push({ id: x && x.id, tipo: 'sitio', error: e.message }); }
    });
    return out;
  } finally { lock.releaseLock(); }
}

/* ---------- Meta de masivas (0.42): todas las masivas del año, ligeras, para el panel; e importación del MDR ---------- */
const CAMPOS_MDR = ['id', 'folio', 'ot', 'folios', 'olt', 'puerto', 'cluster', 'clusterExacto', 'clientesTP', 'clientesEnlace', 'clientesTFE', 'asignacion', 'llegada', 'horaFinal', 'pausas', 'pausaIni', 'pausaFin',
  'condonada', 'condClientes', 'condRev', 'condPend', 'condEst', 'condReal', 'causa', 'coordDanio', 'coordPunto', 'tecnicos', 'estado', 'origen', 'descripcion', 'actualizado'];
// 0.51.13: a fin de mes se captura lo real de una masiva que quedó "Pendiente (fin de mes)". Solo cambia los campos de condonados
// (el resto de la masiva queda como está en el Sheets) y anota en LOG_CAMBIOS el estimado contra lo real.
function condonacionReal_(req, user) {
  const id = String(req.id || ''); if (!/^[\w-]{6,60}$/.test(id)) throw new Error('Masiva inválida.');
  const lock = candado_();
  try {
    const h = hojaMasivas_(), n = h.getLastRow(); let fila = -1;
    if (n > 1) { const hit = h.getRange(2, 1, n - 1, 1).createTextFinder(id).matchEntireCell(true).findNext(); if (hit) fila = hit.getRow(); }
    if (fila < 0) throw new Error('Esa masiva aún no está en el Sheets.');
    let m; try { m = JSON.parse(String(h.getRange(fila, 9).getValue() || '{}')); } catch (e) { throw new Error('No se pudo leer la masiva.'); }
    const si = req.condonada === true, cli = si ? String(req.condClientes == null ? '' : req.condClientes).replace(/\D/g, '').slice(0, 7) : '';
    const est = m.condEst == null || m.condEst === '' ? '' : String(m.condEst);
    const f = Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm");
    Object.assign(m, { condonada: si, condClientes: cli, condRev: true, condPend: false, condEst: null, condReal: { q: user.nombre || '', f: f, est: est }, actualizado: new Date().toISOString() });
    h.getRange(fila, 8, 1, 2).setValues(seguro_([[m.actualizado, JSON.stringify(m)]]));
    try { hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), m.id, String(m.folio || ''), user.nombre || '', 'MASIVA CONDONACION REAL', 'Estimado → real',
      est || 'sin estimado', si ? 'Condonada: ' + (cli || 'todos') + ' clientes' : 'No condonada'])); } catch (e) {}
    return { ok: true, masiva: masivaPara_(user, m) };
  } finally { lock.releaseLock(); }
}
// 0.51.14 · Posibles condonadas: NODO propone por causa; aquí se marca "posible" (queda pendiente para capturar lo real a fin de mes) o "descartar"
function condMarcar_(req, user) {
  const id = String(req.id || ''); if (!/^[\w-]{6,60}$/.test(id)) throw new Error('Masiva inválida.');
  const que = String(req.que || ''); if (['POSIBLE', 'DESCARTAR', 'QUITAR'].indexOf(que) < 0) throw new Error('Opción inválida.');
  const lock = candado_();
  try {
    const h = hojaMasivas_(), n = h.getLastRow(); let fila = -1;
    if (n > 1) { const hit = h.getRange(2, 1, n - 1, 1).createTextFinder(id).matchEntireCell(true).findNext(); if (hit) fila = hit.getRow(); }
    if (fila < 0) throw new Error('Esa masiva aún no está en el Sheets.');
    let m; try { m = JSON.parse(String(h.getRange(fila, 9).getValue() || '{}')); } catch (e) { throw new Error('No se pudo leer la masiva.'); }
    if (m.condonada) throw new Error('Esa masiva ya está condonada.');
    const est = req.condEst == null || req.condEst === '' ? null : Math.max(0, Math.round(Number(req.condEst)) || 0);
    if (que === 'POSIBLE') Object.assign(m, { condonada: false, condClientes: '', condRev: false, condPend: true, condEst: est });
    else if (que === 'DESCARTAR') Object.assign(m, { condonada: false, condClientes: '', condRev: true, condPend: false, condEst: null });
    else Object.assign(m, { condonada: false, condClientes: '', condRev: false, condPend: false, condEst: null });
    m.actualizado = new Date().toISOString();
    h.getRange(fila, 8, 1, 2).setValues(seguro_([[m.actualizado, JSON.stringify(m)]]));
    try { hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), m.id, String(m.folio || ''), user.nombre || '', 'MASIVA POSIBLE CONDONADA',
      String(m.causa || ''), '', que === 'POSIBLE' ? 'Posible (fin de mes)' + (est != null ? ', estimado ' + est : '') : que === 'DESCARTAR' ? 'Descartada' : 'Sin decidir'])); } catch (e) {}
    return { ok: true, masiva: masivaPara_(user, m) };
  } finally { lock.releaseLock(); }
}
function mdr_(anio, user) {
  const h = hojaMasivas_(), n = h.getLastRow(); if (n < 2) return { ok: true, masivas: [] };
  const out = [];
  // 0.50.0: el año sale de la asignación del JSON (columna DATOS); la columna ASIGNACION a veces es fecha de Sheets y no texto
  const anioDe = (r, m) => { const a = String((m && m.asignacion) || ''); if (/^\d{4}/.test(a)) return a.slice(0, 4);
    return r[3] instanceof Date ? String(r[3].getFullYear()) : String(r[3]).slice(0, 4); };
  h.getRange(2, 1, n - 1, 9).getValues().forEach(r => { if (!r[0]) return;
    try { const m = JSON.parse(r[8]), o = {}; if (anio && anioDe(r, m) !== String(anio)) return; CAMPOS_MDR.forEach(k => { if (m[k] !== undefined && m[k] !== '') o[k] = m[k]; }); out.push(masivaPara_(user, o)); } catch (e) {} });
  return { ok: true, masivas: out };
}
function importarMasivas_(lista) {
  if (!Array.isArray(lista) || lista.length > 400) throw new Error('Importación inválida.');
  const h = hojaMasivas_(), n = h.getLastRow(), ya = new Set(n > 1 ? h.getRange(2, 1, n - 1, 1).getValues().map(r => String(r[0])) : []);
  let nuevas = 0;
  lista.forEach(m => { if (!m || ya.has(String(m.id))) return; guardarMasiva_(m, null, { importar: true }); ya.add(String(m.id)); nuevas++; });
  return { ok: true, nuevas: nuevas };
}


/* ---------- 0.45: imágenes de la app y preferencias por usuario ---------- */
/* El logotipo de la empresa vive en esta carpeta de Drive, NO en el repositorio público (los fondos, ya sin logos, van dentro de la app).
 * Nombre que se busca: logo.* (png, jpg o webp; hasta 1.5 MB). */
const CARPETA_MARCA = 'NODO · Imágenes de la app', MARCA_MAX = 1.5 * 1024 * 1024, MARCA_NOMBRES = { logo: 'logo' };
function carpetaMarca() {
  const it = DriveApp.getFoldersByName(CARPETA_MARCA), c = it.hasNext() ? it.next() : DriveApp.createFolder(CARPETA_MARCA);
  SpreadsheetApp.getUi().alert('Sube aquí el logo (llámalo logo; png, jpg o webp, máximo 1.5 MB). La app lo toma sola al abrirse:\n\n' + c.getUrl());
}
function archivosMarca_() {
  const it = DriveApp.getFoldersByName(CARPETA_MARCA); if (!it.hasNext()) return {};
  const out = {}, fs = it.next().getFiles();
  while (fs.hasNext()) {
    const f = fs.next(), n = String(f.getName()).toLowerCase(), base = n.replace(/\.(png|jpe?g|webp)$/, '');
    if (base === n || f.isTrashed() || f.getSize() > MARCA_MAX) continue;
    Object.keys(MARCA_NOMBRES).forEach(k => { if (base === MARCA_NOMBRES[k] && (!out[k] || f.getLastUpdated() > out[k].getLastUpdated())) out[k] = f; });
  }
  return out;
}
function marca_(v) {
  const cache = CacheService.getScriptCache(); let ver = cache.get('MARCA_VER'), fs = null;
  if (!ver) { fs = archivosMarca_(); ver = Object.keys(fs).sort().map(k => k + fs[k].getId() + fs[k].getLastUpdated().getTime()).join('|') || 'vacio'; cache.put('MARCA_VER', ver, 600); }
  if (v && v === ver) return { ok: true, version: ver, igual: true };
  fs = fs || archivosMarca_(); const imgs = {};
  Object.keys(fs).forEach(k => { const b = fs[k].getBlob(); imgs[k] = { tipo: b.getContentType(), b64: Utilities.base64Encode(b.getBytes()) }; });
  return { ok: true, version: ver, imgs: imgs };
}
const PANELES_OK = ['nums', 'masivas', 'stock', 'folios', 'grafica', 'accesos', 'mdr', 'mapa', 'prev', 'tg'];
function leerPrefs_(user) { try { return JSON.parse(props_().getProperty('PREF_' + user.id) || '{}'); } catch (e) { return {}; } }
function guardarPrefs_(user, p) {
  p = p || {}; const lista = a => (Array.isArray(a) ? a : []).map(String).filter((k, i, x) => PANELES_OK.indexOf(k) >= 0 && x.indexOf(k) === i);
  const limpio = { orden: lista(p.orden), ocultos: lista(p.ocultos) };
  Object.keys(p).forEach(k => { if (/^(orden|ocultos)\.[A-Z]{2,12}(\.P)?$/.test(k)) limpio[k] = lista(p[k]); });   // 0.48.0: orden por rol simulado (presentación y "ver como")
  const tam = o => { const t = {}; if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (PANELES_OK.indexOf(k) >= 0 && /^[2346]a?$/.test(String(o[k]))) t[k] = String(o[k]); }); return t; };
  Object.keys(p).forEach(k => { if (/^tam(\.[A-Z]{2,12}(\.P)?)?$/.test(k)) limpio[k] = tam(p[k]); });   // 0.48.4: tamaño de los paneles
  if (['mes', 'mesp', '90'].indexOf(String(p.mapaR)) >= 0) limpio.mapaR = String(p.mapaR);      // 0.48.4: periodo del mapa de calor
  if (p.grafica === 'dia' || p.grafica === 'cua') limpio.grafica = p.grafica;
  if (Array.isArray(p.nav) && p.nav.length === 3) { const nv = p.nav.map(String).filter((k, i, x) => /^(#[a-z0-9]{2,14}|mapa)$/.test(k) && x.indexOf(k) === i); if (nv.length === 3) limpio.nav = nv; }   // 0.49.3: botones de abajo
  if (/^[0-5]$/.test(String(p.mdrV))) limpio.mdrV = Number(p.mdrV);                      // panel MDR: vista, rango y medida
  if (['30', '90', '365'].indexOf(String(p.mdrR)) >= 0) limpio.mdrR = String(p.mdrR);
  if (['n', 'cli', 'hrs'].indexOf(String(p.mdrM)) >= 0) limpio.mdrM = String(p.mdrM);
  if (p.menu && typeof p.menu === 'object') {      // 0.51.9: menú lateral propio (orden de bloques y secciones, y las ocultas)
    const rutas = a => (Array.isArray(a) ? a : []).map(String).filter((k, i, x) => /^(#[a-z0-9]{2,14}|mapa)$/.test(k) && x.indexOf(k) === i).slice(0, 40);
    const bloques = ['Operación', 'Red', 'Trabajos', 'Almacén', 'Reportes', 'Administración'];
    limpio.menu = { b: (Array.isArray(p.menu.b) ? p.menu.b : []).map(String).filter((k, i, x) => bloques.indexOf(k) >= 0 && x.indexOf(k) === i), i: rutas(p.menu.i), oc: rutas(p.menu.oc) };
    const n = {}; if (p.menu.n && typeof p.menu.n === 'object') bloques.forEach(k => { const v = String(p.menu.n[k] || '').replace(/[<>"]/g, '').replace(/\s+/g, ' ').trim().slice(0, 24); if (v && v !== k) n[k] = v; });   // 0.51.11: nombres propios de los bloques
    if (Object.keys(n).length) limpio.menu.n = n;
  }
  props_().setProperty('PREF_' + user.id, JSON.stringify(limpio));
  return { ok: true, prefs: limpio };
}

/* ---------- 0.50.0 · Despacho: detenciones, RFC y salidas del 1N ----------
 * DETENCIONES: OS que Planta Interna no resolvió y pasa a Planta Externa. NO se guardan datos personales del cliente
 * (ni nombre ni teléfono ni liga de WhatsApp): solo que se le avisó, a qué hora y quién. La asignación y el material viven en el otro sistema.
 * RFC: ventanas de mantenimiento (cambio de segmento, trayectoria, saneo…): registro y calendario.
 * SALIDAS_1N: validación salida por salida de un 1N (renglón por documento 1N); lo validado manda sobre el cálculo por QR 90 días.
 */
// Hora para un cambio que hace el servidor: nunca antes que la versión guardada (si el reloj del teléfono iba adelantado, el cambio no se perdería)
const ahoraDe_ = v => { const a = new Date(), b = new Date(String(v || '')); return (isNaN(b.getTime()) || a > b ? a : new Date(b.getTime() + 1)).toISOString(); };
const ENC_DET = ['ID', 'OS', 'OT', 'TIPO', 'ESTADO', 'CLUSTER', 'CAYO', 'AVISO', 'ASIGNO', 'TERMINO', 'ACTUALIZADO', 'DATOS'];
const ESTADOS_DET = ['PENDIENTE', 'AVISADA', 'ASIGNADA', 'PAUSADA', 'TERMINADA', 'REGRESADA'];   // 0.51.10: Pausada
// 0.50.1: + cuadrilla asignada, trabajo planeado, OS padre, dónde se trabajó, cómo se avisó, falta OT/coordenadas/RFC, solicitud TENGIGA y folio por atender
const CAMPOS_DET = ['id', 'os', 'ot', 'tipo', 'tg', 'cluster', 'coords', 'tipoTrabajo', 'comentarios', 'olt', 'fsp', 'rfc', 'cuenta', 'qr', 'cayo', 'avisado', 'avisoPor',
  'asignado', 'estado', 'motivo', 'trabajo', 'puertosNuevos', 'termino', 'folio', 'actualizado', 'registro', 'origen', 'tipificacion', 'actQrs', 'notas', 'regreso',
  'cuadrilla', 'asignoPor', 'avisoMedio', 'planeado', 'padre', 'coordsTrabajo', 'faltaRfc', 'qr2n', 'correccion', 'estadoPrevio', 'tecnico', 'tecnicoId',   // 0.51.12: técnico asignado
  'n1', 'n2Red', 'brazo', 'n1M', 'coordsAlta'];   // 0.51.16: 1N ligado (de la red del distrito) y el domicilio de alta si el folio lo ajustó
const DET_AUMENTO_ = ['BYPASS', 'SUSTITUCIÓN', 'COLOCAR 2N', 'COLOCAR 1N Y 2N', 'DESAGREGACIÓN', 'AB INSUFICIENTE', 'MIGRACIÓN DE PUERTO', 'CAMBIO DE GBIC', 'CAMBIO DE TARJETA Y GBIC'];
const DET_CORRECCION_ = ['NO ILUMINADO', 'ATENUACIÓN', 'PUERTOS DAÑADOS', 'BUSCAR PUERTO'];
const hojaDet_ = () => hojaCon_('DETENCIONES', ENC_DET);
const detOs_ = v => { const d = String(v || '').replace(/\D/g, ''); return d ? 'OS-' + d : ''; };
const detTxt_ = (v, n) => String(v == null ? '' : v).replace(/[\r\n]+/g, ' ').trim().slice(0, n || 120);
const detAbierta_ = d => d.estado !== 'TERMINADA' && d.estado !== 'REGRESADA';
// Tipo de trabajo: sale solo de lo que se hizo. Si hay de los dos, cuenta como aumento (la corrección queda anotada). TENGIGA = aumento.
function tipoTrabajo_(lista, tg) {
  const l = (lista || []).map(x => String(x).toUpperCase()), au = l.some(x => DET_AUMENTO_.indexOf(x) >= 0) || (tg && l.length), co = l.filter(x => DET_CORRECCION_.indexOf(x) >= 0);
  return { tipo: au ? 'AUMENTO DE CAPACIDAD EN LA RED' : co.length ? 'CORRECCIÓN EN LA RED' : '', correccion: au && co.length ? co.join(', ') : '' };
}
function limpiaDet_(d) {           // solo los campos permitidos: el nombre y el teléfono del titular nunca entran aquí en claro
  const o = {};
  CAMPOS_DET.forEach(k => { if (d[k] !== undefined && d[k] !== null) o[k] = d[k]; });
  ['ot', 'tipo', 'cluster', 'coords', 'tipoTrabajo', 'olt', 'fsp', 'rfc', 'cuenta', 'qr', 'cayo', 'avisado', 'avisoPor', 'asignado', 'motivo', 'termino', 'folio', 'registro', 'origen', 'regreso',
    'cuadrilla', 'asignoPor', 'avisoMedio', 'padre', 'coordsTrabajo', 'qr2n', 'correccion', 'estadoPrevio', 'tecnico', 'tecnicoId', 'n1', 'n2Red', 'brazo', 'coordsAlta']
    .forEach(k => { if (o[k] !== undefined) o[k] = detTxt_(o[k], 80); });
  ['n1', 'n2Red', 'brazo'].forEach(k => { if (o[k] !== undefined) o[k] = o[k].toUpperCase().slice(0, 40); });
  if (o.n1M !== undefined) o.n1M = o.n1M === '' || !isFinite(Number(o.n1M)) ? '' : Math.max(0, Math.min(9999, Math.round(Number(o.n1M))));
  if (o.tecnico !== undefined) o.tecnico = o.tecnico.toUpperCase();
  if (o.tecnicoId && !/^[\w-]{1,60}$/.test(o.tecnicoId)) o.tecnicoId = '';
  o.os = detOs_(o.os); o.comentarios = detTxt_(o.comentarios, 600);
  o.estado = ESTADOS_DET.indexOf(String(o.estado)) >= 0 ? String(o.estado) : 'PENDIENTE';
  o.tg = !!o.tg; o.faltaRfc = !!o.faltaRfc;
  const lista = v => (Array.isArray(v) ? v : String(v || '').split(',')).map(x => detTxt_(x, 40).toUpperCase()).filter(Boolean).slice(0, 8);
  o.trabajo = lista(o.trabajo); o.planeado = lista(o.planeado);
  if (o.padre && !/^[\w-]{6,60}$/.test(o.padre)) o.padre = '';
  o.puertosNuevos = Math.max(0, Math.min(99, Math.round(Number(o.puertosNuevos) || 0)));
  o.notas = (Array.isArray(o.notas) ? o.notas : []).slice(-60).map(x => ({ f: detTxt_(x && x.f, 30), q: detTxt_(x && x.q, 60), t: detTxt_(x && x.t, 500) })).filter(x => x.t);
  return o;
}
// --- semáforo del aviso: uno solo para el distrito (lo ajustan ing. de red, coordinación y administrador)
function detSemaforo_() {
  try { const x = JSON.parse(props_().getProperty('DET_SEMAFORO') || '{}'); return { amb: Math.max(5, Number(x.amb) || 30), rojo: Math.max(10, Number(x.rojo) || 60), por: x.por || '', f: x.f || '' }; }
  catch (e) { return { amb: 30, rojo: 60 }; }
}
function guardarSemaforoDet_(user, req) {
  exige_(user, 'detAdm', 1, 'Solo ing. de red, coordinación y administrador ajustan el semáforo.');
  const a = Math.round(Number(req.amb)), r = Math.round(Number(req.rojo));
  if (!(a >= 5 && r > a && r <= 1440)) throw new Error('El rojo debe ser después del ámbar (mínimo 5 min).');
  props_().setProperty('DET_SEMAFORO', JSON.stringify({ amb: a, rojo: r, por: user.nombre, f: new Date().toISOString() }));
  hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), '', 'DETENCIONES', user.nombre, 'SEMAFORO', '', '', a + '/' + r + ' min']));
  return { ok: true, semaforo: detSemaforo_() };
}
/* --- 0.50.1 · Datos del cliente (nombre y teléfono): solo despacho, ing. de red y administrador (permiso cli).
 * Se guardan CIFRADOS en la columna DATOS (llave en Propiedades del script, nunca en el código), se borran solos 7 días después
 * de cerrar la detención y cada vez que alguien los ve o copia queda en la hoja VER_CLIENTE. La lista nunca los manda: solo "cli: true". */
const DIAS_CLIENTE = 7;
/* ===== 0.51.14 · Cuenta ↔ QR (para Ubicar falla y Reincidencias) =====
 * El archivo de potencias (Excel de ~90 MB) NUNCA sube completo: la app lo lee en el equipo, filtra el distrito y manda solo
 * cuenta, QR, OLT, F/S/P, cluster y estatus. Aquí la cuenta se cambia por una HUELLA (HMAC con la llave CLAVE_CUENTAS de las propiedades
 * del script) y solo se guarda la huella: con la hoja sola no se puede saber qué cuenta es. Sin número de serie, potencias ni nombres.
 * Si una cuenta viene repetida, la app manda la ACTIVA como principal (TIPO A) y las demás como diferencias (TIPO D). */
const ENC_CQR = ['HUELLA', 'QR', 'OLT', 'F/S/P', 'CLUSTER', 'ESTATUS', 'CORTE', 'TIPO'];
const hojaCqr_ = () => hojaCon_('CUENTA_QR', ENC_CQR);
const ENC_SOP = ['HUELLA', 'FECHA', 'SEMANA', 'OS', 'TIPO', 'QR', 'OLT', 'F/S/P', 'CARGADO'];
const hojaSop_ = () => hojaCon_('SOPORTES_PI', ENC_SOP);
function claveCuentas_() { const p = props_(); let k = p.getProperty('CLAVE_CUENTAS'); if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('CLAVE_CUENTAS', k); } return k; }
const cuentaN_ = v => String(v == null ? '' : v).toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/^0+(?=\d)/, '').slice(0, 30);
function huella_(cuenta, k) {
  const c = cuentaN_(cuenta); if (c.length < 4) return '';
  return Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_256, c, k || claveCuentas_()).slice(0, 12).map(b => ((b + 256) % 256).toString(16).padStart(2, '0')).join('');
}
const qrN_ = v => String(v == null ? '' : v).toUpperCase().replace(/\s+/g, '').slice(0, 20);
function cuentasQrSubir_(user, req) {
  const filas = Array.isArray(req.filas) ? req.filas.slice(0, 3000) : [], parte = Number(req.parte) || 0, partes = Number(req.partes) || 1;
  const corte = /^\d{4}-\d{2}-\d{2}$/.test(String(req.corte || '')) ? String(req.corte) : Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd');
  const k = claveCuentas_(), lock = candado_();
  try {
    const h = hojaCqr_();
    if (parte === 0 && h.getLastRow() > 1) h.getRange(2, 1, h.getLastRow() - 1, ENC_CQR.length).clearContent();
    const v = filas.map(r => [huella_(r[0], k), qrN_(r[1]), oltN_(r[2]), fspOk_(r[3]) ? String(r[3]) : '', String(r[4] || '').toUpperCase().slice(0, 40),
      String(r[5] || '').toUpperCase().slice(0, 20), corte, r[6] === 'D' ? 'D' : 'A']).filter(r => r[0]);
    if (v.length) h.getRange(h.getLastRow() + 1, 1, v.length, ENC_CQR.length).setNumberFormat('@').setValues(seguro_(v));
    const out = { ok: true, guardados: v.length };
    if (parte >= partes - 1) {
      const res = req.resumen && typeof req.resumen === 'object' ? req.resumen : {}, limpio = {};
      ['filas', 'distrito', 'cuentas', 'repetidas', 'sinQr', 'qrRaros', 'qrVariosFsp', 'diferencias'].forEach(x => { if (isFinite(Number(res[x]))) limpio[x] = Number(res[x]); });
      limpio.corte = corte; limpio.cargado = new Date().toISOString(); limpio.quien = user.nombre || ''; limpio.total = h.getLastRow() - 1;
      props_().setProperty('CQR_RES', JSON.stringify(limpio));
      hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), 'CUENTA_QR', corte, user.nombre, 'CUENTAS QR CARGADAS', '', '', limpio.total + ' filas'])); out.resumen = limpio;
    }
    return out;
  } finally { lock.releaseLock(); }
}
function cuentasQrInfo_() { let r = {}; try { r = JSON.parse(props_().getProperty('CQR_RES') || '{}'); } catch (e) {} return { ok: true, resumen: r }; }
function mapaCqr_() {                       // huella → {a: fila principal, d: [diferencias]}
  const h = hojaCqr_(), n = h.getLastRow(), m = {}; if (n < 2) return m;
  h.getRange(2, 1, n - 1, ENC_CQR.length).getValues().forEach(r => { const k = String(r[0]); if (!k) return;
    const o = { qr: String(r[1]), olt: String(r[2]), fsp: String(r[3]), cluster: String(r[4]), estatus: String(r[5]) }; const x = m[k] = m[k] || { a: null, d: [] };
    if (String(r[7]) === 'D') x.d.push(o); else if (!x.a) x.a = o; else x.d.push(o); });
  return m;
}
function cuentasQrBuscar_(req) {            // regresa por posición; la cuenta no se guarda ni se regresa. También ubica QR escritos (coordenadas del KMZ de QR)
  const l = Array.isArray(req.cuentas) ? req.cuentas.slice(0, 300) : [], qs = Array.isArray(req.qrs) ? req.qrs.slice(0, 300).map(qrN_) : [];
  const k = claveCuentas_(), m = l.length ? mapaCqr_() : {}, res = l.map(c => { const x = m[huella_(c, k)]; return x ? Object.assign({}, x.a || x.d[0], { otros: x.d.length }) : null; });
  const quiero = new Set(qs.concat(res.filter(Boolean).map(x => x.qr))), qr = {};
  // alarmas del gestor por puerto (OLT + F/S/P, sin cuenta): los QR de ese puerto con sus coordenadas
  const pts = Array.isArray(req.puertos) ? req.puertos.slice(0, 60).map(p => oltN_(p && p[0]) + '|' + String(p && p[1] || '').replace(/\s+/g, '')) : [], quierePto = new Set(pts), porPuerto = {};
  if (quiero.size || quierePto.size) leerQr_().forEach(r => { const c = r[0].toUpperCase(); if (quiero.has(c)) qr[c] = [r[1], r[2], r[3], r[4], r[5], r[6]];
    const kp = oltN_(r[1]) + '|' + String(r[2]).replace(/\s+/g, ''); if (quierePto.has(kp)) (porPuerto[kp] = porPuerto[kp] || []).push([c, r[3], r[4], r[5], r[6]]); });
  return { ok: true, resultados: res, qr: qr, porPuerto: porPuerto, resumen: cuentasQrInfo_().resumen };
}
/* Soportes de Planta Interna (PI): la app manda cuenta, fecha, OS y tipo; aquí se guarda la huella, la semana ISO y el QR/OLT/F-S-P
 * que da CUENTA_QR. No se repite la misma OS (o la misma huella y fecha sin OS). Se guardan 26 semanas. */
function semanaIso_(f) {
  const d = new Date(Date.UTC(+f.slice(0, 4), +f.slice(5, 7) - 1, +f.slice(8, 10))), dia = d.getUTCDay() || 7; d.setUTCDate(d.getUTCDate() + 4 - dia);
  const ini = new Date(Date.UTC(d.getUTCFullYear(), 0, 1)); return d.getUTCFullYear() + '-W' + String(Math.ceil(((d - ini) / 864e5 + 1) / 7)).padStart(2, '0');
}
function soportesSubir_(user, req) {
  const filas = Array.isArray(req.filas) ? req.filas.slice(0, 3000) : [], k = claveCuentas_(), lock = candado_();
  try {
    const h = hojaSop_(), n = h.getLastRow(), viejas = n > 1 ? h.getRange(2, 1, n - 1, ENC_SOP.length).getValues() : [];
    const ya = new Set(viejas.map(r => String(r[3]) ? 'OS' + String(r[3]) : String(r[0]) + '|' + String(r[1]))), m = mapaCqr_(), ahora = new Date().toISOString();
    const limite = new Date(Date.now() - 26 * 7 * 864e5).toISOString().slice(0, 10);
    let rep = 0, sinFecha = 0; const nuevas = [];
    filas.forEach(r => { const hu = huella_(r[0], k), f = String(r[1] || '').slice(0, 16), os = String(r[2] || '').replace(/[^\w-]/g, '').slice(0, 30);
      if (!hu) return; if (!/^\d{4}-\d{2}-\d{2}/.test(f)) { sinFecha++; return; }
      const clave = os ? 'OS' + os : hu + '|' + f; if (ya.has(clave)) { rep++; return; } ya.add(clave);
      const x = m[hu], q = x ? (x.a || x.d[0]) : null;
      nuevas.push([hu, f, semanaIso_(f), os, String(r[3] || '').toUpperCase().slice(0, 40), q ? q.qr : '', q ? q.olt : '', q ? q.fsp : '', ahora]); });
    const quedan = viejas.filter(r => String(r[1]).slice(0, 10) >= limite);
    if (quedan.length !== viejas.length) { h.getRange(2, 1, n - 1, ENC_SOP.length).clearContent(); if (quedan.length) h.getRange(2, 1, quedan.length, ENC_SOP.length).setNumberFormat('@').setValues(seguro_(quedan.map(r => r.map(String)))); }
    if (nuevas.length) h.getRange(h.getLastRow() + 1, 1, nuevas.length, ENC_SOP.length).setNumberFormat('@').setValues(seguro_(nuevas));
    if (Number(req.parte || 0) >= Number(req.partes || 1) - 1) hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), 'SOPORTES_PI', '', user.nombre, 'SOPORTES PI CARGADOS', '', '', (h.getLastRow() - 1) + ' soportes']));
    return { ok: true, nuevos: nuevas.length, repetidos: rep, sinFecha: sinFecha, conQr: nuevas.filter(r => r[5]).length };
  } finally { lock.releaseLock(); }
}
/* Reincidencia = el mismo cliente (huella) con 2 o más soportes PI en la misma semana calendario (lunes a domingo). Se cuenta por cliente
 * y por F/S/P, con tendencia semanal. Las detenciones NO cuentan como soporte: solo se marca la reincidencia cuya OS (o cuenta) terminó
 * en una detención de Planta Externa. Al cliente se le muestra un código corto de su huella, nunca la cuenta. */
function reincidencias_(req) {
  const h = hojaSop_(), n = h.getLastRow(), sop = n > 1 ? h.getRange(2, 1, n - 1, ENC_SOP.length).getValues().filter(r => r[0]) : [];
  const k = claveCuentas_(), detOs = {}, detHu = {};
  leerJson_(hojaDet_(), ENC_DET.length - 1).forEach(d => { if (d.os) detOs[String(d.os).replace(/[^\w-]/g, '')] = 1; const hu = d.cuenta ? huella_(d.cuenta, k) : ''; if (hu) detHu[hu + '|' + semanaIso_(String(d.cayo || d.actualizado || '').slice(0, 10) || '2000-01-01')] = 1; });
  const sem = {}; sop.forEach(r => { const w = String(r[2]), hu = String(r[0]); const g = (sem[w] = sem[w] || {})[hu] = (sem[w] || {})[hu] || { hu: hu, n: 0, os: [], qr: String(r[5]), olt: String(r[6]), fsp: String(r[7]), fechas: [] };
    g.n++; if (String(r[3])) g.os.push(String(r[3])); g.fechas.push(String(r[1]).slice(0, 10)); if (!g.qr && r[5]) { g.qr = String(r[5]); g.olt = String(r[6]); g.fsp = String(r[7]); } });
  const semanas = Object.keys(sem).sort(), tendencia = [], clientes = [], porFsp = {};
  semanas.forEach(w => { const gs = Object.values(sem[w]), rein = gs.filter(g => g.n >= 2);
    tendencia.push({ semana: w, soportes: gs.reduce((t, g) => t + g.n, 0), clientes: gs.length, reincidentes: rein.length, soportesRein: rein.reduce((t, g) => t + g.n, 0) });
    rein.forEach(g => { const det = g.os.some(o => detOs[o]) || !!detHu[g.hu + '|' + w];
      clientes.push({ semana: w, codigo: g.hu.slice(0, 6).toUpperCase(), n: g.n, qr: g.qr, olt: g.olt, fsp: g.fsp, fechas: g.fechas.sort(), det: det });
      const kf = g.olt && g.fsp ? g.olt + ' ' + g.fsp : 'SIN F/S/P'; const f = porFsp[kf] = porFsp[kf] || { fsp: kf, clientes: 0, soportes: 0, semanas: {} }; f.clientes++; f.soportes += g.n; f.semanas[w] = (f.semanas[w] || 0) + 1; }); });
  // historial: en cuántas semanas distintas reincidió cada cliente
  const hist = {}; clientes.forEach(c => { hist[c.codigo] = (hist[c.codigo] || 0) + 1; }); clientes.forEach(c => { c.semanasRein = hist[c.codigo]; });
  return { ok: true, semanas: semanas, tendencia: tendencia, clientes: clientes.slice(-2000), porFsp: Object.values(porFsp).map(f => Object.assign(f, { nSemanas: Object.keys(f.semanas).length })).sort((a, b) => b.clientes - a.clientes).slice(0, 300), total: sop.length };
}
function claveCli_() { const p = props_(); let k = p.getProperty('CLAVE_CLIENTES'); if (!k) { k = Utilities.getUuid() + Utilities.getUuid(); p.setProperty('CLAVE_CLIENTES', k); } return k; }
const hmacCli_ = (v, k) => Utilities.computeHmacSignature(Utilities.MacAlgorithm.HMAC_SHA_256, v, k);
function xorCli_(datos, iv, k) {   // flujo de llave con HMAC-SHA256(iv:bloque), igual para cifrar y descifrar
  const out = [];
  for (let i = 0, b = 0; i < datos.length; b++) { const ks = hmacCli_(iv + ':' + b, k); for (let j = 0; j < ks.length && i < datos.length; j++, i++) out.push(((datos[i] ^ ks[j]) << 24) >> 24); }
  return out;
}
function cifrarCli_(obj) {
  const k = claveCli_(), iv = Utilities.getUuid(), ct = Utilities.base64Encode(xorCli_(Utilities.newBlob(JSON.stringify(obj)).getBytes(), iv, k));
  return 'c1:' + iv + ':' + ct + ':' + Utilities.base64Encode(hmacCli_('t:' + iv + ':' + ct, k));
}
function descifrarCli_(s) {
  const p = String(s || '').split(':'); if (p[0] !== 'c1' || p.length !== 4) return null;
  const k = claveCli_(); if (Utilities.base64Encode(hmacCli_('t:' + p[1] + ':' + p[2], k)) !== p[3]) return null;   // alterado o con otra llave
  try { return JSON.parse(Utilities.newBlob(xorCli_(Utilities.base64Decode(p[2]), p[1], k)).getDataAsString()); } catch (e) { return null; }
}
function limpiaCli_(c) {
  const tel = String((c && c.tel) || '').replace(/\D/g, '').slice(-10);
  return { nombre: detTxt_(c && c.nombre, 80).toUpperCase(), tel: tel.length === 10 ? tel : '' };
}
const hojaVerCli_ = () => hojaCon_('VER_CLIENTE', ['FECHA', 'USUARIO', 'NOMBRE', 'DETENCION', 'OS', 'ACCION']);
function verCliente_(user, req) {
  exige_(user, 'cli', 1, 'Tu usuario no ve los datos del cliente.');
  const para = ['VER', 'COPIAR', 'WHATSAPP'].indexOf(String(req.para || '').toUpperCase()) >= 0 ? String(req.para).toUpperCase() : 'VER';
  const d = leerJson_(hojaDet_(), ENC_DET.length - 1).find(x => x.id === String(req.id || ''));
  if (!d || !d.cliC) return { ok: true, cliente: null };
  const c = descifrarCli_(d.cliC);
  hojaVerCli_().appendRow(seguro_([new Date(), user.id, user.nombre, d.id, d.os, para]));
  return { ok: true, cliente: c };
}
function purgarClientes_(forzar) {        // 7 días después de Terminada o Regresada se borran nombre y teléfono (también corre con el activador diario)
  const c = CacheService.getScriptCache(); if (!forzar && c.get('det_purga')) return 0;
  try { c.put('det_purga', '1', 3600); } catch (e) {}
  const h = hojaDet_(), ahora = Date.now(); let n = 0;
  leerJson_(h, ENC_DET.length - 1).forEach(d => {
    if (!d.cliC || detAbierta_(d)) return;
    const f = new Date(String(d.termino || d.actualizado || '').slice(0, 16));
    if (isNaN(f.getTime()) || ahora - f.getTime() > DIAS_CLIENTE * 864e5) {
      delete d.cliC; d.actualizado = ahoraDe_(d.actualizado); guardarFilaJson_(h, d, filaDet_(d), ENC_DET.length - 2); n++;
    }
  });
  if (n) hojaVerCli_().appendRow(seguro_([new Date(), 'NODO', 'NODO', n + ' detención(es)', '', 'BORRADO ' + DIAS_CLIENTE + ' DIAS']));
  return n;
}
function borrarClientesViejos() { purgarClientes_(true); }   // lo corre el activador diario (menú NODO > Detenciones: borrar cada día…)
function activarBorradoClientes() {      // 0.51.5: activador diario a las 3 am (no se duplica)
  ScriptApp.getProjectTriggers().filter(t => t.getHandlerFunction() === 'borrarClientesViejos').forEach(t => ScriptApp.deleteTrigger(t));
  ScriptApp.newTrigger('borrarClientesViejos').timeBased().everyDays(1).atHour(3).create();
  const n = purgarClientes_(true);
  SpreadsheetApp.getUi().alert('Listo: cada día a las 3 am se borran nombre y teléfono de las detenciones cerradas hace más de ' + DIAS_CLIENTE + ' días. Hoy se borraron ' + n + '.');
}
function detPublica_(d, verCli) { const o = Object.assign({}, d); delete o.cliC; if (verCli && d.cliC) o.cli = true; return o; }
function listarDetenciones_(user) {
  exige_(user, 'det', 1, 'Tu usuario no ve detenciones.');
  try { purgarClientes_(); } catch (e) { console.log('purga', e); }
  const desde = new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10), verCli = puede_(user, 'cli', 1);
  return { ok: true, semaforo: detSemaforo_(), lista: leerJson_(hojaDet_(), ENC_DET.length - 1).filter(d => detAbierta_(d) || String(d.cayo || d.actualizado || '').slice(0, 10) >= desde).map(d => detPublica_(d, verCli)) };
}
// 0.51.10 · "Ver anteriores": las cerradas de un rango de fechas (por la fecha en que cayó), solo para consultar; la app no las guarda
function detencionesRango_(user, req) {
  exige_(user, 'det', 1, 'Tu usuario no ve detenciones.');
  const f = v => /^\d{4}-\d\d-\d\d$/.test(String(v || '')) ? String(v) : '', desde = f(req.desde), hasta = f(req.hasta);
  if (!desde || !hasta || hasta < desde) throw new Error('Elige el rango de fechas.');
  const verCli = puede_(user, 'cli', 1), l = leerJson_(hojaDet_(), ENC_DET.length - 1).filter(d => { const c = String(d.cayo || d.actualizado || '').slice(0, 10); return c >= desde && c <= hasta; });
  l.sort((a, b) => String(a.cayo).localeCompare(String(b.cayo)));
  return { ok: true, total: l.length, lista: l.slice(0, 3000).map(d => detPublica_(d, verCli)) };
}
/* ---------- 0.51.7 · Informe del gerente: lo publicado y los datos limpios para gerencia ----------
 * El administrador (infGer 2) revisa el informe y publica qué secciones ve gerencia (propiedad INF_PUB).
 * Gerencia (infGer 1) recibe las detenciones solo con fechas, estado, OPD/TENGIGA, cluster, motivo y trabajo:
 * sin OS, OT, notas, bitácora, cliente, despachos ni hora de asignación. */
const INF_SECS = ['vol', 'aviso', 'aten', 'reg', 'hechos', 'mas'];
const DET_GERENCIA = ['cayo', 'avisado', 'avisadoImp', 'termino', 'estado', 'tg', 'cluster', 'motivo', 'trabajo', 'puertosNuevos'];
function infPub_() {
  try { const x = JSON.parse(props_().getProperty('INF_PUB') || '{}'); return { secs: (Array.isArray(x.secs) ? x.secs : []).filter(k => INF_SECS.indexOf(k) >= 0), por: x.por || '', f: x.f || '' }; }
  catch (e) { return { secs: [], por: '', f: '' }; }
}
function infGer_(user) {
  exige_(user, 'infGer', 1, 'Tu usuario no ve el informe del gerente.');
  const pub = infPub_(), sem = detSemaforo_(), out = { ok: true, publicadas: pub.secs, semaforo: { amb: sem.amb, rojo: sem.rojo } };
  if (puede_(user, 'infGer', 2)) { out.pubPor = pub.por; out.pubF = pub.f; return out; }      // el administrador ya tiene las detenciones completas
  const desde = new Date(Date.now() - 400 * 864e5).toISOString().slice(0, 10);
  out.lista = leerJson_(hojaDet_(), ENC_DET.length - 1).filter(d => String(d.cayo || '').slice(0, 10) >= desde)
    .map(d => { const o = {}; DET_GERENCIA.forEach(k => { if (d[k] !== undefined && d[k] !== '') o[k] = d[k]; }); return o; });
  return out;
}
function infGerPublicar_(user, req) {
  exige_(user, 'infGer', 2, 'Solo el administrador publica el informe.');
  const secs = (Array.isArray(req.secs) ? req.secs : []).map(String).filter((k, i, a) => INF_SECS.indexOf(k) >= 0 && a.indexOf(k) === i);
  const x = { secs: secs, por: user.nombre || user.id, f: new Date().toISOString() };
  props_().setProperty('INF_PUB', JSON.stringify(x));
  hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), '', 'INFORME GERENTE', user.nombre, 'PUBLICAR', 'SECCIONES', '', secs.join(', ') || '(ninguna)']));
  return { ok: true, publicadas: secs, pubPor: x.por, pubF: x.f };
}
function filaDet_(d) { return [d.id, d.os, d.ot, d.tipo, d.estado, d.cluster, d.cayo, d.avisado, d.asignado, d.termino, d.actualizado, JSON.stringify(d)]; }
const SERVIDOR_DET_ = ['cliC', 'tgSol', 'paId'];      // los pone solo el servidor
function guardarDetenciones_(user, req) {
  if (req.importar) { exige_(user, 'detAdm', 1, 'Solo ing. de red, coordinación y administrador importan.'); exige_(user, 'det', 1, 'Tu usuario no ve detenciones.'); }
  else exige_(user, 'det', 2, 'Tu usuario no captura detenciones.');
  const lista = Array.isArray(req.lista) ? req.lista.slice(0, 600) : [], verCli = puede_(user, 'cli', 1);
  const lock = candado_();
  try {
    // 0.51.11: una detención = OS + OPD/TENGIGA + día en que cayó (la misma OS puede volver a detenerse otro día).
    // Al capturar a mano se junta con la abierta de esa OS; si la anterior ya cerró, entra como nueva.
    const h = hojaDet_(), act = {}, porClave = {}, abiertaOs = {}, out = { ok: true, guardadas: 0, repetidas: 0, actualizadas: 0, movidas: [], nuevas: [], lista: [] };
    const kOs = d => d.os + (d.tg ? '|TG' : ''), kDia = d => kOs(d) + '|' + String(d.cayo || '').slice(0, 10);
    const indexa = d => { if (!d.os) return; porClave[kDia(d)] = d; if (detAbierta_(d)) abiertaOs[kOs(d)] = d; else if (abiertaOs[kOs(d)] && abiertaOs[kOs(d)].id === d.id) delete abiertaOs[kOs(d)]; };
    leerJson_(h, ENC_DET.length - 1).forEach(d => { act[d.id] = d; indexa(d); });
    // sin tocar en NODO = importada y su bitácora solo tiene notas de la importación
    const intacta = d => d.origen === 'POLIZA' && !d.avisado && !d.folio && (d.notas || []).every(n => /^(Importada de POLIZA|Actualizada desde POLIZA)/.test(String(n.t || '')));
    const CAMPOS_IMP = ['estado', 'termino', 'asignado', 'trabajo', 'planeado', 'tipoTrabajo', 'correccion', 'motivo', 'avisadoImp', 'puertosNuevos', 'comentarios', 'tecnico', 'tecnicoId', 'cuadrilla'];
    const TEC_IMP = ['tecnico', 'tecnicoId', 'cuadrilla'];   // 0.51.12: el técnico de la POLIZA solo llena (nunca borra lo que ya hay)
    // 0.51.10: la fila de cada ID se lee una sola vez y las altas se escriben juntas al final (antes era fila por fila y
    // un lote de 200 pasaba de 30 s: la app daba el envío por perdido y la importación se quedaba a la mitad)
    const n0 = h.getLastRow(), filaDe = {}, altas = [], posAlta = {};
    if (n0 > 1) h.getRange(2, 1, n0 - 1, 1).getValues().forEach((r, i) => { if (r[0] !== '' && !filaDe[r[0]]) filaDe[r[0]] = i + 2; });
    const escribir = d => {
      if (!/^[\w-]{6,60}$/.test(String(d.id || ''))) throw new Error('Registro incompleto');
      const r = filaDe[d.id];
      if (r) {
        if (act[d.id] && act[d.id] !== d && String(act[d.id].actualizado || '') > String(d.actualizado || '')) return false;   // en la hoja hay algo más nuevo
        h.getRange(r, 1, 1, ENC_DET.length).setNumberFormat('@').setValues(seguro_([filaDet_(d).map(x => x === undefined || x === null ? '' : String(x))]));
        return true;
      }
      if (posAlta[d.id] !== undefined) altas[posAlta[d.id]] = d; else { posAlta[d.id] = altas.length; altas.push(d); }
      return true;
    };
    lista.forEach(x => {
      const d = limpiaDet_(x || {}); if (!d.os && !d.ot) return;
      const ya = d.os ? (porClave[kDia(d)] || (req.importar ? null : abiertaOs[kOs(d)])) : null;
      if (!act[d.id] && ya) {
        if (req.importar) {        // 0.51.11: reimportar actualiza el estado de las que nadie movió en NODO; las movidas se reportan
          TEC_IMP.forEach(k => { if (!d[k]) delete d[k]; });
          // 0.51.12: si en NODO no tiene técnico y la POLIZA sí lo trae, se llena aunque ya la hayan movido (solo técnico y cuadrilla)
          if (d.tecnico && !ya.tecnico && !intacta(ya)) {
            const n = Object.assign({}, ya); TEC_IMP.forEach(k => { if (d[k] && !(k === 'cuadrilla' && ya.cuadrilla)) n[k] = d[k]; });
            n.notas = (ya.notas || []).concat([{ f: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm"), q: user.nombre, t: 'Actualizada desde POLIZA: técnico ' + n.tecnico }]).slice(-60);
            n.actualizado = new Date().toISOString();
            if (n.estado === 'ASIGNADA' && n.cuadrilla && detAbierta_(n)) { try { const pa = paDeDet_(n, user); if (pa) n.paId = pa.id; } catch (eP) { console.log('por atender', eP); } }
            if (ya.estado !== d.estado) out.movidas.push({ os: ya.os, nodo: ya.estado, excel: d.estado });
            if (escribir(n)) { act[n.id] = n; indexa(n); out.actualizadas++; out.lista.push(detPublica_(n, verCli)); }
            return;
          }
          if (ya.tecnico) TEC_IMP.forEach(k => { delete d[k]; });      // ya tiene técnico en NODO: la POLIZA no lo cambia
          const dif = CAMPOS_IMP.filter(k => !(TEC_IMP.indexOf(k) >= 0 && d[k] === undefined) && JSON.stringify(d[k] === undefined ? '' : d[k]) !== JSON.stringify(ya[k] === undefined ? '' : ya[k]));
          if (!dif.length || (dif.length === 1 && dif[0] === 'comentarios' && !d.comentarios)) { out.repetidas++; return; }
          if (!intacta(ya)) { if (ya.estado !== d.estado) out.movidas.push({ os: ya.os, nodo: ya.estado, excel: d.estado }); else out.repetidas++; return; }
          const n = Object.assign({}, ya); CAMPOS_IMP.forEach(k => { if (d[k] !== undefined) n[k] = d[k]; });
          n.notas = (ya.notas || []).concat([{ f: Utilities.formatDate(new Date(), Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm"), q: user.nombre, t: 'Actualizada desde POLIZA' + (ya.estado !== n.estado ? ': ' + ya.estado + ' → ' + n.estado : '') }]).slice(-60);
          n.actualizado = new Date().toISOString();
          if (n.estado === 'REGRESADA' && ya.paId) { try { paQuitar_(ya.paId, user, 'Detención regresada a PI'); } catch (eP) { console.log('por atender', eP); } }
          else if (n.estado === 'ASIGNADA' && n.cuadrilla && !n.paId) { try { const pa = paDeDet_(n, user); if (pa) n.paId = pa.id; } catch (eP) { console.log('por atender', eP); } }
          if (escribir(n)) { act[n.id] = n; indexa(n); out.actualizadas++; out.lista.push(detPublica_(n, verCli)); }
          return;
        }
        d.id = ya.id;              // a mano: la misma detención no se duplica
      }
      const viejo = act[d.id];
      if (viejo) {                 // la bitácora se junta (nadie borra notas de otro)
        const k = n => n.f + '|' + n.t, vistos = {}; d.notas = (viejo.notas || []).concat(d.notas).filter(n => !vistos[k(n)] && (vistos[k(n)] = 1)).slice(-60);
        d.registro = viejo.registro || d.registro;
        SERVIDOR_DET_.forEach(k2 => { if (viejo[k2] !== undefined) d[k2] = viejo[k2]; });
        if (viejo.rfc && !d.rfc) { d.rfc = viejo.rfc; d.faltaRfc = false; }      // la RFC la pone TENGIGA
      } else d.registro = d.registro || user.nombre;
      if (d.padre === d.id) d.padre = '';
      // datos del cliente: solo con el permiso y solo de detenciones abiertas; se guardan cifrados
      if (verCli && x && x.cliente && typeof x.cliente === 'object' && detAbierta_(d)) {
        const c = limpiaCli_(x.cliente); if (c.nombre || c.tel) d.cliC = cifrarCli_(c); else if (x.cliente.borrar) delete d.cliC;
      }
      // TENGIGA: la detención crea sola su solicitud "Por atender" (sin RFC; la pone el ing. de red al atenderla)
      if (d.tg && !d.tgSol && detAbierta_(d)) { try { d.tgSol = tgDeDet_(d, user); d.faltaRfc = !d.rfc; } catch (eT) { console.log('tg det', eT); } }
      if (!d.tg) d.faltaRfc = false;
      const viejoAct = act[d.id];
      if (viejoAct && String(viejoAct.actualizado || '') > String(d.actualizado || '')) return;   // en la hoja hay algo más nuevo
      try {               // folio por atender de la cuadrilla: aparece al asignar y se quita si regresa a PI (0.51.10: antes de escribir, una sola escritura)
        if (d.estado === 'ASIGNADA' && d.cuadrilla) { const pa = paDeDet_(d, user); if (pa) d.paId = pa.id; }
        else if (d.estado === 'REGRESADA' && d.paId) paQuitar_(d.paId, user, 'Detención regresada a PI');
      } catch (eP) { console.log('por atender', eP); }
      if (escribir(d)) {
        act[d.id] = d; indexa(d); out.guardadas++;
        if (!req.importar) out.lista.push(detPublica_(d, verCli));   // 0.51.10: al importar no se regresa la lista (la app ya la tiene)
        else if (!viejoAct) out.nuevas.push(d.id);
      }
    });
    if (altas.length) {     // 0.51.10: todas las altas en una sola escritura
      const ini = h.getLastRow() + 1;
      h.getRange(ini, 1, altas.length, ENC_DET.length).setNumberFormat('@').setValues(seguro_(altas.map(d => filaDet_(d).map(x => x === undefined || x === null ? '' : String(x)))));
    }
    return out;
  } finally { lock.releaseLock(); }
}
// Al cerrar el folio de una detención: queda Terminada con lo que se hizo (reemplaza lo planeado) y dónde se trabajó; sus hijas (OS padre) se cierran con ella
const DET_AJUSTE_M_ = 15;     // 0.51.16: metros de diferencia a partir de los que el domicilio se ajusta con el punto del folio
function ajusteCoordsDet_(dom, folio) {
  const b = coordsDif_(folio); if (!b || Math.abs(b[0]) > 90 || Math.abs(b[1]) > 180 || (!b[0] && !b[1])) return null;
  const txt = b[0].toFixed(6) + ', ' + b[1].toFixed(6), a = coordsDif_(dom); if (!a) return { coords: txt, m: 0 };
  const m = Math.round(docMetros_(a[0], a[1], b[0], b[1]));
  return m >= DET_AJUSTE_M_ ? { coords: txt, m: m } : null;
}
function detPorFolio_(c, idFolio, user, ex) {
  ex = ex || {};
  const os = detOs_(c['FOLIO/OS']); if (!os && !ex.detId) return;
  const h = hojaDet_(), todas = leerJson_(h, ENC_DET.length - 1), l = todas.filter(d => detAbierta_(d) && ((ex.detId && d.id === ex.detId) || (os && d.os === os)));
  const hf = String(c['HORA FINAL'] || ''), fin = aFecha_(c['HORA FINAL']);
  const termino = /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(hf) ? hf.slice(0, 16) : fin ? Utilities.formatDate(fin, Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm") : new Date().toISOString().slice(0, 16);
  const hecho = (Array.isArray(ex.hecho) ? ex.hecho : []).map(x => detTxt_(x, 40).toUpperCase()).filter(Boolean).slice(0, 8);
  const cerrar = (d, nota, hija) => {   // hija: se cierra con su OS padre (su domicilio no se toca)
    const ahora = ahoraDe_(d.actualizado);
    d.estadoPrevio = d.estado; d.estado = 'TERMINADA'; d.termino = d.termino || termino; d.folio = idFolio;
    if (hecho.length) d.trabajo = hecho; else if (!(d.trabajo || []).length) d.trabajo = d.planeado || [];
    const t = tipoTrabajo_(d.trabajo, d.tg); if (t.tipo) d.tipoTrabajo = t.tipo; d.correccion = t.correccion;
    if (c['COORDENADAS']) d.coordsTrabajo = detTxt_(c['COORDENADAS'], 80);
    const aj = hija ? null : ajusteCoordsDet_(d.coords, c['COORDENADAS']);   // 0.51.16: el domicilio se ajusta con las coordenadas del folio si difieren
    if (aj) { d.coordsAlta = d.coordsAlta || d.coords; d.coords = aj.coords; nota += ' · coordenadas ajustadas con las del folio (' + aj.m + ' m)'; }
    if (ex.qr2n) d.qr2n = detTxt_(ex.qr2n, 40).toUpperCase();
    d.notas = (d.notas || []).concat([{ f: ahora.slice(0, 16), q: 'NODO', t: nota }]).slice(-60); d.actualizado = ahora;
    guardarFilaJson_(h, d, filaDet_(d), ENC_DET.length - 2);
  };
  l.forEach(d => {
    cerrar(d, 'Terminada por el folio de ' + user.nombre + (hecho.length ? ': ' + hecho.join(', ') : ''));
    todas.filter(x => x.padre === d.id && detAbierta_(x)).forEach(x => { x.tipo = x.tipo || d.tipo; cerrar(x, 'Cerrada con su OS padre ' + d.os, true); });
  });
}

/* ---------- 0.50.1 · Folios "Por atender" (hoja POR_ATENDER) ----------
 * Al asignar una detención (o al crear un folio por hallazgo) a la cuadrilla le aparece un folio con OS, OT, tipo, coordenadas y trabajo planeado.
 * Vive aquí hasta que el técnico lo completa (entonces ya es un folio de Hoja 1 y cuenta en reportes y meta). Si la detención regresa a PI se quita solo. */
const ENC_PA = ['ID', 'ESTADO', 'CUADRILLA', 'ORIGEN', 'OS', 'ACTUALIZADO', 'DATOS'];
const hojaPa_ = () => hojaCon_('POR_ATENDER', ENC_PA);
function guardarPa_(p) { p.actualizado = ahoraDe_(p.actualizado); return guardarFilaJson_(hojaPa_(), p, [p.id, p.estado, p.cuadrilla || '', p.origen || '', p.os || '', p.actualizado, JSON.stringify(p)], ENC_PA.length - 2); }
const leerPa_ = () => leerJson_(hojaPa_(), ENC_PA.length - 1);
function paDeDet_(d, user) {
  const id = ('pa-' + d.id).slice(0, 60), viejo = leerPa_().find(x => x.id === id);
  if (viejo && viejo.estado === 'HECHO') return viejo;
  const p = Object.assign({}, viejo || {}, { id: id, estado: 'POR_ATENDER', origen: 'DETENCION', detId: d.id, cuadrilla: d.cuadrilla, tecnico: d.tecnico || '', os: d.os, ot: d.ot, tipo: d.tipo, coords: d.coords,
    planeado: d.planeado || [], comentarios: d.comentarios || '', tg: !!d.tg, olt: d.olt || '', fsp: d.fsp || '', qr: d.qr || '', cluster: d.cluster || '', n1: d.n1 || '', por: (viejo && viejo.por) || user.nombre, creado: (viejo && viejo.creado) || new Date().toISOString() });
  guardarPa_(p); return p;
}
function paQuitar_(id, user, motivo) {
  const p = leerPa_().find(x => x.id === id); if (!p || p.estado !== 'POR_ATENDER') return;
  p.estado = 'QUITADO'; p.motivo = motivo; p.quito = user.nombre; guardarPa_(p);
}
function paHecho_(id, idFolio, user) {
  const p = leerPa_().find(x => x.id === id); if (!p || p.estado === 'HECHO') return p || null;
  p.estado = 'HECHO'; p.folio = idFolio; p.hizo = user.nombre; guardarPa_(p); return p;
}
function listarPa_(user) {
  if (!puede_(user, 'folCap', 1) && !puede_(user, 'det', 1)) throw new Error('Tu usuario no ve folios por atender.');
  const todo = oficina_(user) || ['ADMIN', 'DEMO', 'SUPINT'].indexOf(user.rol) >= 0;
  return { ok: true, lista: leerPa_().filter(p => p.estado === 'POR_ATENDER' && (todo || (user.cuadrilla && p.cuadrilla === user.cuadrilla))) };
}
function folioHallazgo_(user, req) {          // despacho valida un hallazgo y se lo manda a una cuadrilla
  exige_(user, 'det', 2, 'Solo despacho e ing. de red crean folios por hallazgo.');
  const x = req.pa || {}, cua = detTxt_(x.cuadrilla, 60), desc = detTxt_(x.descripcion, 400);
  if (!cua) throw new Error('Elige la cuadrilla.');
  if (!desc) throw new Error('Describe el hallazgo.');
  const p = { id: 'pa-h-' + Utilities.getUuid(), estado: 'POR_ATENDER', origen: 'HALLAZGO', cuadrilla: cua, os: detOs_(x.os), ot: String(x.ot || '').replace(/\D/g, '').slice(0, 20),
    coords: detTxt_(x.coords, 60), descripcion: desc, cluster: detTxt_(x.cluster, 60), olt: detTxt_(x.olt, 60), por: user.nombre, creado: new Date().toISOString() };
  const lock = candado_();
  try { guardarPa_(p); } finally { lock.releaseLock(); }
  hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), p.id, p.os || p.ot, user.nombre, 'FOLIO POR HALLAZGO', 'CUADRILLA', '', cua]));
  return { ok: true, pa: p };
}

/* ---------- RFC: ventanas de mantenimiento (registro, calendario e historial) ---------- */
const ENC_RFC = ['ID', 'ESTADO', 'FECHA', 'TIPO', 'CLUSTER', 'CUADRILLA', 'ACTUALIZADO', 'DATOS'];
const ESTADOS_RFC = ['SOLICITADA', 'PROGRAMADA', 'ASIGNADA', 'VOBO', 'EJECUTADA', 'CANCELADA'];   // SOLICITADA = por realizar; EJECUTADA = hecha
const RFC_TIPOS_ = ['MEJORA', 'MIGRACIÓN', 'DOCUMENTACIÓN', 'CAMBIO DE SEGMENTO', 'CAMBIO DE RUTA', 'TENGIGA MIGRACIÓN', 'TENGIGA CAMBIO DE GBIC'];
const hojaRfc_ = () => hojaCon_('RFC', ENC_RFC);
const rfcAbierta_ = r => ['PROGRAMADA', 'ASIGNADA', 'VOBO'].indexOf(r.estado) >= 0;
function listarRfc_(user) {
  exige_(user, 'rfc', 1, 'Tu usuario no ve las RFC.');
  const l = leerJson_(hojaRfc_(), ENC_RFC.length - 1), todo = oficina_(user) || ['ADMIN', 'DEMO', 'SUPINT', 'SUPERVISOR'].indexOf(user.rol) >= 0;
  // 0.50.1: la cuadrilla solo ve la RFC que le asignaron, mientras no esté hecha
  return { ok: true, lista: todo ? l : l.filter(r => rfcAbierta_(r) && (r.tecnico === user.id || (user.cuadrilla && r.cuadrilla === user.cuadrilla))) };
}
const rfcPunto_ = p => { const a = Number(p && (p.lat !== undefined ? p.lat : p[0])), b = Number(p && (p.lng !== undefined ? p.lng : p[1])); return isFinite(a) && isFinite(b) && Math.abs(a) <= 90 && Math.abs(b) <= 180 && (a || b) ? [Math.round(a * 1e6) / 1e6, Math.round(b * 1e6) / 1e6] : null; };
function limpiaRfc_(n) {
  ['nombre', 'tipo', 'cluster', 'cuadrilla', 'fecha', 'hora', 'olt', 'zona', 'detalle', 'numero', 'vobo', 'motivo', 'ubicacion', 'semana', 'tecnico', 'tecnicoNom', 'folio', 'origen', 'ciudad', 'otId', 'ot']
    .forEach(k => { if (n[k] !== undefined) n[k] = detTxt_(n[k], k === 'detalle' ? 800 : k === 'motivo' ? 300 : 120); });
  n.numero = String(n.numero || '').replace(/\.0+$/, '');
  if (n.tipo === 'CAMBIO DE TRAYECTORIA') n.tipo = 'CAMBIO DE RUTA';
  n.clientes = Math.max(0, Math.min(99999, Math.round(Number(n.clientes) || 0)));
  n.inicio = rfcPunto_(n.inicio); n.fin = rfcPunto_(n.fin); n.ubic = rfcPunto_(n.ubic);
  n.ruta = (Array.isArray(n.ruta) ? n.ruta : []).slice(0, 3000).map(rfcPunto_).filter(Boolean);
  n.metros = Math.max(0, Math.round(Number(n.metros) || 0));
  if (n.docAplicada) { const d = n.docAplicada; n.docAplicada = { capaId: detTxt_(d.capaId, 20), capa: detTxt_(d.capa, 80), fecha: String(d.fecha || '').slice(0, 10), por: detTxt_(d.por, 60), anterior: detTxt_(d.anterior, 120) }; }     // 0.51.2: ruta aplicada a Documentación
  n.estado = ESTADOS_RFC.indexOf(String(n.estado)) >= 0 ? String(n.estado) : 'SOLICITADA';
  if (!n.nombre) n.nombre = detTxt_(n.detalle || n.motivo || n.tipo, 120).toUpperCase();
  return n;
}
function rfcHist_(viejo, n, user, t) {
  return (Array.isArray(viejo && viejo.hist) ? viejo.hist : []).concat(t ? [{ f: new Date().toISOString().slice(0, 16), q: user.nombre, t: t }] : !viejo ? [{ f: new Date().toISOString().slice(0, 16), q: user.nombre, t: 'Alta' }]
    : viejo.estado !== n.estado || viejo.cuadrilla !== n.cuadrilla || viejo.fecha !== n.fecha || viejo.tecnico !== n.tecnico ? [{ f: new Date().toISOString().slice(0, 16), q: user.nombre,
      t: [viejo.estado !== n.estado && n.estado, viejo.fecha !== n.fecha && 'fecha ' + n.fecha, viejo.cuadrilla !== n.cuadrilla && 'cuadrilla ' + (n.cuadrilla || '—'), viejo.tecnico !== n.tecnico && 'técnico ' + (n.tecnicoNom || '—')].filter(Boolean).join(' · ') }] : []).slice(-30);
}
const filaRfc_ = n => [n.id, n.estado, n.fecha || '', n.tipo || '', n.cluster || '', n.cuadrilla || '', n.actualizado || '', JSON.stringify(n)];
function guardarRfc_(user, req) {
  exige_(user, 'rfc', 2, 'Tu usuario no modifica las RFC.');
  const nv = nivel_(user, 'rfc'), r = req.rfc || {};
  if (!/^[\w-]{6,60}$/.test(String(r.id || ''))) throw new Error('RFC incompleta');
  const lock = candado_();
  try {
    const h = hojaRfc_(), todas = leerJson_(h, ENC_RFC.length - 1), viejo = todas.find(x => x.id === r.id);
    let n;
    if (nv >= 3) n = Object.assign({}, viejo || {}, r);
    else {                         // 2: el supervisor GTB solo asigna al técnico (la cuadrilla sale del técnico)
      if (!viejo) throw new Error('Solo ing. de red o despacho registran RFC.');
      n = Object.assign({}, viejo, { actualizado: r.actualizado });
      if (r.tecnico !== undefined) {
        const t = r.tecnico ? usuarios_().find(u => u.id === String(r.tecnico) && u.activo) : null;
        if (r.tecnico && !t) throw new Error('No encontré a ese técnico.');
        n.tecnico = t ? t.id : ''; n.tecnicoNom = t ? t.nombre.toUpperCase() : ''; n.cuadrilla = t ? t.cuadrilla : '';
      } else if (r.cuadrilla !== undefined) n.cuadrilla = detTxt_(r.cuadrilla, 60);
      const asig = n.tecnico || n.cuadrilla;
      if (asig && ['SOLICITADA', 'PROGRAMADA'].indexOf(viejo.estado) >= 0) n.estado = 'ASIGNADA';
      if (!asig && viejo.estado === 'ASIGNADA') n.estado = 'PROGRAMADA';
    }
    n = limpiaRfc_(n);
    if (n.numero && todas.some(x => x.id !== n.id && x.numero && x.numero === n.numero)) throw new Error('Ya hay otra RFC con el número ' + n.numero + '.');
    if (!n.nombre) throw new Error('Falta qué se va a hacer.');
    if (!viejo) n.registro = user.nombre;
    n.hist = rfcHist_(viejo, n, user);
    guardarFilaJson_(h, n, filaRfc_(n), ENC_RFC.length - 2);
    return { ok: true, rfc: n };
  } finally { lock.releaseLock(); }
}
// Importa la hoja RFCS de CONTROL.xlsx (la app ya leyó las filas; solo desde 2025). No se duplica por número de RFC.
function importarRfc_(user, req) {
  exige_(user, 'detAdm', 1, 'Solo ing. de red, coordinación y administrador importan.'); exige_(user, 'rfc', 1, 'Tu usuario no ve las RFC.');
  const lista = Array.isArray(req.lista) ? req.lista.slice(0, 800) : [];
  const lock = candado_();
  try {
    const h = hojaRfc_(), ya = {}, out = { ok: true, guardadas: 0, repetidas: 0, viejas: 0 };
    leerJson_(h, ENC_RFC.length - 1).forEach(r => { if (r.numero) ya[r.numero] = 1; });
    lista.forEach(x => {
      const n = limpiaRfc_(Object.assign({}, x || {}));
      if (!n.numero) return;
      if (String(n.fecha || '') && String(n.fecha) < '2025-01-01') { out.viejas++; return; }
      if (ya[n.numero]) { out.repetidas++; return; }
      n.id = ('rfc-imp-' + n.numero.replace(/[^\w-]/g, '_')).slice(0, 60); n.origen = 'CONTROL'; n.registro = user.nombre;
      n.actualizado = n.actualizado || new Date().toISOString(); n.hist = [{ f: new Date().toISOString().slice(0, 16), q: user.nombre, t: 'Importada de CONTROL' }];
      if (guardarFilaJson_(h, n, filaRfc_(n), ENC_RFC.length - 2)) { ya[n.numero] = 1; out.guardadas++; }
    });
    return out;
  } finally { lock.releaseLock(); }
}
// El folio del técnico que salió de "Armar folio" deja la RFC como Hecha
function rfcPorFolio_(id, idFolio, user) {
  const h = hojaRfc_(), r = leerJson_(h, ENC_RFC.length - 1).find(x => x.id === id); if (!r || r.estado === 'EJECUTADA' || r.estado === 'CANCELADA') return;
  const v = Object.assign({}, r); r.estado = 'EJECUTADA'; r.folio = idFolio; r.actualizado = ahoraDe_(r.actualizado); r.hist = rfcHist_(v, r, user, 'Hecha con el folio de ' + user.nombre);
  guardarFilaJson_(h, r, filaRfc_(r), ENC_RFC.length - 2);
}
// Al poner la RFC (número y fecha) en la solicitud TENGIGA de una detención: entra sola al calendario y la detención deja de marcar "Falta RFC"
function tgADet_(n, user) {
  if (!n.detId) return;
  const ahora = new Date().toISOString();
  if (n.rfc && n.rfcFecha && !n.rfcId) {
    const h = hojaRfc_(), todas = leerJson_(h, ENC_RFC.length - 1), num = String(n.rfc).replace(/\.0+$/, '');
    let r = todas.find(x => x.numero === num);
    if (!r) {
      r = limpiaRfc_({ id: ('rfc-tg-' + n.id).slice(0, 60), numero: num, tipo: n.tipo === 'MIGRACION' ? 'TENGIGA MIGRACIÓN' : 'TENGIGA CAMBIO DE GBIC', fecha: String(n.rfcFecha).slice(0, 10), hora: '00:00',
        olt: n.olt, estado: 'PROGRAMADA', nombre: 'TENGIGA ' + n.olt + ' ' + n.fsp, detalle: 'Por la detención ' + (n.os || ''), origen: 'TENGIGA', actualizado: ahora });
      r.registro = user.nombre; r.hist = rfcHist_(null, r, user, 'Alta desde TENGIGA');
      guardarFilaJson_(h, r, filaRfc_(r), ENC_RFC.length - 2);
    }
    n.rfcId = r.id;
  }
  const hd = hojaDet_(), d = leerJson_(hd, ENC_DET.length - 1).find(x => x.id === n.detId); if (!d) return;
  let cambio = false;
  if (n.rfc && (d.rfc !== n.rfc || d.faltaRfc)) { d.rfc = n.rfc; d.faltaRfc = false; cambio = true; }
  if (n.tipo === 'MIGRACION' && n.estado !== 'SOLICITADO' && n.fspDest && d.fsp !== n.fspDest) {   // la detención se queda con el F/S/P final
    d.olt = n.oltDest || d.olt; d.fsp = n.fspDest; if (n.qrNuevo) d.qr = n.qrNuevo; cambio = true;
  }
  if (cambio) { d.notas = (d.notas || []).concat([{ f: ahora.slice(0, 16), q: user.nombre, t: 'TENGIGA: ' + [n.rfc && 'RFC ' + n.rfc, n.tipo === 'MIGRACION' && n.fspDest && 'F/S/P final ' + n.fspDest].filter(Boolean).join(' · ') }]).slice(-60);
    d.actualizado = ahoraDe_(d.actualizado); guardarFilaJson_(hd, d, filaDet_(d), ENC_DET.length - 2); }
}
function tgDeDet_(d, user) {
  const id = ('tgd-' + d.id).slice(0, 60), hc = hojaTg_(); if (leerJson_(hc, ENC_TG.length - 1).some(x => x.id === id)) return id;
  const ahora = new Date().toISOString(), fsp = String(d.fsp || '').replace(/\s+/g, ''), olt = tgTxt_(d.olt).toUpperCase();
  const n = { id: id, estado: 'SOLICITADO', rfc: '', sitio: '', cms: '', olt: olt, fsp: fsp, ot: tgTxt_(d.ot).toUpperCase(), os: tgTxt_(d.os).toUpperCase(), serie: '', tipo: 'GBIC', detId: d.id, cuenta: tgTxt_(d.cuenta),
    qr: tgTxt_(d.qr).toUpperCase(), nota: 'POR DETENCIÓN ' + d.os, fechaSol: ahora.slice(0, 16), incompleto: !(fspOk_(fsp) && olt), registro: user.nombre, registroId: user.id, actualizado: ahora };
  n.historial = [{ f: ahora, q: user.nombre, t: 'Alta por detención (falta RFC)' }];
  guardarFilaJson_(hc, n, filaTg_(n), ENC_TG.indexOf('ACTUALIZADO'));
  return id;
}
const filaTg_ = n => [n.id, n.estado, n.rfc, n.sitio, n.cms, n.olt, n.fsp, n.ot, n.os, n.serie, String(n.fechaSol || '').replace('T', ' '), String(n.fecha || '').replace('T', ' '),
  String(n.portalFecha || '').slice(0, 10), String(n.regresadoFecha || '').slice(0, 10), n.registro || '', n.actualizado, JSON.stringify(n)];

/* ---------- 0.50.1 · Solicitudes de borrado de folios ----------
 * Solo el administrador borra. Quien puede corregir el folio (y los supervisores) lo PIDE con motivo, hasta 15 días después del cierre;
 * el folio queda marcado "Borrado pendiente" y sigue contando hasta que el administrador aprueba (se borra y se deshace lo que cerró) o rechaza. */
const DIAS_PEDIR_BORRADO = 15;
const ENC_SB = ['ID', 'FOLIO_ID', 'OS', 'ESTADO', 'PIDE', 'FECHA', 'MOTIVO', 'RESUELVE', 'ACTUALIZADO', 'DATOS'];
const hojaSb_ = () => hojaCon_('SOL_BORRADO', ENC_SB);
const filaSb_ = s => [s.id, s.folioId, s.os, s.estado, s.pide, s.fecha, s.motivo, s.resuelve || '', s.actualizado, JSON.stringify(s)];
function idsSolBorrado_() { try { return leerJson_(hojaSb_(), ENC_SB.length - 1).filter(s => s.estado === 'PENDIENTE').map(s => s.folioId); } catch (e) { return []; } }
function solicitarBorrado_(user, req) {
  const id = String(req.id || ''), motivo = detTxt_(req.motivo, 300);
  if (!/^[\w-]{6,60}$/.test(id)) throw new Error('Folio no válido');
  if (motivo.length < 4) throw new Error('Escribe el motivo.');
  const hoja = hoja_(HOJA_FOLIOS), enc = encabezados_(hoja), cId = indice_(enc, 'ID'), n = hoja.getLastRow();
  const hit = n > 1 ? hoja.getRange(2, cId + 1, n - 1, 1).createTextFinder(id).matchEntireCell(true).findNext() : null;
  if (!hit) throw new Error('El folio aún no llega al Sheets.');
  const fila = hoja.getRange(hit.getRow(), 1, 1, enc.length).getValues()[0], v = k => fila[indice_(enc, k)];
  const sup = ['SUPERVISOR', 'SUPINT', 'ADMIN'].indexOf(user.rol) >= 0, dueno = String(v('REGISTRADO_POR')) === user.id || (!!user.cuadrilla && String(v('CUADRILLA')) === user.cuadrilla);
  if (!(sup || ((puede_(user, 'folCor', 1) || puede_(user, 'folCap', 1)) && dueno))) throw new Error('Tu usuario no puede pedir que se borre este folio.');
  const cierre = aFecha_(v('HORA FINAL')) || (v('FECHA_REGISTRO') instanceof Date ? v('FECHA_REGISTRO') : aFecha_(v('FECHA_REGISTRO')));
  if (cierre && Date.now() - cierre.getTime() > DIAS_PEDIR_BORRADO * 864e5) throw new Error('Ya pasaron ' + DIAS_PEDIR_BORRADO + ' días del cierre; ya no se puede pedir el borrado.');
  const lock = candado_();
  try {
    const h = hojaSb_(), ya = leerJson_(h, ENC_SB.length - 1).find(s => s.folioId === id && s.estado === 'PENDIENTE');
    if (ya) return { ok: true, sol: ya, yaEstaba: true };
    const ahora = new Date().toISOString(), s = { id: 'sb-' + Utilities.getUuid(), folioId: id, os: String(v('FOLIO/OS') || ''), estado: 'PENDIENTE', pide: user.nombre, pideId: user.id, fecha: ahora.slice(0, 16),
      motivo: motivo, detencion: String(v('DETENCION') || '') === 'SI', actualizado: ahora };
    guardarFilaJson_(h, s, filaSb_(s), ENC_SB.indexOf('ACTUALIZADO'));
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), id, s.os, user.nombre, 'BORRADO SOLICITADO', 'MOTIVO', '', motivo]));
    return { ok: true, sol: s };
  } finally { lock.releaseLock(); }
}
function listarSolBorrado_(user) {
  const l = leerJson_(hojaSb_(), ENC_SB.length - 1);
  return { ok: true, lista: (puede_(user, 'folBor', 1) ? l.filter(s => s.estado === 'PENDIENTE' || String(s.actualizado) > new Date(Date.now() - 30 * 864e5).toISOString()) : l.filter(s => s.pideId === user.id)).slice(-300) };
}
function resolverBorrado_(user, req) {
  exige_(user, 'folBor', 1, 'Solo el administrador aprueba o rechaza.');
  const h = hojaSb_(), s = leerJson_(h, ENC_SB.length - 1).find(x => x.id === String(req.id || ''));
  if (!s) throw new Error('No encontré la solicitud.');
  if (s.estado !== 'PENDIENTE') return { ok: true, sol: s };
  let r = {};
  if (req.aprobar) r = borrarFolio_(user, s.folioId, 'Solicitado por ' + s.pide + ': ' + s.motivo, { regresarPI: !!req.regresarPI, motivoPI: req.motivoPI });
  s.estado = req.aprobar ? 'APROBADA' : 'RECHAZADA'; s.resuelve = user.nombre; s.respuesta = detTxt_(req.respuesta, 300); s.actualizado = ahoraDe_(s.actualizado);
  guardarFilaJson_(h, s, filaSb_(s), ENC_SB.indexOf('ACTUALIZADO'));
  if (!req.aprobar) hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), s.folioId, s.os, user.nombre, 'BORRADO RECHAZADO', '', '', s.respuesta || '']));
  return { ok: true, sol: s, deshecho: r.deshecho || {} };
}
// Al borrar un folio se deshace lo que cerró: la RFC vuelve a Programada (o Asignada) y la detención vuelve a su estado (o se regresa a PI)
function deshacerFolio_(idFolio, user, opc) {
  const out = { rfc: 0, det: 0 }, ahora = new Date().toISOString();
  const hr = hojaRfc_(); leerJson_(hr, ENC_RFC.length - 1).filter(r => r.folio === idFolio && r.estado === 'EJECUTADA').forEach(r => {
    const v = Object.assign({}, r); r.estado = r.tecnico || r.cuadrilla ? 'ASIGNADA' : 'PROGRAMADA'; r.folio = ''; r.actualizado = ahoraDe_(r.actualizado); r.hist = rfcHist_(v, r, user, 'Folio borrado: vuelve a ' + r.estado);
    guardarFilaJson_(hr, r, filaRfc_(r), ENC_RFC.length - 2); out.rfc++; });
  const hd = hojaDet_(), pas = leerPa_();
  leerJson_(hd, ENC_DET.length - 1).filter(d => d.folio === idFolio).forEach(d => {
    if (opc.regresarPI) { d.estado = 'REGRESADA'; d.motivo = detTxt_(opc.motivoPI, 80).toUpperCase() || 'FOLIO BORRADO'; d.termino = ahora.slice(0, 16); }
    else { d.estado = ESTADOS_DET.indexOf(d.estadoPrevio) >= 0 && detAbierta_({ estado: d.estadoPrevio }) ? d.estadoPrevio : d.asignado ? 'ASIGNADA' : d.avisado ? 'AVISADA' : 'PENDIENTE'; d.termino = ''; }
    d.folio = ''; d.estadoPrevio = ''; d.actualizado = ahoraDe_(d.actualizado);
    d.notas = (d.notas || []).concat([{ f: ahora.slice(0, 16), q: user.nombre, t: 'Folio borrado: ' + (opc.regresarPI ? 'se regresó a PI (' + d.motivo + ')' : 'vuelve a ' + d.estado) }]).slice(-60);
    guardarFilaJson_(hd, d, filaDet_(d), ENC_DET.length - 2); out.det++;
    const p = pas.find(x => x.detId === d.id && x.folio === idFolio);
    if (p) { p.estado = opc.regresarPI ? 'QUITADO' : 'POR_ATENDER'; p.folio = ''; guardarPa_(p); }
  });
  pas.filter(p => p.origen === 'HALLAZGO' && p.folio === idFolio).forEach(p => { p.estado = 'POR_ATENDER'; p.folio = ''; guardarPa_(p); });
  return out;
}

const ENC_SAL = ['ID', 'NOMBRE', 'VALIDADO', 'POR', 'ACTUALIZADO', 'DATOS'];
const EST_SAL = ['OCUPADA', 'LIBRE', 'DANADA'];
const hojaSal_ = () => hojaCon_('SALIDAS_1N', ENC_SAL);
function listarSalidas_(user) { exige_(user, 'sal1n', 1, 'Tu usuario no ve las salidas del 1N.'); return { ok: true, lista: leerJson_(hojaSal_(), ENC_SAL.length - 1) }; }
function guardarSalidas_(user, req) {
  exige_(user, 'sal1n', 2, 'Tu usuario no valida salidas del 1N.');
  const s = req.sal || {}, cap = Number(s.cap) === 16 ? 16 : 8;
  if (!/^[\w-]{6,60}$/.test(String(s.id || ''))) throw new Error('1N incompleto');
  const vistos = {}, salidas = (Array.isArray(s.salidas) ? s.salidas : []).slice(0, cap).map((x, i) => {
    const e = EST_SAL.indexOf(String(x && x.estado)) >= 0 ? String(x.estado) : 'LIBRE', qr = detTxt_(x && x.qr, 40).toUpperCase();
    if (qr && vistos[qr]) throw new Error('El 2N ' + qr + ' está en dos salidas; cada salida va a un solo 2N.');
    if (qr) vistos[qr] = 1;
    return { n: i + 1, estado: e, qr: e === 'OCUPADA' ? qr : '', clientes: Math.max(0, Math.min(99, Math.round(Number(x && x.clientes) || 0))), pot: detTxt_(x && x.pot, 12), nota: detTxt_(x && x.nota, 200) };
  });
  const lock = candado_();
  try {
    const ahora = new Date().toISOString(), n = { id: s.id, nombre: detTxt_(s.nombre, 60), olt: detTxt_(s.olt, 40), fsp: detTxt_(s.fsp, 12), cap: cap, salidas: salidas,
      origen: ['DOC', 'DFO', 'JUMPEO', 'MANUAL'].indexOf(String(s.origen)) >= 0 ? String(s.origen) : 'DOC', docId: detTxt_(s.docId, 60),      // 0.51.4: 1N del DFO, de jumpeos o agregado a mano
      validado: ahora, por: user.nombre, actualizado: s.actualizado || ahora };
    guardarFilaJson_(hojaSal_(), n, [n.id, n.nombre, n.validado, n.por, n.actualizado, JSON.stringify(n)], ENC_SAL.length - 2);
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), n.id, n.nombre, user.nombre, 'SALIDAS 1N', '', '', salidas.filter(x => x.estado === 'OCUPADA').length + ' de ' + cap + ' ocupadas']));
    return { ok: true, sal: n };
  } finally { lock.releaseLock(); }
}

/* ---------- 0.51.1 · Diferencia folio vs masiva ----------
 * El folio del técnico se liga a su masiva por el SD. Con la masiva CERRADA se comparan causa, hora de llegada, hora final,
 * coordenadas (±50 m), potencia final y clientes (±15 min en las horas). El aviso lo ven el técnico (su cuadrilla), el sup. interno
 * y el administrador; el técnico solo agrega nota. No se guarda el aviso: se calcula, así que se quita solo al corregir la masiva. */
const DIF_MIN = 15, DIF_M = 100, DIF_DIAS = 60;   // 0.51.7: 100 m (antes 50)
const ENC_DIF = ['ID', 'FOLIO_ID', 'SD', 'MASIVA', 'ACTUALIZADO', 'DATOS'];
const hojaDif_ = () => hojaCon_('DIF_MASIVAS', ENC_DIF);
const canonTxt_ = v => String(v == null ? '' : v).toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/\s+/g, ' ').trim();
function fechaDif_(v) {
  if (v instanceof Date) return isNaN(v.getTime()) ? null : v;
  const s = String(v || '').trim(); if (!s) return null;
  const d = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})[ T](\d{1,2}):(\d{2})/);
  return d ? new Date(+d[3], +d[2] - 1, +d[1], +d[4], +d[5]) : aFecha_(s.replace(' ', 'T'));
}
// 0.51.7: singular y plural cuentan igual (ACTIVO = ACTIVOS) y en potencia ACTIVO, ACTIVA y ÓPTIMA(S/O/OS) son lo mismo
function pluralDif_(v) { return canonTxt_(v).split(' ').map(w => w.length > 3 && /[AEIOU]S$/.test(w) ? w.slice(0, -1) : w).join(' '); }
const POT_OK_ = ['ACTIVO', 'ACTIVA', 'OPTIMO', 'OPTIMA', 'OK', 'BIEN', 'CORRECTO', 'CORRECTA'];
function potDif_(v) { const t = pluralDif_(v); return POT_OK_.indexOf(t) >= 0 ? 'OK' : t; }
function huellaDif_(d) { return d.map(x => x.campo + '=' + x.folio + '|' + x.masiva).join(';').slice(0, 900); }
function coordsDif_(v) { const m = String(v || '').match(/(-?\d{1,3}\.\d+)\s*[, ]\s*(-?\d{1,3}\.\d+)/); return m ? [Number(m[1]), Number(m[2])] : null; }
function metrosDif_(a, b) { const r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r; return Math.sqrt(x * x + y * y) * 6371000; }
const fmtDif_ = d => d ? Utilities.formatDate(d, Session.getScriptTimeZone(), 'dd/MM/yyyy HH:mm') : '';
function difFolioMasiva_(f, m, propio) {    // f: valores del folio por encabezado; m: masiva
  const out = [], hay = v => String(v == null ? '' : v).trim() !== '';
  const ca = pluralDif_(f['CAUSA DE DAÑO']), cm = pluralDif_(m.causa);
  if (ca && cm && ca !== cm) out.push({ campo: 'Causa del daño', folio: String(f['CAUSA DE DAÑO']), masiva: String(m.causa) });
  [['FECHA Y HORA DE LLEGADA', 'llegada', 'Hora de llegada'], ['HORA FINAL', 'horaFinal', 'Hora final']].forEach(([cf, cmk, t]) => {
    const a = fechaDif_(f[cf]), b = fechaDif_(m[cmk]);
    if (a && b && Math.abs(a - b) > DIF_MIN * 60000) out.push({ campo: t, folio: fmtDif_(a), masiva: fmtDif_(b) }); });
  const pa = coordsDif_(f['COORDENADAS']), pb = coordsDif_(m.coordDanio);
  if (pa && pb) { const d = metrosDif_(pa, pb); if (d > DIF_M) out.push({ campo: 'Coordenadas', folio: pa.map(x => x.toFixed(6)).join(', '), masiva: pb.map(x => x.toFixed(6)).join(', '), metros: Math.round(d) }); }
  const fa = potDif_(f['POTENCIA FINAL']), fb = potDif_(m.potFin), na = parseFloat(fa), nb = parseFloat(fb);
  if (fa && fb && (isFinite(na) && isFinite(nb) && /^-?[\d.]+/.test(fa) && /^-?[\d.]+/.test(fb) ? Math.abs(na - nb) > 0.01 : fa !== fb)) out.push({ campo: 'Potencia final', folio: String(f['POTENCIA FINAL']), masiva: String(m.potFin) });
  // 0.54.0: coincide si es lo del folio o el total de la masiva (el detalle por folio a veces queda en 0)
  const cliF = f['CLIENTES AFECTADOS'], ops = [propio && propio.clientesTP, m.clientesTP].filter(hay).map(Number), cliM = ops.find(n => n > 0) || ops[0];
  if (hay(cliF) && ops.length && ops.indexOf(Number(cliF)) < 0) out.push({ campo: 'Clientes afectados', folio: String(cliF), masiva: String(cliM) });
  return out;
}
function difMasivas_(user) {
  const todo = puede_(user, 'mas', 2), propio = puede_(user, 'folCap', 1) || puede_(user, 'folCor', 1);
  if (!todo && !propio) return { ok: true, lista: [] };
  const hm = hojaMasivas_(); if (hm.getLastRow() < 2) return { ok: true, lista: [] };
  const desde = new Date(Date.now() - DIF_DIAS * 864e5).toISOString(), porSd = {};
  hm.getRange(2, 1, hm.getLastRow() - 1, 9).getValues().forEach(r => {
    if (!r[0] || r[2] !== 'CERRADA' || String(r[7]) < desde) return;
    let m; try { m = JSON.parse(r[8]); } catch (e) { return; }
    const sds = (m.folios || []).length ? m.folios.map(x => ({ sd: String(x.folio || '').replace(/\s+/g, ''), p: x })) : [{ sd: String(m.folio || '').replace(/\s+/g, ''), p: null }];
    sds.forEach(x => { if (x.sd) porSd[x.sd] = { m: m, p: x.p }; });
  });
  if (!Object.keys(porSd).length) return { ok: true, lista: [] };
  const v = hoja_(HOJA_FOLIOS).getDataRange().getValues(), enc = v[0].map(String), col = k => indice_(enc, k);
  const iF = col('FOLIO/OS'), iId = col('ID'), iCua = col('CUADRILLA'), iReg = col('REGISTRADO_POR'), iTec = col('TECNICO QUE ATIENDE'), iFR = col('FECHA_REGISTRO'), iLl = col('FECHA Y HORA DE LLEGADA');
  const isoDif = x => { const d = fechaDif_(x); return d ? d.toISOString() : ''; };
  const campos = ['CAUSA DE DAÑO', 'FECHA Y HORA DE LLEGADA', 'HORA FINAL', 'COORDENADAS', 'POTENCIA FINAL', 'CLIENTES AFECTADOS'].map(k => [k, col(k)]);
  let notas = {}; try { leerJson_(hojaDif_(), ENC_DIF.length - 1).forEach(n => { notas[n.id] = n; }); } catch (e) {}
  const lista = [];
  if (iF < 0) return { ok: true, lista: [] };
  v.slice(1).forEach(r => {
    const sd = String(r[iF] == null ? '' : r[iF]).replace(/\.0$/, '').replace(/\s+/g, ''), x = porSd[sd]; if (!x) return;
    const cua = iCua >= 0 ? String(r[iCua] || '') : '', reg = iReg >= 0 ? String(r[iReg] || '') : '';
    if (!todo && !((user.cuadrilla && cua === user.cuadrilla) || reg === user.id)) return;
    const f = {}; campos.forEach(([k, i]) => { if (i >= 0) f[k] = r[i]; });
    const d = difFolioMasiva_(f, x.m, x.p); if (!d.length) return;
    const fid = iId >= 0 ? String(r[iId] || '') : '', id = ('dm-' + (fid || sd)).slice(0, 60).replace(/[^\w-]/g, '-'), h = huellaDif_(d), nt = notas[id] || {};
    if (nt.desc && nt.desc.h === h) return;      // 0.51.7: descartado (vuelve solo si la diferencia cambia)
    const creado = iFR >= 0 ? isoDif(r[iFR]) : '', llegada = iLl >= 0 ? isoDif(r[iLl]) : '';
    lista.push({ id: id, folioId: fid, sd: sd, masivaId: x.m.id, masivaFolio: String(x.m.folio || sd), cuadrilla: cua, registradoPor: reg, tecnico: iTec >= 0 ? String(r[iTec] || '') : '', difs: d, huella: h,
      creado: creado, fecha: llegada || creado, notas: nt.notas || [] });
  });
  return { ok: true, lista: lista.slice(-200) };
}
// 0.51.7: descartar avisos (uno o todos los de antes de una fecha). Solo quien edita masivas (sup. interno y administrador).
function descartarDifMasiva_(user, req) {
  exige_(user, 'mas', 2, 'Solo el sup. interno y el administrador descartan avisos.');
  const lista = difMasivas_(user).lista, id = String(req.id || ''), antes = String(req.antesDe || '');
  let quitar;
  if (id) { quitar = lista.filter(a => a.id === id); if (!quitar.length) throw new Error('Ese aviso ya no está.'); }
  else if (/^\d{4}-\d{2}-\d{2}$/.test(antes)) quitar = lista.filter(a => a.fecha && Utilities.formatDate(new Date(a.fecha), Session.getScriptTimeZone(), 'yyyy-MM-dd') < antes);
  else throw new Error('Indica el aviso o la fecha.');
  if (!quitar.length) return { ok: true, descartados: 0 };
  const lock = candado_();
  try {
    const h = hojaDif_(), n = h.getLastRow(), ancho = ENC_DIF.length, vals = n > 1 ? h.getRange(2, 1, n - 1, ancho).getValues() : [], pos = {}, nuevos = [], ahora = new Date().toISOString();
    vals.forEach((r, i) => { pos[String(r[0])] = i; });
    quitar.forEach(a => {
      const i = pos[a.id]; let o = {}; if (i !== undefined) { try { o = JSON.parse(vals[i][ancho - 1]) || {}; } catch (e) { o = {}; } }
      o = Object.assign(o, { id: a.id, folioId: a.folioId, sd: a.sd, masivaId: a.masivaId, notas: o.notas || [], desc: { h: a.huella, por: user.nombre || user.id, f: ahora }, actualizado: ahora });
      const fila = [o.id, o.folioId, o.sd, o.masivaId, o.actualizado, JSON.stringify(o)];
      if (i !== undefined) vals[i] = fila; else nuevos.push(fila);
    });
    const txt = rs => seguro_(rs.map(r => r.map(x => x === undefined || x === null ? '' : String(x))));
    if (vals.length) h.getRange(2, 1, vals.length, ancho).setNumberFormat('@').setValues(txt(vals));
    if (nuevos.length) h.getRange(h.getLastRow() + 1, 1, nuevos.length, ancho).setNumberFormat('@').setValues(txt(nuevos));
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), quitar.length === 1 ? quitar[0].folioId : '', quitar.length === 1 ? quitar[0].sd : '', user.nombre, 'DESCARTAR AVISO FOLIO VS MASIVA', '', '',
      quitar.length === 1 ? 'Descartado' : quitar.length + ' avisos anteriores al ' + antes]));
    return { ok: true, descartados: quitar.length };
  } finally { lock.releaseLock(); }
}
function notaDifMasiva_(user, req) {
  const id = String(req.id || ''), t = detTxt_(req.texto, 300);
  if (!/^[\w-]{6,60}$/.test(id)) throw new Error('Aviso no válido.');
  if (t.length < 2) throw new Error('Escribe la nota.');
  const a = difMasivas_(user).lista.find(x => x.id === id);
  if (!a) throw new Error('Ese aviso ya no está (la masiva se corrigió) o no es de tu cuadrilla.');
  const lock = candado_();
  try {
    const h = hojaDif_(), ya = leerJson_(h, ENC_DIF.length - 1).find(x => x.id === id), ahora = new Date().toISOString();
    const n = { id: id, folioId: a.folioId, sd: a.sd, masivaId: a.masivaId, desc: ya && ya.desc, notas: ((ya && ya.notas) || []).concat([{ f: ahora.slice(0, 16), q: user.nombre || '', t: t }]).slice(-30), actualizado: ahoraDe_(ya && ya.actualizado) };
    guardarFilaJson_(h, n, [n.id, n.folioId, n.sd, n.masivaId, n.actualizado, JSON.stringify(n)], ENC_DIF.indexOf('ACTUALIZADO'));
    return { ok: true, nota: n };
  } finally { lock.releaseLock(); }
}

/* ===== 0.51.15 · Datos del distrito =====
 * Lo propio de cada distrito ya no está en el código: nombre (scripts y reporte semanal), nombre corto (archivo del reporte), encabezado,
 * centro del mapa, localidades para los Plus Code, siglas de la ingeniería por OLT y el filtro del archivo de cuentas.
 * Se guarda en la propiedad DISTRITO_DATOS y lo edita el administrador en Catálogos > Datos del distrito.
 * Si no hay datos, la app pide capturarlos. Puerto Vallarta ya migró los suyos en la 0.51.15. */
const LIM_DIST_ = { nombre: 60, corto: 40, encabezado: 80, filtroCuentas: 40 };
function limpiaDistrito_(d) {
  const t = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
  const num = (v, a, b) => { const x = Number(v); return isFinite(x) && x >= a && x <= b ? Math.round(x * 1e5) / 1e5 : null; };
  const out = { nombre: t(d.nombre, LIM_DIST_.nombre).toUpperCase(), corto: t(d.corto, LIM_DIST_.corto), encabezado: t(d.encabezado, LIM_DIST_.encabezado),
    filtroCuentas: t(d.filtroCuentas, LIM_DIST_.filtroCuentas).toUpperCase() };
  const c = Array.isArray(d.centro) ? [num(d.centro[0], -90, 90), num(d.centro[1], -180, 180)] : [null, null];
  out.centro = c[0] !== null && c[1] !== null ? c : null;
  out.lugares = (Array.isArray(d.lugares) ? d.lugares : []).map(x => Array.isArray(x) ? [num(x[0], -90, 90), num(x[1], -180, 180), t(x[2], 60)] : null)
    .filter(x => x && x[0] !== null && x[1] !== null && x[2]).slice(0, 80);
  out.siglas = (Array.isArray(d.siglas) ? d.siglas : []).map(x => Array.isArray(x) ? [t(x[0], 30).toUpperCase().replace(/[^A-Z0-9]/g, ''), t(x[1], 8).toUpperCase().replace(/[^A-Z0-9]/g, '')] : null)
    .filter(x => x && x[0] && x[1]).slice(0, 60);
  return out;
}
let DIST_MEMO_ = null;
function datosDistrito_() {
  if (DIST_MEMO_) return DIST_MEMO_;
  const crudo = props_().getProperty('DISTRITO_DATOS');
  if (crudo) { try { DIST_MEMO_ = limpiaDistrito_(JSON.parse(crudo)); return DIST_MEMO_; } catch (e) {} }
  return limpiaDistrito_({});
}
function distritoReporte_() { return datosDistrito_().nombre || ''; }
function olvidarDistrito_() { DIST_MEMO_ = null; }          // para pruebas
function guardarDistrito_(user, d) {
  const x = limpiaDistrito_(d || {});
  if (!x.nombre) throw new Error('Escribe el nombre del distrito.');
  const txt = JSON.stringify(x); if (txt.length > 8500) throw new Error('Son demasiados datos: quita localidades o siglas.');
  props_().setProperty('DISTRITO_DATOS', txt); DIST_MEMO_ = x;
  hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), '', '', user.nombre, 'DATOS DEL DISTRITO', x.nombre, '', '']));
  return { ok: true, distrito: x };
}

/* ===== 0.51.15 · Índice de la red en el servidor =====
 * El administrador carga el KMZ de la red desde la app (Ubicar falla). La app lo lee en el equipo y sube solo un índice mínimo
 * (2N con F/S/P, ingeniería y QR; 1N; cables de distribución, secundarias y primarias con pocos puntos). Sin cuentas ni datos de clientes.
 * Se guarda en la hoja RED_INDICE en pedazos de texto (una celda aguanta 50 000 caracteres), con su versión; la versión vigente va
 * en la propiedad RED_INFO. Los equipos lo bajan una vez y lo guardan; solo vuelven a bajarlo cuando cambia la versión. */
const ENC_RED_ = ['VERSION', 'PARTE', 'DATOS'];
const RED_PIEZA_ = 45000, RED_MAX_PIEZAS_ = 400;
function redInfo_() { try { return JSON.parse(props_().getProperty('RED_INFO') || '{}'); } catch (e) { return {}; } }
function redSubir_(user, req) {
  const ver = String(req.ver || '').replace(/[^0-9A-Za-z_.:-]/g, '').slice(0, 40), parte = Math.floor(Number(req.parte)), partes = Math.floor(Number(req.partes));
  const piezas = Array.isArray(req.piezas) ? req.piezas.map(String) : [], total = Math.floor(Number(req.total)), desde = Math.floor(Number(req.desde));
  if (!ver || !(partes >= 1) || !(parte >= 0 && parte < partes) || !(total >= 1 && total <= RED_MAX_PIEZAS_) || !(desde >= 0) || desde + piezas.length > total) throw new Error('Envío del índice incompleto.');
  if (piezas.some(x => x.length > RED_PIEZA_)) throw new Error('Un pedazo del índice es demasiado grande.');
  const lock = candado_();
  try {
    const h = hojaCon_('RED_INDICE', ENC_RED_), vig = redInfo_().ver || '';
    if (parte === 0) {                                  // quita lo que quedó a medias de cargas anteriores (lo vigente se queda)
      const v = h.getDataRange().getValues(), quedan = v.slice(1).filter(r => String(r[0]) === vig);
      if (v.length > 1) h.getRange(2, 1, v.length - 1, 3).clearContent();
      if (quedan.length) h.getRange(2, 1, quedan.length, 3).setValues(quedan);
    }
    if (piezas.length) h.getRange(h.getLastRow() + 1, 1, piezas.length, 3).setValues(piezas.map((x, k) => [ver, desde + k, '~' + x]));   // con '~' Sheets no toma el pedazo como número ni fórmula
    if (parte < partes - 1) return { ok: true, parte: parte };
    const v = h.getDataRange().getValues(), mias = v.slice(1).filter(r => String(r[0]) === ver);
    if (mias.length !== total) throw new Error('Faltaron pedazos del índice (' + mias.length + ' de ' + total + '). Vuelve a cargarlo.');
    const info = {}; const i = req.info || {};
    ['n1', 'n2', 'dist', 'sec', 'pri', 'rep', 'der', 'dup', 'conQr'].forEach(k => { if (isFinite(Number(i[k]))) info[k] = Number(i[k]); });
    info.archivo = String(i.archivo || '').slice(0, 120); info.fecha = new Date().toISOString(); info.por = user.nombre; info.ver = ver; info.piezas = total;
    props_().setProperty('RED_INFO', JSON.stringify(info));
    const resto = v.slice(1).filter(r => String(r[0]) === ver);          // solo queda la versión nueva
    h.getRange(2, 1, v.length - 1, 3).clearContent(); h.getRange(2, 1, resto.length, 3).setValues(resto);
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), '', '', user.nombre, 'INDICE DE RED', (info.n2 || 0) + ' 2N · ' + (info.n1 || 0) + ' 1N', info.archivo, ver]));
    return { ok: true, info: info };
  } finally { lock.releaseLock(); }
}
function redIndice_(verCliente) {
  const info = redInfo_();
  if (!info.ver) return { ok: true, info: null };
  if (verCliente && verCliente === info.ver) return { ok: true, info: info, igual: true };
  const h = SpreadsheetApp.getActive().getSheetByName('RED_INDICE'); if (!h) return { ok: true, info: null };
  const filas = h.getDataRange().getValues().slice(1).filter(r => String(r[0]) === info.ver).sort((a, b) => Number(a[1]) - Number(b[1]));
  if (filas.length !== info.piezas) return { ok: true, info: null, error: 'El índice está incompleto; vuelve a cargarlo.' };
  return { ok: true, info: info, datos: filas.map(r => String(r[2]).replace(/^~/, '')).join('') };
}

/* ---------- 0.53.0 · Cierres de la red (1N, reparación y derivación) para el mapa de red ----------
 * Hoja CIERRES_RED: una fila por cierre registrado o corregido desde la app (los del KMZ de la red no se copian: solo sus correcciones).
 * tipo: 1N | REP (reparación) | DER (derivación). origen: MASIVA (cierre de reparación colocado en una masiva) | CORRECCION (corrige un punto del
 * KMZ; "ref" = llave del punto en el índice) | NUEVO. borrado = el punto del KMZ no existe en campo. Sin datos de clientes.
 * Fotos en Drive, carpeta "NODO · Cierres de red". */
const ENC_CIE_ = ['ID', 'TIPO', 'NOMBRE', 'LAT', 'LNG', 'ORIGEN', 'MASIVA', 'ACTUALIZADO', 'DATOS'];
const CARPETA_CIE = 'NODO · Cierres de red';
const TIPOS_CIE_ = ['1N', 'REP', 'DER'];
const hojaCie_ = () => hojaCon_('CIERRES_RED', ENC_CIE_);
function carpetaCie_() { const it = DriveApp.getFoldersByName(CARPETA_CIE); return it.hasNext() ? it.next() : DriveApp.createFolder(CARPETA_CIE); }
const veCierres_ = u => u.rol === 'ADMIN' || puede_(u, 'ubi', 1) || puede_(u, 'mas', 1) || puede_(u, 'jump', 1) || puede_(u, 'docVer', 1);
const corrigeRed_ = u => u.rol === 'ADMIN' || u.rol === 'INGRED' || u.rol === 'SUPINT' || docAdmin_(u);
function cierresRed_(user) {
  if (!veCierres_(user)) throw new Error('Tu usuario no ve el mapa de red.');
  return { ok: true, lista: leerJson_(hojaCie_(), ENC_CIE_.length - 1) };
}
function guardarCierreRed_(user, req) {
  const c = req.cierre || {}, deMasiva = String(c.origen || '') === 'MASIVA';
  if (deMasiva ? !puede_(user, 'mas', 2) && !corrigeRed_(user) : !corrigeRed_(user)) throw new Error('Tu usuario no corrige el mapa de red.');
  if (!/^cie-[\w-]{6,60}$/.test(String(c.id || ''))) throw new Error('Cierre incompleto.');
  const lat = Number(c.lat), lng = Number(c.lng);
  if (!c.borrado && !(isFinite(lat) && isFinite(lng) && Math.abs(lat) <= 90 && Math.abs(lng) <= 180 && lat && lng)) throw new Error('Faltan las coordenadas del cierre.');
  const txt = (v, n) => String(v == null ? '' : v).replace(/[\u0000-\u001f]+/g, ' ').trim().slice(0, n || 120);
  const o = { id: String(c.id), tipo: TIPOS_CIE_.indexOf(String(c.tipo)) >= 0 ? String(c.tipo) : 'REP', nombre: txt(c.nombre, 80).toUpperCase(), lat: c.borrado ? '' : +lat.toFixed(6), lng: c.borrado ? '' : +lng.toFixed(6),
    origen: ['MASIVA', 'CORRECCION', 'NUEVO'].indexOf(String(c.origen)) >= 0 ? String(c.origen) : 'NUEVO', masiva: txt(c.masiva, 60), folio: txt(c.folio, 40), ref: txt(c.ref, 160),
    fibras: txt(c.fibras, 300), nota: txt(c.nota, 400), borrado: !!c.borrado, actualizado: String(c.actualizado || new Date().toISOString()).slice(0, 30),
    fecha: txt(c.fecha, 16), alta: txt(c.alta, 80), por: user.nombre, foto: c.foto && /^[\w-]{10,80}$/.test(String(c.foto.id || '')) ? { id: String(c.foto.id) } : null };
  if (req.foto) o.foto = { id: subirArchivo_(carpetaCie_(), req.foto, 'image/jpeg', 'CIERRE_' + o.tipo + '_' + o.id.slice(4, 14) + '_' + Date.now() + '.jpg').id };
  const lock = candado_();
  try {
    const h = hojaCie_(), viejo = leerJson_(h, ENC_CIE_.length - 1).find(x => x.id === o.id);
    if (viejo && viejo.foto && !o.foto) o.foto = viejo.foto;
    if (viejo && !o.alta) o.alta = viejo.alta || '';
    if (!guardarFilaJson_(h, o, [o.id, o.tipo, o.nombre, o.lat, o.lng, o.origen, o.masiva, o.actualizado, JSON.stringify(o)], ENC_CIE_.indexOf('ACTUALIZADO'))) throw new Error('En el Sheets hay una versión más nueva de ese cierre.');
    hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), o.id, o.folio || o.masiva, user.nombre, o.borrado ? 'CIERRE DE RED QUITADO' : viejo ? 'CIERRE DE RED CAMBIO' : 'CIERRE DE RED ALTA', o.tipo, viejo ? (viejo.nombre || '') + ' ' + (viejo.lat || '') + ',' + (viejo.lng || '') : '', o.nombre + ' ' + o.lat + ',' + o.lng]));
    return { ok: true, cierre: o };
  } finally { lock.releaseLock(); }
}

/* ---------- 0.53.0 · Ubicación compartida desde WhatsApp o Maps: enlace corto → coordenadas ----------
 * Solo enlaces de Google Maps (maps.app.goo.gl, goo.gl/maps, maps.google.com, google.com/maps). Se sigue la redirección sin abrir la página. */
function coordsDeUrl_(u) {
  const t = decodeURIComponent(String(u || '')), pr = [/@(-?\d{1,2}\.\d{3,}),(-?\d{1,3}\.\d{3,})/, /[?&](?:q|query|ll|destination|center)=(-?\d{1,2}\.\d{3,}),\s*(-?\d{1,3}\.\d{3,})/, /!3d(-?\d{1,2}\.\d{3,})!4d(-?\d{1,3}\.\d{3,})/, /\/(-?\d{1,2}\.\d{3,}),\s*(-?\d{1,3}\.\d{3,})/];
  for (let i = 0; i < pr.length; i++) { const m = pr[i].exec(t); if (m && Math.abs(+m[1]) <= 90 && Math.abs(+m[2]) <= 180) return [+(+m[1]).toFixed(6), +(+m[2]).toFixed(6)]; }
  return null;
}
const urlMapaOk_ = u => /^https:\/\/(maps\.app\.goo\.gl\/[\w-]+|goo\.gl\/maps\/[\w-]+|maps\.google\.com(\.mx)?\/|(www\.)?google\.com(\.mx)?\/maps)/i.test(String(u || ''));
function resolverMapa_(req) {
  let url = String(req.url || '').trim().slice(0, 600);
  if (!urlMapaOk_(url)) throw new Error('Solo se leen enlaces de Google Maps.');
  for (let i = 0; i < 4; i++) {
    const c = coordsDeUrl_(url); if (c) return { ok: true, lat: c[0], lng: c[1] };
    const r = UrlFetchApp.fetch(url, { followRedirects: false, muteHttpExceptions: true }), h = r.getHeaders(), sig = h.Location || h.location || '';
    if (!sig) break; if (!urlMapaOk_(sig) && !/^https:\/\/(www\.)?google\.[a-z.]+\//i.test(sig)) break; url = sig;
  }
  const c = coordsDeUrl_(url); if (c) return { ok: true, lat: c[0], lng: c[1] };
  return { ok: true, lat: null, lng: null };
}

/* ---------- 0.53.0 · PIN viejos en claro: se cambian por su huella solos (antes solo con el menú "Proteger PIN") ----------
 * Corre al entrar alguien, como mucho una vez cada 6 horas. Así ningún PIN queda legible en la hoja USUARIOS. */
function protegerPinesAuto_() {
  const c = CacheService.getScriptCache(); if (c.get('pinesRev')) return 0;
  c.put('pinesRev', '1', 21600);
  const h = hoja_('USUARIOS'), n = h.getLastRow(); if (n < 2) return 0;
  const v = h.getRange(2, 1, n - 1, 6).getValues(); let k = 0;
  v.forEach((r, i) => { const p = String(r[5]); if (r[0] && /^\d{4,6}$/.test(p)) { h.getRange(i + 2, 6).setNumberFormat('@').setValue(seguro_(huellaPin_(String(r[0]), p))); k++; } });
  if (k) hoja_('LOG_CAMBIOS').appendRow(seguro_([new Date(), '', '', 'NODO', 'PIN PROTEGIDOS', '', '', k + ' PIN en claro cambiados por su huella']));
  return k;
}
