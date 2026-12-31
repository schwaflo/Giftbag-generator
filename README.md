# Giftbag Generator

Deutschsprachige Browser-App für Geschenkverpackungen. Öffne [index.html](index.html) direkt im Browser. Die Anwendung braucht weder Installation noch Build-Schritt. Alle Bilder werden lokal im Browser verarbeitet.

## Vorlagen

- Sechs Tüten, vier Umschläge, Kissenbox und Schiebeschachtel mit einstellbaren Maßen, Live-Vorschau und optionalen Stickern.
- Eine Handfalttüte für quadratisches Origamipapier mit Papiermaßrechner und druckbarer Anleitung.
- Der **DU-PLO-Generator** für eine personalisierte, rechts geschlossene Riegelhülle.

## Handfalttüte

Ein ganzes quadratisches Blatt wird ohne Zuschnitt gefaltet. Wähle 15, 20, 25 oder 30 cm oder gib eine eigene Blattseite von 100 bis 400 mm ein. Die Flachbreite ist die halbe Blattseite nach Abzug von 10 mm für die Klebenaht. Ziehe die Tiefe von der Flachbreite ab, um die fertige Breite zu erhalten. Der Boden braucht die halbe Tiefe plus 5 mm. So ergibt ein 150-mm-Quadrat bei 20 mm Tiefe eine ca. 50 × 135 × 20 mm große Tüte. Seite und Boden mit Klebeband fixieren. Für freie Zielmaße und A4/A3 gibt es den Modus „Rechteck“.

## DU-PLO-Generator

1. Miss vom Ende des aufgedruckten „u“ bis zur rechten Folienkante. Stelle diese Länge unter **Abdeckung** ein. Der Startwert beträgt 73 mm.
2. Gib eine oder zwei Zeilen ein. Bei einer Zeile ist eine gebogene Unterzeile möglich. Der Text passt sich dem Platz an. Nur ein eingefügtes Bild beansprucht Platz am rechten Rand.
3. Wähle Schrift, Farbe und auf Wunsch goldfarbene Akzente. Die geometrische Standardschrift [Poppins Bold](https://fonts.google.com/specimen/Poppins) ist für den Offline-Betrieb eingebettet ([SIL Open Font License 1.1](Poppins-OFL.txt)). Die Option „Rund & fett“ und weitere Alternativen nutzen die Schriften deines Geräts. Beim Export wird das Motiv als Bild eingebettet. Das „du“ ist nur eine Orientierung in der Vorschau.
4. Die Schrifthöhe bezieht sich auf ein kleines „d“. Zielwert sind 17,5 mm. Wenn die Zeile zu lang oder die Fläche zu niedrig ist, zeigt die App die verringerte Höhe an.
5. Prüfe den Winkel in der Seitenansicht. Die 75° werden zwischen der flachen Unterseite und der rechten Stirnfläche gemessen.
6. Mit **+ Text hinzufügen** legst du bis zu acht Texte an. Wähle einen Text, um seine Zeilen und seine Stückzahl zu ändern. Schrift, Bild, Farbe und Maße gelten für alle. Das A4-PDF enthält alle Hüllen in Listenreihenfolge, bei Bedarf auf mehreren Seiten. SVG und JPEG verwenden den ausgewählten Text. Drucke in tatsächlicher Größe (100 %). Der Standardzuschnitt misst rund 91,14 × 69,5 mm und passt achtmal auf A4. Die gestrichelten Falzlinien kannst du für alle Exporte ausschalten.
7. Schneide die graue Kontur aus. Lege die Hülle direkt hinter dem „du“ an und klebe die Längsnaht unten. Drücke die beiden Seiten am rechten Ende nach innen. Falte die obere Lage über die Dreiecke und klebe den Überstand außen auf die Unterseite der Hülle.

### Maße und Passung

Die Silhouette ist an die Stirnansicht des verpackten Riegels angenähert. Für ca. 23 × 12 mm ergibt sich mit Spiel eine Hülle mit 24 mm Bodenbreite und ca. 11,9 mm Höhe. Das Bogenmaß von 39 mm lässt sich mit einem Papierstreifen nachmessen und anpassen.

Die Geschenkfaltung nähert die Rundung am rechten Ende durch ein Trapez mit gleicher Bodenbreite, Höhe und gleichem Umfang an. Bei 75° beginnt der Umschlag oben ca. 3,19 mm vor der unteren Kante. Die beiden seitlichen Dreiecke falten sich jeweils entlang der Winkelhalbierenden nach innen. Die mittlere Fläche überspannt die Schräge und reicht 9 mm auf die Unterseite. Die Linien sind Orientierungshilfen. Forme die Falten am verpackten Riegel nach und prüfe vor einer größeren Auflage ein Exemplar.

## Export

- **Schnitt-SVG** bei den zwölf Plottervorlagen in mm mit je einem zusammengesetzten Pfad für Schneiden und Falzen/Prägen. In Design Space die Falzebene dem gewünschten Werkzeug zuordnen und beide Ebenen verbinden. Bei den zwölf Plottervorlagen kommen ausgewählte Sticker als dritte Schnittebene hinzu.
- Beim DU-PLO-Generator enthält das Schnitt-SVG die Außenkontur und optional die Falzebene. **SVG mit Motiv** enthält zusätzlich ein eingebettetes Druckbild. SVG und JPEG zeigen jeweils eine einzelne Hülle.
- **PDF** zum maßhaltigen Drucken bei 100 %. **JPEG** für eine Bildvorschau.

## GitHub Pages

Die statische Startdatei und die leere Datei `.nojekyll` liegen im Stammverzeichnis. Alle lokalen Verweise sind relativ. Für eine Veröffentlichung über einen Branch in **Settings → Pages** die Quelle **Deploy from a branch**, **main** und **/ (root)** auswählen. [Anleitung von GitHub](https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site)

## Tests

Mit Node.js ohne zusätzliche Pakete im Projektordner ausführen.

```sh
node test.cjs
node stickers.test.cjs
node hand.test.cjs
node duplo.test.cjs
```
