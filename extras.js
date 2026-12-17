(() => {
  const ORIGINAL = { letra: '#ffffff', fondo: '#000000', boton: '#1f6feb' };
  const TEMAS = {
    'Tiburón azul': { letra: '#e8f4ff', fondo: '#06132b', boton: '#1593ff' },
    'Negro clásico': ORIGINAL,
    'Claro': { letra: '#111111', fondo: '#ffffff', boton: '#1f6feb' },
  };

  const estilo = document.createElement('style');
  estilo.textContent =
    'body:not(.invisible), body:not(.invisible) #viewport { background: var(--fondo); }' +
    'body:not(.invisible) #content { color: var(--letra); }' +
    'html, body.invisible, body.invisible #viewport { background: transparent !important; }' +
    '.tb-btn.principal, .tb-btn.principal:hover, .tb-btn.activo { background: var(--boton); border-color: var(--boton); }' +
    '#panelColor { position: fixed; top: 44px; left: 10px; z-index: 200; background: #1a1a20; color: #fff; border: 1px solid #444; border-radius: 8px; padding: 12px; display: flex; flex-direction: column; gap: 8px; font-size: 13px; -webkit-app-region: no-drag; }' +
    '#panelColor[hidden], body.invisible #panelColor { display: none; }' +
    '#panelColor label { display: flex; justify-content: space-between; gap: 16px; }';
  document.head.appendChild(estilo);

  let colores = Object.assign({}, ORIGINAL);
  try { Object.assign(colores, JSON.parse(localStorage.getItem('tp_colores'))); } catch (e) {}

  const panel = document.createElement('div');
  panel.id = 'panelColor';
  panel.hidden = true;
  document.body.appendChild(panel);

  function boton(texto, padre, accion) {
    const b = document.createElement('button');
    b.className = 'tb-btn';
    b.textContent = texto;
    b.addEventListener('click', accion);
    padre.appendChild(b);
    return b;
  }

  const entradas = {};
  function aplicar(nuevos) {
    colores = Object.assign({}, nuevos);
    for (const clave in ORIGINAL) {
      document.documentElement.style.setProperty('--' + clave, colores[clave]);
      if (entradas[clave]) entradas[clave].value = colores[clave];
    }
    localStorage.setItem('tp_colores', JSON.stringify(colores));
  }

  boton('✕ Cerrar panel', panel, () => { panel.hidden = true; });
  [['letra', 'Letra'], ['fondo', 'Fondo'], ['boton', 'Botones']].forEach(([clave, nombre]) => {
    const etiqueta = document.createElement('label');
    etiqueta.textContent = nombre;
    const entrada = document.createElement('input');
    entrada.type = 'color';
    entrada.addEventListener('input', () => aplicar(Object.assign({}, colores, { [clave]: entrada.value })));
    etiqueta.appendChild(entrada);
    panel.appendChild(etiqueta);
    entradas[clave] = entrada;
  });
  for (const nombre in TEMAS) boton(nombre, panel, () => aplicar(TEMAS[nombre]));
  boton('Restaurar original', panel, () => aplicar(ORIGINAL));
  aplicar(colores);

  const grupo = document.querySelector('#topbar .tb-group');
  boton('🎨', grupo, () => { panel.hidden = !panel.hidden; });

  let protegido = localStorage.getItem('tp_proteger') === '1';
  const escudo = boton('🛡', grupo, () => {
    protegido = !protegido;
    ponerProteccion();
  });
  function ponerProteccion() {
    escudo.classList.toggle('activo', protegido);
    escudo.title = protegido ? 'Oculto al compartir: activado' : 'Oculto al compartir: desactivado';
    localStorage.setItem('tp_proteger', protegido ? '1' : '0');
    window.api.proteger(protegido);
  }
  ponerProteccion();

  window.addEventListener('keydown', (e) => {
    if (e.code === 'Escape' && !panel.hidden) {
      e.stopImmediatePropagation();
      panel.hidden = true;
    }
  }, true);
})();
