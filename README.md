<p align="center">
  <img src="logo.png" alt="Figment Logo" width="150">
</p>

<h1 align="center">Figment</h1>

<p align="center">
  <i>Simple, customizable biomolecular feature visualization.</i>
</p>

<p align="center">
  <a href="https://paul-fernandez.github.io/Figment/">
    <img src="https://img.shields.io/badge/Launch-Figment-245A81?style=for-the-badge">
  </a>
</p>

## Overview

**Figment** is an offline, browser-based biomolecular feature editor inspired by [DNA Features Viewer](https://github.com/Edinburgh-Genome-Foundry/DnaFeaturesViewer). It produces editable SVG figures without installation or a server.

## Getting started

Open `index.html` locally or launch the hosted site. Keep all JavaScript, CSS and logo files together. The Python launcher (`python dnaFeaturesManual_custom.py`) also opens the editor. For the original Python plot, install `matplotlib` and `dna-features-viewer` and run `python dnaFeaturesManual_custom.py --plot` or `--output map.svg`.

## Workspace

The single ribbon exposes colors, typography, feature geometry, tracks and molecules, sequence region, axis, arrangement and contextual properties. The turquoise header holds common editing tools, clipboard, text and shape insertion, rotation, reset, file actions and the tutorial. The bottom bar provides canvas width, track/grid spacing, visibility, new-label and snapping toggles, plus an editable zoom percentage and slider.

- **Tracks and molecules:** +/− Track adds/removes an independent map; +/− Molecule adds/removes a sequence line within it. Double-click blank space in a track to add another molecule. Select or drag a line, and resize its edges. Nearby features snap to the closest line. Each line can have its own width. Move tracks around the artboard without changing sequence coordinates. New map titles are placeholders until edited.
- **Selection and editing:** Click features, Shift-click multiple features, or drag a marquee from blank space. Inline Properties changes with selection. Drag interiors to move, edges to resize one dimension, corners to resize both. Feature width corresponds to biological coordinates. Double-click labels to edit them. Add features with the header plus; remove selected objects with minus.
- **Color and labels:** Use quick swatches, the color picker, HEX or eyedropper. Choose Fill, Label, Text or Bg. Relink custom label colors with the chain icon. Toggle labels on new features using the bottom control; remove/restore labels on selected features using the header. The default background is transparent.
- **Text and shapes:** Insert text inline (Enter commits, Shift+Enter inserts a newline, Escape cancels); double-click to edit. Insert rectangles, rounded rectangles, ellipses, triangles, diamonds, arrows and lines using Shapes. Move and resize their edges and corners. Select text, shapes or feature labels and enter an angle in Properties, or activate Rotate in the header and drag around an object center. Hold Shift to snap rotation to 15°; return to Select to move/resize. Sequence backbones and coordinate-bound feature bodies remain horizontal. Rotation is graphical only and does not change biological coordinates.
- **Arrange:** Align or distribute selected annotations with selection/first/last reference options; lock or unlock positions. Bring feature bodies forward or send backward. Copy, paste and duplicate with header buttons or Ctrl/Cmd+C, V, D; Properties also copies features to another line and duplicates lines or tracks.
- **Grid and axis:** Grid visibility enables artboard-wide grid snapping. The magnet toggles nearest-line snapping; Alt temporarily bypasses snapping. Coordinates use zero-based start and exclusive end; axis origin, placement and display units are configurable. Circular maps are not supported.

## Save and export

Save JSON to retain the project, including custom positions, rotations and graphics. Open restores it. SVG exports the complete artboard without editing controls or grids. Python export is limited to active-map feature definitions and does not reproduce browser-only graphics or styling. SVG text uses installed fonts. Save before closing; edits are held in memory.

Reset board uses a non-blocking in-app confirmation and restores the initial Gene Feature Map. Undo restores the prior document. The Tutorial button provides a nine-step walkthrough of the current workspace.

## Source layout

| File | Purpose |
|---|---|
| `index.html`, `styles.css` | Application and workspace styling |
| `project.js` | Project defaults, inputs, appearance settings and baseline rendering |
| `editor.js` | Annotation editing, validation and geometry helpers |
| `renderer.js` | SVG rendering and export cleanup |
| `workspace.js` | Workspace construction and tutorial |
| `artboard.js` | Multi-track document, interactions and object operations |
| `ribbon.js` | Ribbon, contextual properties, dialogs and history |

The previous `studio.js`, `tutorial.js` and `export.js` are consolidated into `project.js`, `workspace.js` and `renderer.js`, respectively. Remove obsolete copies when upgrading. No build step is required.

## Acknowledgments

Figment originated as a wrapper for **DNA Features Viewer**, developed by the [Edinburgh Genome Foundry](https://github.com/Edinburgh-Genome-Foundry). Credit for the original Python library and its visualization functionality belongs to its developers and contributors. Figment adds a standalone browser interface and interactive editing workflow.

[DNA Features Viewer repository](https://github.com/Edinburgh-Genome-Foundry/DnaFeaturesViewer) · [Documentation](https://edinburgh-genome-foundry.github.io/DnaFeaturesViewer/)
