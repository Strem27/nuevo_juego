/**
 * Micro-tutoriales que aparecen la primera vez que el jugador encuentra un concepto nuevo.
 */
(function (root) {
  'use strict';
  const CN = root.CodigoNexus = root.CodigoNexus || {};

  CN.TUTORIALS = {
    secuencias: {
      id: 'secuencias',
      titulo: 'Sector 1: Secuencias de Comandos',
      subtitulo: 'Ordena instrucciones paso a paso',
      cuerpo: 'Un programa es una lista de órdenes que el robot R-09 ejecuta de arriba hacia abajo. Cada instrucción termina con paréntesis ().',
      ejemplo: 'avanzar();\ngirarDerecha();\navanzar();\nactivar();'
    },
    bucles: {
      id: 'bucles',
      titulo: 'Sector 2: Bucles (for y while)',
      subtitulo: 'Repite acciones sin copiar código',
      cuerpo: 'Cuando un pasillo es largo, repetir avanzar() muchas veces es lento. Con un bucle "for" puedes repetir un bloque un número exacto de veces.',
      ejemplo: 'for (let i = 0; i < 5; i++) {\n  avanzar();\n}'
    },
    condicionales: {
      id: 'condicionales',
      titulo: 'Sector 3: Condicionales (if / else)',
      subtitulo: 'Toma decisiones según el entorno',
      cuerpo: 'En este sector los escombros cambian de posición entre escenarios. Usa hayObstaculo() con "if / else" para que R-09 decida qué ruta tomar en tiempo real.',
      ejemplo: 'if (hayObstaculo()) {\n  girarDerecha();\n} else {\n  avanzar();\n}'
    },
    funciones: {
      id: 'funciones',
      titulo: 'Sector 4: Funciones Reutilizables',
      subtitulo: 'Agrupa tareas repetidas bajo un nombre',
      cuerpo: 'Define una función con "function" para empaquetar una secuencia de reparación y llámala tantas veces como necesites (¡incluso con parámetros!).',
      ejemplo: 'function repararModulo() {\n  avanzar();\n  activar();\n}\nrepararModulo();'
    },
    algoritmos: {
      id: 'algoritmos',
      titulo: 'Sector 5: Datos, Arreglos y Algoritmos',
      subtitulo: 'Ordena celdas y navega laberintos',
      cuerpo: 'Usa leerCeldas() para obtener un arreglo de números e intercambiar(i, j) para ordenarlos. En laberintos, combina while (!enMeta()) con sensores laterales.',
      ejemplo: 'let celdas = leerCeldas();\nfor (let i = 0; i < celdas.length - 1; i++) {\n  // compara e intercambia\n}'
    }
  };
})(typeof window !== 'undefined' ? window : globalThis);
