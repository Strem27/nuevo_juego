# Código Nexus — Documento de Diseño y Arquitectura

## 1. Visión del Juego
**Código Nexus** es un juego web educativo de acertijos de programación ambientado en la estación espacial *Nexus-7*. Una falla crítica corrompió a la IA central **NEXUS**, apagando los cinco sectores de la estación. El jugador programa al robot de reparación **R-09** escribiendo JavaScript real (ejecutado en un intérprete seguro y aislado) para restaurar la energía, sortear peligros y recuperar el núcleo.

## 2. Estructura de Archivos
```text
nuevo_juego/
├── index.html                  # Interfaz principal (compatible con file:// sin servidor)
├── DESIGN.md                   # Este documento de diseño y arquitectura
├── css/
│   ├── theme.css               # Paleta oscura con acentos neón, variables CSS y accesibilidad
│   ├── layout.css              # Diseño en pantalla dividida y adaptación a tableta/escritorio
│   └── components.css          # Editor, mapa de sectores, consola de errores y modales
├── js/
│   ├── namespace.js            # Espacio de nombres global window.CodigoNexus
│   ├── core/
│   │   ├── storage.js          # Guardado de progreso, estrellas, código y preferencias en localStorage
│   │   ├── audio.js            # Sintetizador Web Audio API sutil (con botón de silenciar)
│   │   └── error_translator.js # Diagnósticos de error en español con línea y sugerencia
│   ├── engine/
│   │   ├── lexer.js            # Tokenizador JS con seguimiento exacto de línea y columna
│   │   ├── parser.js           # Parser AST descendente recursivo (subconjunto moderno de JS)
│   │   ├── interpreter.js      # Intérprete aislado paso a paso sin acceso al DOM y límite de pasos
│   │   └── simulation.js       # Estado de la grilla, escenarios múltiples, acciones y cálculo de estrellas
│   ├── render/
│   │   ├── isometric.js        # Proyección isométrica, dibujo de baldosas, muros, nodos, cristales y robot
│   │   ├── particles.js        # Sistema de partículas para objetivos, chispas y reparación
│   │   └── renderer.js         # Bucle de renderizado e interpolación suave de animaciones
│   ├── data/
│   │   ├── tutorials.js        # Micro-tutoriales al descubrir cada concepto nuevo
│   │   └── levels.js           # Datos declarativos de los 5 sectores (20 niveles) + soluciones de referencia
│   └── ui/
│       ├── editor.js           # Editor con numeración, resaltado de línea activa, Tab e indentación
│       ├── map_modal.js        # Mapa visual interactivo de los 5 sectores y desbloqueo progresivo
│       ├── hud.js              # Pistas progresivas (3 por nivel), referencia rápida y consola
│       └── app.js              # Controlador principal: Ejecutar, Paso a paso, Detener, Reiniciar
└── tests/
    └── run_tests.js            # Suite Node.js que valida intérprete, errores y los 20 niveles
```

## 3. Mecánicas de Jugabilidad y API del Robot
El jugador escribe JavaScript estándar (`let`, `const`, `for`, `while`, `if / else`, `function`, arreglos) combinado con la API de **R-09**:
- **Movimiento y acciones**: `avanzar()`, `girarDerecha()`, `girarIzquierda()`, `recoger()`, `activar()`
- **Sensores**: `hayObstaculo()`, `hayObstaculoDerecha()`, `hayObstaculoIzquierda()`, `enMeta()`, `hayNodo()`, `hayCristal()`
- **Balizas y arreglos (Sector 5)**: `marcar()`, `hayMarca()`, `leerCeldas()`, `intercambiar(i, j)`

### Modos de Ejecución
1. **Ejecutar**: anima cada instrucción paso a paso con velocidad ajustable (`1x` / `2x`) y resalta la línea activa. Si el nivel tiene múltiples escenarios de prueba (p. ej. obstáculos cambiantes en Sector 3 o arreglos distintos en Sector 5), valida todos automáticamente.
2. **Paso a paso**: ejecuta exactamente una instrucción/sentencia observable por pulsación o atajo (`F10`), permitiendo inspeccionar el comportamiento línea a línea.
3. **Detener** y **Reiniciar**: detienen la simulación al instante o restauran el estado inicial del nivel.

## 4. Estructura Curricular (5 Sectores × 4 Niveles = 20 Niveles)
1. **Sector 1 — Secuencias (Bahía de Acoplamiento)**: `avanzar()`, `girarDerecha()`, `girarIzquierda()`, `activar()`, `recoger()`. Acertijo final: ruta en espiral con doble nodo y cristal.
2. **Sector 2 — Bucles (Corredores de Energía)**: `for` y `while` con límite estricto de líneas (`limiteLineas`). Acertijo final: circuito perimetral con múltiples nodos repetitivos.
3. **Sector 3 — Condicionales (Cámara de Escombros)**: `if / else` y sensores (`hayObstaculo()`, `hayCristal()`, `hayNodo()`) ante escenarios con obstáculos cambiantes. Acertijo final: pasillo adaptativo con bifurcación dinámica.
4. **Sector 4 — Funciones (Módulos de Soporte Vital)**: definición e invocación de `function` reutilizables con y sin parámetros. Acertijo final: matriz simétrica de 3 módulos idénticos.
5. **Sector 5 — Datos y Algoritmos (Núcleo NEXUS)**: arreglos (`leerCeldas()`, `intercambiar(i, j)`) para ordenar celdas de energía y algoritmos de exploración de laberintos (`hayObstaculoDerecha()`, `marcar()`, `hayMarca()`). Acertijo final: ordenar la secuencia del núcleo y atravesar el laberinto final hacia NEXUS.

## 5. Progresión y Accesibilidad
- **Estrellas (1–3)**:
  - ★ 1: Completar el nivel en todos sus escenarios.
  - ★ 2: Cumplir con el objetivo de líneas (`<= limiteOptimo`, ignorando líneas en blanco y comentarios).
  - ★ 3: Recoger el cristal de energía extra con `recoger()`.
- **3 pistas progresivas** por nivel (conceptual -> estructural -> concreta).
- **Aislamiento y seguridad**: el intérprete propio ejecuta el AST del jugador en memoria sin acceso a `window`, `document` ni red, con tope de pasos (`1500`) contra bucles infinitos.
- **Sin servidor**: scripts clásicos ordenados con espacio de nombres `window.CodigoNexus`, 100% funcional abriendo `index.html` directamente.
