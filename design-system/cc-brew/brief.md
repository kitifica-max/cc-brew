# Design System Brief — CC Brew

Generated from 317 curated pins (17 citados; el resto se revisó y se descartó por ser de otro tipo de producto o débil como evidencia).

## Summary
Las referencias útiles coinciden en bloques de color plano sobre negro, titulares muy grandes y formas geométricas simples como identidad. Discrepan en el tono: unas son sobrias y oscuras ([Fintech](https://www.theworldaccordingtome.org/2930470_ultimate-creative-web-ui-kits-twitch-stream-overlay-collection/?step-by-step-token-fintech-landing-pagebuilder-guide)), otras brutalistas y claras ([Brutalis](https://dee7studio.com/)). Para CC Brew se eligió la base oscura actual, con la energía puesta en los veredictos.

## Color
Valores de referencias inferidos a ojo, no medidos.
- Fondo casi negro (~#111) con violeta (~#7B61F5) en bloques completos, no en bordes ([Fintech](https://www.theworldaccordingtome.org/2930470_ultimate-creative-web-ui-kits-twitch-stream-overlay-collection/?step-by-step-token-fintech-landing-pagebuilder-guide)).
- Violeta + colores sólidos por tarjeta sobre oscuro ([Knowly](https://www.instagram.com/p/C344Q5dt4cv/?igsh=MW5pZnVmYXV0MDM3NA%3D%3D)).
- Negro con familias de un solo color por fila ([Banking App Exploration](https://www.behance.net/gallery/167025853/Banking-App-Exploration)).
- **Aplicado:** violeta #7C3AED, violeta profundo #4C1D95, lavanda #C4B5FD, papel #F2F0F6. Verde, ámbar y rojo quedan reservados a los veredictos.

## Typography
- Titular dominante y texto pequeño, sin tamaños intermedios que compitan ([Brutalis](https://dee7studio.com/), source: 1115063189023184992.jpg).
- Numerales gigantes recortados por el borde ([Fintech](https://www.theworldaccordingtome.org/2930470_ultimate-creative-web-ui-kits-twitch-stream-overlay-collection/?step-by-step-token-fintech-landing-pagebuilder-guide)).
- **Aplicado:** Space Grotesk para titulares y numerales (hasta 128 px); sistema para texto, con 14 px como mínimo en las secciones rediseñadas, salvo etiquetas y la demo de Claude Code.

## Layout & spacing
- Bento de anchos desiguales con separación mínima ([TITAN Gym](https://payhip.com/SoftwareSlideStudio/blog/news/presentaciones-de-industria-plantillas-tematicas-para-profesionales/?titan-gym-modern-fitness-website-training-portal), [Knowly](https://www.instagram.com/p/C344Q5dt4cv/?igsh=MW5pZnVmYXV0MDM3NA%3D%3D)).
- Franja de datos con divisores finos bajo la portada ([Metrium](https://dribbble.com/shots/19133524-Metrium-Landing-Page-UI)).
- **Aplicado:** ancho 1200 px, separación 8 px entre bloques, radio 20 px, secciones a 120 px (80 px en móvil), encabezados a la izquierda.

## Navigation
- Barra superior corta con un solo botón destacado ([Knowly](https://www.instagram.com/p/C344Q5dt4cv/?igsh=MW5pZnVmYXV0MDM3NA%3D%3D), [Metrium](https://dribbble.com/shots/19133524-Metrium-Landing-Page-UI)). Se conserva la actual.

## Core components
### Bloque de veredicto
- Paneles de color completo con titular propio (source: 1115063189023185120.jpg; source: 1115063189023184992.jpg). Aplicado en KF-1 y en los ejemplos BUILD / RETHINK.
### Pasos (Cómo funciona)
- Carpetas de color con pestañas escalonadas; la franja de cada una queda visible detrás de la siguiente (source: 1115063189029787543.jpg).
- Tarjetas de color apiladas con el título a la vista ([Simpl iOS](https://www.instagram.com/p/DWz7as_keDK/?img_index=3), [App List](https://www.behance.net/gallery/251343529/Clean-Interfaces-Archive/)).
- **Aplicado:** cinco carpetas que se apilan al bajar, cada una con una ilustración de lo que pasa en ese paso. En móvil no se apilan.
### Historia KF-1
- Boleto con bloque de color, línea punteada, muescas y talón (source: 1115063189023185991.jpg; [Winter Circus](https://twitter.com/TweetsByTBI/status/1775055829567234422/photo/2)).
- Cinta gruesa que serpentea detrás de las tarjetas para contar un origen ([Miros](https://www.temlis.com/templates/miros)).
- **Aplicado:** dos boletos de evaluación unidos por una cinta que pasa del rojo al verde detrás de los tres cambios.
### Tarjetas de producto
- Forma geométrica recortada en una esquina y texto abajo ([Knowly](https://www.instagram.com/p/C344Q5dt4cv/?igsh=MW5pZnVmYXV0MDM3NA%3D%3D)). Aplicado en Kaja, Invok y Textifika.
### Ilustración 3D
- Círculos, medios círculos y cuadrados como lenguaje de marca ([Anteelo](https://www.lapa.ninja/post/anteelo/), [Banking App Exploration](https://www.behance.net/gallery/167025853/Banking-App-Exploration)). Aplicado en 3D (`web/public/landing/shapes3d.js`) por pedido directo, sin referencia del tablero. Materiales: hormigón, terrazo, metal cepillado, laca, fieltro y vidrio esmerilado. El vidrio aparece en todas las escenas.

## States
Evidencia insuficiente. Se mantienen los estados de Check Express ya construidos.

## Motion & micro-interactions
- Tarjetas que se apilan al hacer scroll (la captura muestra el solape; el detalle del movimiento no está confirmado, revisar la fuente) ([SOHub](https://www.details.so/inspo/sohub-2ed902), [Brand Appart](https://www.details.so/inspo/brandappart-0ec0e3)). Aplicado en Cómo funciona.
- **Aplicado, idea propia:** la torre se balancea, salta y cambia de forma en el aire; en "No somos tu cheerleader" aparece caída. Cada tarjeta tiene su propia escena. Con movimiento reducido queda una pose fija.

## Open questions / gaps
- Pocas landings de herramientas para desarrolladores en el tablero: la sección de instalación no se apoya en ninguna referencia.
- No hay evidencia sólida de tablas comparativas ni de preguntas frecuentes.

## Sources
Tablero `UI Reference`, sin secciones.
- Knowly — https://www.instagram.com/p/C344Q5dt4cv/
- Banking App Exploration — https://www.behance.net/gallery/167025853/Banking-App-Exploration
- Metrium — https://dribbble.com/shots/19133524-Metrium-Landing-Page-UI
- TITAN Gym — https://payhip.com/SoftwareSlideStudio/
- Anteelo — https://www.lapa.ninja/post/anteelo/
- Brutalis — https://dee7studio.com/
- Fintech landing — https://www.theworldaccordingtome.org/
- TicTac — 1115063189023184992.jpg
- Agencia de marketing — 1115063189023185120.jpg
- SOHub — https://www.details.so/inspo/sohub-2ed902
- Brand Appart — https://www.details.so/inspo/brandappart-0ec0e3
- Carpetas "Fragments" — 1115063189029787543.jpg
- Simpl iOS — https://www.instagram.com/p/DWz7as_keDK/
- App List — https://www.behance.net/gallery/251343529/Clean-Interfaces-Archive/
- FlightFinder — 1115063189023185991.jpg
- Winter Circus — https://twitter.com/TweetsByTBI/status/1775055829567234422/photo/2
- Miros — https://www.temlis.com/templates/miros
