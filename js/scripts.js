// ==============================
// Historial de acciones (Undo/Redo)
// ==============================
let undoStack = [];
let redoStack = [];
let selectedElement = null;

function saveState() {
  const slide = document.getElementById("slide");
  if (!slide) return;
  if (undoStack.length > 200) undoStack.shift();
  undoStack.push(slide.innerHTML);
  redoStack = [];
}

// ==============================
// MODAL PERSONALIZADO MEJORADO
// ==============================
function showModal({ title = "Información", message = "", input = false, image = false, onConfirm = null, onCancel = null }) {
  const modal = document.getElementById("customModal");
  const titleEl = document.getElementById("modalTitle");
  const messageEl = document.getElementById("modalMessage");
  const inputEl = document.getElementById("modalInput");
  const imageOptions = document.getElementById("imageOptions");
  const fileInput = document.getElementById("imageFile");
  const urlInput = document.getElementById("imageUrl");
  const preview = document.getElementById("imagePreview");
  const previewImg = document.getElementById("previewImg");
  const confirmBtn = document.getElementById("modalConfirm");
  const cancelBtn = document.getElementById("modalCancel");

  // Reset
  titleEl.textContent = title;
  messageEl.textContent = message;
  inputEl.style.display = input && !image ? "block" : "none";
  inputEl.value = "";
  messageEl.style.display = message ? "block" : "none";

  // Mostrar u ocultar sección de imagen
  imageOptions.style.display = image ? "block" : "none";
  if (image) {
    fileInput.value = "";
    urlInput.value = "";
    preview.style.display = "none";
    
    // Vista previa al seleccionar archivo
    const handleFileChange = (e) => {
      const file = e.target.files[0];
      if (file) {
        const reader = new FileReader();
        reader.onload = (ev) => {
          previewImg.src = ev.target.result;
          preview.style.display = "block";
        };
        reader.readAsDataURL(file);
      } else {
        preview.style.display = "none";
      }
    };

    // Limpiar listeners previos para evitar duplicados
    fileInput.removeEventListener("change", handleFileChange);
    fileInput.addEventListener("change", handleFileChange);
  }

  modal.style.display = "flex";

  return new Promise((resolve) => {
    const handleConfirm = () => {
      if (image) {
        const file = fileInput.files[0];
        const url = urlInput.value.trim();
        if (file) {
          const reader = new FileReader();
          reader.onload = () => {
            resolve({ type: 'file', data: reader.result });
            cleanup();
          };
          reader.readAsDataURL(file);
          return;
        } else if (url) {
          resolve({ type: 'url', data: url });
          cleanup();
          return;
        } else {
          resolve(null); // nada seleccionado
          cleanup();
          return;
        }
      } else {
        const value = input ? inputEl.value : true;
        resolve(value);
        cleanup();
      }
    };

    const handleCancel = () => {
      resolve(input || image ? null : false);
      cleanup();
    };

    const cleanup = () => {
      confirmBtn.removeEventListener("click", handleConfirm);
      cancelBtn.removeEventListener("click", handleCancel);
      modal.style.display = "none";
    };

    confirmBtn.addEventListener("click", handleConfirm);
    cancelBtn.addEventListener("click", handleCancel);

    const handleEscape = (e) => {
      if (e.key === "Escape") {
        handleCancel();
        window.removeEventListener("keydown", handleEscape);
      }
    };
    window.addEventListener("keydown", handleEscape);
  });
}

// Alias generales
async function customAlert(message, title = "Atención") {
  await showModal({ title, message });
}

async function customConfirm(message, title = "Confirmar") {
  return await showModal({ title, message });
}

async function customPrompt(message, title = "Entrada", placeholder = "") {
  const inputEl = document.getElementById("modalInput");
  inputEl.placeholder = placeholder;
  return await showModal({ title, message, input: true });
}

// Modal especial para imágenes
async function customImagePrompt() {
  return await showModal({ title: "Agregar Imagen", image: true });
}

// ==============================
// Undo / Redo con modales personalizados
// ==============================
async function undo() {
  if (undoStack.length > 0) {
    const slide = document.getElementById("slide");
    const currentState = slide.innerHTML;
    redoStack.push(currentState);

    const prevState = undoStack.pop();
    slide.innerHTML = prevState;
    if (selectedElement && selectedElement.classList) selectedElement.classList.remove('selected-element');
    selectedElement = null;
    if (window.MathJax) MathJax.typesetPromise();
  } else {
    await customAlert("No hay más pasos para deshacer.");
  }
}

async function redo() {
  if (redoStack.length > 0) {
    const slide = document.getElementById("slide");
    const currentState = slide.innerHTML;
    undoStack.push(currentState);

    const nextState = redoStack.pop();
    slide.innerHTML = nextState;
    if (selectedElement && selectedElement.classList) selectedElement.classList.remove('selected-element');
    selectedElement = null;
    if (window.MathJax) MathJax.typesetPromise();
  } else {
    await customAlert("No hay más pasos para rehacer.");
  }
}

// ==============================
// Selección mejorada
// ==============================
document.addEventListener("click", function(e) {
  const slide = document.getElementById("slide");
  if (!slide) return;
  if (!slide.contains(e.target)) return;

  const selectable = e.target.closest('#slide h1, #slide h2, #slide h3, #slide p, #slide img, #slide .math-container, #slide .plotly-container');
  if (selectedElement && selectedElement.classList) {
    selectedElement.classList.remove('selected-element');
  }

  if (selectable && slide.contains(selectable)) {
    selectedElement = selectable;
    selectedElement.classList.add('selected-element');
  } else {
    selectedElement = null;
  }
});

// ==============================
// Funciones de edición (con modales personalizados)
// ==============================
async function addTitle() {
  const title = await customPrompt("Escribe el título:", "Nuevo Título");
  if (title) {
    saveState();
    const h1 = document.createElement("h1");
    h1.innerText = title;
    document.getElementById("slide").appendChild(h1);
  }
}

async function addSubtitle() {
  const subtitle = await customPrompt("Escribe el subtítulo:", "Nuevo Subtítulo");
  if (subtitle) {
    saveState();
    const h2 = document.createElement("h2");
    h2.innerText = subtitle;
    document.getElementById("slide").appendChild(h2);
  }
}

async function addParagraph() {
  const text = await customPrompt("Escribe el párrafo:", "Nuevo Párrafo");
  if (text) {
    saveState();
    const p = document.createElement("p");
    p.innerText = text;
    document.getElementById("slide").appendChild(p);
  }
}

async function addLatex() {
  const latex = await customPrompt("Escribe la fórmula LaTeX:", "Fórmula LaTeX");
  if (latex) {
    saveState();
    const container = document.createElement("div");
    container.className = "math-container";
    container.style.textAlign = "center";
    container.style.margin = "15px 0";

    const formulaDiv = document.createElement("div");
    formulaDiv.innerHTML = `\\(${latex}\\)`;

    container.appendChild(formulaDiv);
    document.getElementById("slide").appendChild(container);

    // Renderizar con MathJax y luego agrupar
    if (window.MathJax) {
      try {
        await MathJax.typesetPromise([formulaDiv]);
      } catch (err) {
        console.warn("Error en MathJax:", err);
      }
    }
    // Llamar con un breve retraso para evitar race conditions
    setTimeout(groupConsecutiveFormulas, 50);
  }
}

async function addImage() {
  const result = await customImagePrompt();
  
  if (!result) {
    // Cancelado o nada ingresado
    return;
  }

  saveState();
  const img = document.createElement("img");
  img.style.maxWidth = "100%";
  img.style.maxHeight = "300px";
  img.style.display = "block";
  img.style.margin = "10px auto";

  if (result.type === 'url') {
    img.src = result.data;
  } else if (result.type === 'file') {
    img.src = result.data; // data URL
  }

  document.getElementById("slide").appendChild(img);
}

async function clearSlide() {
  const confirmed = await customConfirm("¿Está seguro de que desea eliminar todo el contenido?");
  if (confirmed) {
    saveState();
    document.getElementById("slide").innerHTML = "";
    if (selectedElement && selectedElement.classList) selectedElement.classList.remove('selected-element');
    selectedElement = null;
  }
}

function downloadHTML() {
  const slideContent = document.getElementById("slide").innerHTML;
  const currentColor = localStorage.getItem('titleColor') || '#004080';
  const docBgColor = localStorage.getItem('docBgColor') || '#ffffff';
  const htmlContent = `<!DOCTYPE html>
<html lang="es">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Documento Generado</title>
  <script src="https://polyfill.io/v3/polyfill.min.js?features=es6"></script>
  <script src="https://cdn.jsdelivr.net/npm/mathjax@3/es5/tex-mml-chtml.js"></script>
  <style>
    body {
      font-family: "Segoe UI", Arial, sans-serif;
      background: ${docBgColor};
      color: #333;
      margin: 0;
      padding: 20px;
      line-height: 1.6;
    }
    .container {
      max-width: 900px;
      margin: 2rem auto;
      background: white;
      padding: 2rem;
      border-radius: 8px;
      box-shadow: 0 0 12px rgba(0,0,0,0.15);
      overflow: hidden;
      box-sizing: border-box;
    }
    h1 {
      color: ${currentColor};
      border-left: 5px solid ${currentColor};
      padding-left: 0.5rem;
      margin-top: 0;
      margin-bottom: 1rem;
      word-wrap: break-word;
      overflow-wrap: break-word;
      white-space: normal;
      line-height: 1.3;
    }
    h2 {
      color: ${currentColor};
      border-bottom: 2px solid #ddd;
      padding-bottom: 0.3rem;
      margin-top: 1.5rem;
      margin-bottom: 1rem;
      word-wrap: break-word;
      overflow-wrap: break-word;
      white-space: normal;
      line-height: 1.3;
    }
    h3 {
      color: ${currentColor};
      margin-top: 1rem;
      margin-bottom: 0.5rem;
      word-wrap: break-word;
      overflow-wrap: break-word;
      white-space: normal;
    }
    p {
      text-align: justify;
      word-wrap: break-word;
      overflow-wrap: break-word;
      max-width: 100%;
    }
    div {
      word-wrap: break-word;
      overflow-wrap: break-word;
      max-width: 100%;
    }
    .math-container {
      max-width: 100%;
      overflow-x: auto;
      padding: 10px 0;
    }
    .MathJax, mjx-container {
      max-width: 100% !important;
      overflow-x: auto;
    }
    pre, code {
      white-space: pre-wrap;
      word-wrap: break-word;
      max-width: 100%;
      overflow-x: auto;
    }
  </style>
</head>
<body>
  <div class="container">
    ${slideContent}
  </div>
</body>
</html>`;
  const blob = new Blob([htmlContent], { type: 'text/html' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'documento-generado.html';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

// ==============================
// Borrar elemento seleccionado
// ==============================
async function deleteElement() {
  if (!selectedElement) {
    await customAlert("Primero selecciona un elemento dentro del documento.");
    return;
  }

  const slide = document.getElementById("slide");
  if (selectedElement === slide || selectedElement.id === "slide") {
    await customAlert("No se puede borrar el contenedor principal.");
    return;
  }

  saveState();
  if (selectedElement && selectedElement.remove) {
    selectedElement.remove();
  }
  selectedElement = null;
}

// ==============================
// Insertar antes / después
// ==============================
async function chooseElementType(callback) {
  const choice = await customPrompt("¿Qué deseas insertar? (titulo, subtitulo, parrafo, latex, imagen)", "Insertar Elemento");
  if (!choice) return;

  let newEl = null;

  switch (choice.toLowerCase()) {
    case "titulo":
      const title = await customPrompt("Escribe el título:", "Título");
      if (title) {
        newEl = document.createElement("h1");
        newEl.innerText = title;
      }
      break;
    case "subtitulo":
      const subtitle = await customPrompt("Escribe el subtítulo:", "Subtítulo");
      if (subtitle) {
        newEl = document.createElement("h2");
        newEl.innerText = subtitle;
      }
      break;
    case "parrafo":
      const text = await customPrompt("Escribe el párrafo:", "Párrafo");
      if (text) {
        newEl = document.createElement("p");
        newEl.innerText = text;
      }
      break;
    case "latex":
      const latex = await customPrompt("Escribe la fórmula LaTeX:", "Fórmula LaTeX");
      if (latex) {
        newEl = document.createElement("div");
        newEl.className = "math-container";
        newEl.style.textAlign = "center";
        newEl.style.margin = "15px 0";
        const formulaDiv = document.createElement("div");
        formulaDiv.innerHTML = `\\(${latex}\\)`;
        newEl.appendChild(formulaDiv);
      }
      break;
    case "imagen":
      const url = await customPrompt("URL de la imagen:", "URL de Imagen");
      if (url) {
        newEl = document.createElement("img");
        newEl.src = url;
        newEl.style.maxWidth = "100%";
        newEl.style.maxHeight = "300px";
        newEl.style.display = "block";
        newEl.style.margin = "10px auto";
      }
      break;
    default:
      await customAlert("Opción no válida.");
      return;
  }

  if (newEl) {
    saveState();
    callback(newEl);
    const formulaChild = newEl.querySelector && newEl.querySelector("div");
    if (formulaChild && window.MathJax) MathJax.typesetPromise([formulaChild]);
  }
}

async function insertBeforeElement() {
  if (selectedElement) {
    chooseElementType((newEl) => {
      selectedElement.parentNode.insertBefore(newEl, selectedElement);
    });
  } else {
    await customAlert("Primero selecciona un elemento para insertar antes.");
  }
}

async function insertAfterElement() {
  if (selectedElement) {
    chooseElementType((newEl) => {
      selectedElement.parentNode.insertBefore(newEl, selectedElement.nextSibling);
    });
  } else {
    await customAlert("Primero selecciona un elemento para insertar después.");
  }
}

// ==============================
// Editar elemento
// ==============================
async function editElement() {
  if (!selectedElement) {
    await customAlert("Primero selecciona un elemento para editar.");
    return;
  }

  const slide = document.getElementById("slide");
  if (selectedElement === slide || selectedElement.id === "slide") {
    await customAlert("No se puede editar el contenedor principal.");
    return;
  }

  saveState();

  if (selectedElement.tagName === "H1" || selectedElement.tagName === "H2" || selectedElement.tagName === "P") {
    const newText = await customPrompt("Editar texto:", "Editar", selectedElement.innerText);
    if (newText !== null) {
      selectedElement.innerText = newText;
    }
  } else if (selectedElement.tagName === "IMG") {
    const newUrl = await customPrompt("Editar URL de la imagen:", "Editar Imagen", selectedElement.src);
    if (newUrl !== null) {
      selectedElement.src = newUrl;
    }
  } else if (selectedElement.classList && selectedElement.classList.contains("math-container")) {
    const inner = selectedElement.querySelector("div");
    const currentFormula = inner ? inner.innerText.replace(/\\\(|\\\)/g, "") : "";
    const newLatex = await customPrompt("Editar fórmula LaTeX:", "Editar Fórmula", currentFormula);
    if (newLatex !== null && inner) {
      inner.innerHTML = `\\(${newLatex}\\)`;
      if (window.MathJax) MathJax.typesetPromise([inner]);
    }
  } else {
    await customAlert("Este tipo de elemento no se puede editar directamente.");
  }
}

// ==============================
// Color de títulos y funciones adicionales
// ==============================
function changeTitleColor(color) {
  const titles = document.querySelectorAll('#slide h1, #slide h2, #slide h3');
  titles.forEach(title => {
    title.style.color = color;
    if (title.tagName === 'H1') {
      title.style.borderLeftColor = color;
    }
  });
  document.querySelectorAll('.color-option').forEach(option => {
    option.classList.remove('selected');
  });
  if (typeof event !== 'undefined' && event.target) {
    event.target.classList.add('selected');
  }
  localStorage.setItem('titleColor', color);
}

function applySavedColor() {
  const savedColor = localStorage.getItem('titleColor');
  if (savedColor) {
    changeTitleColor(savedColor);
    document.querySelectorAll('.color-option').forEach(option => {
      if (option.style.backgroundColor === savedColor) {
        option.classList.add('selected');
      }
    });
  }
}

document.addEventListener('DOMContentLoaded', function() {
  applySavedColor();
});

// ==============================
// Mover elemento seleccionado
// ==============================
async function moveUp() {
  if (!selectedElement) {
    await customAlert("Primero selecciona un elemento para mover.");
    return;
  }
  const prevSibling = selectedElement.previousElementSibling;
  if (!prevSibling) {
    await customAlert("El elemento ya está en la parte superior.");
    return;
  }
  saveState();
  selectedElement.parentNode.insertBefore(selectedElement, prevSibling);
}

async function moveDown() {
  if (!selectedElement) {
    await customAlert("Primero selecciona un elemento para mover.");
    return;
  }
  const nextSibling = selectedElement.nextElementSibling;
  if (!nextSibling) {
    await customAlert("El elemento ya está en la parte inferior.");
    return;
  }
  saveState();
  selectedElement.parentNode.insertBefore(nextSibling, selectedElement);
}

// ==============================
// Cargar HTML desde archivo
// ==============================
async function loadHTML() {
  const input = document.createElement('input');
  input.type = 'file';
  input.accept = '.html,.htm';

  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (ev) => {
      const htmlContent = ev.target.result;
      const parser = new DOMParser();
      const doc = parser.parseFromString(htmlContent, 'text/html');

      let content = doc.querySelector('.container');
      if (!content) {
        content = doc.body;
      }

      if (!content || !content.innerHTML.trim()) {
        customAlert("El archivo no contiene contenido válido.");
        return;
      }

      saveState();

      if (selectedElement && selectedElement.classList) {
        selectedElement.classList.remove('selected-element');
      }
      selectedElement = null;

      const slide = document.getElementById("slide");
      slide.insertAdjacentHTML('beforeend', content.innerHTML);

      applySavedColor();

      // Renderizar fórmulas y luego agrupar
      if (window.MathJax) {
        MathJax.typesetPromise([slide]).catch(err => {
          console.warn("Error al renderizar fórmulas tras cargar HTML:", err);
        }).finally(() => {
          setTimeout(groupConsecutiveFormulas, 50);
        });
      } else {
        setTimeout(groupConsecutiveFormulas, 50);
      }

      customAlert("Contenido HTML insertado al final.");
    };

    reader.onerror = () => {
      customAlert("Error al leer el archivo.");
    };

    reader.readAsText(file);
  };

  input.click();
}

// ==============================
// Colapsar/Expandir Secciones
// ==============================

/**
 * Determina si un título es de nivel superior o igual a otro.
 * h1 = 1, h2 = 2, h3 = 3
 */
function getHeadingLevel(tagName) {
  if (tagName === 'H1') return 1;
  if (tagName === 'H2') return 2;
  if (tagName === 'H3') return 3;
  return Infinity; // no es título
}

/**
 * Oculta o muestra la sección que comienza en el título dado.
 */
function toggleSection() {
  if (!selectedElement || !/H[1-3]/.test(selectedElement.tagName)) {
    customAlert("Selecciona un título (h1, h2 o h3) para colapsar su sección.");
    return;
  }

  saveState();

  const slide = document.getElementById("slide");
  const headings = Array.from(slide.querySelectorAll('h1, h2, h3'));
  const currentIndex = headings.indexOf(selectedElement);

  if (currentIndex === -1) return;

  const currentLevel = getHeadingLevel(selectedElement.tagName);
  let nextIndex = currentIndex + 1;
  const elementsToToggle = [];

  // Recopilar todos los elementos hasta el próximo título de nivel <= actual
  while (nextIndex < headings.length) {
    const nextHeading = headings[nextIndex];
    const nextLevel = getHeadingLevel(nextHeading.tagName);
    if (nextLevel <= currentLevel) break;
    nextIndex++;
  }

  // Elementos desde el título actual (excluyendo) hasta el próximo título (excluyendo)
  let current = selectedElement.nextElementSibling;
  while (current && (!current.tagName || !/H[1-3]/.test(current.tagName))) {
    elementsToToggle.push(current);
    current = current.nextElementSibling;
  }

  if (elementsToToggle.length === 0) {
    customAlert("Esta sección no tiene contenido para ocultar.");
    return;
  }

  // Verificar si ya está oculta (primero oculto)
  const isCollapsed = elementsToToggle.some(el => el.style.display === 'none');

  elementsToToggle.forEach(el => {
    el.style.display = isCollapsed ? '' : 'none';
  });

  // Añadir/mostrar indicador visual en el título (opcional pero útil)
  const indicator = selectedElement.querySelector('.collapse-indicator');
  if (isCollapsed) {
    if (indicator) indicator.remove();
  } else {
    if (!indicator) {
      const span = document.createElement('span');
      span.className = 'collapse-indicator';
      span.textContent = ' ▼';
      span.style.color = '#888';
      selectedElement.appendChild(span);
    }
  }
}

/**
 * Muestra todas las secciones ocultas en el documento.
 */
function expandAllSections() {
  const slide = document.getElementById("slide");
  const hiddenElements = slide.querySelectorAll('[style*="display: none"]');
  if (hiddenElements.length === 0) {
    return; // nada que expandir
  }

  saveState();

  hiddenElements.forEach(el => {
    el.style.display = '';
  });

  // Eliminar todos los indicadores
  const indicators = slide.querySelectorAll('.collapse-indicator');
  indicators.forEach(ind => ind.remove());
}

// ==============================
// FUNCIONES PARA EL PANEL DE COLORES
// ==============================

// Cambiar color de fondo del documento
function changeDocumentColor(color) {
  document.body.style.backgroundColor = color;
  localStorage.setItem('docBgColor', color);
}

// Cambiar color de texto seleccionado
function changeTextColor(color) {
  if (!selectedElement) {
    customAlert("Primero selecciona un elemento para cambiar su color de texto.");
    return;
  }
  selectedElement.style.color = color;
}

// Resaltar texto seleccionado
function highlightText(color) {
  if (!selectedElement) {
    customAlert("Primero selecciona un elemento para resaltarlo.");
    return;
  }
  selectedElement.style.backgroundColor = color;
  selectedElement.style.padding = "2px 4px";
  selectedElement.style.borderRadius = "3px";
}

// Event listeners para colores
document.addEventListener('DOMContentLoaded', function() {
  // Color del documento
  document.querySelectorAll('.color-circle[data-color]').forEach(circle => {
    circle.addEventListener('click', function() {
      const color = this.getAttribute('data-color');
      changeDocumentColor(color);
    });
  });

  // Color del texto
  document.querySelectorAll('.color-circle[data-color]').forEach(circle => {
    circle.addEventListener('click', function() {
      const color = this.getAttribute('data-color');
      if (this.parentElement.querySelector('h4').textContent === 'Color del Texto') {
        changeTextColor(color);
      }
    });
  });

  // Resaltar texto
  document.querySelectorAll('.btn-highlight[data-highlight]').forEach(btn => {
    btn.addEventListener('click', function() {
      const highlightColor = this.getAttribute('data-highlight');
      let color = '#ffff00'; // amarillo por defecto
      if (highlightColor === 'cyan') color = '#00ffff';
      if (highlightColor === 'white') color = '#ffffffff';
      else if (highlightColor === 'pink') color = '#ffc0cb';
      highlightText(color);
    });
  });

  // Aplicar color guardado
  const savedBgColor = localStorage.getItem('docBgColor');
  if (savedBgColor) {
    document.body.style.backgroundColor = savedBgColor;
  }
});

// ==============================
// FUNCIONES PARA AGRUPAR FÓRMULAS
// ==============================

/**
 * Agrupa fórmulas LaTeX consecutivas en un solo bloque con botones de navegación.
 */
function groupConsecutiveFormulas() {
  const slide = document.getElementById("slide");
  if (!slide) return;

  // 1. Eliminar todos los grupos existentes y devolver fórmulas al slide
  const existingGroups = slide.querySelectorAll('.formula-group');
  for (const group of existingGroups) {
    const formulas = Array.from(group.querySelectorAll('.math-container'));
    for (const formula of formulas) {
      // Solo insertar si el grupo aún está en el DOM
      if (group.parentNode === slide) {
        slide.insertBefore(formula, group);
      } else {
        // Si el grupo ya fue removido, añadir al final
        slide.appendChild(formula);
      }
    }
    if (group.parentNode) {
      group.remove();
    }
  }

  // 2. Recorrer el slide en vivo para encontrar bloques consecutivos
  let current = slide.firstChild;
  while (current) {
    if (current.classList && current.classList.contains('math-container')) {
      const blockStart = current;
      const block = [blockStart];

      let next = current.nextSibling;
      while (next && next.classList && next.classList.contains('math-container')) {
        block.push(next);
        next = next.nextSibling;
      }

      if (block.length > 1) {
        const group = document.createElement('div');
        group.className = 'formula-group';
        group.dataset.currentIndex = '0';

        const nav = document.createElement('div');
        nav.className = 'formula-nav';
        nav.innerHTML = `
          <button class="btn-nav prev" onclick="navigateFormula(this, -1)">◀</button>
          <span class="formula-counter">1 / ${block.length}</span>
          <button class="btn-nav next" onclick="navigateFormula(this, 1)">▶</button>
        `;
        group.appendChild(nav);

        for (const formula of block) {
          group.appendChild(formula);
        }

        // ¡Importante!: Asegurarse de que blockStart aún sea hijo de slide
        if (blockStart.parentNode === slide) {
          slide.insertBefore(group, blockStart);
        } else {
          slide.appendChild(group);
        }

        updateFormulaGroup(group, 0);
        current = group.nextSibling;
      } else {
        current = block[0].nextSibling;
      }
    } else {
      current = current.nextSibling;
    }
  }
}

function updateFormulaGroup(group, index = 0) {
  const formulas = Array.from(group.querySelectorAll('.math-container'));
  formulas.forEach((f, i) => {
    f.style.display = i === index ? 'block' : 'none';
  });
  group.dataset.currentIndex = index;
  const counter = group.querySelector('.formula-counter');
  if (counter) {
    counter.textContent = `${index + 1} / ${formulas.length}`;
  }
  if (window.MathJax && formulas[index]) {
    MathJax.typesetPromise([formulas[index]]).catch(console.warn);
  }
}

function navigateFormula(button, direction) {
  const group = button.closest('.formula-group');
  if (!group) return;
  const formulas = Array.from(group.querySelectorAll('.math-container'));
  const total = formulas.length;
  let currentIndex = parseInt(group.dataset.currentIndex) || 0;
  let newIndex = currentIndex + direction;
  if (newIndex < 0) newIndex = total - 1;
  if (newIndex >= total) newIndex = 0;
  updateFormulaGroup(group, newIndex);
}

// Exponer globalmente
window.navigateFormula = navigateFormula;
window.updateFormulaGroup = updateFormulaGroup;


/**
 * Permite al usuario insertar una gráfica interactiva usando Plotly.js.
 * El usuario pega código JavaScript válido que define 'data' y 'layout'.
 */
async function addPlotlyGraph() {
  const exampleCode = `// Ejemplo: Recta numérica simple
const data = [{
  x: [-5, 5],
  y: [0, 0],
  mode: 'lines+markers',
  line: { color: 'black', width: 2 },
  marker: { size: 6 }
}];
const layout = {
  title: 'Recta numérica',
  xaxis: { range: [-6, 6], zeroline: false, showgrid: true },
  yaxis: { range: [-1, 1], visible: false },
  margin: { l: 20, r: 20, t: 40, b: 20 },
  height: 150
};`;

  const code = await customPrompt(
    "Pega el código JavaScript que define tu gráfica con Plotly.\n\n" +
    "Debes asignar a las variables 'data' y 'layout'.\n" +
    "Puedes usar el ejemplo como guía.",
    "Gráfica con Plotly",
    exampleCode
  );

  if (!code) return;

  saveState();

  // Crear contenedor único
  const containerId = 'plotly-' + Date.now();
  const container = document.createElement('div');
  container.className = 'plotly-container';
  container.style.margin = '20px auto';
  container.style.maxWidth = '100%';
  container.id = containerId;

  document.getElementById('slide').appendChild(container);

  // Intentar ejecutar el código del usuario en un contexto seguro
  try {
    // Usamos un IIFE para aislar variables
    const wrappedCode = `(function() {
      ${code}
      if (typeof data === 'undefined' || typeof layout === 'undefined') {
        throw new Error('Debes definir "data" y "layout"');
      }
      return { data, layout };
    })();`;

    const { data, layout } = eval(wrappedCode);

    // Renderizar con Plotly
    Plotly.newPlot(containerId, data, layout, {
      responsive: true,
      displayModeBar: false
    });

  } catch (error) {
    container.innerHTML = `<div style="color:red; padding:10px; background:#ffeeee; border:1px solid #ffcccc;">
      ❌ Error en la gráfica: ${error.message}
    </div>`;
    console.error("Error en gráfica Plotly:", error);
  }

  // Agrupar fórmulas si existe alguna interacción posterior
  setTimeout(groupConsecutiveFormulas, 100);
}

// ==============================
// MODO PRESENTACIÓN
// ==============================
let isPresentationMode = false;
let currentSlideIndex = 0;
let slideElements = [];

/**
 * Alternar entre modo edición y modo presentación
 */
function togglePresentation() {
  const appContainer = document.querySelector('.app-container');
  const slideArea = document.getElementById('slide');
  
  // Solo verificar si el documento está vacío CUANDO SE INTENTA ENTRAR en el modo presentación
  if (!isPresentationMode) {
    if (!slideArea || slideArea.children.length === 0) {
      customAlert("El documento está vacío. Agrega contenido primero.");
      return;
    }
  }
  
  isPresentationMode = !isPresentationMode;
  
  if (isPresentationMode) {
    // Entrar en modo presentación
    enterPresentationMode();
  } else {
    // Salir del modo presentación
    exitPresentationMode();
  }
}

/**
 * Entrar en modo presentación
 */
function enterPresentationMode() {
  const slideArea = document.getElementById('slide');
  
  // Guardar estado actual
  saveState();
  
  // Capturar los elementos ORIGINALES antes de modificar el DOM
  slideElements = Array.from(slideArea.children);
  
  // Verificar que hay contenido
  if (slideElements.length === 0) {
    customAlert("El documento está vacío. Agrega contenido primero.");
    isPresentationMode = false;
    return;
  }
  
  // Ocultar paneles laterales
  document.querySelector('.sidebar-left').style.display = 'none';
  document.querySelector('.sidebar-right').style.display = 'none';
  
  // Crear contenedor de presentación
  const presentationContainer = document.createElement('div');
  presentationContainer.id = 'presentation-container';
  presentationContainer.className = 'presentation-mode';
  
  // Crear área de slides
  const slidesContainer = document.createElement('div');
  slidesContainer.id = 'slides-container';
  
  // Crear cada slide
  slideElements.forEach((element, index) => {
    const slide = document.createElement('div');
    slide.className = 'presentation-slide';
    slide.dataset.index = index;
    
    // Clonar el elemento para no modificar el original
    const clonedElement = element.cloneNode(true);
    slide.appendChild(clonedElement);
    
    slidesContainer.appendChild(slide);
  });
  
  presentationContainer.appendChild(slidesContainer);
  
  // Crear controles de navegación
  const controls = document.createElement('div');
  controls.id = 'presentation-controls';
  controls.className = 'presentation-controls';
  controls.innerHTML = `
    <button class="btn-nav-presentation" onclick="goToSlide(0)" title="Inicio">🏠 Inicio</button>
    <button class="btn-nav-presentation" onclick="previousSlide()" title="Anterior">⬅ Anterior</button>
    <span id="slide-counter" class="slide-counter">${currentSlideIndex + 1} / ${slideElements.length}</span>
    <button class="btn-nav-presentation" onclick="nextSlide()" title="Siguiente">Siguiente ➡</button>
    <button class="btn-nav-presentation btn-exit" onclick="togglePresentation()" title="Salir">Salir ✕</button>
  `;
  
  presentationContainer.appendChild(controls);
  
  // Reemplazar el contenido del editor-main con el contenedor de presentación
  const editorMain = document.querySelector('.editor-main');
  editorMain.innerHTML = '';
  editorMain.appendChild(presentationContainer);
  
  // Mostrar primer slide
  currentSlideIndex = 0;
  updateSlideVisibility();
  
  // Agregar listeners para teclas
  document.addEventListener('keydown', handlePresentationKeys);
}

/**
 * Salir del modo presentación
 */
/**
 * Salir del modo presentación
 */
function exitPresentationMode() {
  // Restaurar paneles laterales
  document.querySelector('.sidebar-left').style.display = '';
  document.querySelector('.sidebar-right').style.display = '';
  
  // Eliminar listeners de teclas
  document.removeEventListener('keydown', handlePresentationKeys);
  
  // Eliminar el contenedor de presentación
  const presentationContainer = document.getElementById('presentation-container');
  if (presentationContainer) {
    presentationContainer.remove();
  }
  
  // Restaurar el área de edición original con su estructura completa
  const editorMain = document.querySelector('.editor-main');
  editorMain.innerHTML = `
    <div class="editor-header">
      <h1>Editor Interactivo</h1>
      <div class="info-block">
        Utilice los botones del panel izquierdo para agregar elementos a su documento. 
        Puede agregar títulos, párrafos, fórmulas matemáticas en LaTeX e imágenes.
      </div>
    </div>
    <div class="slide" id="slide"></div>
  `;
  
  // Obtener el contenedor slide
  const slideArea = document.getElementById('slide');
  
  // Restaurar contenido original desde slideElements
  if (slideElements && slideElements.length > 0) {
    slideElements.forEach(element => {
      slideArea.appendChild(element.cloneNode(true));
    });
  }
  
  // Reaplicar colores guardados
  applySavedColor();
  
  // Re-renderizar fórmulas si existen
  if (window.MathJax) {
    MathJax.typesetPromise([slideArea]).catch(err => {
      console.warn("Error al renderizar fórmulas:", err);
    });
  }
  
  // Agrupar fórmulas consecutivas
  setTimeout(groupConsecutiveFormulas, 50);
  
  // Limpiar variables de presentación
  slideElements = [];
  currentSlideIndex = 0;
}

/**
 * Actualizar visibilidad de slides
 */
function updateSlideVisibility() {
  const slides = document.querySelectorAll('.presentation-slide');
  slides.forEach((slide, index) => {
    slide.style.display = (index === currentSlideIndex) ? 'block' : 'none';
  });
  
  // Actualizar contador
  const counter = document.getElementById('slide-counter');
  if (counter) {
    counter.textContent = `${currentSlideIndex + 1} / ${slideElements.length}`;
  }
  
  // Renderizar fórmulas en el slide actual
  const currentSlide = slides[currentSlideIndex];
  if (currentSlide && window.MathJax) {
    MathJax.typesetPromise([currentSlide]).catch(console.warn);
  }
}

/**
 * Ir al slide específico
 */
function goToSlide(index) {
  if (index >= 0 && index < slideElements.length) {
    currentSlideIndex = index;
    updateSlideVisibility();
  }
}

/**
 * Slide anterior
 */
function previousSlide() {
  if (currentSlideIndex > 0) {
    currentSlideIndex--;
    updateSlideVisibility();
  }
}

/**
 * Slide siguiente
 */
function nextSlide() {
  if (currentSlideIndex < slideElements.length - 1) {
    currentSlideIndex++;
    updateSlideVisibility();
  }
}

/**
 * Manejar teclas en modo presentación
 */
function handlePresentationKeys(e) {
  if (!isPresentationMode) return;
  
  // Flecha izquierda o tecla A: anterior
  if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
    e.preventDefault();
    previousSlide();
  }
  
  // Flecha derecha, tecla D o Enter: siguiente
  if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D' || e.key === 'Enter') {
    e.preventDefault();
    nextSlide();
  }
  
  // Tecla Escape o S: salir
  if (e.key === 'Escape' || e.key === 's' || e.key === 'S') {
    e.preventDefault();
    togglePresentation();
  }
  
  // Tecla I o Home: inicio
  if (e.key === 'i' || e.key === 'I' || e.key === 'Home') {
    e.preventDefault();
    goToSlide(0);
  }
}

// Exponer funciones globalmente
window.togglePresentation = togglePresentation;
window.goToSlide = goToSlide;
window.previousSlide = previousSlide;
window.nextSlide = nextSlide;