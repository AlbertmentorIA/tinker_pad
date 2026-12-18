# Tinker Pad · versió per a realitat virtual

És el mateix Tinker Pad de l'APK (mateixos 30 reptes, peces, física i reflexió), amb un mode de realitat virtual afegit (WebXR). Fora de les ulleres funciona exactament igual que abans.

## Com publicar-lo
1. Descomprimeix el zip i puja tot el contingut (amb `index.html` a l'arrel) a un repositori de GitHub.
2. Activa GitHub Pages (Settings → Pages → branca `main`, carpeta `/root`).
3. Obre l'adreça amb el navegador de les Meta Quest. A baix a la dreta surt el botó verd «Entra a la realitat virtual».

(L'APK no serveix per a la RV: la WebXR només funciona des del navegador i amb una adreça https.)

## A dins de la RV
- El tauler surt a mida real davant teu (el gran fa 1,70 × 1,00 m). Els reptes de taula queden com una taula de veritat a 85 cm d'alçada.
- **Gallet**: apunta i prem per agafar una peça, arrossegar-la i deixar-la. També serveix per posar gomes i pinces, girar la manovella i prémer els botons dels plafons.
- **Palanca (esquerra/dreta)**: gira la peça seleccionada.
- **A / X**: juga o torna a muntar. **B / Y**: treu la peça seleccionada.
- Plafó esquerre: repte, missatges i botons (juga, gira, treu, pista, neteja, reptes, surt).
- Plafó dret: les caixes de peces. Toca una caixa i després una peça: surt al mig del tauler i l'arrossegues on vulguis.
- Plafó central: triar reptes i tallers, i la reflexió en acabar un repte.

## Fitxers canviats
- `js/vr.js` (nou): tot el mode de realitat virtual.
- `js/app.js`: el bucle fa servir `renderer.setAnimationLoop` i el punter accepta el punt calculat pel raig dels comandaments.
- `index.html`: carrega `js/vr.js`.
