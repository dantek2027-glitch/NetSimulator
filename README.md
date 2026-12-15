# NETWORLD — Pixel Edition 0.7

Juego original de simulación en 3D pixelado: ciudad de 180 × 192 metros, barrios, parque, distrito empresarial, pista de autos, nueve contratos y mantenimiento diario, tres ciudades, viajes por carretera/avión/barco, modo nítido por defecto, contratos de fibra, economía, autos, físicas arcade, automotora y patrullas ficticias. 

## iPhone

La versión iOS contiene todos los archivos del juego y utiliza una aplicación UIKit con WKWebView local. No necesita Internet para jugar, cuentas, servidor web, ni JIT. Pantalla completa horizontal y guardado en el dispositivo. La partida de la web es independiente de la de la IPA.

1. En GitHub Actions, abre **Build NETWORLD IPA** y ejecuta el flujo si no se inicia automáticamente.
2. Cuando termine en verde, descarga el artefacto **NETWORLD-iOS-v0.7**.
3. Descomprime el ZIP e importa **NetWorld.ipa** en SideStore.

El artefacto se firma ad hoc para el proceso de instalación y SideStore debe volver a firmarlo. No incluye perfiles ni credenciales de Apple.

Bundle ID: `io.networld.pixel` · iOS 15+ · arm64 · iPhone.

## Código

`Game/`: juego offline (WebGL con render alternativo Canvas 2D). `iOS/`: aplicación y empaquetado. `tests/`: validación de la lógica del juego y del archivo IPA.

Build local en macOS con Xcode: `bash iOS/build.sh`.
