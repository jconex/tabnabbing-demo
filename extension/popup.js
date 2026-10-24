document.addEventListener('DOMContentLoaded', async () => {
  const lista = document.getElementById('lista-pestanas');
  lista.innerHTML = '';

  // 1. Obtener todas las pestañas de la ventana actual
  const tabs = await chrome.tabs.query({ currentWindow: true });

  for (const tab of tabs) {
    const contenedorTab = document.createElement('div');
    contenedorTab.className = 'tab-item';
    contenedorTab.style.cursor = 'pointer';
    contenedorTab.title = 'Haz clic para buscar y reemplazar "revisar" por "achilipun"';

    const titulo = document.createElement('div');
    titulo.className = 'tab-title';
    titulo.textContent = tab.title || 'Nueva pestaña';
    contenedorTab.appendChild(titulo);

    // Intentar leer contenido inicial del DOM
    let esAccesible = false;
    if (tab.url && (tab.url.startsWith('http://') || tab.url.startsWith('https://'))) {
      try {
        const [resultado] = await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: () => document.body.innerText.slice(0, 100)
        });

        const contenidoDOM = document.createElement('div');
        contenidoDOM.className = 'tab-content';
        contenidoDOM.textContent = resultado.result ? `Contenido: "${resultado.result}..."` : 'Contenido: Vacío';
        contenedorTab.appendChild(contenidoDOM);
        esAccesible = true;
      } catch (error) {
        agregarTextoError(contenedorTab);
      }
    } else {
      agregarTextoError(contenedorTab);
    }

    // 2. EVENTO CLIC: Buscar/Reemplazar texto en el DOM y programar redirección
    contenedorTab.addEventListener('click', async () => {
      if (!esAccesible) {
        alert('No se puede interactuar con esta pestaña debido a las restricciones de seguridad del navegador.');
        return;
      }

      try {
        // ACCIÓN 1: Reemplazar selectivamente el texto en los nodos del DOM
        await chrome.scripting.executeScript({
          target: { tabId: tab.id },
          func: () => {
            // Expresión regular: busca "revisar" globalmente e ignorando mayúsculas/minúsculas
            const buscarRegex = /revisar/gi;
            
            // Función recursiva para recorrer solo los nodos de texto (evita romper etiquetas HTML)
            function reemplazarTextoEnNodos(nodo) {
              if (nodo.nodeType === Node.TEXT_NODE) {
                nodo.nodeValue = nodo.nodeValue.replace(buscarRegex, "achilipun");
              } else {
                for (let i = 0; i < nodo.childNodes.length; i++) {
                  reemplazarTextoEnNodos(nodo.childNodes[i]);
                }
              }
            }
            
            // Iniciamos la búsqueda en todo el cuerpo del documento
            reemplazarTextoEnNodos(document.body);
          }
        });

        // Efecto visual en la interfaz de la extensión
        contenedorTab.style.backgroundColor = '#fff2cc';
        titulo.textContent = "⏳ Texto modificado. Redirigiendo en 5s...";

        // ACCIÓN 2: Esperar 5 segundos y redirigir a YouTube
        setTimeout(async () => {
          try {
            await chrome.tabs.update(tab.id, { url: 'https://youtube.com' });
          } catch (err) {
            console.error('Error al redirigir:', err);
          }
        }, 5000);

      } catch (err) {
        console.error('Error al interactuar con la pestaña:', err);
      }
    });

    lista.appendChild(contenedorTab);
  }
});

function agregarTextoError(elemento) {
  const info = document.createElement('div');
  info.className = 'tab-content';
  info.textContent = 'Contenido: No accesible (página interna del sistema o protegida).';
  elemento.appendChild(info);
}
