/**
 * NODO (folios FO) · servidor en Apps Script                            versión 0.51.14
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
const sinFolios_ = u => !!u && (u.rol === 'DESPACHO' || u.rol === 'GERENCIA');
function topesRol_(rol) {
  if (rol === 'ADMIN' || rol === 'DEMO') return PERM_MAX;
  if (rol === 'EXTERNO') return { docCap: 1, desc: 2 };         // póliza: solo documenta 2N
  const t = Object.assign({}, PERM_MAX, SOLO_ADMIN);
  if (['SUPINT', 'INGRED', 'COORD', 'DESPACHO'].indexOf(rol) < 0) { t.usr = 0; t.usrPerm = 0; }   // 0.51.5: el administrador elige quién da de alta gente de campo (sup. interno por omisión; también ing. de red, coordinación o despacho si se le ajusta)
  if (rol === 'SUPERVISOR') t.jump = 0;                          // 0.48.6: supervisor GTB sin jumpeos
  if (rol === 'DESPACHO' || rol === 'GERENCIA') SIN_FOLIOS.forEach(k => { t[k] = 0; });   // 0.51.7: despacho y gerencia no entran a Folios
  if (rol === 'GERENCIA') { const g = PLANTILLAS.GERENCIA; PERM_CLAVES.forEach(k => { t[k] = Math.min(t[k] || 0, g[k] || 0); }); t.infGer = 1; t.desc = 0; }   // 0.51.7: gerencia solo lectura: nunca más que su plantilla
  if (['DESPACHO', 'INGRED'].indexOf(rol) < 0) t.cli = 0;       // 0.50.1: datos del cliente solo despacho, ing. de red y administrador
  if (rol !== 'INGRED') t.usrDesp = 0;                           // 0.51.6: usuarios de despacho: solo ing. de red y administrador
  if (rol !== 'SUPINT') t.masCond = 0;                           // 0.51.1: condonados solo sup. interno y administrador
  if (['SUPINT', 'DESPACHO', 'INGRED'].indexOf(rol) < 0) t.masPau = 0;   // 0.51.1: pausas: quien las registra, sup. interno y administrador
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

// Reporte semanal de material (formato GTB "Sem NN - Pto Vallarta AAAA")
const DISTRITO_REPORTE = 'PUERTO VALLARTA';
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
function generarPines() {
  const u = SpreadsheetApp.getActive().getSheetByName('USUARIOS');
  const v = u.getDataRange().getValues();
  for (let i = 1; i < v.length; i++) if (v[i][0] && !v[i][5]) u.getRange(i + 1, 6).setNumberFormat('@').setValue(seguro_(pinAzar_(String(v[i][2]).toUpperCase())));
}

/* ---------- Puerta de entrada de la app ---------- */
function doGet() {
  return json_({ ok: true, mensaje: 'Servidor de NODO activo' });
}

// 0.51.7: gerencia es solo de consulta (lista cerrada de acciones); despacho y gerencia no tocan folios
const ACCIONES_GERENCIA = ['config', 'registrar', 'privacidad', 'prefs', 'guardarPrefs', 'guardarReporte', 'cambiarPin', 'mdr', 'masivas', 'coberturas', 'infGer', 'reincidencias', 'cuentasQrInfo', 'cuentasQrBuscar'];   // 0.51.14: + ubicar falla y reincidencias (solo consulta)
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
    if (user.rol === 'GERENCIA' && ACCIONES_GERENCIA.indexOf(String(req.accion)) < 0) throw new Error('Gerencia es solo de consulta.');   // 0.51.7
    if (sinFolios_(user) && ACCIONES_FOLIOS.indexOf(String(req.accion)) >= 0) throw new Error('Tu perfil no entra a Folios.');      // 0.51.7: despacho y gerencia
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
    if (req.accion === 'importarDfo') return json_(importarDfo_(user, req));
    if (req.accion === 'importarQr') return json_(importarQr_(user, req));
    if (req.accion === 'cuentasQrSubir') { exige_(user, 'ubi', 2, 'Tu usuario no carga el archivo de cuentas.'); return json_(cuentasQrSubir_(user, req)); }   // 0.51.14
    if (req.accion === 'cuentasQrBuscar') { exige_(user, 'ubi', 1, 'Tu usuario no usa Ubicar falla.'); return json_(cuentasQrBuscar_(req)); }          // 0.51.14
    if (req.accion === 'cuentasQrInfo') { exige_(user, 'ubi', 1, 'Tu usuario no usa Ubicar falla.'); return json_(cuentasQrInfo_()); }                // 0.51.14
    if (req.accion === 'soportesSubir') { exige_(user, 'ubi', 2, 'Tu usuario no carga soportes.'); return json_(soportesSubir_(user, req)); }         // 0.51.14
    if (req.accion === 'reincidencias') { exige_(user, 'ubi', 1, 'Tu usuario no ve reincidencias.'); return json_(reincidencias_(req)); }             // 0.51.14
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
  return { usuarios: [], publica: true };     // desde la 0.41 no hay lista: cada quien escribe su usuario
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
  return { listas: listas, clusters: clusters, usuarios: usuarios, supervisorDefault: (listas.SUPERVISOR || [''])[0], sugerencias: sugerencias_(), coberturas: props_().getProperty('COB_VER') || 'base-1' };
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
      ? 'Solo puedes dar de alta técnicos, auxiliares, supervisores GTB y externos' + (puedeRoles.indexOf('DESPACHO') >= 0 ? ' y despacho.' : '.') : 'Solo puedes dar de alta usuarios de despacho.'); }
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
// Dirección de calle de unas coordenadas, como la escribe Google ("Guacamayo 268, Jardines de Vallarta, 48328 Puerto Vallarta, Jal.")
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
const LISTAS_EDITABLES = ['FALLA', 'CAUSA', 'TIPO_MANT', 'PROVEEDOR', 'SUPERVISOR', 'POTENCIA', 'INC_PREV', 'IDR_TIPOS', 'INC_PROY', 'META_MDR', 'TOPE_MAT', 'COND_CAUSAS', 'COND_PCT', 'UBI_UMBRAL'];   // 0.51.14: causas condonables, % máximo y alarmas para masiva
const puedeCatalogo_ = u => puede_(u, 'cat', 1);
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
  const limpia = (k, xs) => [...new Set((xs || []).map(x => String(x).replace(/\s+/g, ' ').trim()).map(x => k.indexOf('POTENCIA') === 0 ? x : x.toUpperCase()).filter(String))].slice(0, 400);
  claves.forEach(k => { if (LISTAS_EDITABLES.indexOf(k) >= 0 && !limpia(k, cambios[k]).length) throw new Error('La lista ' + k + ' no puede quedar vacía.'); });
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
  const id = props_().getProperty('COB_ARCHIVO'); if (!id) return { ok: true, version: 'base-1', zonas: COBERTURAS_BASE };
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
 * con las mismas columnas del archivo "Sem 45 - Pto Vallarta 2026". Se guarda en Drive y la app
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
    filas.push([fecha, num(r[iOT]), num(r[iFol]), DISTRITO_REPORTE, String(r[iCl] || '').trim(), String(r[iProv] || ''), tipo, gtb[causa] || FALLA_REPORTE[causa] || causa]
      .concat(iMat.map(i => (i < 0 ? '' : num(r[i]) || ''))));
  });
  leerPrev_().forEach(o => {                                   // OTs de mantenimiento preventivo
    const fecha = o.fin ? new Date(o.fin) : null;
    if (!fecha || isNaN(fecha) || fecha < ini || fecha >= fin) return;
    const m = o.mat || {};
    filas.push([fecha, Number(o.ot) || String(o.ot || ''), '', DISTRITO_REPORTE, String(o.cluster || '').trim(), String(o.proveedor || 'GTB'), 'MANTENIMIENTO PREVENTIVO',
      sinAcentos_(o.incidencia)].concat(MATERIAL_REPORTE.map(([, h]) => Number(m[invClave_(h)]) || '')));
  });
  filas.sort((a, b) => a[0] - b[0]);
  const totales = MATERIAL_REPORTE.map(([n], k) => [n, filas.reduce((s, f) => s + (Number(f[8 + k]) || 0), 0)]);
  const nombre = 'Sem ' + semana + ' - Pto Vallarta ' + anio;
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
const VERSION_SERVIDOR = '0.51.14';   // 0.51.10: versión de este Code.gs (súbela en cada entrega que cambie Code.gs)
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
function usoDisp_(disp, u, version) {        // última vez que se usó: se escribe a lo más cada hora
  const c = CacheService.getScriptCache(), k = 'ud_' + disp + '_' + u.id; if (c.get(k)) return; c.put(k, '1', 3600);
  const h = hojaDisp_(), v = h.getDataRange().getValues(), i = v.findIndex((r, n) => n > 0 && String(r[0]) === disp && String(r[1]) === u.id);
  if (i > 0) h.getRange(i + 1, 6, 1, 2).setValues(seguro_([[new Date(), version || '']]));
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
  limitePeticiones_(u, req); usoDisp_(disp, u, req.version);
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
const CARPETAS_NODO = () => [CARPETA_DOC, CARPETA_LEV, CARPETA_PROY, CARPETA_PREV, CARPETA_REPORTES, 'Folios FO · Reportes', CARPETA_JUMP];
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

/* ---------- Coberturas base (las del KMZ original). Se reemplazan al cargar un KMZ en la app: Catálogos > Coberturas ---------- */
const COBERTURAS_BASE = [{"zona":"PUNTA MITA","cluster":"PUNTA MITA","p":[[-105.51006,20.77853],[-105.51063,20.77865],[-105.5113,20.77861],[-105.51446,20.77771],[-105.51482,20.77748],[-105.51549,20.77669],[-105.51593,20.77589],[-105.51696,20.77528],[-105.51706,20.7762],[-105.51755,20.77607],[-105.51771,20.77525],[-105.5216,20.77413],[-105.52223,20.77431],[-105.52328,20.7752],[-105.52341,20.7749],[-105.5235,20.77458],[-105.52356,20.77421],[-105.52357,20.77386],[-105.52352,20.77353],[-105.52342,20.77319],[-105.52331,20.77285],[-105.52298,20.77239],[-105.52298,20.77239],[-105.52287,20.77213],[-105.52274,20.77188],[-105.52257,20.77163],[-105.52236,20.77139],[-105.52214,20.77118],[-105.52183,20.77097],[-105.52149,20.77078],[-105.52112,20.77065],[-105.52079,20.77056],[-105.52046,20.77053],[-105.52015,20.77066],[-105.52005,20.77086],[-105.51925,20.77113],[-105.51805,20.77127],[-105.51596,20.7713],[-105.51507,20.77173],[-105.51463,20.77182],[-105.51338,20.77189],[-105.51225,20.7719],[-105.51154,20.77193],[-105.51133,20.77188],[-105.51128,20.7738],[-105.51118,20.77515],[-105.51111,20.7754],[-105.51078,20.77593],[-105.51042,20.77658],[-105.51045,20.77673],[-105.51057,20.77702],[-105.51032,20.77731],[-105.5101,20.77718],[-105.50987,20.77768],[-105.50974,20.77838],[-105.51006,20.77853]]},{"zona":"BUCERIAS_3_A","cluster":"BUCERIAS","p":[[-105.31693,20.77013],[-105.31769,20.76962],[-105.31936,20.7719],[-105.31953,20.77178],[-105.31994,20.77227],[-105.32084,20.77177],[-105.3212,20.77165],[-105.3213,20.77152],[-105.32235,20.7733],[-105.32295,20.77307],[-105.32303,20.77279],[-105.32328,20.77267],[-105.32248,20.7714],[-105.3215,20.77013],[-105.32104,20.76944],[-105.32075,20.76887],[-105.32005,20.76791],[-105.31929,20.76697],[-105.31901,20.76656],[-105.3183,20.76577],[-105.31809,20.76561],[-105.31794,20.76586],[-105.31779,20.76602],[-105.31841,20.76678],[-105.3177,20.76715],[-105.31583,20.76827],[-105.3166,20.76956],[-105.31693,20.77013]]},{"zona":"BUCERIAS_2_A","cluster":"BUCERIAS","p":[[-105.38505,20.75203],[-105.38528,20.75237],[-105.38529,20.75245],[-105.38513,20.75295],[-105.38533,20.7531],[-105.38544,20.75381],[-105.38535,20.75403],[-105.38535,20.75448],[-105.38549,20.75536],[-105.38548,20.7562],[-105.38545,20.75704],[-105.38551,20.75765],[-105.38569,20.75822],[-105.38583,20.75866],[-105.38574,20.75886],[-105.38526,20.759],[-105.38523,20.75974],[-105.38547,20.76001],[-105.38581,20.75996],[-105.38608,20.76004],[-105.3863,20.76008],[-105.38665,20.76001],[-105.3866,20.75985],[-105.38674,20.75929],[-105.38709,20.75918],[-105.38744,20.75896],[-105.38747,20.75841],[-105.38684,20.75837],[-105.38669,20.75794],[-105.38676,20.75772],[-105.38666,20.75724],[-105.38661,20.75635],[-105.38671,20.75558],[-105.38734,20.7553],[-105.38762,20.75427],[-105.38707,20.75367],[-105.38685,20.7527],[-105.38801,20.75212],[-105.38766,20.75173],[-105.38738,20.75167],[-105.38639,20.75099],[-105.38555,20.75136],[-105.38478,20.75167],[-105.38505,20.75203]]},{"zona":"BUCERIAS_A","cluster":"BUCERIAS","p":[[-105.32359,20.76567],[-105.32363,20.76368],[-105.32452,20.76341],[-105.3246,20.76073],[-105.32457,20.76063],[-105.32435,20.76072],[-105.32382,20.76106],[-105.32343,20.76045],[-105.32281,20.76074],[-105.32267,20.76056],[-105.32201,20.761],[-105.32131,20.76153],[-105.32095,20.76121],[-105.31924,20.76022],[-105.31893,20.75969],[-105.31796,20.75773],[-105.31789,20.75744],[-105.31668,20.75732],[-105.31664,20.7567],[-105.31496,20.75658],[-105.31513,20.75738],[-105.31473,20.7576],[-105.31493,20.75841],[-105.3159,20.75817],[-105.31569,20.75761],[-105.31685,20.75775],[-105.31727,20.75862],[-105.31776,20.75989],[-105.31822,20.76092],[-105.31856,20.76119],[-105.31945,20.76159],[-105.31992,20.76167],[-105.32064,20.76271],[-105.32146,20.76245],[-105.32145,20.76297],[-105.32205,20.76301],[-105.32198,20.76559],[-105.32359,20.76567]]},{"zona":"BUCERIAS","cluster":"BUCERIAS","p":[[-105.38286,20.75376],[-105.38306,20.75345],[-105.3836,20.7527],[-105.38388,20.75233],[-105.38397,20.75224],[-105.38429,20.75193],[-105.38442,20.75182],[-105.3847,20.75169],[-105.3849,20.75162],[-105.38528,20.75147],[-105.38596,20.75118],[-105.38648,20.75095],[-105.38711,20.7507],[-105.38709,20.75048],[-105.38706,20.75023],[-105.3871,20.74982],[-105.38719,20.74927],[-105.38724,20.74889],[-105.38723,20.74872],[-105.38725,20.74861],[-105.38755,20.7488],[-105.38771,20.749],[-105.38784,20.74911],[-105.38778,20.74936],[-105.38871,20.74967],[-105.38888,20.74966],[-105.38924,20.74938],[-105.38955,20.7492],[-105.38995,20.74894],[-105.39083,20.74839],[-105.39081,20.74821],[-105.39074,20.74804],[-105.39066,20.74794],[-105.3906,20.74668],[-105.39086,20.74667],[-105.3912,20.74663],[-105.39153,20.74656],[-105.39188,20.74644],[-105.3922,20.7463],[-105.39253,20.74608],[-105.39279,20.74586],[-105.39312,20.74556],[-105.39359,20.74506],[-105.39391,20.74479],[-105.39412,20.74466],[-105.39438,20.74456],[-105.3947,20.74439],[-105.39502,20.74416],[-105.3953,20.74394],[-105.39557,20.7437],[-105.39599,20.74321],[-105.39627,20.74294],[-105.3965,20.74268],[-105.39668,20.74241],[-105.397,20.74187],[-105.39833,20.74154],[-105.39965,20.74169],[-105.40041,20.74178],[-105.40075,20.7418],[-105.40112,20.74177],[-105.40144,20.74172],[-105.40179,20.7416],[-105.40202,20.74151],[-105.40289,20.74131],[-105.40316,20.74121],[-105.40417,20.74185],[-105.40451,20.74204],[-105.40483,20.74218],[-105.40521,20.74228],[-105.40552,20.74233],[-105.40591,20.74235],[-105.40627,20.74231],[-105.40664,20.74223],[-105.40736,20.74196],[-105.40765,20.74184],[-105.40867,20.74134],[-105.40927,20.74101],[-105.40966,20.74088],[-105.40997,20.74075],[-105.41035,20.74055],[-105.41094,20.74015],[-105.41153,20.74014],[-105.41273,20.74083],[-105.41314,20.74104],[-105.41358,20.74118],[-105.41537,20.74164],[-105.41611,20.74187],[-105.41644,20.74194],[-105.41679,20.74198],[-105.41721,20.74221],[-105.41837,20.74278],[-105.41858,20.74295],[-105.41868,20.74312],[-105.4189,20.74377],[-105.41927,20.74456],[-105.41957,20.74496],[-105.42003,20.74548],[-105.42038,20.74582],[-105.42109,20.74639],[-105.42182,20.74686],[-105.4221,20.74706],[-105.42232,20.74724],[-105.42334,20.74868],[-105.42392,20.74958],[-105.42429,20.75005],[-105.4246,20.75053],[-105.42487,20.75085],[-105.42525,20.75126],[-105.42564,20.75163],[-105.42583,20.75179],[-105.42605,20.75194],[-105.42635,20.7521],[-105.42669,20.75224],[-105.42708,20.75233],[-105.42803,20.75249],[-105.42829,20.75252],[-105.42846,20.75287],[-105.42896,20.75348],[-105.42915,20.7537],[-105.42943,20.75393],[-105.42973,20.75414],[-105.43014,20.75433],[-105.43066,20.75453],[-105.43143,20.75578],[-105.43161,20.75605],[-105.43178,20.75606],[-105.43205,20.75644],[-105.43283,20.75641],[-105.43296,20.75663],[-105.43328,20.75679],[-105.43361,20.75694],[-105.43397,20.75703],[-105.43449,20.75709],[-105.4357,20.75711],[-105.4366,20.75708],[-105.4383,20.75694],[-105.43865,20.75689],[-105.43901,20.75679],[-105.43933,20.75666],[-105.4397,20.75645],[-105.44056,20.75592],[-105.44104,20.75582],[-105.44182,20.75618],[-105.44253,20.75646],[-105.44317,20.75666],[-105.44354,20.75673],[-105.4439,20.75675],[-105.44429,20.75674],[-105.44457,20.75672],[-105.4446,20.75696],[-105.4447,20.75727],[-105.44488,20.75765],[-105.44504,20.75792],[-105.44526,20.75817],[-105.44552,20.75841],[-105.44581,20.75862],[-105.44611,20.75879],[-105.44645,20.75893],[-105.44687,20.75903],[-105.44689,20.75903],[-105.44761,20.75914],[-105.44811,20.75919],[-105.44864,20.75918],[-105.44867,20.75918],[-105.44903,20.75922],[-105.45012,20.7594],[-105.45126,20.75958],[-105.4517,20.75961],[-105.45608,20.7597],[-105.45825,20.75994],[-105.46011,20.76066],[-105.46062,20.76083],[-105.461,20.76091],[-105.46244,20.76102],[-105.46338,20.76101],[-105.46515,20.76122],[-105.46645,20.76149],[-105.4693,20.76191],[-105.47096,20.76221],[-105.47199,20.76235],[-105.47448,20.76276],[-105.47604,20.76305],[-105.4765,20.76316],[-105.47697,20.76332],[-105.47718,20.76347],[-105.47835,20.76408],[-105.47862,20.76429],[-105.48045,20.76549],[-105.48118,20.76591],[-105.48142,20.76633],[-105.48163,20.76665],[-105.48184,20.7669],[-105.4822,20.76721],[-105.48268,20.76755],[-105.48293,20.7677],[-105.48326,20.76786],[-105.48358,20.76798],[-105.48403,20.76842],[-105.48424,20.76839],[-105.48465,20.76804],[-105.48546,20.76824],[-105.48578,20.7683],[-105.49029,20.77076],[-105.49171,20.7712],[-105.4931,20.77204],[-105.49347,20.77217],[-105.49382,20.77241],[-105.49435,20.77302],[-105.49662,20.77435],[-105.49944,20.77617],[-105.50196,20.7782],[-105.50374,20.77836],[-105.50538,20.77926],[-105.50715,20.78028],[-105.50865,20.77776],[-105.50974,20.77838],[-105.50987,20.77767],[-105.51011,20.77717],[-105.51032,20.77731],[-105.51057,20.77702],[-105.51045,20.77673],[-105.51042,20.77658],[-105.51078,20.77591],[-105.51111,20.77539],[-105.51118,20.77515],[-105.51122,20.77468],[-105.51128,20.77381],[-105.5113,20.77307],[-105.51132,20.77219],[-105.51048,20.77206],[-105.51028,20.77201],[-105.51018,20.77195],[-105.50982,20.77194],[-105.50946,20.7718],[-105.50922,20.77172],[-105.5085,20.77144],[-105.50806,20.77134],[-105.50778,20.77123],[-105.50725,20.77103],[-105.50716,20.77101],[-105.50701,20.77092],[-105.50654,20.77076],[-105.50651,20.77068],[-105.50631,20.77064],[-105.50614,20.77063],[-105.50581,20.77028],[-105.50565,20.77017],[-105.50539,20.77005],[-105.50522,20.77004],[-105.50403,20.76942],[-105.50366,20.76922],[-105.50351,20.76917],[-105.50311,20.76891],[-105.5026,20.76853],[-105.50233,20.76832],[-105.50166,20.76781],[-105.50152,20.76767],[-105.50136,20.76776],[-105.50084,20.76795],[-105.50067,20.76782],[-105.50043,20.76797],[-105.50036,20.76801],[-105.4998,20.76792],[-105.49892,20.76751],[-105.49823,20.76723],[-105.49742,20.76658],[-105.49704,20.76614],[-105.49674,20.76586],[-105.49598,20.76535],[-105.49496,20.76463],[-105.49486,20.76476],[-105.49436,20.76438],[-105.49431,20.76406],[-105.49387,20.76385],[-105.49351,20.76404],[-105.49256,20.76368],[-105.49112,20.76271],[-105.49007,20.76205],[-105.48952,20.7617],[-105.48924,20.76064],[-105.48839,20.75989],[-105.48806,20.75967],[-105.48754,20.75975],[-105.48711,20.75948],[-105.48668,20.75955],[-105.48646,20.75933],[-105.4864,20.75907],[-105.48615,20.75892],[-105.48591,20.75868],[-105.48542,20.75864],[-105.4853,20.75875],[-105.48495,20.75867],[-105.48449,20.75835],[-105.48336,20.75772],[-105.48303,20.7576],[-105.48243,20.75726],[-105.48165,20.75633],[-105.48165,20.75565],[-105.48172,20.75547],[-105.48156,20.75521],[-105.48141,20.75506],[-105.48115,20.75489],[-105.48074,20.7548],[-105.48044,20.75481],[-105.48045,20.75507],[-105.47979,20.75569],[-105.47986,20.756],[-105.47727,20.7549],[-105.47737,20.75397],[-105.47669,20.75424],[-105.47619,20.75387],[-105.47606,20.75318],[-105.4755,20.7528],[-105.47465,20.75373],[-105.47408,20.75371],[-105.47401,20.75427],[-105.4725,20.7554],[-105.47226,20.75553],[-105.47108,20.75536],[-105.46962,20.75491],[-105.46902,20.75453],[-105.46882,20.75519],[-105.46866,20.75575],[-105.46809,20.75593],[-105.46786,20.75593],[-105.46746,20.75589],[-105.46726,20.75574],[-105.4667,20.7559],[-105.46638,20.75591],[-105.46594,20.75578],[-105.46539,20.75554],[-105.46537,20.75545],[-105.46492,20.75536],[-105.46462,20.75539],[-105.46432,20.75538],[-105.46379,20.75525],[-105.46323,20.75484],[-105.46323,20.7544],[-105.46327,20.75421],[-105.46328,20.75406],[-105.4631,20.75393],[-105.46275,20.75391],[-105.46225,20.75399],[-105.46191,20.75403],[-105.46164,20.75384],[-105.46192,20.75353],[-105.4611,20.753],[-105.46105,20.75279],[-105.46051,20.75257],[-105.46021,20.75241],[-105.46005,20.7517],[-105.45984,20.75169],[-105.45953,20.75215],[-105.45947,20.75238],[-105.45914,20.75287],[-105.45864,20.75299],[-105.45836,20.75305],[-105.45793,20.75308],[-105.45762,20.7529],[-105.45736,20.75284],[-105.45712,20.75297],[-105.45661,20.75279],[-105.45635,20.7526],[-105.45622,20.7523],[-105.45597,20.75216],[-105.4557,20.7521],[-105.45549,20.75217],[-105.4553,20.75227],[-105.45461,20.7521],[-105.45397,20.75179],[-105.45331,20.75175],[-105.45205,20.75123],[-105.45139,20.75101],[-105.45004,20.75048],[-105.44897,20.75014],[-105.4479,20.74989],[-105.44644,20.74949],[-105.4459,20.74915],[-105.44534,20.74883],[-105.44515,20.74847],[-105.44518,20.74829],[-105.44495,20.74808],[-105.44453,20.74794],[-105.44447,20.74828],[-105.44385,20.74856],[-105.44362,20.7488],[-105.44297,20.74887],[-105.44205,20.74864],[-105.44175,20.74849],[-105.44151,20.74842],[-105.44134,20.74847],[-105.44059,20.74896],[-105.4403,20.74908],[-105.44026,20.74915],[-105.43971,20.74905],[-105.43939,20.74896],[-105.43864,20.74867],[-105.43823,20.74848],[-105.43748,20.74829],[-105.43693,20.74825],[-105.43638,20.74817],[-105.43596,20.74813],[-105.43567,20.74798],[-105.43509,20.74796],[-105.4346,20.748],[-105.43402,20.74808],[-105.43371,20.74794],[-105.43327,20.74786],[-105.43251,20.74755],[-105.43174,20.747],[-105.43089,20.74648],[-105.43025,20.74614],[-105.43008,20.74615],[-105.42932,20.74569],[-105.42798,20.74487],[-105.42681,20.74414],[-105.42575,20.74364],[-105.42427,20.743],[-105.42344,20.74262],[-105.42257,20.74202],[-105.42204,20.74167],[-105.42138,20.74159],[-105.4211,20.74129],[-105.42069,20.74096],[-105.4205,20.74081],[-105.42035,20.74065],[-105.42014,20.74048],[-105.41983,20.74033],[-105.4197,20.74023],[-105.4197,20.74003],[-105.41966,20.73995],[-105.41955,20.73985],[-105.41947,20.7398],[-105.41913,20.73972],[-105.41883,20.73949],[-105.41854,20.73925],[-105.41818,20.73901],[-105.41779,20.73871],[-105.41702,20.73834],[-105.41573,20.73772],[-105.41426,20.73686],[-105.41235,20.73586],[-105.41189,20.73561],[-105.41162,20.73576],[-105.41135,20.73617],[-105.41119,20.73638],[-105.4107,20.73646],[-105.40956,20.73647],[-105.40891,20.73653],[-105.40877,20.73671],[-105.40824,20.73678],[-105.40764,20.73674],[-105.40752,20.73659],[-105.40726,20.73657],[-105.40696,20.73665],[-105.40673,20.73674],[-105.40655,20.73699],[-105.40617,20.73724],[-105.40561,20.73727],[-105.40486,20.73707],[-105.40404,20.73681],[-105.40371,20.73624],[-105.4035,20.73619],[-105.40335,20.73638],[-105.40238,20.7365],[-105.40164,20.73594],[-105.40144,20.73556],[-105.40106,20.7355],[-105.40073,20.73579],[-105.40042,20.7359],[-105.40013,20.73582],[-105.4,20.73552],[-105.3998,20.73532],[-105.39937,20.73523],[-105.39901,20.73599],[-105.39885,20.73614],[-105.3985,20.7362],[-105.39824,20.73603],[-105.39783,20.73604],[-105.39782,20.73662],[-105.39769,20.73694],[-105.3973,20.73728],[-105.39664,20.73748],[-105.39627,20.73727],[-105.39605,20.73782],[-105.39587,20.73805],[-105.39546,20.73826],[-105.39508,20.73832],[-105.39478,20.73823],[-105.39461,20.73836],[-105.39413,20.73915],[-105.39332,20.73916],[-105.39257,20.73912],[-105.39239,20.73967],[-105.39204,20.73985],[-105.39184,20.73977],[-105.39151,20.73999],[-105.3911,20.74035],[-105.39089,20.74054],[-105.39025,20.74086],[-105.38974,20.74108],[-105.3891,20.74111],[-105.38886,20.74101],[-105.38851,20.74093],[-105.3883,20.74105],[-105.38805,20.74125],[-105.38763,20.74195],[-105.38751,20.74214],[-105.38758,20.74305],[-105.38746,20.7433],[-105.3873,20.74358],[-105.3874,20.74364],[-105.38723,20.74387],[-105.38689,20.7441],[-105.38694,20.74434],[-105.38602,20.74477],[-105.38567,20.74488],[-105.3853,20.74493],[-105.38532,20.74505],[-105.38418,20.74543],[-105.38382,20.74554],[-105.38379,20.74547],[-105.38343,20.74559],[-105.38324,20.74568],[-105.3832,20.74562],[-105.38278,20.74604],[-105.3821,20.7464],[-105.38194,20.74628],[-105.38149,20.74648],[-105.38139,20.74655],[-105.38113,20.74662],[-105.38099,20.74674],[-105.3807,20.74657],[-105.38051,20.74642],[-105.38042,20.74615],[-105.38038,20.74584],[-105.3799,20.74587],[-105.37905,20.74603],[-105.37897,20.74621],[-105.37909,20.74678],[-105.37914,20.74713],[-105.37721,20.74746],[-105.37707,20.74743],[-105.37696,20.74745],[-105.37686,20.74754],[-105.37685,20.74762],[-105.37686,20.74771],[-105.37685,20.74778],[-105.37648,20.74882],[-105.37639,20.74903],[-105.37636,20.74909],[-105.37638,20.74922],[-105.37643,20.74927],[-105.3765,20.74928],[-105.37659,20.74928],[-105.37664,20.74926],[-105.37668,20.74921],[-105.3767,20.74916],[-105.37669,20.74907],[-105.37666,20.74901],[-105.37661,20.74895],[-105.37654,20.74887],[-105.37682,20.74811],[-105.37692,20.7478],[-105.37697,20.74773],[-105.37706,20.74771],[-105.3771,20.74767],[-105.37713,20.74762],[-105.3772,20.74757],[-105.37811,20.7474],[-105.37909,20.74722],[-105.37923,20.74789],[-105.37924,20.74796],[-105.37928,20.74798],[-105.37946,20.74798],[-105.37967,20.74754],[-105.37985,20.74713],[-105.38079,20.74695],[-105.38083,20.74696],[-105.38086,20.74699],[-105.38087,20.74705],[-105.38111,20.74824],[-105.38108,20.74832],[-105.38113,20.74854],[-105.38118,20.74859],[-105.38121,20.74869],[-105.38121,20.74881],[-105.3812,20.74894],[-105.38116,20.74906],[-105.38111,20.74915],[-105.38099,20.74931],[-105.38054,20.74983],[-105.38047,20.7499],[-105.38039,20.74996],[-105.38028,20.75],[-105.38007,20.75005],[-105.37918,20.75023],[-105.37923,20.7504],[-105.37806,20.75063],[-105.37799,20.75064],[-105.37795,20.75063],[-105.37791,20.7506],[-105.3779,20.75057],[-105.37786,20.75056],[-105.37784,20.75057],[-105.37781,20.75061],[-105.37783,20.75067],[-105.37784,20.75074],[-105.3778,20.7508],[-105.37776,20.75084],[-105.37768,20.75089],[-105.37761,20.7509],[-105.37753,20.7509],[-105.37745,20.75086],[-105.37739,20.75084],[-105.37731,20.75084],[-105.37726,20.75083],[-105.37722,20.75078],[-105.37715,20.7505],[-105.37718,20.75043],[-105.37722,20.75036],[-105.37721,20.75029],[-105.37714,20.75026],[-105.37706,20.75027],[-105.37701,20.75031],[-105.37699,20.75036],[-105.37701,20.75042],[-105.37707,20.75048],[-105.37711,20.75073],[-105.3772,20.75093],[-105.3774,20.7513],[-105.37711,20.7514],[-105.37695,20.75138],[-105.37655,20.75148],[-105.3762,20.75155],[-105.37568,20.75164],[-105.37464,20.75165],[-105.37446,20.75164],[-105.37393,20.75159],[-105.37383,20.75152],[-105.37347,20.7514],[-105.37331,20.75134],[-105.37319,20.75135],[-105.37292,20.75127],[-105.37284,20.75124],[-105.37275,20.75123],[-105.37267,20.75126],[-105.37264,20.75129],[-105.37229,20.75129],[-105.37208,20.75129],[-105.37188,20.75132],[-105.37157,20.75149],[-105.37134,20.75167],[-105.37121,20.75181],[-105.37102,20.75215],[-105.37095,20.75224],[-105.37089,20.75256],[-105.37105,20.75281],[-105.37116,20.75302],[-105.37109,20.75328],[-105.37088,20.75359],[-105.37095,20.75384],[-105.37095,20.75407],[-105.37084,20.75446],[-105.37078,20.75461],[-105.37064,20.7548],[-105.37043,20.75509],[-105.37027,20.75523],[-105.37019,20.75572],[-105.37016,20.75582],[-105.37,20.75606],[-105.36976,20.75643],[-105.36933,20.75676],[-105.36827,20.7573],[-105.3674,20.75762],[-105.36719,20.75768],[-105.36708,20.75775],[-105.3665,20.75808],[-105.3662,20.75828],[-105.36587,20.75885],[-105.36589,20.75889],[-105.36582,20.75902],[-105.36578,20.75931],[-105.36586,20.75935],[-105.36572,20.75984],[-105.36568,20.76],[-105.36563,20.76048],[-105.36559,20.76066],[-105.36541,20.76093],[-105.36521,20.7612],[-105.36494,20.76144],[-105.36466,20.76169],[-105.36428,20.76198],[-105.36387,20.76222],[-105.36343,20.76237],[-105.3627,20.76257],[-105.36235,20.76263],[-105.36208,20.76268],[-105.3618,20.76269],[-105.3613,20.76272],[-105.36066,20.76279],[-105.36031,20.76282],[-105.35962,20.76288],[-105.35922,20.76291],[-105.35869,20.76286],[-105.35814,20.76275],[-105.35768,20.76264],[-105.35681,20.76229],[-105.35631,20.76207],[-105.35574,20.76197],[-105.35498,20.7619],[-105.35399,20.76177],[-105.35342,20.76165],[-105.35304,20.76155],[-105.35305,20.7615],[-105.35263,20.7614],[-105.3526,20.76145],[-105.352,20.76119],[-105.35128,20.76095],[-105.35127,20.76091],[-105.35071,20.76076],[-105.34991,20.76052],[-105.34942,20.76038],[-105.34882,20.76026],[-105.3481,20.76006],[-105.34767,20.75987],[-105.3467,20.75958],[-105.34607,20.75926],[-105.34566,20.75906],[-105.34506,20.75873],[-105.34452,20.75842],[-105.34406,20.75819],[-105.34398,20.75808],[-105.34366,20.75783],[-105.3437,20.7578],[-105.3435,20.75767],[-105.34345,20.75772],[-105.3426,20.75716],[-105.34263,20.75711],[-105.3416,20.7564],[-105.34082,20.75579],[-105.34059,20.7556],[-105.34052,20.75568],[-105.34031,20.75552],[-105.34011,20.75531],[-105.33991,20.75522],[-105.33982,20.75515],[-105.33961,20.75496],[-105.33952,20.75473],[-105.33932,20.75451],[-105.33892,20.75422],[-105.33894,20.75416],[-105.33862,20.75397],[-105.33846,20.75383],[-105.33784,20.75343],[-105.33749,20.75321],[-105.33702,20.7529],[-105.33634,20.75248],[-105.33604,20.75232],[-105.33602,20.75233],[-105.3356,20.75208],[-105.33562,20.75202],[-105.33531,20.75181],[-105.33479,20.75147],[-105.33462,20.75133],[-105.33391,20.75077],[-105.33388,20.75079],[-105.33375,20.7507],[-105.33343,20.75051],[-105.33316,20.75031],[-105.33246,20.74976],[-105.33191,20.74917],[-105.33128,20.74867],[-105.33065,20.74814],[-105.33063,20.74817],[-105.3298,20.74741],[-105.32973,20.74743],[-105.32946,20.74717],[-105.32939,20.7472],[-105.32898,20.74684],[-105.32902,20.74679],[-105.3283,20.7461],[-105.32755,20.74537],[-105.32711,20.74496],[-105.32612,20.74401],[-105.32576,20.74366],[-105.32424,20.74474],[-105.32376,20.7451],[-105.32377,20.74524],[-105.32365,20.74577],[-105.32213,20.7475],[-105.32148,20.74814],[-105.32102,20.74858],[-105.32069,20.74892],[-105.32005,20.74959],[-105.31952,20.7494],[-105.31865,20.74911],[-105.31803,20.7489],[-105.31673,20.74847],[-105.31546,20.74805],[-105.31475,20.74781],[-105.31354,20.74742],[-105.31255,20.74709],[-105.31248,20.74703],[-105.31105,20.74655],[-105.31007,20.74624],[-105.30987,20.7462],[-105.30884,20.74585],[-105.30841,20.74607],[-105.3081,20.74623],[-105.30804,20.74625],[-105.30793,20.74628],[-105.30777,20.74633],[-105.30754,20.74636],[-105.30733,20.74638],[-105.30717,20.74638],[-105.30702,20.74637],[-105.30684,20.74634],[-105.30653,20.74627],[-105.30636,20.7462],[-105.30623,20.74615],[-105.30609,20.74654],[-105.30597,20.74693],[-105.30599,20.7471],[-105.30592,20.74725],[-105.30577,20.74718],[-105.30548,20.7471],[-105.30479,20.74683],[-105.30466,20.74746],[-105.30451,20.74812],[-105.30443,20.74855],[-105.30436,20.74883],[-105.30501,20.74955],[-105.30518,20.74974],[-105.30548,20.75014],[-105.30583,20.7506],[-105.30608,20.75098],[-105.30653,20.7515],[-105.30734,20.75257],[-105.30824,20.75359],[-105.30899,20.75453],[-105.30941,20.75504],[-105.31021,20.75407],[-105.31096,20.75316],[-105.31084,20.75314],[-105.31102,20.75256],[-105.31029,20.75236],[-105.31037,20.75222],[-105.31041,20.75213],[-105.31041,20.75205],[-105.31042,20.75196],[-105.31041,20.75186],[-105.3104,20.75179],[-105.31035,20.75171],[-105.31069,20.75155],[-105.31083,20.75147],[-105.31133,20.7515],[-105.31149,20.75095],[-105.31289,20.75107],[-105.31311,20.7511],[-105.31393,20.75107],[-105.314,20.75107],[-105.31404,20.75114],[-105.31405,20.75119],[-105.31387,20.7516],[-105.31459,20.75186],[-105.31515,20.751],[-105.31535,20.75082],[-105.31576,20.75115],[-105.31773,20.75184],[-105.31786,20.75298],[-105.31789,20.75304],[-105.31787,20.75428],[-105.31788,20.75651],[-105.3193,20.75652],[-105.31979,20.75714],[-105.32086,20.75841],[-105.32153,20.75921],[-105.32266,20.76056],[-105.32281,20.76074],[-105.32343,20.76045],[-105.32382,20.76106],[-105.32437,20.76072],[-105.32457,20.76063],[-105.3246,20.76072],[-105.32456,20.76139],[-105.32457,20.76204],[-105.32455,20.76225],[-105.32453,20.76268],[-105.32451,20.76341],[-105.32505,20.76327],[-105.32616,20.76295],[-105.32616,20.76301],[-105.32852,20.76206],[-105.32859,20.76224],[-105.32865,20.7624],[-105.32871,20.76266],[-105.32875,20.76296],[-105.32879,20.76317],[-105.32887,20.76345],[-105.3289,20.76431],[-105.32877,20.76432],[-105.32877,20.76445],[-105.32895,20.76444],[-105.32989,20.76449],[-105.33144,20.76456],[-105.33171,20.76395],[-105.3325,20.76446],[-105.33269,20.76424],[-105.33363,20.76494],[-105.33368,20.7649],[-105.33414,20.76517],[-105.33457,20.76537],[-105.33513,20.76544],[-105.33529,20.76512],[-105.33552,20.76468],[-105.33565,20.76445],[-105.33581,20.76403],[-105.33587,20.76384],[-105.33593,20.7636],[-105.33617,20.76361],[-105.33651,20.76328],[-105.33659,20.76318],[-105.33681,20.76283],[-105.33708,20.76244],[-105.33806,20.76326],[-105.33831,20.7629],[-105.33843,20.76295],[-105.33951,20.76353],[-105.34062,20.76372],[-105.34219,20.76402],[-105.34274,20.76412],[-105.34277,20.7641],[-105.34401,20.76432],[-105.34521,20.76458],[-105.34599,20.76304],[-105.34564,20.76297],[-105.34598,20.76229],[-105.34617,20.76192],[-105.34643,20.76201],[-105.34654,20.76176],[-105.34661,20.76179],[-105.34668,20.76165],[-105.34693,20.76178],[-105.34676,20.76211],[-105.34719,20.76231],[-105.34746,20.76241],[-105.3479,20.76254],[-105.348,20.7622],[-105.34828,20.76226],[-105.34922,20.76236],[-105.35023,20.76251],[-105.3504,20.76244],[-105.35139,20.76257],[-105.35278,20.76275],[-105.35403,20.76291],[-105.35528,20.76307],[-105.35705,20.76329],[-105.35956,20.76363],[-105.36101,20.76383],[-105.36243,20.764],[-105.36355,20.76415],[-105.36481,20.76431],[-105.36525,20.76437],[-105.36548,20.76441],[-105.3658,20.76447],[-105.36612,20.76457],[-105.36689,20.76475],[-105.36748,20.76488],[-105.36836,20.76511],[-105.36916,20.76531],[-105.37031,20.76562],[-105.37067,20.76569],[-105.37159,20.76595],[-105.37168,20.76586],[-105.37182,20.76569],[-105.3719,20.76558],[-105.37241,20.76457],[-105.37264,20.76413],[-105.37315,20.76317],[-105.37319,20.76317],[-105.3751,20.76337],[-105.37568,20.76343],[-105.37569,20.7637],[-105.37652,20.76379],[-105.37653,20.76353],[-105.37672,20.76355],[-105.37679,20.76355],[-105.37689,20.7636],[-105.37695,20.76364],[-105.377,20.76368],[-105.37705,20.76374],[-105.37709,20.7638],[-105.37737,20.76441],[-105.37755,20.7648],[-105.37797,20.76574],[-105.37804,20.76586],[-105.37815,20.76595],[-105.37826,20.76599],[-105.37838,20.766],[-105.37851,20.766],[-105.37862,20.76599],[-105.37869,20.76601],[-105.3788,20.76606],[-105.37887,20.76611],[-105.37892,20.76622],[-105.37897,20.76636],[-105.37847,20.76653],[-105.37854,20.76667],[-105.37864,20.76694],[-105.37913,20.76679],[-105.37927,20.76718],[-105.37868,20.76738],[-105.37881,20.76768],[-105.37861,20.76775],[-105.37862,20.76805],[-105.37885,20.76803],[-105.37885,20.76809],[-105.37885,20.76815],[-105.37891,20.76825],[-105.37898,20.76836],[-105.37922,20.76848],[-105.37934,20.76852],[-105.37942,20.76855],[-105.37952,20.76861],[-105.37959,20.76867],[-105.37964,20.76877],[-105.37967,20.76882],[-105.37969,20.76891],[-105.37977,20.76889],[-105.38005,20.76868],[-105.38008,20.76885],[-105.38007,20.76892],[-105.38009,20.76906],[-105.38011,20.76915],[-105.38014,20.76923],[-105.38022,20.76938],[-105.38026,20.7695],[-105.38028,20.76966],[-105.38025,20.76976],[-105.38024,20.76985],[-105.38022,20.76992],[-105.38022,20.76996],[-105.38025,20.77001],[-105.38031,20.77006],[-105.38036,20.77007],[-105.38043,20.77011],[-105.38046,20.77017],[-105.38045,20.7703],[-105.38036,20.77059],[-105.38049,20.77066],[-105.38063,20.77066],[-105.38077,20.77064],[-105.38082,20.77056],[-105.38091,20.77044],[-105.38097,20.77036],[-105.38106,20.77035],[-105.38117,20.77035],[-105.38124,20.77033],[-105.38129,20.77027],[-105.38143,20.77009],[-105.38173,20.76966],[-105.38229,20.77006],[-105.38236,20.77013],[-105.38248,20.77015],[-105.38252,20.77015],[-105.38256,20.77019],[-105.38264,20.77015],[-105.3827,20.77016],[-105.38276,20.77008],[-105.38277,20.76996],[-105.38259,20.76988],[-105.38249,20.76977],[-105.38237,20.76974],[-105.38209,20.76956],[-105.38197,20.76944],[-105.3818,20.7692],[-105.38154,20.76871],[-105.38159,20.7686],[-105.38157,20.76848],[-105.38155,20.7684],[-105.3812,20.76812],[-105.38106,20.76798],[-105.381,20.76787],[-105.38096,20.76774],[-105.38095,20.76766],[-105.38098,20.76756],[-105.38104,20.76748],[-105.38117,20.76742],[-105.38127,20.7674],[-105.3814,20.7674],[-105.38154,20.76742],[-105.38152,20.76724],[-105.38153,20.76713],[-105.3815,20.76706],[-105.38149,20.76698],[-105.3815,20.76692],[-105.38147,20.76678],[-105.38154,20.7667],[-105.3816,20.76664],[-105.38152,20.76642],[-105.38105,20.76662],[-105.3801,20.76691],[-105.37939,20.76715],[-105.379,20.76617],[-105.37896,20.76609],[-105.37891,20.76604],[-105.37888,20.76601],[-105.3788,20.76595],[-105.37871,20.76592],[-105.37863,20.76589],[-105.37853,20.76589],[-105.37845,20.76589],[-105.37839,20.7659],[-105.37758,20.76363],[-105.37778,20.76364],[-105.37796,20.76359],[-105.37837,20.76355],[-105.37838,20.76338],[-105.37853,20.76337],[-105.379,20.76346],[-105.37956,20.76354],[-105.37961,20.76337],[-105.37974,20.76308],[-105.38019,20.76234],[-105.3806,20.76261],[-105.38076,20.76272],[-105.38123,20.7621],[-105.38133,20.76206],[-105.38121,20.7614],[-105.38115,20.76103],[-105.38027,20.76081],[-105.37939,20.76062],[-105.37929,20.76063],[-105.37914,20.76063],[-105.37907,20.7606],[-105.37879,20.76105],[-105.37859,20.7615],[-105.37847,20.76176],[-105.37833,20.76201],[-105.37809,20.76269],[-105.37819,20.76292],[-105.37785,20.76302],[-105.37777,20.76288],[-105.37769,20.7628],[-105.37756,20.76276],[-105.37733,20.76272],[-105.37719,20.76264],[-105.37703,20.76246],[-105.37689,20.76227],[-105.37684,20.76201],[-105.37681,20.76161],[-105.37678,20.76137],[-105.37727,20.76146],[-105.37713,20.76098],[-105.37673,20.75994],[-105.37742,20.75877],[-105.37786,20.7578],[-105.37764,20.75724],[-105.37769,20.75667],[-105.37766,20.75655],[-105.37772,20.75613],[-105.37792,20.75595],[-105.37831,20.75583],[-105.37841,20.75581],[-105.37853,20.75581],[-105.37861,20.75582],[-105.37866,20.75585],[-105.37868,20.75589],[-105.37868,20.75595],[-105.37883,20.75592],[-105.37931,20.75532],[-105.37943,20.75533],[-105.37938,20.75633],[-105.37965,20.75632],[-105.37954,20.7575],[-105.38114,20.75761],[-105.38113,20.75747],[-105.38103,20.75673],[-105.38112,20.75603],[-105.38215,20.75625],[-105.38321,20.75642],[-105.38342,20.75548],[-105.38346,20.75502],[-105.38345,20.75456],[-105.38336,20.75407],[-105.38286,20.75376]]},{"zona":"AMPLIACION NUEVO VALLARTA","cluster":"NUEVO VALLARTA","p":[[-105.2613,20.74162],[-105.26145,20.74162],[-105.26153,20.74143],[-105.26155,20.74059],[-105.26156,20.73945],[-105.26155,20.73907],[-105.26147,20.73797],[-105.26135,20.73642],[-105.26132,20.73605],[-105.26128,20.73581],[-105.26121,20.73557],[-105.26113,20.73532],[-105.26096,20.73497],[-105.26052,20.7342],[-105.26006,20.73339],[-105.25993,20.73312],[-105.25988,20.73294],[-105.25947,20.73305],[-105.25924,20.73626],[-105.25925,20.73676],[-105.25908,20.73709],[-105.25882,20.73731],[-105.25861,20.73741],[-105.25842,20.73746],[-105.25815,20.73761],[-105.25793,20.73777],[-105.25779,20.73797],[-105.2577,20.73819],[-105.25765,20.73847],[-105.25764,20.73912],[-105.25775,20.74022],[-105.25776,20.74032],[-105.2572,20.74044],[-105.25524,20.74085],[-105.25536,20.74131],[-105.255,20.74136],[-105.25481,20.74135],[-105.25456,20.74131],[-105.25419,20.7413],[-105.25396,20.7413],[-105.25379,20.74134],[-105.25369,20.74139],[-105.25363,20.74151],[-105.25301,20.74149],[-105.25199,20.74158],[-105.25123,20.74158],[-105.25077,20.74002],[-105.25031,20.74002],[-105.24997,20.73933],[-105.24981,20.73852],[-105.24874,20.7401],[-105.24842,20.73831],[-105.2471,20.73851],[-105.24726,20.73898],[-105.24613,20.73985],[-105.24604,20.73971],[-105.24496,20.74059],[-105.24445,20.74097],[-105.24406,20.73957],[-105.24324,20.73978],[-105.2429,20.74015],[-105.24286,20.7403],[-105.24305,20.74101],[-105.24231,20.74121],[-105.24222,20.74135],[-105.24258,20.74253],[-105.24281,20.74335],[-105.24477,20.74285],[-105.24503,20.74402],[-105.24522,20.74496],[-105.24521,20.74522],[-105.24532,20.74567],[-105.24548,20.74653],[-105.24446,20.7468],[-105.24244,20.74818],[-105.24193,20.74768],[-105.24142,20.74812],[-105.24004,20.74896],[-105.23906,20.74953],[-105.23894,20.74963],[-105.23885,20.74975],[-105.23874,20.74993],[-105.23841,20.75051],[-105.23836,20.7506],[-105.23804,20.75038],[-105.23725,20.75122],[-105.23677,20.75166],[-105.23673,20.75171],[-105.23673,20.75177],[-105.23693,20.75211],[-105.23783,20.75212],[-105.238,20.75214],[-105.23813,20.75216],[-105.23822,20.7522],[-105.23833,20.75224],[-105.23845,20.75232],[-105.23871,20.75255],[-105.2389,20.75316],[-105.23862,20.75324],[-105.23825,20.7535],[-105.23785,20.75387],[-105.23693,20.75479],[-105.2366,20.75511],[-105.23577,20.75597],[-105.23438,20.75531],[-105.23326,20.7563],[-105.23234,20.75591],[-105.23207,20.75576],[-105.23162,20.75531],[-105.2314,20.75531],[-105.23135,20.75595],[-105.23121,20.75622],[-105.23081,20.75703],[-105.23055,20.75671],[-105.22992,20.75728],[-105.22959,20.75758],[-105.22937,20.75771],[-105.22851,20.75803],[-105.22844,20.75866],[-105.22834,20.75912],[-105.22783,20.75926],[-105.22798,20.75966],[-105.22794,20.75981],[-105.22773,20.7602],[-105.22753,20.76041],[-105.22625,20.76085],[-105.22558,20.76109],[-105.22537,20.76108],[-105.22511,20.76106],[-105.2248,20.76112],[-105.22471,20.76076],[-105.22373,20.76175],[-105.22339,20.76186],[-105.22363,20.76224],[-105.22312,20.76272],[-105.22269,20.76291],[-105.22193,20.76319],[-105.222,20.76335],[-105.22162,20.7635],[-105.22134,20.76356],[-105.22121,20.76326],[-105.22117,20.76311],[-105.22073,20.76241],[-105.22059,20.76234],[-105.21986,20.76262],[-105.2197,20.7627],[-105.2203,20.76349],[-105.22025,20.76385],[-105.22035,20.76394],[-105.21954,20.76493],[-105.21886,20.76567],[-105.21919,20.76571],[-105.2194,20.76567],[-105.22102,20.76568],[-105.22235,20.76563],[-105.22234,20.76578],[-105.22229,20.76587],[-105.22215,20.76604],[-105.22141,20.76677],[-105.22056,20.7677],[-105.21962,20.76872],[-105.21892,20.76956],[-105.21822,20.77042],[-105.21774,20.77101],[-105.21754,20.77124],[-105.21781,20.77191],[-105.21818,20.77305],[-105.21742,20.77331],[-105.21745,20.77335],[-105.21719,20.77345],[-105.21771,20.77462],[-105.21862,20.77432],[-105.21916,20.77569],[-105.22212,20.77582],[-105.22237,20.77677],[-105.22248,20.77707],[-105.22253,20.77756],[-105.22258,20.77771],[-105.22557,20.77656],[-105.2254,20.77609],[-105.2254,20.77605],[-105.22542,20.77601],[-105.22548,20.77598],[-105.22605,20.77601],[-105.22637,20.776],[-105.22654,20.77542],[-105.2271,20.77525],[-105.22914,20.77469],[-105.2306,20.77428],[-105.23244,20.77378],[-105.23215,20.77292],[-105.23168,20.7715],[-105.23206,20.77139],[-105.232,20.77121],[-105.23369,20.77069],[-105.23673,20.76975],[-105.23632,20.76863],[-105.2364,20.76865],[-105.23633,20.76688],[-105.23634,20.76559],[-105.23568,20.76559],[-105.23563,20.76446],[-105.23563,20.76446],[-105.23504,20.76439],[-105.23481,20.76378],[-105.23524,20.76363],[-105.23486,20.76282],[-105.2371,20.76328],[-105.23761,20.76265],[-105.23662,20.76203],[-105.23625,20.7618],[-105.2363,20.76173],[-105.23611,20.76131],[-105.23545,20.76154],[-105.2346,20.76027],[-105.23576,20.75991],[-105.23633,20.76044],[-105.23698,20.76108],[-105.23754,20.76076],[-105.2394,20.75978],[-105.23973,20.76032],[-105.23987,20.76045],[-105.24101,20.75939],[-105.2404,20.75762],[-105.24167,20.75739],[-105.24173,20.75771],[-105.24219,20.75764],[-105.24227,20.75786],[-105.24228,20.75803],[-105.24227,20.75817],[-105.24246,20.75846],[-105.24293,20.75912],[-105.243,20.75963],[-105.2432,20.75963],[-105.24329,20.76003],[-105.24437,20.75994],[-105.24444,20.76077],[-105.24441,20.761],[-105.24456,20.76114],[-105.24428,20.76212],[-105.24411,20.76273],[-105.24419,20.76278],[-105.24479,20.76293],[-105.24504,20.76298],[-105.24543,20.7631],[-105.24542,20.76397],[-105.24516,20.76397],[-105.24536,20.76466],[-105.24562,20.7656],[-105.24656,20.7656],[-105.2468,20.76563],[-105.2468,20.76432],[-105.24679,20.76353],[-105.24847,20.76386],[-105.24855,20.76381],[-105.24823,20.76277],[-105.24803,20.76211],[-105.24695,20.75873],[-105.24824,20.75889],[-105.24891,20.75879],[-105.24863,20.75759],[-105.2546,20.75622],[-105.25616,20.75585],[-105.25597,20.75505],[-105.25568,20.7537],[-105.25556,20.75314],[-105.25532,20.75201],[-105.25477,20.74949],[-105.25461,20.74875],[-105.25466,20.74866],[-105.25456,20.74821],[-105.25522,20.74811],[-105.25554,20.74755],[-105.25554,20.74748],[-105.25688,20.7476],[-105.2577,20.74766],[-105.25758,20.74679],[-105.2577,20.74648],[-105.25772,20.74632],[-105.25756,20.74596],[-105.25751,20.74576],[-105.25752,20.74545],[-105.25749,20.7447],[-105.25744,20.74457],[-105.2574,20.74408],[-105.2581,20.74406],[-105.26084,20.74405],[-105.26033,20.7416],[-105.26043,20.74153],[-105.2613,20.74162]]},{"zona":"NUEVO VALLARTA_9_A","cluster":"NUEVO VALLARTA","p":[[-105.21317,20.77433],[-105.21325,20.77415],[-105.21336,20.77333],[-105.2133,20.77303],[-105.21539,20.77226],[-105.21746,20.77148],[-105.21761,20.7714],[-105.21754,20.77124],[-105.21637,20.76765],[-105.21342,20.76889],[-105.21094,20.77001],[-105.20989,20.77129],[-105.20751,20.77426],[-105.20831,20.77568],[-105.20847,20.77585],[-105.20916,20.77531],[-105.20997,20.77465],[-105.21045,20.77426],[-105.21081,20.774],[-105.21097,20.77392],[-105.21116,20.77384],[-105.21196,20.77356],[-105.21248,20.77446],[-105.2135,20.77604],[-105.21411,20.77695],[-105.21488,20.77809],[-105.21546,20.77889],[-105.2186,20.77909],[-105.2182,20.7779],[-105.21959,20.7776],[-105.21903,20.77575],[-105.21821,20.77571],[-105.21618,20.7756],[-105.2136,20.77549],[-105.21336,20.77532],[-105.21321,20.77513],[-105.21317,20.77433]]},{"zona":"NUEVO VALLARTA_8_A","cluster":"NUEVO VALLARTA","p":[[-105.28961,20.74198],[-105.28866,20.74224],[-105.28885,20.74249],[-105.28931,20.74301],[-105.28993,20.743],[-105.28961,20.74198]]},{"zona":"NUEVO VALLARTA_7_A","cluster":"NUEVO VALLARTA","p":[[-105.19659,20.8141],[-105.1965,20.81419],[-105.19567,20.81317],[-105.19652,20.81263],[-105.19734,20.81212],[-105.1976,20.81245],[-105.19896,20.81163],[-105.19802,20.81034],[-105.19805,20.8097],[-105.19682,20.80936],[-105.19716,20.80891],[-105.19658,20.80885],[-105.19607,20.80864],[-105.19631,20.80842],[-105.19551,20.80782],[-105.19523,20.8074],[-105.19486,20.80701],[-105.19473,20.80654],[-105.19509,20.806],[-105.19473,20.80544],[-105.1952,20.80487],[-105.1954,20.80451],[-105.19604,20.80301],[-105.1961,20.8028],[-105.19477,20.80032],[-105.19442,20.80059],[-105.19415,20.80103],[-105.19401,20.80173],[-105.19346,20.80274],[-105.19347,20.80335],[-105.19327,20.80383],[-105.19306,20.80397],[-105.19291,20.80461],[-105.19281,20.80542],[-105.19204,20.80757],[-105.19187,20.80778],[-105.19185,20.80825],[-105.19176,20.80843],[-105.19101,20.80863],[-105.19056,20.80887],[-105.19003,20.80931],[-105.18954,20.81],[-105.18942,20.80998],[-105.18913,20.81031],[-105.18903,20.81059],[-105.18829,20.81105],[-105.18788,20.81153],[-105.18754,20.81119],[-105.18689,20.81156],[-105.18696,20.81188],[-105.18633,20.81206],[-105.18617,20.81278],[-105.18631,20.81295],[-105.1859,20.81406],[-105.18561,20.81435],[-105.18557,20.8145],[-105.18571,20.81478],[-105.18524,20.81551],[-105.18497,20.81658],[-105.18484,20.81694],[-105.18444,20.8173],[-105.18528,20.818],[-105.18653,20.81878],[-105.18692,20.81912],[-105.18946,20.82042],[-105.18977,20.82057],[-105.19005,20.82067],[-105.19216,20.82073],[-105.19243,20.82081],[-105.19367,20.82172],[-105.19378,20.82183],[-105.19482,20.82096],[-105.19497,20.82079],[-105.1952,20.82045],[-105.19574,20.81934],[-105.19687,20.81716],[-105.19823,20.81796],[-105.19767,20.81891],[-105.19864,20.8194],[-105.19752,20.82095],[-105.19845,20.82186],[-105.19949,20.82128],[-105.19973,20.82156],[-105.20026,20.82073],[-105.20179,20.81986],[-105.20325,20.81911],[-105.2028,20.81829],[-105.20363,20.81782],[-105.20286,20.81737],[-105.20279,20.81747],[-105.20193,20.81694],[-105.20186,20.81614],[-105.20111,20.81543],[-105.20025,20.81481],[-105.20007,20.8145],[-105.19975,20.81418],[-105.19846,20.81494],[-105.19824,20.81521],[-105.19701,20.81453],[-105.19709,20.81443],[-105.19659,20.8141]]},{"zona":"NUEVO VALLARTA_6_A","cluster":"NUEVO VALLARTA","p":[[-105.27385,20.73575],[-105.27522,20.73507],[-105.27503,20.73462],[-105.2735,20.73403],[-105.27345,20.734],[-105.27219,20.73354],[-105.27126,20.73324],[-105.27049,20.73301],[-105.27072,20.73223],[-105.27079,20.73189],[-105.2708,20.73169],[-105.2708,20.73147],[-105.27038,20.73134],[-105.2697,20.73102],[-105.26757,20.73018],[-105.26583,20.72973],[-105.26473,20.73272],[-105.2654,20.73353],[-105.26557,20.73402],[-105.26549,20.73491],[-105.26648,20.73517],[-105.2669,20.73522],[-105.26835,20.7354],[-105.26805,20.73699],[-105.26844,20.73702],[-105.26803,20.73847],[-105.26813,20.73864],[-105.27001,20.73768],[-105.27199,20.73669],[-105.27385,20.73575]]},{"zona":"NUEVO VALLARTA_5_A","cluster":"NUEVO VALLARTA","p":[[-105.21336,20.77532],[-105.2136,20.77549],[-105.21639,20.77561],[-105.21822,20.77571],[-105.21771,20.77462],[-105.21719,20.77345],[-105.21744,20.77335],[-105.21743,20.77331],[-105.21818,20.77306],[-105.21781,20.77192],[-105.21761,20.7714],[-105.21747,20.77148],[-105.21665,20.77178],[-105.21504,20.77239],[-105.2133,20.77304],[-105.21336,20.77333],[-105.21325,20.77415],[-105.21317,20.77433],[-105.21321,20.77513],[-105.21336,20.77532]]},{"zona":"NUEVO VALLARTA_4_A","cluster":"NUEVO VALLARTA","p":[[-105.25185,20.80226],[-105.25178,20.80218],[-105.25165,20.80201],[-105.25112,20.80218],[-105.25074,20.80218],[-105.25051,20.80189],[-105.25042,20.80179],[-105.25023,20.80174],[-105.24851,20.8017],[-105.24682,20.80171],[-105.24676,20.80149],[-105.24609,20.8012],[-105.24601,20.80113],[-105.24512,20.80011],[-105.24335,20.80046],[-105.24262,20.80143],[-105.24239,20.80128],[-105.24218,20.8028],[-105.2411,20.80413],[-105.24079,20.80412],[-105.24051,20.8045],[-105.24069,20.80472],[-105.24074,20.8049],[-105.24093,20.80514],[-105.24116,20.80531],[-105.24176,20.80656],[-105.24068,20.80662],[-105.23985,20.80664],[-105.23988,20.80747],[-105.23995,20.80769],[-105.24065,20.80747],[-105.24159,20.80746],[-105.24156,20.80834],[-105.24112,20.80842],[-105.2409,20.80904],[-105.24132,20.80928],[-105.24109,20.8099],[-105.2421,20.81053],[-105.24248,20.81034],[-105.24289,20.81096],[-105.24397,20.81059],[-105.2445,20.81118],[-105.24525,20.81228],[-105.2461,20.81371],[-105.24671,20.81455],[-105.24735,20.8153],[-105.24895,20.81431],[-105.25046,20.81331],[-105.25124,20.81377],[-105.25124,20.8134],[-105.25127,20.81299],[-105.25132,20.81269],[-105.2514,20.81249],[-105.25164,20.81197],[-105.25182,20.81158],[-105.25189,20.81146],[-105.25202,20.8113],[-105.25221,20.8111],[-105.25261,20.81075],[-105.25314,20.81029],[-105.25347,20.81002],[-105.25369,20.80983],[-105.25376,20.80972],[-105.25552,20.80755],[-105.25564,20.80742],[-105.25582,20.80728],[-105.25599,20.80719],[-105.25617,20.80711],[-105.25676,20.80691],[-105.25651,20.80634],[-105.25642,20.80613],[-105.25635,20.806],[-105.25626,20.80592],[-105.25615,20.80583],[-105.25603,20.80578],[-105.25579,20.80573],[-105.25511,20.80564],[-105.25484,20.80557],[-105.2547,20.80549],[-105.25368,20.80502],[-105.25342,20.80486],[-105.25327,20.80475],[-105.25318,20.80464],[-105.25307,20.80453],[-105.25231,20.80352],[-105.25218,20.80333],[-105.25206,20.80293],[-105.252,20.80268],[-105.25185,20.80226]]},{"zona":"NUEVO VALLARTA_3_A","cluster":"NUEVO VALLARTA","p":[[-105.29382,20.74979],[-105.29391,20.74993],[-105.29435,20.74993],[-105.29435,20.75012],[-105.29466,20.75013],[-105.29467,20.75019],[-105.29632,20.75032],[-105.29636,20.74964],[-105.2971,20.74979],[-105.29739,20.74924],[-105.29765,20.7487],[-105.29708,20.74841],[-105.29721,20.74807],[-105.29624,20.74786],[-105.2964,20.74691],[-105.29607,20.74684],[-105.29614,20.74648],[-105.2951,20.74609],[-105.29563,20.74583],[-105.29511,20.74553],[-105.29545,20.7449],[-105.29482,20.74445],[-105.29481,20.74298],[-105.29596,20.743],[-105.29597,20.74258],[-105.29611,20.74258],[-105.29608,20.74179],[-105.29496,20.74143],[-105.29353,20.74096],[-105.29345,20.74114],[-105.29334,20.74146],[-105.29311,20.74189],[-105.29297,20.74206],[-105.29291,20.74218],[-105.29289,20.74232],[-105.29292,20.74271],[-105.29294,20.74301],[-105.29296,20.7433],[-105.29297,20.7439],[-105.29167,20.74377],[-105.29165,20.74408],[-105.29151,20.74429],[-105.2914,20.74482],[-105.29139,20.74528],[-105.2912,20.7453],[-105.29107,20.74532],[-105.29094,20.74536],[-105.29086,20.74539],[-105.29096,20.74557],[-105.29104,20.74604],[-105.29049,20.7461],[-105.29055,20.74664],[-105.29059,20.74745],[-105.29099,20.74905],[-105.29171,20.74896],[-105.29141,20.74757],[-105.29223,20.74722],[-105.2934,20.74715],[-105.29336,20.74811],[-105.29333,20.74863],[-105.29355,20.74861],[-105.29357,20.74924],[-105.29377,20.74927],[-105.29384,20.74946],[-105.29388,20.74957],[-105.29382,20.74979]]},{"zona":"NUEVO VALLARTA_2_A","cluster":"NUEVO VALLARTA","p":[[-105.28256,20.71136],[-105.2825,20.71126],[-105.28113,20.71082],[-105.28073,20.71198],[-105.28155,20.71227],[-105.28158,20.71259],[-105.28113,20.71335],[-105.27963,20.71347],[-105.27966,20.7143],[-105.28018,20.71446],[-105.28111,20.7144],[-105.28116,20.71496],[-105.28121,20.71549],[-105.28106,20.71545],[-105.28101,20.71559],[-105.28151,20.71572],[-105.28122,20.71677],[-105.28111,20.71713],[-105.2811,20.71719],[-105.28114,20.71724],[-105.28191,20.71733],[-105.28188,20.71771],[-105.2816,20.71825],[-105.28224,20.71831],[-105.2822,20.7188],[-105.28349,20.71809],[-105.28332,20.71786],[-105.28343,20.71702],[-105.28319,20.71699],[-105.28332,20.71634],[-105.28348,20.71608],[-105.28348,20.71555],[-105.28342,20.71509],[-105.28433,20.71501],[-105.28436,20.71452],[-105.28455,20.71436],[-105.2847,20.714],[-105.28488,20.71351],[-105.28467,20.71309],[-105.28594,20.71244],[-105.2865,20.71114],[-105.2866,20.71025],[-105.28491,20.71012],[-105.2848,20.71072],[-105.28456,20.71201],[-105.28439,20.71196],[-105.28256,20.71136]]},{"zona":"NUEVO VALLARTA_A","cluster":"NUEVO VALLARTA","p":[[-105.26378,20.70375],[-105.26376,20.70454],[-105.2639,20.70458],[-105.26415,20.70472],[-105.26413,20.70568],[-105.26635,20.70654],[-105.26698,20.70574],[-105.26554,20.70492],[-105.265,20.70462],[-105.26416,20.70384],[-105.26378,20.70375]]},{"zona":"NUEVO VALLARTA","cluster":"NUEVO VALLARTA","p":[[-105.31774,20.73868],[-105.31756,20.73846],[-105.31714,20.73796],[-105.31678,20.73763],[-105.31655,20.7374],[-105.3162,20.73723],[-105.31564,20.73838],[-105.31692,20.73958],[-105.31774,20.73887],[-105.31774,20.73868]]},{"zona":"NUEVO VALLARTA","cluster":"NUEVO VALLARTA","p":[[-105.28676,20.71088],[-105.28682,20.71028],[-105.2873,20.7103],[-105.28789,20.71027],[-105.289,20.71017],[-105.28949,20.71013],[-105.29089,20.70999],[-105.29099,20.7104],[-105.29188,20.71029],[-105.29184,20.70979],[-105.29084,20.7099],[-105.28986,20.70999],[-105.28903,20.71008],[-105.2881,20.71016],[-105.28744,20.71018],[-105.28686,20.71015],[-105.28495,20.71001],[-105.28425,20.70994],[-105.28424,20.71004],[-105.28419,20.71048],[-105.2848,20.71051],[-105.28486,20.71012],[-105.2866,20.71025],[-105.28656,20.71087],[-105.28676,20.71088]]},{"zona":"NUEVO VALLARTA","cluster":"NUEVO VALLARTA","p":[[-105.3081,20.72127],[-105.3057,20.72234],[-105.30701,20.72536],[-105.3073,20.72584],[-105.30768,20.72638],[-105.30881,20.72788],[-105.30957,20.72882],[-105.30867,20.72945],[-105.30993,20.73108],[-105.31081,20.73046],[-105.31142,20.73124],[-105.31156,20.73149],[-105.31169,20.73186],[-105.31178,20.73226],[-105.31187,20.73299],[-105.31195,20.73361],[-105.31204,20.73397],[-105.31216,20.73424],[-105.31272,20.73491],[-105.3138,20.73617],[-105.31378,20.73654],[-105.31446,20.73722],[-105.31475,20.73671],[-105.3149,20.73676],[-105.31614,20.73717],[-105.31621,20.73723],[-105.31653,20.73739],[-105.31712,20.73794],[-105.31773,20.73867],[-105.31774,20.73888],[-105.318,20.73911],[-105.31809,20.73913],[-105.3182,20.73913],[-105.3199,20.74098],[-105.32011,20.74113],[-105.32147,20.74199],[-105.32313,20.7408],[-105.3209,20.73844],[-105.3178,20.7351],[-105.316,20.73288],[-105.3141,20.73059],[-105.3112,20.72637],[-105.30911,20.72304],[-105.3081,20.72127]]},{"zona":"NUEVO VALLARTA","cluster":"NUEVO VALLARTA","p":[[-105.29472,20.69878],[-105.29494,20.69966],[-105.29494,20.69997],[-105.29525,20.70073],[-105.29609,20.70233],[-105.29233,20.70366],[-105.29226,20.70434],[-105.29413,20.70929],[-105.29447,20.70943],[-105.29885,20.70894],[-105.29922,20.70944],[-105.29942,20.7102],[-105.29942,20.71055],[-105.3001,20.71161],[-105.30026,20.71259],[-105.30106,20.71446],[-105.30157,20.71567],[-105.30229,20.71658],[-105.30262,20.71767],[-105.30379,20.718],[-105.30571,20.72234],[-105.30811,20.72128],[-105.30689,20.71888],[-105.30546,20.71574],[-105.30471,20.71402],[-105.30391,20.71203],[-105.30241,20.70841],[-105.30158,20.70651],[-105.3008,20.70446],[-105.29946,20.70071],[-105.29915,20.69977],[-105.29874,20.69903],[-105.29855,20.69819],[-105.2976,20.69564],[-105.29669,20.69365],[-105.29598,20.69223],[-105.29493,20.69019],[-105.29413,20.69016],[-105.29382,20.69113],[-105.29363,20.69194],[-105.29354,20.69232],[-105.29355,20.69302],[-105.29341,20.69376],[-105.29322,20.69422],[-105.2932,20.69467],[-105.29389,20.69579],[-105.2946,20.69645],[-105.29476,20.69707],[-105.29458,20.69789],[-105.2947,20.69861],[-105.29472,20.69878]]},{"zona":"NUEVO VALLARTA","cluster":"NUEVO VALLARTA","p":[[-105.28381,20.67931],[-105.28354,20.67942],[-105.28339,20.6795],[-105.28247,20.67956],[-105.28202,20.67961],[-105.28134,20.67964],[-105.28078,20.67969],[-105.28044,20.67971],[-105.28012,20.67977],[-105.27995,20.67984],[-105.27975,20.68002],[-105.27964,20.68017],[-105.27955,20.6804],[-105.27948,20.68055],[-105.27939,20.6808],[-105.27936,20.68095],[-105.27941,20.68116],[-105.27934,20.68134],[-105.27916,20.68166],[-105.27853,20.68213],[-105.27747,20.68254],[-105.27664,20.68303],[-105.27609,20.6834],[-105.27573,20.68375],[-105.27549,20.68403],[-105.27445,20.68502],[-105.27416,20.68539],[-105.27394,20.68581],[-105.27381,20.68625],[-105.2736,20.68653],[-105.27324,20.6868],[-105.27281,20.68696],[-105.27231,20.68702],[-105.27169,20.68697],[-105.26997,20.68649],[-105.269,20.68622],[-105.26843,20.68616],[-105.26749,20.68623],[-105.26651,20.68638],[-105.26594,20.68659],[-105.26528,20.68696],[-105.26415,20.68798],[-105.26333,20.68961],[-105.26065,20.6937],[-105.26406,20.69519],[-105.26459,20.69544],[-105.26464,20.69544],[-105.26519,20.69574],[-105.26504,20.69594],[-105.26542,20.69629],[-105.26554,20.6967],[-105.26488,20.69733],[-105.26438,20.6975],[-105.26449,20.69975],[-105.26533,20.70003],[-105.26496,20.70086],[-105.26472,20.70077],[-105.26432,20.70076],[-105.26427,20.70186],[-105.26378,20.70351],[-105.26377,20.70376],[-105.26416,20.70384],[-105.265,20.70461],[-105.26668,20.70557],[-105.26699,20.70574],[-105.26635,20.70654],[-105.26956,20.70821],[-105.27254,20.70922],[-105.27193,20.70955],[-105.27154,20.70976],[-105.27093,20.71008],[-105.27036,20.71036],[-105.27006,20.71052],[-105.26979,20.71065],[-105.26965,20.71074],[-105.26953,20.71082],[-105.26946,20.71087],[-105.26941,20.71092],[-105.26934,20.71103],[-105.26915,20.7114],[-105.269,20.71176],[-105.26889,20.712],[-105.26879,20.71226],[-105.26872,20.71243],[-105.26859,20.7127],[-105.26846,20.71297],[-105.26833,20.71328],[-105.26818,20.71355],[-105.26811,20.71373],[-105.26799,20.714],[-105.26793,20.71416],[-105.26782,20.71438],[-105.2677,20.71464],[-105.26757,20.71488],[-105.26751,20.71503],[-105.26746,20.71518],[-105.26732,20.71554],[-105.2671,20.71605],[-105.26696,20.71642],[-105.26685,20.71663],[-105.26668,20.7168],[-105.26654,20.71693],[-105.26639,20.71701],[-105.26628,20.71709],[-105.26622,20.71715],[-105.2662,20.71722],[-105.26623,20.71734],[-105.26631,20.71756],[-105.26632,20.7177],[-105.27057,20.72005],[-105.27122,20.72059],[-105.27137,20.72085],[-105.27037,20.72203],[-105.2704,20.72316],[-105.27078,20.72312],[-105.27076,20.72325],[-105.2706,20.72351],[-105.27061,20.72429],[-105.27081,20.7243],[-105.27201,20.72446],[-105.27256,20.72455],[-105.27256,20.72462],[-105.27309,20.72451],[-105.27307,20.72513],[-105.27307,20.72519],[-105.27307,20.72522],[-105.2737,20.72526],[-105.27361,20.72635],[-105.27402,20.72635],[-105.27403,20.72622],[-105.27427,20.72623],[-105.27451,20.72623],[-105.27506,20.72628],[-105.27514,20.72628],[-105.2751,20.7266],[-105.27506,20.72695],[-105.27501,20.72734],[-105.27497,20.7277],[-105.27494,20.72805],[-105.2749,20.72841],[-105.27485,20.72879],[-105.27555,20.7289],[-105.27722,20.72923],[-105.27704,20.73059],[-105.27632,20.73042],[-105.27622,20.73039],[-105.27579,20.73027],[-105.27541,20.73017],[-105.27501,20.73005],[-105.27471,20.73088],[-105.27459,20.73118],[-105.27454,20.73129],[-105.2732,20.73089],[-105.2725,20.73069],[-105.27227,20.73133],[-105.27221,20.73151],[-105.27201,20.73204],[-105.27201,20.73205],[-105.27172,20.73286],[-105.27171,20.73289],[-105.27152,20.73282],[-105.27135,20.7331],[-105.27125,20.73324],[-105.27152,20.73333],[-105.2716,20.73335],[-105.27226,20.73356],[-105.27234,20.73359],[-105.2728,20.73376],[-105.27288,20.73379],[-105.27344,20.734],[-105.27348,20.73402],[-105.27351,20.73404],[-105.27565,20.73486],[-105.27575,20.73481],[-105.27589,20.73473],[-105.27613,20.73487],[-105.27704,20.73525],[-105.27665,20.7362],[-105.27637,20.737],[-105.27669,20.73715],[-105.27707,20.73731],[-105.27746,20.73746],[-105.27694,20.73884],[-105.27911,20.73861],[-105.28321,20.73801],[-105.28335,20.73793],[-105.28343,20.73805],[-105.28369,20.73828],[-105.28383,20.73842],[-105.28415,20.73861],[-105.28463,20.73933],[-105.28486,20.73966],[-105.28519,20.73958],[-105.2856,20.73949],[-105.28603,20.7394],[-105.2856,20.73876],[-105.28588,20.73859],[-105.28539,20.73788],[-105.28478,20.73698],[-105.28426,20.73611],[-105.28452,20.73632],[-105.2853,20.73694],[-105.28544,20.73705],[-105.28564,20.73722],[-105.2859,20.73743],[-105.28604,20.73757],[-105.28621,20.73773],[-105.28627,20.73775],[-105.28638,20.73773],[-105.28742,20.73694],[-105.28826,20.73791],[-105.28841,20.7378],[-105.2887,20.73815],[-105.28878,20.73809],[-105.28908,20.73846],[-105.28917,20.73841],[-105.28944,20.73874],[-105.28922,20.73893],[-105.28952,20.73932],[-105.28977,20.73913],[-105.29015,20.7395],[-105.28988,20.73966],[-105.2906,20.74045],[-105.29082,20.7404],[-105.29119,20.74029],[-105.29142,20.74024],[-105.29166,20.7402],[-105.2918,20.74017],[-105.29222,20.74006],[-105.29318,20.73983],[-105.2939,20.73966],[-105.29211,20.73877],[-105.29139,20.73841],[-105.29125,20.73834],[-105.29063,20.73825],[-105.29029,20.73804],[-105.28999,20.73771],[-105.29053,20.73736],[-105.29091,20.73714],[-105.29042,20.73698],[-105.2904,20.73695],[-105.29037,20.73693],[-105.29007,20.73683],[-105.29033,20.73616],[-105.29062,20.73625],[-105.29073,20.73599],[-105.29015,20.7358],[-105.28974,20.73691],[-105.28964,20.73718],[-105.28865,20.73619],[-105.28907,20.73519],[-105.28936,20.73456],[-105.28873,20.7343],[-105.28878,20.73378],[-105.28866,20.73323],[-105.28855,20.73274],[-105.28841,20.73266],[-105.28839,20.73264],[-105.28851,20.73256],[-105.28874,20.73282],[-105.28873,20.73284],[-105.28873,20.73285],[-105.28874,20.73288],[-105.28875,20.7329],[-105.28877,20.73291],[-105.28878,20.73291],[-105.28879,20.73291],[-105.28882,20.73291],[-105.28884,20.7329],[-105.28885,20.73289],[-105.28886,20.73286],[-105.28885,20.73283],[-105.28896,20.73297],[-105.28933,20.73303],[-105.28947,20.73305],[-105.28953,20.73301],[-105.28925,20.73236],[-105.28866,20.7313],[-105.29041,20.73132],[-105.29197,20.73],[-105.29052,20.72912],[-105.29008,20.72974],[-105.28849,20.72896],[-105.28876,20.72864],[-105.28894,20.72841],[-105.28926,20.72794],[-105.28937,20.72771],[-105.2894,20.72761],[-105.28755,20.72721],[-105.28769,20.72721],[-105.28795,20.72717],[-105.28811,20.72707],[-105.28827,20.72692],[-105.28837,20.72677],[-105.28841,20.72659],[-105.28839,20.72642],[-105.28836,20.72627],[-105.28829,20.72613],[-105.28813,20.72599],[-105.28787,20.72588],[-105.28768,20.72585],[-105.28751,20.72585],[-105.28736,20.7259],[-105.28724,20.72598],[-105.28703,20.72598],[-105.28674,20.72599],[-105.28632,20.72598],[-105.28649,20.72517],[-105.28465,20.72459],[-105.28462,20.72455],[-105.28471,20.72442],[-105.28481,20.7243],[-105.28491,20.72417],[-105.28498,20.72406],[-105.28505,20.72398],[-105.28511,20.7239],[-105.28514,20.7238],[-105.28518,20.72322],[-105.28518,20.72308],[-105.28518,20.72297],[-105.28518,20.72237],[-105.28519,20.72233],[-105.28657,20.72207],[-105.28656,20.72201],[-105.28653,20.72179],[-105.2865,20.72164],[-105.28625,20.71991],[-105.28616,20.71935],[-105.286,20.71945],[-105.28596,20.7195],[-105.28586,20.71962],[-105.28578,20.71973],[-105.28573,20.71979],[-105.28518,20.71995],[-105.28468,20.72003],[-105.28451,20.72007],[-105.2843,20.72057],[-105.28415,20.72069],[-105.28398,20.72094],[-105.28389,20.72123],[-105.28387,20.72131],[-105.28376,20.72138],[-105.28367,20.72144],[-105.28345,20.72148],[-105.28335,20.72155],[-105.28335,20.72163],[-105.28329,20.72264],[-105.28242,20.72278],[-105.28235,20.72374],[-105.28348,20.72437],[-105.28343,20.72504],[-105.28045,20.72539],[-105.28042,20.7253],[-105.27965,20.72297],[-105.27956,20.7227],[-105.27938,20.72219],[-105.27929,20.72196],[-105.27928,20.72191],[-105.27886,20.72064],[-105.27859,20.71986],[-105.27742,20.71654],[-105.27635,20.71339],[-105.27627,20.71316],[-105.27607,20.71257],[-105.27596,20.71228],[-105.27593,20.71218],[-105.27584,20.71192],[-105.2756,20.71124],[-105.27555,20.71105],[-105.2755,20.71085],[-105.27526,20.71016],[-105.27498,20.70932],[-105.27464,20.70833],[-105.2743,20.70843],[-105.27385,20.70859],[-105.27352,20.70859],[-105.27249,20.70824],[-105.27276,20.70776],[-105.27171,20.70699],[-105.27038,20.70556],[-105.27131,20.70448],[-105.27328,20.7051],[-105.27346,20.70497],[-105.27329,20.70435],[-105.27326,20.70399],[-105.27331,20.70368],[-105.27345,20.70324],[-105.27461,20.70215],[-105.27614,20.7004],[-105.27617,20.70035],[-105.27619,20.70038],[-105.27759,20.70199],[-105.27616,20.70343],[-105.27713,20.70475],[-105.27602,20.70536],[-105.27676,20.70759],[-105.27721,20.70706],[-105.27908,20.70572],[-105.27948,20.70646],[-105.28038,20.70822],[-105.28275,20.70656],[-105.28321,20.70684],[-105.28341,20.70722],[-105.28622,20.7076],[-105.28624,20.70653],[-105.2881,20.70628],[-105.28817,20.70422],[-105.29139,20.70349],[-105.2916,20.70346],[-105.29192,20.70328],[-105.29211,20.70312],[-105.29232,20.70288],[-105.29249,20.70253],[-105.29314,20.7012],[-105.29321,20.70099],[-105.29324,20.70071],[-105.29321,20.70051],[-105.29316,20.70032],[-105.29308,20.70014],[-105.29298,20.7],[-105.29282,20.69987],[-105.29252,20.69978],[-105.29194,20.69962],[-105.29244,20.69926],[-105.29265,20.69911],[-105.29276,20.69897],[-105.29298,20.69886],[-105.29309,20.69883],[-105.29418,20.69878],[-105.29419,20.69863],[-105.29412,20.69802],[-105.29406,20.69691],[-105.29323,20.69629],[-105.29302,20.69552],[-105.29266,20.69505],[-105.29208,20.69538],[-105.29201,20.69482],[-105.29268,20.69437],[-105.29278,20.69329],[-105.29277,20.69274],[-105.29249,20.69256],[-105.29235,20.6926],[-105.29224,20.69266],[-105.29216,20.69274],[-105.29209,20.69284],[-105.29205,20.69297],[-105.29209,20.69305],[-105.2921,20.6931],[-105.29199,20.69326],[-105.29188,20.69325],[-105.29128,20.69219],[-105.29118,20.69213],[-105.29097,20.69206],[-105.29087,20.69204],[-105.29083,20.69204],[-105.2908,20.69206],[-105.29047,20.69246],[-105.28981,20.69323],[-105.28988,20.69377],[-105.28958,20.69384],[-105.28939,20.69336],[-105.2893,20.69318],[-105.28955,20.69289],[-105.28957,20.69279],[-105.28952,20.69272],[-105.28951,20.69265],[-105.28953,20.69263],[-105.28969,20.69253],[-105.28993,20.69235],[-105.29033,20.69211],[-105.29039,20.69199],[-105.29106,20.6913],[-105.29111,20.6912],[-105.29111,20.69111],[-105.29108,20.691],[-105.29097,20.69088],[-105.29095,20.69083],[-105.29093,20.69079],[-105.29088,20.69078],[-105.29032,20.69082],[-105.28984,20.69149],[-105.28957,20.69133],[-105.28946,20.69103],[-105.2895,20.69074],[-105.28958,20.69061],[-105.28963,20.69055],[-105.28964,20.69048],[-105.28958,20.69035],[-105.28949,20.68996],[-105.28941,20.68974],[-105.28865,20.68946],[-105.28829,20.68896],[-105.28828,20.68888],[-105.28814,20.68863],[-105.28797,20.68845],[-105.28796,20.68835],[-105.2879,20.6881],[-105.2872,20.68846],[-105.28687,20.6886],[-105.28681,20.68867],[-105.28678,20.68875],[-105.28675,20.68881],[-105.28667,20.68886],[-105.28663,20.6888],[-105.28657,20.68876],[-105.2865,20.68873],[-105.28642,20.68874],[-105.28545,20.68921],[-105.28509,20.68939],[-105.285,20.68935],[-105.2849,20.68932],[-105.28482,20.68934],[-105.28477,20.68935],[-105.2847,20.6894],[-105.2846,20.68936],[-105.28459,20.68927],[-105.28455,20.68921],[-105.28448,20.68915],[-105.28438,20.68909],[-105.28431,20.68907],[-105.28426,20.68907],[-105.28435,20.68891],[-105.28442,20.68875],[-105.28448,20.68859],[-105.28451,20.68844],[-105.28455,20.68769],[-105.28456,20.68705],[-105.28455,20.68681],[-105.28457,20.68659],[-105.28459,20.68648],[-105.28464,20.68632],[-105.28469,20.68623],[-105.28474,20.6861],[-105.28475,20.68602],[-105.28472,20.68593],[-105.28512,20.68579],[-105.2851,20.68574],[-105.28514,20.68571],[-105.28505,20.68552],[-105.28506,20.68546],[-105.28542,20.68526],[-105.28548,20.68517],[-105.28748,20.68421],[-105.28712,20.68393],[-105.28692,20.68395],[-105.28675,20.68387],[-105.28661,20.68368],[-105.28669,20.68339],[-105.28658,20.68331],[-105.28649,20.68293],[-105.28644,20.68289],[-105.28641,20.68281],[-105.28638,20.68275],[-105.2864,20.68242],[-105.28654,20.68239],[-105.28662,20.6824],[-105.28705,20.6824],[-105.28712,20.68227],[-105.28718,20.68218],[-105.28728,20.68206],[-105.28743,20.68203],[-105.28752,20.68201],[-105.2877,20.68193],[-105.28784,20.68184],[-105.2879,20.68181],[-105.28831,20.68169],[-105.28793,20.68062],[-105.28846,20.68037],[-105.28772,20.67918],[-105.2876,20.67895],[-105.28748,20.67863],[-105.28746,20.67852],[-105.28755,20.67841],[-105.28753,20.67834],[-105.28748,20.67828],[-105.28737,20.67823],[-105.28731,20.67821],[-105.287,20.67728],[-105.28704,20.67716],[-105.28684,20.67636],[-105.28668,20.6758],[-105.28658,20.6756],[-105.28644,20.67546],[-105.28627,20.67537],[-105.28611,20.67531],[-105.28595,20.67531],[-105.28578,20.67534],[-105.28557,20.67542],[-105.2854,20.67555],[-105.28524,20.67573],[-105.28516,20.6759],[-105.28513,20.67611],[-105.28513,20.67636],[-105.28513,20.67655],[-105.28507,20.67679],[-105.28483,20.67729],[-105.28469,20.67778],[-105.28461,20.67816],[-105.28455,20.67841],[-105.28451,20.67862],[-105.2844,20.67882],[-105.28416,20.6791],[-105.28399,20.67923],[-105.28381,20.67931]]},{"zona":"AMPLIACION MARINA 3","cluster":"MARINA","p":[[-105.22606,20.71823],[-105.22561,20.71777],[-105.22756,20.71685],[-105.22853,20.7178],[-105.22937,20.71707],[-105.22967,20.71672],[-105.22918,20.71624],[-105.22908,20.71611],[-105.22916,20.71604],[-105.22927,20.71595],[-105.22935,20.71587],[-105.22946,20.71571],[-105.22961,20.71579],[-105.23054,20.71464],[-105.2296,20.71399],[-105.22907,20.71444],[-105.22881,20.71469],[-105.22869,20.71481],[-105.22868,20.71487],[-105.22834,20.7153],[-105.22819,20.71612],[-105.22483,20.71618],[-105.22465,20.71603],[-105.22563,20.71531],[-105.22506,20.71511],[-105.22402,20.7141],[-105.2236,20.71425],[-105.22274,20.71471],[-105.22243,20.71487],[-105.22222,20.71491],[-105.22197,20.71507],[-105.22173,20.71529],[-105.22162,20.71541],[-105.22134,20.7156],[-105.22117,20.71573],[-105.22053,20.71611],[-105.22241,20.71808],[-105.22283,20.71855],[-105.22323,20.71895],[-105.22455,20.72029],[-105.22644,20.71862],[-105.22606,20.71823]]},{"zona":"AMPLIACION MARINA 2_A","cluster":"MARINA","p":[[-105.18187,20.67231],[-105.18343,20.66869],[-105.18355,20.6684],[-105.18322,20.66748],[-105.18283,20.66712],[-105.1821,20.66698],[-105.18141,20.66717],[-105.18083,20.66842],[-105.18107,20.66926],[-105.18035,20.67107],[-105.18123,20.67137],[-105.18087,20.67237],[-105.18187,20.67231]]},{"zona":"AMPLIACION MARINA 2","cluster":"MARINA","p":[[-105.18013,20.67243],[-105.17952,20.673],[-105.17845,20.67365],[-105.17808,20.67477],[-105.17802,20.6751],[-105.17803,20.67535],[-105.17816,20.67554],[-105.18086,20.67658],[-105.18086,20.67696],[-105.18242,20.67732],[-105.18444,20.67807],[-105.18422,20.67856],[-105.18524,20.67902],[-105.18597,20.67917],[-105.18728,20.67986],[-105.18812,20.67943],[-105.18818,20.67922],[-105.18854,20.67762],[-105.18848,20.67639],[-105.18848,20.67577],[-105.18864,20.67528],[-105.18949,20.67573],[-105.19003,20.6762],[-105.19052,20.67641],[-105.19162,20.67642],[-105.19253,20.67641],[-105.19331,20.67668],[-105.19428,20.6765],[-105.19499,20.67755],[-105.19547,20.67601],[-105.19604,20.67448],[-105.19702,20.6742],[-105.19686,20.67146],[-105.19305,20.67171],[-105.19075,20.67183],[-105.18796,20.67199],[-105.18619,20.67211],[-105.18606,20.67209],[-105.18378,20.67224],[-105.18277,20.6723],[-105.18265,20.67225],[-105.18186,20.67231],[-105.18087,20.67237],[-105.18036,20.67238],[-105.18013,20.67243]]},{"zona":"AMPLIACION MARINA","cluster":"MARINA","p":[[-105.24112,20.64394],[-105.24044,20.64485],[-105.2402,20.64514],[-105.24062,20.64596],[-105.24071,20.64617],[-105.24104,20.64595],[-105.24126,20.64594],[-105.2415,20.64583],[-105.24143,20.64566],[-105.24155,20.64566],[-105.24176,20.64556],[-105.24169,20.64514],[-105.24161,20.64475],[-105.24158,20.64457],[-105.24141,20.64425],[-105.24112,20.64394]]},{"zona":"AMPLIACION MARINA","cluster":"MARINA","p":[[-105.2433,20.64908],[-105.2429,20.64823],[-105.24168,20.6486],[-105.24203,20.64948],[-105.2433,20.64908]]},{"zona":"AMPLIACION MARINA","cluster":"MARINA","p":[[-105.2506,20.66233],[-105.25034,20.66215],[-105.25007,20.66253],[-105.25037,20.66271],[-105.2506,20.66233]]},{"zona":"AMPLIACION MARINA","cluster":"MARINA","p":[[-105.25447,20.6598],[-105.25315,20.66192],[-105.25464,20.6627],[-105.25598,20.66051],[-105.25447,20.6598]]},{"zona":"AMPLIACION MARINA","cluster":"MARINA","p":[[-105.25398,20.66762],[-105.25389,20.66775],[-105.25387,20.66798],[-105.25432,20.66804],[-105.25486,20.66705],[-105.25445,20.66685],[-105.25398,20.66762]]},{"zona":"AMPLIACION MARINA","cluster":"MARINA","p":[[-105.25427,20.67017],[-105.25412,20.67014],[-105.25406,20.67009],[-105.25411,20.66988],[-105.25398,20.66992],[-105.25387,20.66981],[-105.25389,20.66973],[-105.25401,20.66967],[-105.25422,20.66915],[-105.25386,20.66887],[-105.25366,20.66902],[-105.25336,20.66914],[-105.25319,20.66924],[-105.25297,20.66941],[-105.25287,20.66949],[-105.25401,20.67103],[-105.25434,20.67084],[-105.25436,20.67026],[-105.25427,20.67017]]},{"zona":"AMPLIACION MARINA","cluster":"MARINA","p":[[-105.24989,20.66666],[-105.24983,20.66661],[-105.24973,20.66667],[-105.2496,20.66694],[-105.24946,20.66726],[-105.24933,20.66756],[-105.24912,20.66764],[-105.24906,20.66804],[-105.24909,20.66815],[-105.24922,20.66834],[-105.24952,20.6684],[-105.24962,20.6684],[-105.25025,20.66823],[-105.25009,20.66777],[-105.25065,20.66755],[-105.25049,20.66707],[-105.25027,20.66712],[-105.25007,20.66709],[-105.24976,20.66698],[-105.24989,20.66666]]},{"zona":"MARINA_6_A","cluster":"MARINA","p":[[-105.15684,20.76693],[-105.15622,20.76687],[-105.15573,20.76662],[-105.15562,20.76678],[-105.15517,20.76681],[-105.15491,20.76703],[-105.1542,20.76806],[-105.15494,20.76851],[-105.15431,20.7695],[-105.15332,20.76913],[-105.15293,20.76896],[-105.15256,20.7688],[-105.15237,20.76871],[-105.1522,20.76938],[-105.15222,20.76972],[-105.15239,20.76998],[-105.15252,20.77008],[-105.1526,20.77044],[-105.15235,20.77088],[-105.15215,20.77156],[-105.15203,20.77164],[-105.15196,20.77206],[-105.15251,20.77256],[-105.1526,20.77274],[-105.15226,20.7731],[-105.15211,20.77323],[-105.15206,20.77341],[-105.15246,20.77357],[-105.15327,20.77347],[-105.15339,20.7738],[-105.15419,20.77406],[-105.15404,20.77442],[-105.15377,20.77522],[-105.15425,20.77588],[-105.15399,20.7764],[-105.15341,20.77753],[-105.1527,20.7787],[-105.15199,20.77988],[-105.15148,20.78091],[-105.15109,20.78208],[-105.14972,20.782],[-105.15002,20.78329],[-105.15023,20.78463],[-105.15131,20.78445],[-105.15198,20.78438],[-105.15195,20.78391],[-105.15237,20.78394],[-105.15238,20.78374],[-105.15268,20.78381],[-105.15313,20.78157],[-105.15235,20.78129],[-105.15267,20.78068],[-105.15391,20.78051],[-105.15451,20.77994],[-105.15424,20.77981],[-105.15502,20.77835],[-105.15538,20.7785],[-105.15613,20.77786],[-105.15635,20.77643],[-105.1564,20.77527],[-105.15681,20.775],[-105.15716,20.77475],[-105.15572,20.77291],[-105.1565,20.7718],[-105.15819,20.76953],[-105.16017,20.76686],[-105.16069,20.76609],[-105.16076,20.766],[-105.16084,20.76556],[-105.16135,20.7647],[-105.16191,20.7641],[-105.16254,20.76374],[-105.1629,20.76336],[-105.16348,20.76302],[-105.164,20.76286],[-105.1646,20.76235],[-105.16497,20.76194],[-105.16521,20.76191],[-105.16588,20.76085],[-105.16615,20.76045],[-105.16522,20.76017],[-105.16474,20.76005],[-105.16434,20.75997],[-105.16415,20.76011],[-105.16324,20.76006],[-105.16248,20.75931],[-105.16099,20.76065],[-105.16039,20.76058],[-105.15976,20.76127],[-105.15894,20.76101],[-105.15869,20.76111],[-105.15804,20.76077],[-105.15782,20.76063],[-105.15766,20.76034],[-105.15832,20.76001],[-105.15866,20.7598],[-105.15894,20.75951],[-105.15985,20.75888],[-105.1599,20.7582],[-105.16062,20.75794],[-105.16118,20.75739],[-105.16176,20.75718],[-105.16133,20.75567],[-105.16116,20.75508],[-105.16075,20.7551],[-105.1607,20.75462],[-105.15915,20.75461],[-105.15844,20.75423],[-105.15865,20.75342],[-105.15836,20.75282],[-105.15795,20.75198],[-105.15776,20.75195],[-105.15788,20.7507],[-105.15841,20.74504],[-105.1552,20.74495],[-105.15528,20.74405],[-105.15267,20.74393],[-105.15214,20.74442],[-105.15193,20.7448],[-105.15067,20.74445],[-105.15014,20.74557],[-105.15004,20.74575],[-105.15004,20.7462],[-105.15007,20.74662],[-105.15068,20.74694],[-105.15109,20.74657],[-105.15188,20.74666],[-105.15269,20.7471],[-105.15296,20.74659],[-105.15392,20.74693],[-105.15376,20.74739],[-105.15534,20.748],[-105.15545,20.74775],[-105.15558,20.74749],[-105.15582,20.74719],[-105.1562,20.74719],[-105.15725,20.74726],[-105.15717,20.74793],[-105.15725,20.74821],[-105.15717,20.74847],[-105.15713,20.74892],[-105.15612,20.74883],[-105.1558,20.74993],[-105.15571,20.75017],[-105.1556,20.75077],[-105.1556,20.75115],[-105.15434,20.75101],[-105.15318,20.75085],[-105.15313,20.75116],[-105.15303,20.7514],[-105.15259,20.7518],[-105.15248,20.75189],[-105.15229,20.75202],[-105.15218,20.75206],[-105.15184,20.75226],[-105.15155,20.75249],[-105.15142,20.75266],[-105.15117,20.75296],[-105.15142,20.75305],[-105.15161,20.75312],[-105.15176,20.75314],[-105.15218,20.75304],[-105.15269,20.75328],[-105.15377,20.7541],[-105.1563,20.75384],[-105.15683,20.75436],[-105.15661,20.75602],[-105.15653,20.75641],[-105.15585,20.75726],[-105.15496,20.75666],[-105.15471,20.75703],[-105.15414,20.75787],[-105.15403,20.75828],[-105.15394,20.75886],[-105.15681,20.76052],[-105.15644,20.76105],[-105.1569,20.76173],[-105.15759,20.76269],[-105.1581,20.76352],[-105.15876,20.76456],[-105.15912,20.76538],[-105.15952,20.76564],[-105.15926,20.76585],[-105.15785,20.76712],[-105.15696,20.76671],[-105.15684,20.76693]]},{"zona":"MARINA_5_A","cluster":"MARINA","p":[[-105.16733,20.73551],[-105.16674,20.7355],[-105.16619,20.73549],[-105.16603,20.73604],[-105.1658,20.73622],[-105.16555,20.73708],[-105.16256,20.73618],[-105.16149,20.73591],[-105.15996,20.73558],[-105.15974,20.7355],[-105.15993,20.73393],[-105.16007,20.73208],[-105.15972,20.73178],[-105.16012,20.72746],[-105.1591,20.72719],[-105.15884,20.72718],[-105.15806,20.72693],[-105.15663,20.72635],[-105.15606,20.72603],[-105.15585,20.726],[-105.15536,20.72613],[-105.15452,20.72615],[-105.15388,20.72618],[-105.15356,20.7261],[-105.15225,20.72643],[-105.15233,20.72667],[-105.15282,20.72707],[-105.15242,20.72778],[-105.1521,20.72893],[-105.15135,20.72924],[-105.15097,20.7296],[-105.15057,20.73014],[-105.14992,20.73037],[-105.14945,20.73078],[-105.14873,20.73132],[-105.14778,20.73192],[-105.14751,20.73172],[-105.14718,20.73155],[-105.14548,20.73207],[-105.14564,20.73248],[-105.1453,20.73265],[-105.14529,20.73307],[-105.14516,20.73331],[-105.14479,20.73343],[-105.1448,20.73439],[-105.14474,20.73484],[-105.14469,20.73507],[-105.14509,20.73544],[-105.14584,20.73543],[-105.14647,20.73547],[-105.14647,20.73598],[-105.14695,20.73597],[-105.14742,20.73598],[-105.148,20.73605],[-105.14805,20.73586],[-105.15019,20.73583],[-105.15115,20.73564],[-105.15145,20.73549],[-105.15185,20.73539],[-105.15224,20.7354],[-105.15314,20.73474],[-105.15367,20.73453],[-105.15376,20.73382],[-105.15397,20.73333],[-105.15415,20.73243],[-105.15656,20.73278],[-105.15625,20.73438],[-105.15769,20.73414],[-105.15865,20.73412],[-105.15833,20.73588],[-105.15765,20.73589],[-105.15667,20.73593],[-105.15656,20.73593],[-105.156,20.73556],[-105.15619,20.73476],[-105.1555,20.73494],[-105.1548,20.73497],[-105.15439,20.73498],[-105.15359,20.73505],[-105.15336,20.73644],[-105.15565,20.73705],[-105.15555,20.73749],[-105.15751,20.73766],[-105.15814,20.73758],[-105.15752,20.74007],[-105.15843,20.74036],[-105.15871,20.74034],[-105.15867,20.74107],[-105.16018,20.74093],[-105.16042,20.74237],[-105.16014,20.74252],[-105.16005,20.7433],[-105.16087,20.74324],[-105.16116,20.74309],[-105.16205,20.74281],[-105.16267,20.74296],[-105.16334,20.74276],[-105.16377,20.74249],[-105.16404,20.74226],[-105.16411,20.7419],[-105.16422,20.74161],[-105.16377,20.74131],[-105.16297,20.74082],[-105.16217,20.74061],[-105.16189,20.73945],[-105.16183,20.73876],[-105.16168,20.7384],[-105.16197,20.73689],[-105.16384,20.73744],[-105.16535,20.73782],[-105.16526,20.73867],[-105.16518,20.73909],[-105.1652,20.7392],[-105.16514,20.73982],[-105.165,20.74099],[-105.16502,20.74107],[-105.16521,20.74117],[-105.16648,20.74152],[-105.16735,20.74166],[-105.16923,20.74183],[-105.16959,20.7405],[-105.16994,20.73885],[-105.17044,20.73643],[-105.17006,20.73597],[-105.17,20.73576],[-105.16974,20.73535],[-105.1694,20.73535],[-105.16883,20.73541],[-105.16806,20.73551],[-105.16769,20.73558],[-105.16733,20.73551]]},{"zona":"MARINA_4_A","cluster":"MARINA","p":[[-105.18934,20.67191],[-105.1893,20.67132],[-105.18955,20.6713],[-105.19133,20.66793],[-105.19062,20.66757],[-105.19055,20.66755],[-105.18858,20.6671],[-105.18586,20.66643],[-105.18582,20.66638],[-105.18541,20.66649],[-105.18521,20.66647],[-105.18434,20.66616],[-105.18402,20.66635],[-105.18398,20.6666],[-105.1837,20.66692],[-105.18334,20.66721],[-105.18321,20.66728],[-105.18326,20.66746],[-105.18361,20.66824],[-105.18347,20.66917],[-105.18304,20.6699],[-105.18214,20.67174],[-105.18186,20.67231],[-105.18265,20.67225],[-105.18277,20.67231],[-105.18608,20.67209],[-105.1862,20.67211],[-105.18934,20.67191]]},{"zona":"MARINA_3_A","cluster":"MARINA","p":[[-105.21582,20.72287],[-105.21607,20.72272],[-105.21689,20.72205],[-105.21761,20.72142],[-105.21854,20.72065],[-105.21858,20.72058],[-105.21836,20.72059],[-105.21719,20.72051],[-105.21683,20.72049],[-105.21605,20.7206],[-105.21574,20.72062],[-105.21554,20.72061],[-105.21518,20.72049],[-105.2154,20.72028],[-105.21607,20.71973],[-105.2173,20.71874],[-105.21618,20.71779],[-105.2157,20.71715],[-105.2146,20.71799],[-105.21362,20.71874],[-105.21415,20.71922],[-105.21374,20.71963],[-105.21434,20.72008],[-105.21476,20.72037],[-105.21491,20.72041],[-105.2148,20.7211],[-105.21475,20.72124],[-105.2149,20.72134],[-105.21469,20.72171],[-105.21428,20.72215],[-105.2154,20.72315],[-105.21582,20.72287]]},{"zona":"MARINA_2_A","cluster":"MARINA","p":[[-105.2134,20.69502],[-105.21342,20.69427],[-105.21461,20.69364],[-105.21355,20.69336],[-105.21365,20.69313],[-105.21219,20.69221],[-105.21095,20.69291],[-105.2097,20.69272],[-105.208,20.69111],[-105.20797,20.69083],[-105.20862,20.68985],[-105.20592,20.68965],[-105.20461,20.68969],[-105.20472,20.69031],[-105.20472,20.69056],[-105.20376,20.69115],[-105.20341,20.69112],[-105.20149,20.69381],[-105.20114,20.69376],[-105.20077,20.69393],[-105.20005,20.69514],[-105.20206,20.69646],[-105.20255,20.69672],[-105.20362,20.69671],[-105.20437,20.69752],[-105.20615,20.69785],[-105.20793,20.6972],[-105.20884,20.69695],[-105.20934,20.69703],[-105.2105,20.69767],[-105.21105,20.69723],[-105.21166,20.69761],[-105.2129,20.69621],[-105.21301,20.69592],[-105.2134,20.69502]]},{"zona":"MARINA_A","cluster":"MARINA","p":[[-105.246,20.67611],[-105.2473,20.67571],[-105.24857,20.6769],[-105.24983,20.67575],[-105.24909,20.67506],[-105.24875,20.67516],[-105.24827,20.67332],[-105.24793,20.67205],[-105.24752,20.67066],[-105.24914,20.67009],[-105.24786,20.66712],[-105.24731,20.66728],[-105.24775,20.66846],[-105.24635,20.66892],[-105.24646,20.66925],[-105.24549,20.66951],[-105.24569,20.6709],[-105.24479,20.67095],[-105.2451,20.67269],[-105.24499,20.67289],[-105.245,20.67459],[-105.2449,20.67566],[-105.24465,20.67574],[-105.24489,20.67639],[-105.24232,20.6772],[-105.24213,20.67661],[-105.24092,20.67696],[-105.24074,20.67632],[-105.2388,20.67685],[-105.23919,20.67818],[-105.23926,20.67824],[-105.24294,20.67712],[-105.24556,20.67627],[-105.246,20.67611]]},{"zona":"MARINA","cluster":"MARINA","p":[[-105.23123,20.64928],[-105.226,20.64949],[-105.22401,20.64955],[-105.22114,20.64889],[-105.2196,20.64946],[-105.21759,20.65022],[-105.21642,20.64981],[-105.21321,20.64721],[-105.21162,20.64685],[-105.20365,20.64638],[-105.20219,20.6464],[-105.20213,20.64639],[-105.20197,20.64658],[-105.20184,20.6465],[-105.20168,20.64644],[-105.20149,20.64645],[-105.20143,20.6465],[-105.20129,20.6464],[-105.20117,20.64637],[-105.20094,20.64636],[-105.20076,20.64636],[-105.20044,20.64641],[-105.20001,20.64645],[-105.19953,20.64654],[-105.19927,20.64665],[-105.19899,20.64672],[-105.19831,20.64687],[-105.19785,20.64691],[-105.19744,20.64698],[-105.19688,20.64709],[-105.19678,20.64695],[-105.19623,20.6469],[-105.19593,20.64686],[-105.19565,20.64693],[-105.19576,20.64706],[-105.19515,20.64737],[-105.19495,20.6479],[-105.19469,20.64833],[-105.19421,20.6489],[-105.19394,20.64924],[-105.19328,20.6498],[-105.19318,20.64979],[-105.19296,20.64992],[-105.19292,20.64999],[-105.19262,20.65021],[-105.19248,20.65031],[-105.1923,20.65033],[-105.19229,20.65049],[-105.19273,20.65049],[-105.19397,20.65036],[-105.19458,20.65012],[-105.19474,20.6501],[-105.19489,20.6501],[-105.19522,20.65095],[-105.19535,20.65094],[-105.19619,20.65174],[-105.19645,20.65195],[-105.19639,20.65277],[-105.19684,20.65352],[-105.19673,20.6543],[-105.19663,20.65454],[-105.1966,20.65537],[-105.1963,20.65586],[-105.19638,20.65592],[-105.19625,20.65611],[-105.19606,20.65648],[-105.19589,20.65676],[-105.19569,20.65697],[-105.19548,20.65739],[-105.19501,20.65798],[-105.19447,20.65856],[-105.1942,20.65878],[-105.19383,20.65906],[-105.19359,20.65922],[-105.19333,20.65958],[-105.19315,20.65986],[-105.19305,20.66004],[-105.19228,20.6602],[-105.19193,20.66008],[-105.19153,20.6601],[-105.19127,20.66009],[-105.1903,20.65956],[-105.18944,20.65956],[-105.18864,20.65951],[-105.18836,20.65972],[-105.18829,20.66106],[-105.18816,20.66248],[-105.18745,20.66243],[-105.18727,20.66314],[-105.18686,20.66381],[-105.18669,20.66448],[-105.18653,20.66513],[-105.18647,20.66512],[-105.18639,20.66537],[-105.1865,20.6654],[-105.18646,20.66552],[-105.18652,20.66554],[-105.18639,20.66609],[-105.18627,20.6661],[-105.18616,20.66614],[-105.18601,20.66621],[-105.18582,20.66639],[-105.18586,20.66644],[-105.18678,20.66667],[-105.18774,20.66689],[-105.1887,20.66713],[-105.1902,20.66747],[-105.19056,20.66755],[-105.19063,20.66758],[-105.19104,20.66778],[-105.19131,20.66792],[-105.19157,20.66808],[-105.19163,20.6681],[-105.1917,20.66811],[-105.1921,20.66806],[-105.19235,20.66802],[-105.19289,20.66793],[-105.19254,20.66838],[-105.1921,20.66898],[-105.19175,20.6695],[-105.19155,20.66984],[-105.1933,20.67018],[-105.19441,20.67038],[-105.19412,20.6695],[-105.19416,20.66917],[-105.19442,20.6686],[-105.19451,20.6683],[-105.1952,20.66844],[-105.19602,20.66823],[-105.19603,20.66794],[-105.1966,20.66804],[-105.19759,20.6683],[-105.19774,20.66834],[-105.19767,20.66856],[-105.19899,20.66923],[-105.19911,20.6688],[-105.19896,20.66867],[-105.19919,20.66782],[-105.19932,20.66745],[-105.19968,20.66706],[-105.20028,20.6666],[-105.20097,20.66602],[-105.20133,20.66579],[-105.20075,20.66457],[-105.20151,20.66392],[-105.20169,20.66391],[-105.20198,20.66395],[-105.20231,20.66403],[-105.20254,20.66401],[-105.20359,20.66357],[-105.20368,20.66385],[-105.20374,20.66408],[-105.20377,20.66439],[-105.20373,20.66485],[-105.20363,20.66519],[-105.20374,20.66543],[-105.20384,20.66563],[-105.20348,20.66593],[-105.20286,20.66734],[-105.20303,20.66763],[-105.2031,20.66799],[-105.20316,20.66835],[-105.20317,20.66859],[-105.20313,20.66888],[-105.20314,20.66944],[-105.20264,20.66959],[-105.20249,20.6696],[-105.20228,20.67036],[-105.20237,20.67052],[-105.20231,20.67092],[-105.20225,20.67105],[-105.20222,20.67108],[-105.20213,20.67112],[-105.20147,20.67117],[-105.20061,20.67121],[-105.20016,20.67122],[-105.19994,20.6712],[-105.19808,20.67137],[-105.19728,20.67143],[-105.19686,20.67146],[-105.19702,20.67421],[-105.19604,20.67448],[-105.1955,20.67594],[-105.19499,20.67755],[-105.19478,20.6777],[-105.19448,20.67793],[-105.19433,20.67863],[-105.19428,20.67892],[-105.19418,20.67908],[-105.19414,20.67951],[-105.19433,20.67973],[-105.19403,20.68003],[-105.19368,20.68017],[-105.19341,20.68031],[-105.19366,20.68054],[-105.19423,20.68112],[-105.19455,20.68151],[-105.1949,20.68171],[-105.19543,20.68188],[-105.19589,20.68201],[-105.19745,20.68194],[-105.19798,20.68124],[-105.19811,20.68048],[-105.1982,20.68036],[-105.19898,20.68023],[-105.19949,20.68034],[-105.20016,20.6803],[-105.20032,20.68036],[-105.2003,20.68043],[-105.20032,20.68055],[-105.20034,20.68069],[-105.20037,20.6808],[-105.20189,20.68165],[-105.20222,20.68161],[-105.20249,20.68147],[-105.20278,20.6814],[-105.20308,20.68119],[-105.2032,20.68083],[-105.20366,20.68088],[-105.20445,20.68235],[-105.20525,20.68191],[-105.20579,20.68199],[-105.20737,20.68128],[-105.20637,20.67954],[-105.20717,20.67946],[-105.20709,20.67908],[-105.20682,20.67899],[-105.20671,20.67881],[-105.20834,20.67786],[-105.20823,20.6777],[-105.20943,20.67712],[-105.20981,20.67757],[-105.21116,20.67687],[-105.21033,20.67618],[-105.20979,20.67547],[-105.2098,20.67543],[-105.20982,20.67542],[-105.21002,20.67544],[-105.21021,20.67543],[-105.21114,20.67516],[-105.21243,20.67473],[-105.21299,20.67463],[-105.21461,20.67506],[-105.2148,20.67511],[-105.21524,20.67513],[-105.21534,20.67511],[-105.21606,20.67484],[-105.21652,20.67482],[-105.21642,20.6756],[-105.21631,20.6766],[-105.21621,20.67745],[-105.21628,20.67759],[-105.21644,20.67773],[-105.21662,20.67773],[-105.21664,20.67781],[-105.21662,20.67845],[-105.21622,20.67845],[-105.21611,20.67854],[-105.21606,20.67861],[-105.21602,20.67883],[-105.21439,20.67876],[-105.21416,20.67915],[-105.21451,20.68015],[-105.21517,20.68034],[-105.21555,20.68058],[-105.21581,20.68115],[-105.21514,20.68141],[-105.21512,20.68167],[-105.21513,20.68188],[-105.21542,20.68207],[-105.21599,20.68232],[-105.2161,20.68234],[-105.21623,20.68245],[-105.21638,20.68253],[-105.21657,20.68251],[-105.21709,20.68248],[-105.21727,20.68251],[-105.21746,20.6825],[-105.21845,20.68267],[-105.21859,20.68277],[-105.21907,20.68285],[-105.2187,20.68417],[-105.21856,20.68468],[-105.21832,20.68566],[-105.21814,20.68636],[-105.21773,20.6879],[-105.21788,20.68802],[-105.21744,20.68902],[-105.21514,20.68943],[-105.21583,20.68833],[-105.21389,20.6888],[-105.21358,20.68889],[-105.21295,20.69219],[-105.21321,20.69226],[-105.21309,20.69245],[-105.21395,20.69269],[-105.21502,20.6928],[-105.21513,20.69263],[-105.21533,20.69213],[-105.21552,20.69147],[-105.21565,20.69101],[-105.21592,20.69099],[-105.21666,20.68934],[-105.2167,20.68924],[-105.21765,20.68907],[-105.21777,20.68907],[-105.2179,20.68906],[-105.21808,20.68906],[-105.21823,20.68907],[-105.21829,20.68909],[-105.21811,20.68954],[-105.21768,20.69043],[-105.21748,20.69075],[-105.21725,20.69086],[-105.21706,20.69093],[-105.2171,20.69116],[-105.21715,20.69215],[-105.21729,20.69217],[-105.21751,20.69215],[-105.21764,20.69216],[-105.21779,20.69216],[-105.21792,20.69219],[-105.21937,20.69263],[-105.21962,20.69271],[-105.21912,20.69434],[-105.2197,20.69485],[-105.22008,20.69625],[-105.21639,20.69859],[-105.21607,20.69875],[-105.21432,20.70057],[-105.21424,20.70061],[-105.21396,20.70086],[-105.21376,20.70098],[-105.2135,20.70141],[-105.21317,20.70191],[-105.21305,20.70174],[-105.21291,20.70143],[-105.21252,20.70167],[-105.21222,20.7018],[-105.21216,20.70126],[-105.21171,20.70112],[-105.21147,20.70139],[-105.21128,20.70132],[-105.21074,20.70295],[-105.21021,20.70455],[-105.21043,20.7046],[-105.21103,20.705],[-105.21125,20.70531],[-105.21123,20.70544],[-105.21054,20.70522],[-105.21028,20.70517],[-105.21002,20.70516],[-105.20972,20.70517],[-105.20946,20.70522],[-105.20911,20.70528],[-105.20875,20.70537],[-105.20896,20.70586],[-105.20861,20.70605],[-105.20832,20.70623],[-105.20813,20.70624],[-105.20766,20.70617],[-105.20754,20.7062],[-105.20756,20.70652],[-105.20728,20.7065],[-105.20679,20.70637],[-105.20656,20.70628],[-105.20646,20.70625],[-105.20641,20.70619],[-105.20635,20.70611],[-105.20628,20.70608],[-105.20612,20.70605],[-105.2039,20.705],[-105.20388,20.70491],[-105.2036,20.70484],[-105.20247,20.70472],[-105.20256,20.70423],[-105.20126,20.70413],[-105.20062,20.70422],[-105.20093,20.70466],[-105.20129,20.70504],[-105.20081,20.70541],[-105.20085,20.70553],[-105.20029,20.70573],[-105.20039,20.70597],[-105.20051,20.70617],[-105.2006,20.70629],[-105.20074,20.70637],[-105.20084,20.70642],[-105.20109,20.70832],[-105.20182,20.70871],[-105.20077,20.71001],[-105.19941,20.71136],[-105.19678,20.71143],[-105.19625,20.71147],[-105.19633,20.71225],[-105.19656,20.71235],[-105.19678,20.71352],[-105.19631,20.71398],[-105.19599,20.71443],[-105.19546,20.71452],[-105.1954,20.71411],[-105.19531,20.71345],[-105.1949,20.71355],[-105.19412,20.7121],[-105.19343,20.7107],[-105.19315,20.71077],[-105.19325,20.71095],[-105.19284,20.71107],[-105.19299,20.71146],[-105.1934,20.7123],[-105.19387,20.7133],[-105.19396,20.71383],[-105.19396,20.71542],[-105.19352,20.71542],[-105.19361,20.71633],[-105.19403,20.71711],[-105.19458,20.71738],[-105.19479,20.71777],[-105.19483,20.71813],[-105.19481,20.7183],[-105.19476,20.7184],[-105.19463,20.71854],[-105.19444,20.71876],[-105.19427,20.71902],[-105.19421,20.71917],[-105.19418,20.71931],[-105.19421,20.71946],[-105.19431,20.71957],[-105.19446,20.71966],[-105.19529,20.71981],[-105.19544,20.71985],[-105.19556,20.7199],[-105.19562,20.71999],[-105.19573,20.72016],[-105.19627,20.72122],[-105.19686,20.72204],[-105.19726,20.72224],[-105.19767,20.72219],[-105.198,20.72184],[-105.19809,20.72175],[-105.19823,20.72168],[-105.19833,20.72166],[-105.19845,20.72168],[-105.19855,20.72173],[-105.19878,20.722],[-105.19889,20.72225],[-105.19898,20.72249],[-105.19897,20.7227],[-105.19887,20.72294],[-105.19881,20.72308],[-105.19922,20.7234],[-105.19934,20.72313],[-105.19939,20.72293],[-105.20117,20.72359],[-105.20167,20.72277],[-105.20251,20.72314],[-105.20274,20.72246],[-105.20302,20.72169],[-105.20313,20.7216],[-105.20364,20.72181],[-105.2043,20.72137],[-105.20478,20.7214],[-105.20518,20.72206],[-105.20499,20.72231],[-105.2049,20.72243],[-105.20633,20.72295],[-105.20607,20.72359],[-105.206,20.72378],[-105.206,20.72396],[-105.20624,20.72438],[-105.20661,20.725],[-105.20675,20.72536],[-105.20623,20.72592],[-105.20588,20.72607],[-105.20606,20.72641],[-105.20613,20.72644],[-105.20596,20.7266],[-105.20569,20.72679],[-105.20501,20.72715],[-105.20457,20.72732],[-105.20411,20.72739],[-105.20357,20.72771],[-105.20272,20.72775],[-105.20255,20.72778],[-105.20252,20.72786],[-105.20253,20.72816],[-105.20239,20.7283],[-105.20232,20.72846],[-105.20232,20.72877],[-105.20238,20.72883],[-105.20237,20.72917],[-105.20235,20.72957],[-105.20348,20.7296],[-105.20397,20.72919],[-105.2049,20.72863],[-105.20499,20.72828],[-105.20501,20.72735],[-105.20583,20.72679],[-105.20607,20.72659],[-105.20636,20.72629],[-105.20651,20.72609],[-105.20687,20.72597],[-105.20692,20.72677],[-105.20739,20.72675],[-105.20733,20.72609],[-105.20728,20.72598],[-105.20723,20.72568],[-105.20726,20.7253],[-105.20708,20.7252],[-105.20677,20.72518],[-105.20627,20.72428],[-105.20615,20.724],[-105.20617,20.7238],[-105.20624,20.72349],[-105.20635,20.72321],[-105.20671,20.72347],[-105.20899,20.7216],[-105.20988,20.72247],[-105.2114,20.72411],[-105.21151,20.72423],[-105.21162,20.72423],[-105.21174,20.72421],[-105.21229,20.72376],[-105.21265,20.72344],[-105.21307,20.72311],[-105.21278,20.72275],[-105.21309,20.72278],[-105.21325,20.72285],[-105.21341,20.72294],[-105.21376,20.72264],[-105.21412,20.72234],[-105.21469,20.72172],[-105.2149,20.72134],[-105.21474,20.72124],[-105.2148,20.72109],[-105.21492,20.72042],[-105.21476,20.72037],[-105.21435,20.7201],[-105.21375,20.71963],[-105.21414,20.71922],[-105.21362,20.71875],[-105.2157,20.71716],[-105.21776,20.71644],[-105.21869,20.71614],[-105.21968,20.71562],[-105.21974,20.71556],[-105.21946,20.7155],[-105.21938,20.71548],[-105.2193,20.71545],[-105.21923,20.71539],[-105.21861,20.71472],[-105.21818,20.71422],[-105.21867,20.7138],[-105.21996,20.71279],[-105.22192,20.7112],[-105.22275,20.71053],[-105.22366,20.7098],[-105.22484,20.70886],[-105.22724,20.70695],[-105.22823,20.70803],[-105.23005,20.70661],[-105.23198,20.70511],[-105.23511,20.70258],[-105.23923,20.69926],[-105.24164,20.70191],[-105.24244,20.70282],[-105.24259,20.70303],[-105.2415,20.70345],[-105.24106,20.70365],[-105.24089,20.70375],[-105.24056,20.704],[-105.23866,20.70198],[-105.23767,20.70279],[-105.23843,20.70359],[-105.23813,20.70383],[-105.239,20.70475],[-105.23959,20.70536],[-105.24014,20.70487],[-105.24024,20.7048],[-105.24027,20.70452],[-105.24052,20.70418],[-105.24081,20.70391],[-105.24095,20.70381],[-105.24188,20.70342],[-105.24246,20.70319],[-105.24256,20.70337],[-105.24286,20.70328],[-105.24324,20.70317],[-105.24394,20.70318],[-105.24462,20.70315],[-105.2451,20.70334],[-105.24545,20.70353],[-105.24633,20.70385],[-105.24752,20.70407],[-105.24756,20.70415],[-105.24779,20.70417],[-105.24768,20.70369],[-105.24759,20.70357],[-105.24776,20.70337],[-105.248,20.7033],[-105.2483,20.703],[-105.2482,20.70286],[-105.24844,20.70266],[-105.24895,20.70215],[-105.24864,20.70191],[-105.24886,20.70163],[-105.24898,20.70145],[-105.24882,20.70139],[-105.24954,20.70049],[-105.25001,20.69987],[-105.25004,20.69979],[-105.24967,20.69972],[-105.24981,20.69937],[-105.24976,20.69934],[-105.25003,20.69879],[-105.25006,20.69881],[-105.25018,20.69858],[-105.24995,20.69846],[-105.2502,20.69783],[-105.25037,20.69752],[-105.25078,20.69696],[-105.25099,20.69672],[-105.2511,20.69662],[-105.25122,20.69656],[-105.25177,20.69611],[-105.25225,20.6956],[-105.25255,20.69519],[-105.25143,20.69391],[-105.25042,20.69275],[-105.24928,20.69375],[-105.24887,20.69412],[-105.24824,20.69465],[-105.24805,20.6948],[-105.24773,20.69444],[-105.24752,20.69456],[-105.24719,20.69418],[-105.24646,20.69338],[-105.24543,20.69222],[-105.24516,20.69187],[-105.24443,20.69235],[-105.24428,20.69245],[-105.24386,20.69267],[-105.24316,20.69301],[-105.24259,20.69331],[-105.24208,20.69361],[-105.24163,20.69392],[-105.24129,20.69416],[-105.2407,20.69461],[-105.24038,20.69482],[-105.24015,20.69496],[-105.23975,20.69518],[-105.23926,20.69546],[-105.23877,20.69577],[-105.23858,20.69588],[-105.23832,20.696],[-105.23806,20.69608],[-105.23785,20.69613],[-105.23757,20.69616],[-105.23707,20.69615],[-105.23687,20.6961],[-105.23667,20.69605],[-105.23694,20.69632],[-105.23706,20.69641],[-105.23747,20.69685],[-105.23771,20.69712],[-105.2368,20.69782],[-105.23634,20.6982],[-105.23655,20.69841],[-105.23585,20.699],[-105.23627,20.69945],[-105.23442,20.70093],[-105.2338,20.70021],[-105.232,20.70166],[-105.23261,20.70242],[-105.23052,20.70411],[-105.22894,20.70537],[-105.22759,20.70385],[-105.22649,20.70271],[-105.22603,20.70234],[-105.22599,20.70204],[-105.22588,20.70189],[-105.22444,20.7008],[-105.22455,20.70062],[-105.22474,20.70033],[-105.22487,20.70008],[-105.22495,20.69994],[-105.22501,20.69972],[-105.22504,20.69949],[-105.22504,20.69935],[-105.22503,20.69921],[-105.22487,20.69855],[-105.22482,20.69811],[-105.22482,20.69788],[-105.22484,20.69753],[-105.225,20.69639],[-105.2251,20.69567],[-105.22519,20.69497],[-105.22528,20.69429],[-105.22539,20.69348],[-105.22549,20.69279],[-105.22561,20.69194],[-105.22574,20.69119],[-105.2259,20.69066],[-105.22595,20.69042],[-105.22602,20.68979],[-105.2261,20.68913],[-105.22619,20.6884],[-105.22639,20.68689],[-105.22658,20.68542],[-105.22688,20.68572],[-105.22705,20.68588],[-105.22771,20.68664],[-105.22801,20.68701],[-105.22849,20.68749],[-105.23005,20.68929],[-105.23105,20.69037],[-105.23121,20.69057],[-105.23135,20.69065],[-105.23172,20.69109],[-105.22991,20.69251],[-105.23129,20.69401],[-105.23322,20.69247],[-105.23306,20.69196],[-105.23305,20.69174],[-105.23452,20.69042],[-105.23456,20.69016],[-105.23527,20.68953],[-105.23566,20.68929],[-105.23518,20.68884],[-105.2357,20.68841],[-105.23694,20.68729],[-105.2376,20.6867],[-105.23881,20.68563],[-105.23941,20.68511],[-105.24013,20.68448],[-105.24041,20.68423],[-105.24141,20.68337],[-105.24219,20.68269],[-105.2425,20.68242],[-105.24257,20.6824],[-105.24277,20.68222],[-105.24251,20.68195],[-105.24164,20.68109],[-105.24091,20.68038],[-105.24072,20.68018],[-105.24163,20.67941],[-105.24036,20.67876],[-105.23996,20.67856],[-105.23992,20.67861],[-105.23926,20.67823],[-105.23922,20.67817],[-105.23808,20.67854],[-105.237,20.67887],[-105.23618,20.67914],[-105.23514,20.67949],[-105.23447,20.67971],[-105.23413,20.67977],[-105.23323,20.68005],[-105.23225,20.68037],[-105.23132,20.68061],[-105.23044,20.68089],[-105.22944,20.6812],[-105.22865,20.68145],[-105.22788,20.6817],[-105.22688,20.68201],[-105.22683,20.68202],[-105.2268,20.68134],[-105.22699,20.68135],[-105.2271,20.68095],[-105.22692,20.68047],[-105.2269,20.67932],[-105.2269,20.67884],[-105.22695,20.67883],[-105.22685,20.6777],[-105.22697,20.6777],[-105.22702,20.67768],[-105.22706,20.67764],[-105.22709,20.67759],[-105.2271,20.67754],[-105.2271,20.67746],[-105.22709,20.67713],[-105.22714,20.67709],[-105.22689,20.67608],[-105.22689,20.67575],[-105.22683,20.67573],[-105.22682,20.67524],[-105.22679,20.67506],[-105.2267,20.67494],[-105.22662,20.67483],[-105.22657,20.6747],[-105.22656,20.67456],[-105.22641,20.67455],[-105.22653,20.67394],[-105.22659,20.67342],[-105.22663,20.67259],[-105.22694,20.67259],[-105.22713,20.67241],[-105.22715,20.67211],[-105.22736,20.6695],[-105.22764,20.6687],[-105.22786,20.66794],[-105.22877,20.66785],[-105.22867,20.66642],[-105.229,20.66609],[-105.22965,20.66566],[-105.23068,20.66523],[-105.23049,20.66487],[-105.23113,20.66473],[-105.23121,20.66496],[-105.2319,20.6647],[-105.23177,20.66398],[-105.23198,20.6639],[-105.23285,20.66349],[-105.23281,20.66342],[-105.2335,20.66309],[-105.23463,20.66255],[-105.23499,20.66234],[-105.23516,20.66277],[-105.23576,20.66248],[-105.23615,20.66365],[-105.23728,20.66315],[-105.23725,20.66307],[-105.2384,20.66264],[-105.23871,20.66338],[-105.2392,20.66322],[-105.23895,20.66255],[-105.24052,20.66215],[-105.24046,20.66179],[-105.23999,20.65996],[-105.24001,20.65994],[-105.24022,20.6598],[-105.24126,20.65892],[-105.24086,20.6585],[-105.24064,20.65827],[-105.24049,20.6581],[-105.24038,20.65795],[-105.24023,20.65772],[-105.24011,20.65749],[-105.24001,20.65719],[-105.23995,20.65694],[-105.23991,20.65669],[-105.23989,20.65644],[-105.23994,20.65607],[-105.24,20.65572],[-105.24013,20.65497],[-105.24021,20.65456],[-105.24037,20.65363],[-105.24046,20.65307],[-105.24069,20.6519],[-105.24071,20.65165],[-105.24071,20.65134],[-105.24065,20.65103],[-105.24057,20.65076],[-105.24046,20.65049],[-105.24027,20.65013],[-105.23991,20.64956],[-105.23927,20.64855],[-105.23869,20.64762],[-105.23794,20.64644],[-105.23123,20.64928]]},{"zona":"AMPLIACION MALECON 3","cluster":"MALECON","p":[[-105.23196,20.62864],[-105.23176,20.62861],[-105.23145,20.62906],[-105.23143,20.62942],[-105.2316,20.62947],[-105.23169,20.62957],[-105.23249,20.62984],[-105.23267,20.62962],[-105.23227,20.62932],[-105.23227,20.62896],[-105.23225,20.62868],[-105.23196,20.62864]]},{"zona":"AMPLIACION MALECON 3","cluster":"MALECON","p":[[-105.2386,20.64301],[-105.23873,20.64314],[-105.23926,20.64358],[-105.23942,20.6436],[-105.23934,20.64403],[-105.23926,20.64434],[-105.23971,20.64442],[-105.24007,20.6444],[-105.24052,20.64389],[-105.24102,20.64328],[-105.24102,20.6431],[-105.24089,20.643],[-105.24037,20.6423],[-105.23999,20.64206],[-105.23959,20.64209],[-105.23935,20.64237],[-105.23893,20.64292],[-105.23887,20.64303],[-105.23884,20.64307],[-105.2387,20.64298],[-105.2388,20.64283],[-105.23875,20.64277],[-105.23849,20.64259],[-105.23806,20.64247],[-105.238,20.64268],[-105.2383,20.64276],[-105.2386,20.64301]]},{"zona":"AMPLIACION MALECON 3","cluster":"MALECON","p":[[-105.23733,20.59912],[-105.23733,20.59914],[-105.23788,20.59904],[-105.23827,20.59897],[-105.23838,20.59895],[-105.23896,20.59889],[-105.23902,20.59889],[-105.23905,20.59865],[-105.23893,20.59863],[-105.23906,20.59805],[-105.23913,20.59804],[-105.23917,20.598],[-105.23928,20.59802],[-105.2393,20.59793],[-105.23924,20.59792],[-105.23928,20.59774],[-105.23914,20.5977],[-105.23919,20.59746],[-105.23932,20.59749],[-105.23937,20.59737],[-105.23928,20.59734],[-105.2395,20.5968],[-105.23965,20.59687],[-105.23972,20.59671],[-105.23977,20.59665],[-105.23985,20.59638],[-105.23976,20.59634],[-105.23977,20.5963],[-105.23997,20.59608],[-105.23966,20.59582],[-105.23962,20.59585],[-105.23948,20.59574],[-105.2396,20.59563],[-105.23987,20.5956],[-105.23985,20.59535],[-105.23992,20.59478],[-105.24067,20.59414],[-105.24108,20.59458],[-105.24131,20.59439],[-105.24137,20.59445],[-105.24145,20.59439],[-105.24139,20.59434],[-105.24155,20.59422],[-105.24173,20.5941],[-105.24175,20.59413],[-105.24193,20.59409],[-105.24175,20.59389],[-105.24182,20.59383],[-105.24171,20.59375],[-105.24178,20.59371],[-105.24128,20.59332],[-105.24123,20.59343],[-105.24094,20.59381],[-105.24067,20.59414],[-105.23992,20.59478],[-105.23985,20.59535],[-105.23987,20.5956],[-105.2396,20.59563],[-105.23948,20.59574],[-105.23927,20.59604],[-105.23891,20.59618],[-105.23883,20.59619],[-105.23839,20.59611],[-105.23835,20.5962],[-105.23853,20.59635],[-105.23856,20.59642],[-105.23858,20.59649],[-105.23862,20.59714],[-105.23803,20.59697],[-105.23794,20.59704],[-105.23777,20.59716],[-105.23759,20.5973],[-105.23754,20.59736],[-105.23752,20.59741],[-105.23749,20.59749],[-105.23743,20.59774],[-105.23739,20.59789],[-105.23738,20.59795],[-105.23737,20.59798],[-105.23735,20.59802],[-105.23734,20.59806],[-105.23732,20.59809],[-105.23729,20.59814],[-105.23726,20.59818],[-105.23722,20.59823],[-105.23715,20.5983],[-105.23721,20.59857],[-105.23724,20.59871],[-105.23718,20.59875],[-105.23719,20.5988],[-105.23726,20.59882],[-105.23729,20.59894],[-105.23733,20.59912]]},{"zona":"AMPLIACION MALECON 2","cluster":"MALECON","p":[[-105.22529,20.6066],[-105.22486,20.60655],[-105.22445,20.60654],[-105.22445,20.60616],[-105.22428,20.60615],[-105.22429,20.60578],[-105.22384,20.60579],[-105.22346,20.6058],[-105.22299,20.60605],[-105.22313,20.60625],[-105.22293,20.60638],[-105.22324,20.60683],[-105.22285,20.60699],[-105.22288,20.6072],[-105.22339,20.60717],[-105.22378,20.60778],[-105.22389,20.60801],[-105.22379,20.60807],[-105.22371,20.60812],[-105.22365,20.60817],[-105.22359,20.60823],[-105.22352,20.6083],[-105.22346,20.60836],[-105.22337,20.60848],[-105.22331,20.60856],[-105.22314,20.6088],[-105.22308,20.60889],[-105.22303,20.60897],[-105.22299,20.60905],[-105.22295,20.60911],[-105.22294,20.60916],[-105.22292,20.6092],[-105.2229,20.60926],[-105.22288,20.60933],[-105.22287,20.60936],[-105.22287,20.60944],[-105.22302,20.60946],[-105.22343,20.60955],[-105.22363,20.60956],[-105.22369,20.60987],[-105.2237,20.61002],[-105.22376,20.61012],[-105.22377,20.61019],[-105.22405,20.6104],[-105.22431,20.61024],[-105.22441,20.61016],[-105.22452,20.61039],[-105.22469,20.61032],[-105.22475,20.61009],[-105.22488,20.61],[-105.22492,20.60984],[-105.22482,20.60966],[-105.2248,20.60939],[-105.22496,20.6093],[-105.22493,20.60923],[-105.22491,20.60916],[-105.22501,20.60909],[-105.22535,20.60897],[-105.22549,20.60898],[-105.22551,20.60893],[-105.22554,20.60884],[-105.22556,20.60868],[-105.22558,20.60854],[-105.22573,20.60845],[-105.226,20.60842],[-105.22596,20.60821],[-105.22633,20.60813],[-105.22629,20.60798],[-105.22664,20.6079],[-105.22662,20.60781],[-105.22686,20.6078],[-105.22701,20.60778],[-105.22744,20.60767],[-105.2275,20.60767],[-105.22806,20.60783],[-105.22858,20.60798],[-105.22858,20.60799],[-105.22889,20.60809],[-105.22892,20.60803],[-105.22904,20.60807],[-105.22906,20.60798],[-105.22897,20.60795],[-105.22905,20.60783],[-105.22909,20.60743],[-105.22895,20.60737],[-105.22902,20.60719],[-105.22906,20.60714],[-105.22909,20.6071],[-105.22915,20.60705],[-105.22926,20.607],[-105.2299,20.60677],[-105.23007,20.60674],[-105.23025,20.60674],[-105.23024,20.60685],[-105.23101,20.60691],[-105.23098,20.60713],[-105.23147,20.60723],[-105.23189,20.60723],[-105.23193,20.60742],[-105.2319,20.60754],[-105.23186,20.60779],[-105.23157,20.60821],[-105.23129,20.60802],[-105.23121,20.60815],[-105.23106,20.60827],[-105.23131,20.60848],[-105.23146,20.60881],[-105.23119,20.60882],[-105.23108,20.60885],[-105.23088,20.60876],[-105.23073,20.60899],[-105.231,20.60917],[-105.23115,20.60926],[-105.23102,20.60961],[-105.23096,20.6098],[-105.23083,20.61003],[-105.23063,20.61037],[-105.23109,20.61065],[-105.23149,20.61089],[-105.2317,20.61057],[-105.23178,20.61048],[-105.23187,20.61038],[-105.23193,20.6103],[-105.23197,20.61016],[-105.23213,20.60989],[-105.23231,20.60962],[-105.2325,20.60937],[-105.23258,20.60921],[-105.23272,20.60894],[-105.23291,20.60855],[-105.23313,20.60816],[-105.23328,20.6079],[-105.23354,20.60747],[-105.23351,20.60746],[-105.23405,20.60657],[-105.23446,20.60685],[-105.23468,20.60655],[-105.23457,20.60627],[-105.23458,20.60624],[-105.23445,20.60595],[-105.23441,20.60585],[-105.23433,20.60568],[-105.23421,20.60544],[-105.23416,20.6052],[-105.23414,20.60508],[-105.23364,20.60516],[-105.23325,20.60522],[-105.23317,20.60523],[-105.23271,20.60532],[-105.23238,20.60538],[-105.23206,20.60546],[-105.23211,20.60569],[-105.23164,20.60598],[-105.23134,20.60617],[-105.23039,20.60638],[-105.23025,20.60638],[-105.23002,20.60635],[-105.22956,20.60622],[-105.22917,20.60603],[-105.22872,20.60581],[-105.22851,20.60571],[-105.22822,20.60549],[-105.22801,20.6053],[-105.22786,20.6051],[-105.22734,20.6052],[-105.22723,20.60537],[-105.2272,20.60546],[-105.22719,20.6055],[-105.22718,20.60556],[-105.22693,20.60556],[-105.22663,20.60556],[-105.22658,20.60548],[-105.22653,20.6054],[-105.2265,20.60545],[-105.22648,20.6055],[-105.22645,20.60556],[-105.22641,20.60563],[-105.22624,20.60587],[-105.22608,20.60609],[-105.22587,20.60636],[-105.22573,20.60656],[-105.22555,20.6068],[-105.22547,20.60676],[-105.22528,20.60675],[-105.22529,20.6066]]},{"zona":"AMPLIACION MALECON 1","cluster":"MALECON","p":[[-105.23743,20.59773],[-105.23749,20.59749],[-105.23751,20.59743],[-105.23752,20.59741],[-105.23754,20.59736],[-105.23759,20.5973],[-105.23777,20.59716],[-105.23794,20.59704],[-105.23803,20.59697],[-105.23812,20.59688],[-105.23815,20.59684],[-105.23817,20.5968],[-105.2382,20.59675],[-105.23822,20.59671],[-105.23823,20.59668],[-105.23823,20.59662],[-105.23823,20.59657],[-105.23822,20.59653],[-105.2382,20.59648],[-105.23818,20.59643],[-105.23814,20.59636],[-105.23801,20.59617],[-105.23797,20.5961],[-105.23794,20.596],[-105.23794,20.59596],[-105.23795,20.5959],[-105.23796,20.59586],[-105.23801,20.59577],[-105.23779,20.59558],[-105.23751,20.596],[-105.23759,20.59615],[-105.23739,20.59615],[-105.23732,20.59612],[-105.23717,20.59606],[-105.23693,20.59603],[-105.23661,20.59599],[-105.23646,20.59603],[-105.23599,20.59627],[-105.23567,20.5964],[-105.23475,20.59747],[-105.23476,20.5976],[-105.23445,20.59779],[-105.23424,20.59782],[-105.23388,20.59781],[-105.23373,20.59773],[-105.23337,20.5977],[-105.23307,20.59783],[-105.23298,20.5978],[-105.23283,20.59774],[-105.23243,20.59803],[-105.23243,20.59827],[-105.23283,20.59889],[-105.23227,20.59926],[-105.23227,20.59943],[-105.23174,20.59956],[-105.23138,20.59961],[-105.23134,20.59945],[-105.23099,20.59927],[-105.23044,20.59941],[-105.2303,20.59957],[-105.23026,20.59956],[-105.23021,20.59957],[-105.23018,20.59963],[-105.23019,20.59989],[-105.23029,20.60003],[-105.23026,20.60018],[-105.23056,20.60019],[-105.23065,20.60045],[-105.23071,20.60045],[-105.23075,20.6008],[-105.23065,20.60079],[-105.23069,20.60102],[-105.23038,20.60134],[-105.23017,20.60136],[-105.22996,20.60143],[-105.22973,20.60146],[-105.22966,20.60138],[-105.22955,20.6013],[-105.22935,20.60121],[-105.22914,20.60096],[-105.22877,20.60093],[-105.22865,20.60094],[-105.22829,20.60082],[-105.22824,20.6008],[-105.22817,20.60081],[-105.22788,20.60062],[-105.22794,20.60049],[-105.22765,20.60035],[-105.2277,20.60025],[-105.22759,20.6002],[-105.22761,20.60015],[-105.22751,20.60011],[-105.22741,20.59999],[-105.22743,20.59977],[-105.22766,20.5998],[-105.22771,20.59954],[-105.22753,20.5995],[-105.22755,20.59928],[-105.22729,20.59927],[-105.22727,20.59914],[-105.2273,20.59907],[-105.22726,20.59884],[-105.2268,20.59892],[-105.2268,20.59902],[-105.22653,20.59909],[-105.22639,20.59915],[-105.22636,20.59899],[-105.22615,20.59891],[-105.2262,20.59881],[-105.22596,20.5987],[-105.22555,20.59891],[-105.22537,20.59901],[-105.2252,20.59909],[-105.22509,20.59918],[-105.22487,20.59938],[-105.22482,20.5995],[-105.22483,20.59965],[-105.22487,20.59975],[-105.22504,20.59975],[-105.22525,20.59974],[-105.22526,20.59972],[-105.22551,20.59975],[-105.22602,20.59998],[-105.22593,20.60023],[-105.22592,20.60039],[-105.2259,20.60047],[-105.22554,20.60059],[-105.22513,20.60101],[-105.22501,20.60128],[-105.22471,20.60158],[-105.22462,20.60142],[-105.22452,20.60126],[-105.22459,20.60081],[-105.22441,20.60078],[-105.22427,20.6012],[-105.22416,20.60126],[-105.22401,20.60144],[-105.22393,20.60147],[-105.22388,20.6021],[-105.22399,20.60221],[-105.22399,20.60246],[-105.2237,20.60251],[-105.2237,20.60174],[-105.2237,20.60146],[-105.22356,20.60083],[-105.22368,20.60025],[-105.22379,20.59974],[-105.22389,20.59884],[-105.2239,20.59866],[-105.22379,20.59812],[-105.22365,20.59764],[-105.22358,20.59746],[-105.22292,20.59755],[-105.22306,20.5982],[-105.22325,20.59841],[-105.22327,20.59868],[-105.22318,20.59857],[-105.22315,20.59925],[-105.22291,20.59925],[-105.22267,20.59924],[-105.22235,20.59926],[-105.22201,20.59976],[-105.22178,20.60008],[-105.22179,20.60036],[-105.22137,20.60046],[-105.22141,20.6007],[-105.22111,20.60076],[-105.22118,20.60117],[-105.22099,20.60119],[-105.221,20.60143],[-105.221,20.60147],[-105.22106,20.60148],[-105.22118,20.60146],[-105.22117,20.60201],[-105.22185,20.60203],[-105.22184,20.60226],[-105.22189,20.60254],[-105.22196,20.60253],[-105.22199,20.60272],[-105.22285,20.60319],[-105.22324,20.60323],[-105.22351,20.60327],[-105.22373,20.60325],[-105.22408,20.60296],[-105.22439,20.60301],[-105.22475,20.60298],[-105.22499,20.60292],[-105.22548,20.60281],[-105.22554,20.60291],[-105.22614,20.6028],[-105.22624,20.6028],[-105.22732,20.60259],[-105.22734,20.60233],[-105.22757,20.60195],[-105.22776,20.60165],[-105.22798,20.60125],[-105.22865,20.60161],[-105.22869,20.60163],[-105.22875,20.60167],[-105.22882,20.60172],[-105.22888,20.60177],[-105.22893,20.60182],[-105.229,20.60192],[-105.22904,20.60198],[-105.22907,20.60204],[-105.22909,20.60209],[-105.2291,20.60213],[-105.22912,20.6022],[-105.22913,20.60226],[-105.22914,20.60233],[-105.22913,20.6024],[-105.22913,20.60247],[-105.22911,20.60256],[-105.22907,20.60269],[-105.22904,20.60276],[-105.229,20.60282],[-105.22889,20.60304],[-105.2288,20.60324],[-105.22878,20.6033],[-105.22877,20.60338],[-105.22877,20.60344],[-105.22877,20.60349],[-105.22878,20.60353],[-105.22881,20.60356],[-105.22884,20.6036],[-105.22889,20.60364],[-105.22895,20.60366],[-105.22913,20.60368],[-105.22936,20.60362],[-105.22949,20.60359],[-105.22952,20.60371],[-105.2296,20.60377],[-105.22966,20.60382],[-105.22971,20.60384],[-105.22977,20.60385],[-105.22983,20.60385],[-105.22989,20.60385],[-105.22995,20.60385],[-105.23,20.60382],[-105.23004,20.60379],[-105.23021,20.60359],[-105.23025,20.60355],[-105.23037,20.60344],[-105.2305,20.60335],[-105.2306,20.6033],[-105.23084,20.60325],[-105.23115,20.6032],[-105.23146,20.60315],[-105.23154,20.60313],[-105.23148,20.60287],[-105.23143,20.60266],[-105.23137,20.60242],[-105.2313,20.6021],[-105.23159,20.60203],[-105.23181,20.60198],[-105.23196,20.60192],[-105.23224,20.60185],[-105.23244,20.6018],[-105.2329,20.6017],[-105.23353,20.60156],[-105.23366,20.60153],[-105.23372,20.60152],[-105.23376,20.60144],[-105.23388,20.60131],[-105.23408,20.60111],[-105.2343,20.60088],[-105.23448,20.6007],[-105.23455,20.60063],[-105.23464,20.60056],[-105.2347,20.60051],[-105.23477,20.60047],[-105.23495,20.60038],[-105.2351,20.60032],[-105.23533,20.60023],[-105.23544,20.60017],[-105.2355,20.60014],[-105.23558,20.60008],[-105.23562,20.60003],[-105.23566,20.59995],[-105.23567,20.59987],[-105.2357,20.59964],[-105.23573,20.59939],[-105.23576,20.59928],[-105.23577,20.59921],[-105.23581,20.59914],[-105.23589,20.59904],[-105.23614,20.59886],[-105.23662,20.5986],[-105.23704,20.59838],[-105.23715,20.5983],[-105.23722,20.59823],[-105.23726,20.59818],[-105.23729,20.59813],[-105.23732,20.5981],[-105.23734,20.59806],[-105.23735,20.59802],[-105.23737,20.59798],[-105.23738,20.59795],[-105.23738,20.59792],[-105.23743,20.59773]]},{"zona":"MALECON_4_A","cluster":"MALECON","p":[[-105.21785,20.62335],[-105.21776,20.62323],[-105.21716,20.62269],[-105.21711,20.62225],[-105.21635,20.62224],[-105.21481,20.62223],[-105.21481,20.62224],[-105.2135,20.62285],[-105.21244,20.62293],[-105.21215,20.62292],[-105.2123,20.62186],[-105.21102,20.62212],[-105.20962,20.62311],[-105.20944,20.62404],[-105.20896,20.62413],[-105.2086,20.62504],[-105.20871,20.62628],[-105.2094,20.62646],[-105.20961,20.62549],[-105.20988,20.62507],[-105.2103,20.62511],[-105.21062,20.62496],[-105.21076,20.62471],[-105.21138,20.62487],[-105.21217,20.62431],[-105.21272,20.62483],[-105.21321,20.62494],[-105.2142,20.62473],[-105.21454,20.62477],[-105.21478,20.62502],[-105.21512,20.62523],[-105.21552,20.62517],[-105.21803,20.62418],[-105.21798,20.6238],[-105.21785,20.62335]]},{"zona":"MALECON_3_A","cluster":"MALECON","p":[[-105.20514,20.62673],[-105.20437,20.62674],[-105.20431,20.62751],[-105.20398,20.6275],[-105.20381,20.62759],[-105.20356,20.62746],[-105.20349,20.62889],[-105.20349,20.62931],[-105.20376,20.62949],[-105.20334,20.63039],[-105.20332,20.63079],[-105.20366,20.63198],[-105.2025,20.63194],[-105.20105,20.63183],[-105.20056,20.63184],[-105.20047,20.63354],[-105.20009,20.63383],[-105.19965,20.63374],[-105.19881,20.63391],[-105.19826,20.63392],[-105.19719,20.63547],[-105.19642,20.63666],[-105.19515,20.63798],[-105.19486,20.63824],[-105.19462,20.63929],[-105.197,20.64064],[-105.19567,20.64171],[-105.19496,20.64303],[-105.19464,20.64365],[-105.19451,20.6443],[-105.195,20.64459],[-105.19469,20.6454],[-105.19421,20.64604],[-105.19374,20.64674],[-105.19295,20.64732],[-105.19218,20.64843],[-105.19133,20.64919],[-105.1907,20.64881],[-105.1902,20.64814],[-105.18973,20.6482],[-105.18883,20.64794],[-105.18831,20.64789],[-105.18827,20.64931],[-105.18795,20.64929],[-105.18794,20.64957],[-105.18714,20.64966],[-105.18767,20.6508],[-105.18817,20.65131],[-105.18894,20.6512],[-105.1903,20.65111],[-105.19073,20.65098],[-105.19105,20.65111],[-105.1923,20.65033],[-105.19339,20.64965],[-105.19393,20.64924],[-105.19468,20.64835],[-105.19495,20.6479],[-105.19515,20.64737],[-105.19534,20.64699],[-105.19552,20.64682],[-105.19591,20.64678],[-105.19607,20.64676],[-105.19666,20.64688],[-105.19679,20.64695],[-105.19688,20.64709],[-105.19787,20.6469],[-105.19831,20.64687],[-105.19922,20.64666],[-105.19954,20.64654],[-105.19977,20.64643],[-105.20007,20.64633],[-105.20066,20.64627],[-105.20138,20.64625],[-105.20177,20.64631],[-105.20198,20.6464],[-105.20215,20.64639],[-105.20221,20.64553],[-105.20235,20.64329],[-105.20261,20.64322],[-105.20306,20.64301],[-105.2038,20.6426],[-105.20415,20.642],[-105.20445,20.6414],[-105.20467,20.64102],[-105.20483,20.64096],[-105.20504,20.64065],[-105.20515,20.64051],[-105.20581,20.64001],[-105.20554,20.63968],[-105.20537,20.63939],[-105.2047,20.63805],[-105.20516,20.63786],[-105.20485,20.63733],[-105.20494,20.63729],[-105.2055,20.63634],[-105.20637,20.63676],[-105.20694,20.6357],[-105.20739,20.6345],[-105.20742,20.6343],[-105.20691,20.63411],[-105.2068,20.63399],[-105.20732,20.63339],[-105.20738,20.63324],[-105.20751,20.63315],[-105.20635,20.63254],[-105.2059,20.63229],[-105.20636,20.63153],[-105.20705,20.63042],[-105.20658,20.63015],[-105.20654,20.62946],[-105.2065,20.62873],[-105.20657,20.62872],[-105.2066,20.62864],[-105.20657,20.62817],[-105.20646,20.62816],[-105.20641,20.62737],[-105.20694,20.62735],[-105.20691,20.6265],[-105.20551,20.62649],[-105.20514,20.62673]]},{"zona":"MALECON_2_A","cluster":"MALECON","p":[[-105.21862,20.62251],[-105.21878,20.62257],[-105.2198,20.62211],[-105.21925,20.62102],[-105.22176,20.62],[-105.22216,20.61986],[-105.22239,20.61983],[-105.22257,20.61985],[-105.22298,20.61996],[-105.22333,20.61962],[-105.22467,20.61921],[-105.22483,20.6197],[-105.22533,20.61978],[-105.22568,20.61807],[-105.22551,20.61762],[-105.22655,20.61704],[-105.22605,20.61637],[-105.22527,20.61524],[-105.22533,20.61432],[-105.22479,20.61379],[-105.22326,20.61367],[-105.22263,20.6143],[-105.22229,20.61571],[-105.22278,20.61648],[-105.22313,20.61777],[-105.22298,20.61861],[-105.22172,20.61895],[-105.22064,20.61953],[-105.219,20.61841],[-105.21869,20.61927],[-105.2171,20.61957],[-105.21678,20.61994],[-105.21737,20.62095],[-105.21621,20.62167],[-105.2164,20.62221],[-105.21712,20.62222],[-105.2172,20.62269],[-105.21782,20.62321],[-105.21804,20.623],[-105.21862,20.62251]]},{"zona":"MALECON_2_A","cluster":"MALECON","p":[[-105.21109,20.62728],[-105.21115,20.62824],[-105.21127,20.62967],[-105.21138,20.6299],[-105.2115,20.6299],[-105.21148,20.63019],[-105.21353,20.63002],[-105.2143,20.62996],[-105.2152,20.6294],[-105.2145,20.62922],[-105.21475,20.62845],[-105.21393,20.62799],[-105.21407,20.62771],[-105.21288,20.6274],[-105.2124,20.62737],[-105.21229,20.62772],[-105.21185,20.62758],[-105.21197,20.62721],[-105.21172,20.62699],[-105.21109,20.62728]]},{"zona":"MALECON_A","cluster":"MALECON","p":[[-105.22828,20.61512],[-105.22779,20.61508],[-105.2276,20.61517],[-105.22762,20.61528],[-105.22759,20.6154],[-105.22771,20.61542],[-105.22766,20.61556],[-105.2279,20.61561],[-105.22798,20.61539],[-105.22821,20.61541],[-105.22828,20.61512]]},{"zona":"MALECON","cluster":"MALECON","p":[[-105.22631,20.61094],[-105.22645,20.61105],[-105.22649,20.61121],[-105.22662,20.61114],[-105.22677,20.61097],[-105.22636,20.6106],[-105.22621,20.61068],[-105.22618,20.61088],[-105.22631,20.61094]]},{"zona":"MALECON","cluster":"MALECON","p":[[-105.22602,20.64949],[-105.23123,20.64928],[-105.23794,20.64644],[-105.23757,20.64586],[-105.23692,20.64483],[-105.23643,20.64404],[-105.23603,20.64342],[-105.23574,20.64295],[-105.23508,20.64189],[-105.23448,20.64095],[-105.23381,20.63989],[-105.23328,20.63902],[-105.23262,20.63799],[-105.232,20.63699],[-105.23133,20.63593],[-105.23062,20.63479],[-105.23019,20.63409],[-105.22972,20.63333],[-105.22931,20.63269],[-105.22925,20.6326],[-105.22916,20.63243],[-105.22911,20.6323],[-105.22906,20.63215],[-105.22899,20.63189],[-105.22897,20.63176],[-105.22895,20.63155],[-105.22895,20.63125],[-105.22896,20.63106],[-105.22904,20.63066],[-105.22919,20.62994],[-105.2293,20.6293],[-105.22956,20.62788],[-105.22972,20.627],[-105.22996,20.62567],[-105.23014,20.62461],[-105.23026,20.62396],[-105.23042,20.62289],[-105.23065,20.62172],[-105.23085,20.62065],[-105.23101,20.61973],[-105.23124,20.61839],[-105.23147,20.6172],[-105.23173,20.6156],[-105.23225,20.6149],[-105.23174,20.6145],[-105.23182,20.61436],[-105.23203,20.61407],[-105.23257,20.61331],[-105.23315,20.61252],[-105.23348,20.61206],[-105.2341,20.61115],[-105.23476,20.6102],[-105.23521,20.60955],[-105.23597,20.60846],[-105.23649,20.60771],[-105.23684,20.60722],[-105.23688,20.60713],[-105.23692,20.60704],[-105.23695,20.60697],[-105.23697,20.60691],[-105.23697,20.60683],[-105.23697,20.60676],[-105.23692,20.60666],[-105.23687,20.60656],[-105.23686,20.60653],[-105.23673,20.6064],[-105.23669,20.60634],[-105.23665,20.60629],[-105.23663,20.60624],[-105.23657,20.60593],[-105.23636,20.60469],[-105.23765,20.60452],[-105.23833,20.60442],[-105.23808,20.60306],[-105.23799,20.60259],[-105.23801,20.60252],[-105.2379,20.6019],[-105.23779,20.6014],[-105.23769,20.60087],[-105.23754,20.60026],[-105.23743,20.59968],[-105.23733,20.59914],[-105.23726,20.59882],[-105.2372,20.5988],[-105.23718,20.59875],[-105.23724,20.59871],[-105.23715,20.5983],[-105.23704,20.59838],[-105.23659,20.59861],[-105.23614,20.59886],[-105.23589,20.59904],[-105.23581,20.59914],[-105.23577,20.59921],[-105.23576,20.59928],[-105.23573,20.59939],[-105.2357,20.59966],[-105.23567,20.59987],[-105.23566,20.59995],[-105.23562,20.60003],[-105.23558,20.60008],[-105.2355,20.60014],[-105.23545,20.60017],[-105.23533,20.60023],[-105.23495,20.60038],[-105.23477,20.60047],[-105.2347,20.60051],[-105.23464,20.60055],[-105.23455,20.60063],[-105.23429,20.60089],[-105.23384,20.60136],[-105.23376,20.60144],[-105.23374,20.60148],[-105.23372,20.60152],[-105.23366,20.60153],[-105.23244,20.6018],[-105.23196,20.60192],[-105.23181,20.60198],[-105.2313,20.6021],[-105.23143,20.60266],[-105.23154,20.60313],[-105.23084,20.60325],[-105.2306,20.6033],[-105.2305,20.60335],[-105.23037,20.60344],[-105.23025,20.60355],[-105.23017,20.60365],[-105.23012,20.6037],[-105.23004,20.60379],[-105.23,20.60382],[-105.22995,20.60384],[-105.22989,20.60385],[-105.22984,20.60385],[-105.22977,20.60385],[-105.22971,20.60384],[-105.22966,20.60382],[-105.22961,20.60378],[-105.22952,20.60371],[-105.22951,20.60365],[-105.22949,20.60359],[-105.22913,20.60368],[-105.22895,20.60366],[-105.22889,20.60364],[-105.22884,20.6036],[-105.22881,20.60356],[-105.22879,20.60353],[-105.22877,20.60349],[-105.22877,20.60344],[-105.22877,20.60338],[-105.22878,20.6033],[-105.2288,20.60324],[-105.22889,20.60304],[-105.22903,20.60277],[-105.22907,20.60269],[-105.22909,20.6026],[-105.22911,20.60256],[-105.22912,20.60252],[-105.22913,20.60247],[-105.22913,20.6024],[-105.22914,20.60233],[-105.22913,20.60226],[-105.22912,20.6022],[-105.2291,20.60213],[-105.22909,20.60209],[-105.22907,20.60204],[-105.22904,20.60198],[-105.229,20.60192],[-105.22897,20.60187],[-105.22893,20.60182],[-105.22888,20.60177],[-105.22883,20.60172],[-105.22875,20.60167],[-105.22869,20.60163],[-105.22798,20.60125],[-105.22778,20.60162],[-105.22755,20.60198],[-105.22734,20.60234],[-105.22732,20.60259],[-105.22624,20.6028],[-105.22633,20.6031],[-105.22639,20.60335],[-105.22642,20.60356],[-105.22643,20.60371],[-105.22643,20.60387],[-105.22643,20.60408],[-105.22643,20.60422],[-105.22644,20.60433],[-105.22647,20.60453],[-105.22652,20.60476],[-105.22654,20.6049],[-105.22656,20.60504],[-105.22656,20.60514],[-105.22656,20.6052],[-105.22655,20.60527],[-105.22654,20.60533],[-105.22653,20.6054],[-105.22659,20.60549],[-105.22663,20.60556],[-105.22718,20.60557],[-105.22719,20.6055],[-105.2272,20.60546],[-105.22723,20.60537],[-105.22734,20.6052],[-105.22786,20.6051],[-105.22801,20.6053],[-105.22822,20.60548],[-105.22851,20.60571],[-105.22932,20.6061],[-105.22956,20.60622],[-105.23001,20.60635],[-105.23025,20.60639],[-105.23039,20.60638],[-105.23133,20.60617],[-105.23211,20.6057],[-105.23206,20.60546],[-105.23238,20.60538],[-105.23318,20.60523],[-105.23414,20.60508],[-105.23421,20.60545],[-105.23441,20.60584],[-105.23458,20.60624],[-105.23457,20.60627],[-105.23468,20.60655],[-105.23446,20.60685],[-105.23405,20.60657],[-105.23371,20.60713],[-105.23351,20.60746],[-105.23353,20.60747],[-105.23328,20.6079],[-105.23291,20.60855],[-105.23274,20.6089],[-105.2325,20.60937],[-105.23232,20.60961],[-105.23214,20.60988],[-105.23198,20.61016],[-105.23193,20.6103],[-105.23187,20.61038],[-105.23178,20.61048],[-105.2317,20.61057],[-105.23149,20.61089],[-105.2311,20.61065],[-105.23086,20.6114],[-105.23083,20.61139],[-105.23077,20.61163],[-105.23074,20.6117],[-105.23056,20.61229],[-105.22974,20.61186],[-105.22882,20.61135],[-105.22876,20.61132],[-105.2287,20.61128],[-105.22844,20.61106],[-105.22832,20.61097],[-105.22828,20.61093],[-105.22827,20.61112],[-105.22828,20.61124],[-105.22828,20.6113],[-105.2283,20.61139],[-105.22836,20.61155],[-105.22856,20.61194],[-105.22861,20.61202],[-105.22865,20.61206],[-105.22872,20.61211],[-105.22885,20.61219],[-105.22962,20.61258],[-105.22946,20.61295],[-105.22928,20.61347],[-105.22925,20.61363],[-105.22916,20.61398],[-105.22892,20.61387],[-105.2289,20.61392],[-105.22888,20.61399],[-105.22887,20.61406],[-105.22888,20.61422],[-105.22885,20.61451],[-105.22878,20.61497],[-105.22877,20.61509],[-105.2287,20.6157],[-105.22867,20.61609],[-105.2286,20.61646],[-105.22855,20.61655],[-105.22844,20.61696],[-105.22825,20.61789],[-105.22815,20.61844],[-105.22704,20.61826],[-105.22566,20.61806],[-105.22551,20.6189],[-105.22533,20.61978],[-105.22483,20.61969],[-105.22467,20.61922],[-105.22332,20.61961],[-105.22318,20.61973],[-105.22308,20.61984],[-105.22299,20.61996],[-105.22255,20.61985],[-105.22241,20.61983],[-105.22216,20.61986],[-105.22177,20.62],[-105.22094,20.62032],[-105.2199,20.62075],[-105.21926,20.62102],[-105.21951,20.62153],[-105.2198,20.62211],[-105.21902,20.62246],[-105.21879,20.62256],[-105.21862,20.6225],[-105.21833,20.62276],[-105.21803,20.623],[-105.21783,20.62322],[-105.21789,20.62335],[-105.21802,20.62383],[-105.21802,20.62417],[-105.21729,20.62443],[-105.21646,20.6248],[-105.21601,20.625],[-105.21555,20.62518],[-105.2151,20.62523],[-105.21514,20.6257],[-105.21482,20.62572],[-105.21481,20.62599],[-105.21481,20.62665],[-105.21488,20.62689],[-105.21484,20.62709],[-105.21487,20.62718],[-105.21501,20.6272],[-105.21504,20.62789],[-105.21502,20.62817],[-105.21503,20.62846],[-105.21475,20.62843],[-105.2145,20.62923],[-105.2148,20.62931],[-105.21519,20.62942],[-105.215,20.62955],[-105.21429,20.62996],[-105.21374,20.62999],[-105.21259,20.63009],[-105.21149,20.63019],[-105.21151,20.62989],[-105.21141,20.6299],[-105.21138,20.62989],[-105.21127,20.62968],[-105.21122,20.6292],[-105.21114,20.62824],[-105.21111,20.62754],[-105.2111,20.62728],[-105.2104,20.62717],[-105.21041,20.6268],[-105.21013,20.62656],[-105.20918,20.6264],[-105.20844,20.62624],[-105.20787,20.62611],[-105.20747,20.62603],[-105.20747,20.6266],[-105.20691,20.62651],[-105.20694,20.62734],[-105.20641,20.62737],[-105.20646,20.62816],[-105.20657,20.62817],[-105.2066,20.62863],[-105.20657,20.62872],[-105.2065,20.62873],[-105.20653,20.62938],[-105.20658,20.63015],[-105.20704,20.63042],[-105.2064,20.63147],[-105.20589,20.63229],[-105.20659,20.63267],[-105.2075,20.63315],[-105.20738,20.63324],[-105.20732,20.63339],[-105.20706,20.63369],[-105.2068,20.63399],[-105.20691,20.6341],[-105.20742,20.6343],[-105.20738,20.63451],[-105.20694,20.6357],[-105.20636,20.63675],[-105.2055,20.63633],[-105.20494,20.63729],[-105.20485,20.63733],[-105.20512,20.63785],[-105.20469,20.63804],[-105.20547,20.63957],[-105.20555,20.6397],[-105.20581,20.64],[-105.20528,20.64037],[-105.2051,20.64056],[-105.20503,20.64065],[-105.2048,20.64096],[-105.20467,20.64102],[-105.20431,20.64165],[-105.20391,20.64242],[-105.20379,20.6426],[-105.20304,20.64302],[-105.20291,20.64308],[-105.2026,20.64322],[-105.20235,20.64329],[-105.20234,20.64344],[-105.20226,20.64502],[-105.20222,20.64544],[-105.20215,20.64605],[-105.20213,20.64634],[-105.20213,20.64639],[-105.20219,20.6464],[-105.20365,20.64638],[-105.21163,20.64685],[-105.21321,20.64721],[-105.21569,20.6492],[-105.21642,20.64981],[-105.21759,20.65022],[-105.22114,20.64889],[-105.22401,20.64955],[-105.22602,20.64949]]}];


/* ---------- Jumpeos en OLT (0.40): qué hilo (troncal y posición en DFO) tiene qué F/S/P, y para qué ----------
 * Hoja JUMPEOS (una fila por jumpeo, DATOS con todo) y fotos del medidor en Drive, carpeta "NODO · Jumpeos".
 * Registran el administrador y el ingeniero de red; consulta quien tenga Documentación. */
const ENC_JUMP = ['ID', 'FECHA', 'OLT', 'F/S/P', 'TRONCAL', 'POSICION DFO', 'POTENCIA DBM', 'TRAZO', 'PARA QUE', 'ESTADO', 'REGISTRO', 'FOTO', 'ACTUALIZADO', 'DATOS'];
const CARPETA_JUMP = 'NODO · Jumpeos';
const hojaJump_ = () => hojaCon_('JUMPEOS', ENC_JUMP);
const puedeJump_ = (u, escribir) => puede_(u, 'jump', escribir ? 2 : 1);
function listarJumpeos_(user) {
  if (!puedeJump_(user, false)) throw new Error('Tu usuario no tiene acceso a jumpeos.');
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
  exige_(user, 'jump', 1, 'Tu usuario no tiene acceso a jumpeos.');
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
    const resto = leerJson_(hojaDfo_(), ENC_DFO.length - 1).filter(f => f.sitio !== sitio);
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
        g.llegada = String(g.llegada || '').slice(0, 10);
        if (!guardarFilaJson_(hg, g, [g.id, g.serie, g.reserva, g.llegada, g.entregadoA, g.nota, g.actualizado, JSON.stringify(g)], ENC_TGG.indexOf('ACTUALIZADO'))) throw new Error('En el Sheets hay una versión más nueva.');
        out.gbics.push(g.id);
      } catch (e) { out.rechazos.push({ id: g && g.id, tipo: 'gbic', error: e.message }); }
    });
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
  'cuadrilla', 'asignoPor', 'avisoMedio', 'planeado', 'padre', 'coordsTrabajo', 'faltaRfc', 'qr2n', 'correccion', 'estadoPrevio', 'tecnico', 'tecnicoId'];   // 0.51.12: técnico asignado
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
    'cuadrilla', 'asignoPor', 'avisoMedio', 'padre', 'coordsTrabajo', 'qr2n', 'correccion', 'estadoPrevio', 'tecnico', 'tecnicoId']
    .forEach(k => { if (o[k] !== undefined) o[k] = detTxt_(o[k], 80); });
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
function detPorFolio_(c, idFolio, user, ex) {
  ex = ex || {};
  const os = detOs_(c['FOLIO/OS']); if (!os && !ex.detId) return;
  const h = hojaDet_(), todas = leerJson_(h, ENC_DET.length - 1), l = todas.filter(d => detAbierta_(d) && ((ex.detId && d.id === ex.detId) || (os && d.os === os)));
  const hf = String(c['HORA FINAL'] || ''), fin = aFecha_(c['HORA FINAL']);
  const termino = /^\d{4}-\d\d-\d\dT\d\d:\d\d/.test(hf) ? hf.slice(0, 16) : fin ? Utilities.formatDate(fin, Session.getScriptTimeZone(), "yyyy-MM-dd'T'HH:mm") : new Date().toISOString().slice(0, 16);
  const hecho = (Array.isArray(ex.hecho) ? ex.hecho : []).map(x => detTxt_(x, 40).toUpperCase()).filter(Boolean).slice(0, 8);
  const cerrar = (d, nota) => {
    const ahora = ahoraDe_(d.actualizado);
    d.estadoPrevio = d.estado; d.estado = 'TERMINADA'; d.termino = d.termino || termino; d.folio = idFolio;
    if (hecho.length) d.trabajo = hecho; else if (!(d.trabajo || []).length) d.trabajo = d.planeado || [];
    const t = tipoTrabajo_(d.trabajo, d.tg); if (t.tipo) d.tipoTrabajo = t.tipo; d.correccion = t.correccion;
    if (c['COORDENADAS']) d.coordsTrabajo = detTxt_(c['COORDENADAS'], 80);
    if (ex.qr2n) d.qr2n = detTxt_(ex.qr2n, 40).toUpperCase();
    d.notas = (d.notas || []).concat([{ f: ahora.slice(0, 16), q: 'NODO', t: nota }]).slice(-60); d.actualizado = ahora;
    guardarFilaJson_(h, d, filaDet_(d), ENC_DET.length - 2);
  };
  l.forEach(d => {
    cerrar(d, 'Terminada por el folio de ' + user.nombre + (hecho.length ? ': ' + hecho.join(', ') : ''));
    todas.filter(x => x.padre === d.id && detAbierta_(x)).forEach(x => { x.tipo = x.tipo || d.tipo; cerrar(x, 'Cerrada con su OS padre ' + d.os); });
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
    planeado: d.planeado || [], comentarios: d.comentarios || '', tg: !!d.tg, olt: d.olt || '', fsp: d.fsp || '', qr: d.qr || '', cluster: d.cluster || '', por: (viejo && viejo.por) || user.nombre, creado: (viejo && viejo.creado) || new Date().toISOString() });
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
  const cliF = f['CLIENTES AFECTADOS'], cliM = propio && hay(propio.clientesTP) ? propio.clientesTP : m.clientesTP;
  if (hay(cliF) && hay(cliM) && Number(cliF) !== Number(cliM)) out.push({ campo: 'Clientes afectados', folio: String(cliF), masiva: String(cliM) });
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
