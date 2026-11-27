/**
 * Datos declarativos de los sectores y niveles de Código Nexus.
 * Cada nivel define escenarios, pistas progresivas (3), límite óptimo y solución de referencia verificable.
 */
(function (root) {
  'use strict';
  const CN = root.CodigoNexus = root.CodigoNexus || {};

  CN.SECTORS = [
    { id: 1, nombre: 'Bahía de Acoplamiento', tema: 'Secuencias', concepto: 'secuencias', descripcion: 'Restaura los circuitos iniciales guiando al robot R-09.' },
    { id: 2, nombre: 'Corredores de Energía', tema: 'Bucles (for / while)', concepto: 'bucles', descripcion: 'Recorre largos conductos ahorrando líneas con repeticiones.' },
    { id: 3, nombre: 'Cámara de Escombros', tema: 'Condicionales (if / else)', concepto: 'condicionales', descripcion: 'Adapta el rumbo frente a obstáculos que cambian de lugar.' },
    { id: 4, nombre: 'Módulos de Soporte', tema: 'Funciones', concepto: 'funciones', descripcion: 'Crea subrutinas reutilizables para reparar varios módulos.' },
    { id: 5, nombre: 'Núcleo NEXUS', tema: 'Datos y Algoritmos', concepto: 'algoritmos', descripcion: 'Ordena celdas de energía y supera el laberinto central.' }
  ];

  CN.LEVELS = [
    // ================= SECTOR 1: SECUENCIAS =================
    {
      id: '1-1',
      sector: 1,
      numero: 1,
      titulo: 'Primer Encendido',
      concepto: 'secuencias',
      historia: 'El robot R-09 acaba de despertar en la Bahía de Acoplamiento. Avanza hasta la plataforma verde y recoge el cristal azul en el camino.',
      objetivo: 'Lleva a R-09 a la meta (verde). Recoge el cristal (azul) para 3 estrellas.',
      comandosPermitidos: ['avanzar', 'recoger'],
      codigoInicial: '// Escribe tus órdenes línea por línea\navanzar();\n',
      lineasOptimas: 5,
      limiteLineas: null,
      pistas: [
        'Cuenta cuántas casillas hay frente al robot hasta la plataforma verde.',
        'La casilla con el cristal azul está a dos pasos al frente: detente ahí para recogerlo.',
        'Usa avanzar() dos veces, luego recoger(), y termina con dos avanzar().'
      ],
      escenarios: [
        {
          etiqueta: 'Bahía A-1',
          dirInicial: 0,
          mapa: [
            '#######',
            '#R.C.M#',
            '#######'
          ]
        }
      ],
      solucionReferencia: [
        'avanzar();',
        'avanzar();',
        'recoger();',
        'avanzar();',
        'avanzar();'
      ].join('\n')
    },
    {
      id: '1-2',
      sector: 1,
      numero: 2,
      titulo: 'Curva de Suministro',
      concepto: 'secuencias',
      historia: 'Un muro bloquea el paso directo. Rodea la esquina para reactivar el nodo de energía naranja y llegar a la salida.',
      objetivo: 'Activa el nodo naranja con activar(), recoge el cristal opcional y alcanza la meta.',
      comandosPermitidos: ['avanzar', 'girarDerecha', 'girarIzquierda', 'activar', 'recoger'],
      codigoInicial: '// Puedes girar con girarDerecha() o girarIzquierda()\n',
      lineasOptimas: 15,
      limiteLineas: null,
      pistas: [
        'Primero avanza hacia el nodo naranja y actívalo antes de llegar a la esquina derecha.',
        'Desde el nodo en (3,1), avanza una casilla más hasta la esquina derecha y gira a la derecha.',
        'Secuencia: avanzar x2, activar(), avanzar(), girarDerecha(), avanzar x2, girarDerecha(), avanzar(), recoger(), girarDerecha x2, avanzar(), girarDerecha(), avanzar().'
      ],
      escenarios: [
        {
          etiqueta: 'Pasillo en L',
          dirInicial: 0,
          mapa: [
            '######',
            '#R.N.#',
            '#.##.#',
            '#..C.#',
            '#.##M#',
            '######'
          ]
        }
      ],
      solucionReferencia: [
        'avanzar();',
        'avanzar();',
        'activar();',
        'avanzar();',
        'girarDerecha();',
        'avanzar();',
        'avanzar();',
        'girarDerecha();',
        'avanzar();',
        'recoger();',
        'girarDerecha();',
        'girarDerecha();',
        'avanzar();',
        'girarDerecha();',
        'avanzar();'
      ].join('\n')
    },
    {
      id: '1-3',
      sector: 1,
      numero: 3,
      titulo: 'Doble Circuito',
      concepto: 'secuencias',
      historia: 'Dos nodos dañados mantienen sin luz la compuerta norte. Planifica la ruta en zigzag para no chocar.',
      objetivo: 'Activa ambos nodos naranja y finaliza en la meta.',
      comandosPermitidos: ['avanzar', 'girarDerecha', 'girarIzquierda', 'activar', 'recoger'],
      codigoInicial: '// Planifica cada giro con cuidado\n',
      lineasOptimas: 17,
      limiteLineas: null,
      pistas: [
        'Visita primero el nodo de la derecha, luego baja hacia el segundo nodo.',
        'No olvides activar cada nodo justo cuando estés parado sobre él.',
        'Ruta: avanza al nodo 1 y activa; gira derecha, avanza 2, gira izquierda, avanza 1, activa nodo 2 y recoge/llega a la meta.'
      ],
      escenarios: [
        {
          etiqueta: 'Subestación Norte',
          dirInicial: 0,
          mapa: [
            '#######',
            '#R.N..#',
            '###.###',
            '#C.N.M#',
            '#######'
          ]
        }
      ],
      solucionReferencia: [
        'avanzar();',
        'avanzar();',
        'activar();',
        'girarDerecha();',
        'avanzar();',
        'avanzar();',
        'activar();',
        'girarDerecha();',
        'avanzar();',
        'avanzar();',
        'recoger();',
        'girarDerecha();',
        'girarDerecha();',
        'avanzar();',
        'avanzar();',
        'avanzar();',
        'avanzar();'
      ].join('\n')
    },
    {
      id: '1-4',
      sector: 1,
      numero: 4,
      titulo: 'Acertijo Final: Esclusa de Bahía',
      concepto: 'secuencias',
      historia: 'Última prueba del Sector 1. Rodea la cámara central, repara los dos relés principales y recupera el cristal de reserva.',
      objetivo: 'Combina avances, giros, activar() y recoger() para abrir la esclusa hacia el Sector 2.',
      comandosPermitidos: ['avanzar', 'girarDerecha', 'girarIzquierda', 'activar', 'recoger'],
      codigoInicial: '// Acertijo final del Sector 1\n',
      lineasOptimas: 18,
      limiteLineas: null,
      pistas: [
        'Baja por el borde derecho o rodea por arriba para alcanzar ambos nodos sin retroceder de más.',
        'Si vas por arriba: activas el primer nodo, bajas por la columna derecha hasta la esquina y entras al pasillo inferior.',
        'Recorre: Este(2)->activar->Este(1)->Sur(3)->Oeste(1)->recoger->Oeste(1)->activar->Oeste(1)->meta.'
      ],
      escenarios: [
        {
          etiqueta: 'Esclusa Central',
          dirInicial: 0,
          mapa: [
            '#######',
            '#R.N..#',
            '#.#.#.#',
            '#.#.#.#',
            '#MNC..#',
            '#######'
          ]
        }
      ],
      solucionReferencia: [
        'avanzar();',
        'avanzar();',
        'activar();',
        'avanzar();',
        'avanzar();',
        'girarDerecha();',
        'avanzar();',
        'avanzar();',
        'avanzar();',
        'girarDerecha();',
        'avanzar();',
        'avanzar();',
        'recoger();',
        'avanzar();',
        'activar();',
        'avanzar();'
      ].join('\n')
    },

    // ================= SECTOR 2: BUCLES =================
    {
      id: '2-1',
      sector: 2,
      numero: 1,
      titulo: 'Pasillo Largo',
      concepto: 'bucles',
      historia: 'El corredor principal mide 8 casillas y tiene poca memoria disponible. Usa bucles "for" para avanzar sin repetir líneas.',
      objetivo: 'Llega a la meta en máximo 8 líneas. Recoge el cristal a mitad de camino.',
      comandosPermitidos: ['avanzar', 'recoger'],
      codigoInicial: '// Usa un bucle for para ahorrar líneas\nfor (let i = 0; i < 4; i++) {\n  avanzar();\n}\n',
      lineasOptimas: 7,
      limiteLineas: 8,
      pistas: [
        'El pasillo tiene 8 pasos en total y el cristal está exactamente en el paso 4.',
        'Puedes usar un bucle for de 4 pasos, luego recoger(), y otro bucle for de 4 pasos.',
        'for (let i = 0; i < 4; i++) { avanzar(); } recoger(); for (let i = 0; i < 4; i++) { avanzar(); }'
      ],
      escenarios: [
        {
          etiqueta: 'Corredor Beta',
          dirInicial: 0,
          mapa: [
            '###########',
            '#R...C...M#',
            '###########'
          ]
        }
      ],
      solucionReferencia: [
        'for (let i = 0; i < 4; i++) {',
        '  avanzar();',
        '}',
        'recoger();',
        'for (let i = 0; i < 4; i++) {',
        '  avanzar();',
        '}'
      ].join('\n')
    },
    {
      id: '2-2',
      sector: 2,
      numero: 2,
      titulo: 'Línea de Relés',
      concepto: 'bucles',
      historia: 'Tres nodos averiados se repiten cada 2 casillas. Encapsula el patrón dentro de un bucle.',
      objetivo: 'Activa los 3 nodos en máximo 9 líneas, recoge el cristal y entra a la meta.',
      comandosPermitidos: ['avanzar', 'activar', 'recoger'],
      codigoInicial: '// Repite el patrón: avanzar, avanzar, activar\n',
      lineasOptimas: 8,
      limiteLineas: 9,
      pistas: [
        'Observa el patrón repetitivo: cada nodo está a 2 casillas del anterior.',
        'Un bucle for que se repita 3 veces con dos avanzar() y un activar() repara los tres nodos.',
        'Después del bucle, avanza 1 vez para recoger() el cristal y 1 vez más para llegar a la meta.'
      ],
      escenarios: [
        {
          etiqueta: 'Conducto de Relés',
          dirInicial: 0,
          mapa: [
            '###########',
            '#R.N.N.NCM#',
            '###########'
          ]
        }
      ],
      solucionReferencia: [
        'for (let i = 0; i < 3; i++) {',
        '  avanzar();',
        '  avanzar();',
        '  activar();',
        '}',
        'avanzar();',
        'recoger();',
        'avanzar();'
      ].join('\n')
    },
    {
      id: '2-3',
      sector: 2,
      numero: 3,
      titulo: 'Conducto con While',
      concepto: 'bucles',
      historia: 'No siempre necesitas contar pasos: con "while" el robot puede avanzar hasta detectar un muro o llegar a la meta.',
      objetivo: 'Usa bucles while (!hayObstaculo()) y while (!enMeta()) en máximo 15 líneas.',
      comandosPermitidos: ['avanzar', 'girarDerecha', 'activar', 'recoger', 'hayObstaculo', 'enMeta'],
      codigoInicial: '// Avanza mientras no haya obstáculo adelante\nwhile (!hayObstaculo()) {\n  avanzar();\n}\n',
      lineasOptimas: 14,
      limiteLineas: 15,
      pistas: [
        'El primer while (!hayObstaculo()) lleva al robot justo hasta el nodo del extremo derecho.',
        'Activa el nodo, gira a la derecha, baja 2 pasos recogiendo el cristal y vuelve a girar a la derecha.',
        'Para el tramo final hacia la izquierda, usa while (!enMeta()) { avanzar(); }.'
      ],
      escenarios: [
        {
          etiqueta: 'Túnel en U',
          dirInicial: 0,
          mapa: [
            '########',
            '#R....N#',
            '######C#',
            '#M.....#',
            '########'
          ]
        }
      ],
      solucionReferencia: [
        'while (!hayObstaculo()) {',
        '  avanzar();',
        '}',
        'activar();',
        'girarDerecha();',
        'avanzar();',
        'recoger();',
        'avanzar();',
        'girarDerecha();',
        'while (!enMeta()) {',
        '  avanzar();',
        '}'
      ].join('\n')
    },
    {
      id: '2-4',
      sector: 2,
      numero: 4,
      titulo: 'Acertijo Final: Anillo Perimetral',
      concepto: 'bucles',
      historia: 'Tres esquinas del reactor tienen nodos críticos esperando reinicio. Usa bucles anidados para recorrer los tres tramos iguales.',
      objetivo: 'Activa los 3 nodos, recoge el cristal del pasillo oeste y alcanza la meta en máximo 13 líneas.',
      comandosPermitidos: ['avanzar', 'girarDerecha', 'activar', 'recoger'],
      codigoInicial: '// Puedes poner un bucle for dentro de otro bucle for\n',
      lineasOptimas: 11,
      limiteLineas: 13,
      pistas: [
        'Los tres primeros lados miden exactamente 4 pasos y terminan en un nodo.',
        'Usa un bucle externo de 3 vueltas: dentro, un bucle de 4 avanzar(), luego activar() y girarDerecha().',
        'Al salir del bucle externo, avanza 1 vez para recoger() y 1 vez más para la meta.'
      ],
      escenarios: [
        {
          etiqueta: 'Anillo del Reactor',
          dirInicial: 0,
          mapa: [
            '#######',
            '#R...N#',
            '#.###.#',
            '#M###.#',
            '#C###.#',
            '#N...N#',
            '#######'
          ]
        }
      ],
      solucionReferencia: [
        'for (let lado = 0; lado < 3; lado++) {',
        '  for (let p = 0; p < 4; p++) {',
        '    avanzar();',
        '  }',
        '  activar();',
        '  girarDerecha();',
        '}',
        'avanzar();',
        'recoger();',
        'avanzar();'
      ].join('\n')
    },

    // ================= SECTOR 3: CONDICIONALES =================
    {
      id: '3-1',
      sector: 3,
      numero: 1,
      titulo: 'Compuerta Variable',
      concepto: 'condicionales',
      historia: 'Los escombros cambian de carril entre simulaciones. Usa if / else con hayObstaculo() para tomar la ruta segura.',
      objetivo: 'Supera ambos escenarios recogiendo el cristal y llegando a la meta.',
      comandosPermitidos: ['avanzar', 'girarDerecha', 'girarIzquierda', 'recoger', 'hayObstaculo'],
      codigoInicial: '// Prueba cambiar entre los escenarios 1 y 2 arriba del mapa\nif (hayObstaculo()) {\n  // Rodea por abajo\n} else {\n  // Avanza recto\n}\n',
      lineasOptimas: 17,
      limiteLineas: null,
      pistas: [
        'Al inicio, hayObstaculo() detecta si la casilla frente al robot tiene un escombro rojo.',
        'Si hayObstaculo() es verdadero, baja una fila, avanza 3 pasos y sube de nuevo al cristal. Si es falso, avanza 3 veces directo.',
        'Ambos caminos terminan sobre el cristal antes de la meta: llama a recoger() y avanzar() al final.'
      ],
      escenarios: [
        {
          etiqueta: 'Escombro en carril norte',
          dirInicial: 0,
          mapa: [
            '#######',
            '#RX.CM#',
            '#....##',
            '#######'
          ]
        },
        {
          etiqueta: 'Carril norte libre',
          dirInicial: 0,
          mapa: [
            '#######',
            '#R..CM#',
            '#X...##',
            '#######'
          ]
        }
      ],
      solucionReferencia: [
        'if (hayObstaculo()) {',
        '  girarDerecha();',
        '  avanzar();',
        '  girarIzquierda();',
        '  avanzar();',
        '  avanzar();',
        '  avanzar();',
        '  girarIzquierda();',
        '  avanzar();',
        '  girarDerecha();',
        '} else {',
        '  avanzar();',
        '  avanzar();',
        '  avanzar();',
        '}',
        'recoger();',
        'avanzar();'
      ].join('\n')
    },
    {
      id: '3-2',
      sector: 3,
      numero: 2,
      titulo: 'Escáner de Pasillo',
      concepto: 'condicionales',
      historia: 'Los nodos dañados y el cristal cambian de posición en cada turno de inspección. Escanea cada casilla mientras avanzas.',
      objetivo: 'Usa while (!enMeta()) junto con hayNodo() y hayCristal() para superar ambos escenarios.',
      comandosPermitidos: ['avanzar', 'activar', 'recoger', 'enMeta', 'hayNodo', 'hayCristal'],
      codigoInicial: '// Escanea el pasillo hasta llegar a la meta\nwhile (!enMeta()) {\n  avanzar();\n}\n',
      lineasOptimas: 9,
      limiteLineas: 12,
      pistas: [
        'Después de cada avanzar() dentro del bucle while, el robot puede preguntar qué hay debajo de él.',
        'Usa if (hayNodo()) { activar(); } para no activar casillas vacías.',
        'Agrega también if (hayCristal()) { recoger(); } dentro del mismo bucle.'
      ],
      escenarios: [
        {
          etiqueta: 'Distribución Alfa',
          dirInicial: 0,
          mapa: [
            '##########',
            '#R.N.C.NM#',
            '##########'
          ]
        },
        {
          etiqueta: 'Distribución Beta',
          dirInicial: 0,
          mapa: [
            '##########',
            '#RN..N.CM#',
            '##########'
          ]
        }
      ],
      solucionReferencia: [
        'while (!enMeta()) {',
        '  avanzar();',
        '  if (hayNodo()) {',
        '    activar();',
        '  }',
        '  if (hayCristal()) {',
        '    recoger();',
        '  }',
        '}'
      ].join('\n')
    },
    {
      id: '3-3',
      sector: 3,
      numero: 3,
      titulo: 'Zigzag de Escombros',
      concepto: 'condicionales',
      historia: 'Los derrumbes bloquean distintos puntos del corredor superior. Esquívalos automáticamente cada vez que encuentres uno.',
      objetivo: 'Cruza el corredor adaptándote a los escombros de ambos escenarios y recoge el cristal.',
      comandosPermitidos: ['avanzar', 'girarDerecha', 'girarIzquierda', 'recoger', 'hayObstaculo', 'hayCristal', 'enMeta'],
      codigoInicial: '// Si hay un obstáculo adelante, rodéalo por el carril inferior\n',
      lineasOptimas: 17,
      limiteLineas: null,
      pistas: [
        'Envuelve tu lógica en while (!enMeta()). En cada paso verifica if (hayObstaculo()).',
        'Cuando hayObstaculo() sea verdadero, baja 1 casilla, avanza 2 al este y vuelve a subir 1 casilla.',
        'Al final de cada vuelta del while, revisa if (hayCristal()) { recoger(); }.'
      ],
      escenarios: [
        {
          etiqueta: 'Derrumbes pares',
          dirInicial: 0,
          mapa: [
            '#########',
            '#R.X.XCM#',
            '#.......#',
            '#########'
          ]
        },
        {
          etiqueta: 'Derrumbes impares',
          dirInicial: 0,
          mapa: [
            '#########',
            '#RX.X.CM#',
            '#.......#',
            '#########'
          ]
        }
      ],
      solucionReferencia: [
        'while (!enMeta()) {',
        '  if (hayObstaculo()) {',
        '    girarDerecha();',
        '    avanzar();',
        '    girarIzquierda();',
        '    avanzar();',
        '    avanzar();',
        '    girarIzquierda();',
        '    avanzar();',
        '    girarDerecha();',
        '  } else {',
        '    avanzar();',
        '  }',
        '  if (hayCristal()) {',
        '    recoger();',
        '  }',
        '}'
      ].join('\n')
    },
    {
      id: '3-4',
      sector: 3,
      numero: 4,
      titulo: 'Acertijo Final: Cámara de Desvíos',
      concepto: 'condicionales',
      historia: 'La salida del sector tiene dos túneles paralelos, pero uno siempre queda sellado. Decide qué túnel tomar, repara el nodo y llega a la meta.',
      objetivo: 'Combina bucles y condicionales para superar ambas configuraciones con 3 estrellas.',
      comandosPermitidos: ['avanzar', 'girarDerecha', 'girarIzquierda', 'activar', 'recoger', 'hayObstaculo', 'hayNodo', 'hayCristal', 'enMeta'],
      codigoInicial: '// Acertijo final del Sector 3\n',
      lineasOptimas: 25,
      limiteLineas: null,
      pistas: [
        'Avanza hasta el muro central con while (!hayObstaculo()). Luego gira a la izquierda para mirar el túnel norte.',
        'Si !hayObstaculo(), entra al túnel norte y gira a la derecha. Si está bloqueado (else), da media vuelta hacia el túnel sur y gira a la izquierda.',
        'Recorre el túnel elegido con while (!hayObstaculo()) activando nodos y recogiendo el cristal; si aún no estás enMeta(), sube hacia la meta.'
      ],
      escenarios: [
        {
          etiqueta: 'Túnel Norte abierto',
          dirInicial: 0,
          mapa: [
            '#########',
            '#..NC..M#',
            '#R.####.#',
            '#.X.....#',
            '#########'
          ]
        },
        {
          etiqueta: 'Túnel Sur abierto',
          dirInicial: 0,
          mapa: [
            '#########',
            '#.X....M#',
            '#R.####.#',
            '#..NC...#',
            '#########'
          ]
        }
      ],
      solucionReferencia: [
        'while (!hayObstaculo()) {',
        '  avanzar();',
        '}',
        'girarIzquierda();',
        'if (!hayObstaculo()) {',
        '  avanzar();',
        '  girarDerecha();',
        '} else {',
        '  girarDerecha();',
        '  girarDerecha();',
        '  avanzar();',
        '  girarIzquierda();',
        '}',
        'while (!hayObstaculo()) {',
        '  avanzar();',
        '  if (hayNodo()) activar();',
        '  if (hayCristal()) recoger();',
        '}',
        'if (!enMeta()) {',
        '  girarIzquierda();',
        '  while (!enMeta()) {',
        '    avanzar();',
        '  }',
        '}'
      ].join('\n')
    },

    // ================= SECTOR 4: FUNCIONES =================
    {
      id: '4-1',
      sector: 4,
      numero: 1,
      titulo: 'Subrutina de Reparación',
      concepto: 'funciones',
      historia: 'Tres cabinas idénticas de soporte vital están desconectadas. Define una función repararCabina() y llámala tres veces.',
      objetivo: 'Repara las 3 cabinas usando una función reutilizable en máximo 18 líneas.',
      comandosPermitidos: ['avanzar', 'girarDerecha', 'girarIzquierda', 'activar', 'recoger'],
      codigoInicial: '// Define tu función y luego llámala 3 veces\nfunction repararCabina() {\n  \n}\n',
      lineasOptimas: 16,
      limiteLineas: 18,
      pistas: [
        'Cada cabina está un paso a la izquierda del corredor principal.',
        'Dentro de repararCabina(): avanza a la entrada, gira a la izquierda, sube al nodo, actívalo, da media vuelta, regresa al pasillo, gira a la izquierda y avanza.',
        'Después de definir la función, llama a repararCabina(); tres veces, luego recoger() y avanzar().'
      ],
      escenarios: [
        {
          etiqueta: 'Módulos A-B-C',
          dirInicial: 0,
          mapa: [
            '##########',
            '##N#N#N###',
            '#R.....CM#',
            '##########'
          ]
        }
      ],
      solucionReferencia: [
        'function repararCabina() {',
        '  avanzar();',
        '  girarIzquierda();',
        '  avanzar();',
        '  activar();',
        '  girarDerecha();',
        '  girarDerecha();',
        '  avanzar();',
        '  girarIzquierda();',
        '  avanzar();',
        '}',
        'repararCabina();',
        'repararCabina();',
        'repararCabina();',
        'recoger();',
        'avanzar();'
      ].join('\n')
    },
    {
      id: '4-2',
      sector: 4,
      numero: 2,
      titulo: 'Función con Parámetros',
      concepto: 'funciones',
      historia: 'Los tramos del sector tienen longitudes distintas. Crea una función avanzarPasos(n) que reciba cuántos pasos dar.',
      objetivo: 'Usa una función con parámetro para recorrer el circuito en máximo 16 líneas.',
      comandosPermitidos: ['avanzar', 'girarDerecha', 'activar', 'recoger'],
      codigoInicial: 'function avanzarPasos(n) {\n  for (let i = 0; i < n; i++) {\n    avanzar();\n  }\n}\n',
      lineasOptimas: 14,
      limiteLineas: 16,
      pistas: [
        'Con avanzarPasos(n) ya creada, puedes avanzar cualquier cantidad de casillas en una sola línea.',
        'Primer tramo: avanzarPasos(3) llega al nodo; luego avanzarPasos(2) llega a la esquina.',
        'Completa con girarDerecha(), avanzarPasos(3), girarDerecha(), avanzarPasos(3), recoger() y avanzarPasos(2).'
      ],
      escenarios: [
        {
          etiqueta: 'Circuito Paramétrico',
          dirInicial: 0,
          mapa: [
            '########',
            '#R..N..#',
            '######.#',
            '######.#',
            '#M.C...#',
            '########'
          ]
        }
      ],
      solucionReferencia: [
        'function avanzarPasos(n) {',
        '  for (let i = 0; i < n; i++) {',
        '    avanzar();',
        '  }',
        '}',
        'avanzarPasos(3);',
        'activar();',
        'avanzarPasos(2);',
        'girarDerecha();',
        'avanzarPasos(3);',
        'girarDerecha();',
        'avanzarPasos(3);',
        'recoger();',
        'avanzarPasos(2);'
      ].join('\n')
    },
    {
      id: '4-3',
      sector: 4,
      numero: 3,
      titulo: 'Escalinata Modular',
      concepto: 'funciones',
      historia: 'La pasarela desciende en tres escalones iguales. Divide el problema en dos funciones pequeñas.',
      objetivo: 'Activa los 3 nodos de la escalera, recoge el cristal y llega a la meta en máximo 20 líneas.',
      comandosPermitidos: ['avanzar', 'girarDerecha', 'girarIzquierda', 'activar', 'recoger'],
      codigoInicial: '// Divide el recorrido en funciones pequeñas\n',
      lineasOptimas: 19,
      limiteLineas: 21,
      pistas: [
        'Cada escalón tiene una parte horizontal de 2 pasos hasta un nodo, y una bajada de 2 pasos hacia el siguiente nivel.',
        'Crea pasoEscalon() (2 avanzar + activar) y bajarNivel() (girarDerecha, 2 avanzar, girarIzquierda).',
        'Ejecuta ambas 2 veces con un bucle for, luego llama pasoEscalon(), avanzar(), recoger(), avanzar().'
      ],
      escenarios: [
        {
          etiqueta: 'Pasarela Descendente',
          dirInicial: 0,
          mapa: [
            '###########',
            '#R.N#######',
            '###.#######',
            '###..N#####',
            '#####.#####',
            '#####..NCM#',
            '###########'
          ]
        }
      ],
      solucionReferencia: [
        'function pasoEscalon() {',
        '  avanzar();',
        '  avanzar();',
        '  activar();',
        '}',
        'function bajarNivel() {',
        '  girarDerecha();',
        '  avanzar();',
        '  avanzar();',
        '  girarIzquierda();',
        '}',
        'for (let i = 0; i < 2; i++) {',
        '  pasoEscalon();',
        '  bajarNivel();',
        '}',
        'pasoEscalon();',
        'avanzar();',
        'recoger();',
        'avanzar();'
      ].join('\n')
    },
    {
      id: '4-4',
      sector: 4,
      numero: 4,
      titulo: 'Acertijo Final: Matriz de Soporte',
      concepto: 'funciones',
      historia: 'Tres alas idénticas alimentan el soporte vital, y en cada simulación el cristal extra aparece en un ala diferente.',
      objetivo: 'Combina funciones, bucles y condicionales para reparar las 3 alas en ambos escenarios.',
      comandosPermitidos: ['avanzar', 'girarDerecha', 'girarIzquierda', 'activar', 'recoger', 'hayCristal'],
      codigoInicial: '// Acertijo final del Sector 4\n',
      lineasOptimas: 23,
      limiteLineas: 26,
      pistas: [
        'Crea una función mover(n) y una función repararAla() que suba 2 casillas buscando cristales, active el nodo y regrese al corredor.',
        'Dentro de repararAla(), usa un bucle de 2 pasos con if (hayCristal()) recoger(); antes de activar().',
        'En el programa principal, repite 3 veces: avanza a la entrada del ala, llama a repararAla() y avanza 2 casillas entre alas (salvo en la última).'
      ],
      escenarios: [
        {
          etiqueta: 'Cristal en Ala 2',
          dirInicial: 0,
          mapa: [
            '###########',
            '##N##N##N##',
            '##.##C##.##',
            '#R.......M#',
            '###########'
          ]
        },
        {
          etiqueta: 'Cristal en Ala 3',
          dirInicial: 0,
          mapa: [
            '###########',
            '##N##N##N##',
            '##.##.##C##',
            '#R.......M#',
            '###########'
          ]
        }
      ],
      solucionReferencia: [
        'function mover(n) {',
        '  for (let i = 0; i < n; i++) {',
        '    avanzar();',
        '  }',
        '}',
        'function repararAla() {',
        '  girarIzquierda();',
        '  for (let p = 0; p < 2; p++) {',
        '    avanzar();',
        '    if (hayCristal()) recoger();',
        '  }',
        '  activar();',
        '  girarDerecha();',
        '  girarDerecha();',
        '  mover(2);',
        '  girarIzquierda();',
        '}',
        'for (let ala = 0; ala < 3; ala++) {',
        '  avanzar();',
        '  repararAla();',
        '  if (ala < 2) mover(2);',
        '}',
        'avanzar();'
      ].join('\n')
    },

    // ================= SECTOR 5: DATOS Y ALGORITMOS =================
    {
      id: '5-1',
      sector: 5,
      numero: 1,
      titulo: 'Calibración de Celdas',
      concepto: 'algoritmos',
      historia: 'El banco de energía del Núcleo tiene una pareja de celdas invertida. Lee el arreglo con leerCeldas() y corrige el desorden con intercambiar(i, j).',
      objetivo: 'Ordena las celdas de menor a mayor en ambos escenarios, activa el nodo y llega a la meta.',
      comandosPermitidos: ['leerCeldas', 'intercambiar', 'avanzar', 'activar', 'recoger'],
      codigoInicial: '// Recorre el arreglo y corrige elementos desordenados\nlet c = leerCeldas();\n',
      lineasOptimas: 13,
      limiteLineas: null,
      pistas: [
        'leerCeldas() devuelve un arreglo de números, por ejemplo [10, 30, 20, 40].',
        'Usa un bucle for (let i = 0; i < c.length - 1; i++) para comparar c[i] > c[i + 1] y llamar intercambiar(i, i + 1).',
        'Tras ordenar las celdas, avanza al nodo para activar(), recoge el cristal y entra a la meta.'
      ],
      escenarios: [
        {
          etiqueta: 'Banco Alfa',
          dirInicial: 0,
          celdas: [10, 30, 20, 40],
          mapa: [
            '#######',
            '#R.NCM#',
            '#######'
          ]
        },
        {
          etiqueta: 'Banco Beta',
          dirInicial: 0,
          celdas: [20, 10, 30, 40],
          mapa: [
            '#######',
            '#R.NCM#',
            '#######'
          ]
        }
      ],
      solucionReferencia: [
        'let c = leerCeldas();',
        'for (let i = 0; i < c.length - 1; i++) {',
        '  if (c[i] > c[i + 1]) {',
        '    intercambiar(i, i + 1);',
        '    c = leerCeldas();',
        '  }',
        '}',
        'avanzar();',
        'avanzar();',
        'activar();',
        'avanzar();',
        'recoger();',
        'avanzar();'
      ].join('\n')
    },
    {
      id: '5-2',
      sector: 5,
      numero: 2,
      titulo: 'Ordenamiento del Núcleo',
      concepto: 'algoritmos',
      historia: 'Las celdas del reactor están completamente desordenadas y tienen distinto tamaño según la carga. Implementa un algoritmo de ordenamiento completo.',
      objetivo: 'Ordena todas las celdas de menor a mayor (bucles anidados), activa el relé y llega a la meta.',
      comandosPermitidos: ['leerCeldas', 'intercambiar', 'avanzar', 'activar', 'recoger', 'hayNodo', 'hayCristal', 'enMeta'],
      codigoInicial: '// Ordenamiento burbuja (Bubble Sort)\nlet datos = leerCeldas();\n',
      lineasOptimas: 16,
      limiteLineas: null,
      pistas: [
        'Necesitas dos bucles for anidados para comparar pares vecinos varias pasadas hasta que todo quede ordenado.',
        'Si datos[j] > datos[j + 1], llama a intercambiar(j, j + 1) y actualiza también tu arreglo local datos.',
        'Cuando el ordenamiento termine, recorre el pasillo con while (!enMeta()) activando el nodo y recogiendo el cristal.'
      ],
      escenarios: [
        {
          etiqueta: 'Carga 5 celdas',
          dirInicial: 0,
          celdas: [45, 15, 35, 10, 25],
          mapa: [
            '########',
            '#R.N.CM#',
            '########'
          ]
        },
        {
          etiqueta: 'Carga invertida',
          dirInicial: 0,
          celdas: [50, 40, 30, 20, 10],
          mapa: [
            '########',
            '#R.N.CM#',
            '########'
          ]
        }
      ],
      solucionReferencia: [
        'let datos = leerCeldas();',
        'for (let i = 0; i < datos.length; i++) {',
        '  for (let j = 0; j < datos.length - 1 - i; j++) {',
        '    if (datos[j] > datos[j + 1]) {',
        '      intercambiar(j, j + 1);',
        '      let tmp = datos[j];',
        '      datos[j] = datos[j + 1];',
        '      datos[j + 1] = tmp;',
        '    }',
        '  }',
        '}',
        'while (!enMeta()) {',
        '  avanzar();',
        '  if (hayNodo()) activar();',
        '  if (hayCristal()) recoger();',
        '}'
      ].join('\n')
    },
    {
      id: '5-3',
      sector: 5,
      numero: 3,
      titulo: 'Laberinto del Reactor',
      concepto: 'algoritmos',
      historia: 'El conducto de enfriamiento es un laberinto cerrado. Usa la regla de la mano derecha para explorar sin perderte.',
      objetivo: 'Encuentra la ruta hasta la meta activando el nodo y recogiendo el cristal del laberinto.',
      comandosPermitidos: ['avanzar', 'girarDerecha', 'girarIzquierda', 'activar', 'recoger', 'hayObstaculo', 'hayObstaculoDerecha', 'hayNodo', 'hayCristal', 'enMeta', 'marcar', 'hayMarca'],
      codigoInicial: '// Regla de la mano derecha: si está libre a la derecha, gira y avanza\nwhile (!enMeta()) {\n  \n}\n',
      lineasOptimas: 14,
      limiteLineas: null,
      pistas: [
        'En cada paso dentro de while (!enMeta()), primero revisa if (!hayObstaculoDerecha()).',
        'Si la derecha está libre: girarDerecha() y avanzar(). Si no, pero adelante está libre (!hayObstaculo()): avanzar(). Si ambos están bloqueados: girarIzquierda().',
        'Después de moverte, verifica if (hayNodo()) activar(); e if (hayCristal()) recoger();.'
      ],
      escenarios: [
        {
          etiqueta: 'Laberinto Norte',
          dirInicial: 0,
          mapa: [
            '#######',
            '#R..#M#',
            '###.#.#',
            '#N..#.#',
            '#.###.#',
            '#...C.#',
            '#######'
          ]
        }
      ],
      solucionReferencia: [
        'while (!enMeta()) {',
        '  if (!hayObstaculoDerecha()) {',
        '    girarDerecha();',
        '    avanzar();',
        '  } else if (!hayObstaculo()) {',
        '    avanzar();',
        '  } else {',
        '    girarIzquierda();',
        '  }',
        '  if (hayNodo()) activar();',
        '  if (hayCristal()) recoger();',
        '}'
      ].join('\n')
    },
    {
      id: '5-4',
      sector: 5,
      numero: 4,
      titulo: 'Acertijo Final: Reinicio de NEXUS',
      concepto: 'algoritmos',
      historia: '¡Has llegado al núcleo central de NEXUS! Ordena primero las frecuencias de seguridad del arreglo y luego supera el laberinto final para restaurar toda la estación.',
      objetivo: 'Ordena las celdas de energía y atraviesa el laberinto en ambos escenarios para completar Código Nexus.',
      comandosPermitidos: ['leerCeldas', 'intercambiar', 'avanzar', 'girarDerecha', 'girarIzquierda', 'activar', 'recoger', 'hayObstaculo', 'hayObstaculoDerecha', 'hayNodo', 'hayCristal', 'enMeta'],
      codigoInicial: '// Gran final de Código Nexus\n',
      lineasOptimas: 27,
      limiteLineas: null,
      pistas: [
        'Divide la solución en dos fases: una función ordenarCeldas() y un bucle while (!enMeta()) para el laberinto.',
        'En ordenarCeldas(), usa Bubble Sort con leerCeldas() e intercambiar(j, j + 1) para que funcione sin importar cuántas celdas haya.',
        'En la fase del laberinto, aplica la regla de la mano derecha (!hayObstaculoDerecha() -> girarDerecha + avanzar) y activa/recoge al pasar.'
      ],
      escenarios: [
        {
          etiqueta: 'Núcleo Alfa',
          dirInicial: 0,
          celdas: [90, 30, 70, 10, 50],
          mapa: [
            '#######',
            '#R.#M.#',
            '#..#.##',
            '##....#',
            '#N.##.#',
            '#..C..#',
            '#######'
          ]
        },
        {
          etiqueta: 'Núcleo Beta',
          dirInicial: 0,
          celdas: [80, 20, 60, 40],
          mapa: [
            '#######',
            '#RX#M.#',
            '#..#.##',
            '##....#',
            '#N.##.#',
            '#C....#',
            '#######'
          ]
        }
      ],
      solucionReferencia: [
        'function ordenarCeldas() {',
        '  let arr = leerCeldas();',
        '  for (let i = 0; i < arr.length; i++) {',
        '    for (let j = 0; j < arr.length - 1 - i; j++) {',
        '      if (arr[j] > arr[j + 1]) {',
        '        intercambiar(j, j + 1);',
        '        let tmp = arr[j];',
        '        arr[j] = arr[j + 1];',
        '        arr[j + 1] = tmp;',
        '      }',
        '    }',
        '  }',
        '}',
        'ordenarCeldas();',
        'while (!enMeta()) {',
        '  if (!hayObstaculoDerecha()) {',
        '    girarDerecha();',
        '    avanzar();',
        '  } else if (!hayObstaculo()) {',
        '    avanzar();',
        '  } else {',
        '    girarIzquierda();',
        '  }',
        '  if (hayNodo()) activar();',
        '  if (hayCristal()) recoger();',
        '}'
      ].join('\n')
    }
  ];
})(typeof window !== 'undefined' ? window : globalThis);
