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

**Figment** is a lightweight, interactive tool for generating and
customizing biomolecular feature maps, originally developed as a
graphical interface for the Python library
[DNA Features Viewer](https://github.com/Edinburgh-Genome-Foundry/DnaFeaturesViewer).

Figment provides a standalone, browser-based editor for creating
publication-quality vector figures without requiring programming
experience, software installation, or an internet connection.

## Getting Started

1. Download or clone this repository.
2. Double-click `index.html` to launch Figment in your browser.
3. Create, customize, and export your feature map.

Keep `studio.js`, `editor.js`, `workspace.js`, `artboard.js`, and `logo.png` in the same directory as `index.html`.

Everything runs locally and offline, with no installation or server
required.

## Features

### Feature Annotation

- Add, remove, and edit biomolecular features.
- Customize feature names, coordinates, strand orientation, and colors.
- Visualize specific sequence regions using start and end coordinates.
- Automatically arrange overlapping annotations into compact tracks.
- Maintain a continuous sequence backbone between adjacent features.
- Independently arrange labels to minimize unnecessary feature spacing.
- Automatically wrap long labels and clip boundary-crossing features.

### Appearance and Customization

- Customize font family, label size, feature height, arrows, outlines,
  spacing, background, and transparency.
- Configure axis labels, tick intervals, and position guides.
- Adjust drawing dimensions and sequence scaling.
- Select from available fonts or specify an installed font.

### Editor Workspace

The sequence preview occupies a central artboard, with a tools rail on the left and a properties panel on the right. Use the inspector tabs
(Sequence, Features, Appearance, Labels, Axis, and Alignment) to access controls.
The Tutorial button opens a short walkthrough. Grid visibility and snapping
are independent and off by default. Coordinate origin offsets the displayed
axis (e.g., 1 for one-based tick labels); feature and region coordinates remain
zero-based, end-exclusive. Use Region start to display a nonzero subsequence.

Use **+ Molecule** to add a second sequence to the same project. Molecules
are displayed as vertically stacked artboards, each with its own region,
axis, annotations, and appearance settings. Click an artboard or choose it
from the Molecules selector to edit it. Use the zoom and pan tools to
navigate. SVG export combines all molecules into one editable vector figure;
Python export uses the active molecule only.

### Interactive Editing

Features and labels can be manipulated directly within the preview.

| Action | Function |
| --- | --- |
| Click a feature or label | Select and edit its properties |
| Shift-click | Select or deselect multiple features on the active molecule |
| Drag selected labels or features | Move the selection together |
| Align labels | Align selected unlocked labels vertically to the same height |
| Drag label | Reposition the label and its connector |
| Double-click label | Edit label text |
| Drag feature | Change coordinates and vertical position |
| Drag feature handles | Adjust start and end coordinates |
| Drag backbone | Reposition the entire map |
| Drag backbone handles | Stretch or compress the drawing |
| Hold `Alt` while dragging | Temporarily disable snapping |
| Reset manual layout | Restore automatic placement |

Press `Enter` to commit label edits or `Escape` to cancel.

Changes to feature coordinates are automatically reflected in the
feature properties panel. Choose Show all features to edit the entire list.

### Axis and Layout Controls

- Set the axis unit label and bases per axis unit (1 for bp, 1000 for kb).
- Specify tick intervals in the selected display units, or use 0 for
  automatic tick placement.
- Snap features to the sequence backbone when within 12 SVG pixels.
- Snap labels horizontally to their corresponding feature centers.
- Enable or disable snapping for precise manual placement.
- Optionally show a grid or enable grid snapping independently (both off by default).
- Set grid spacing in SVG pixels; label centers snap on both axes, feature centers snap vertically. Horizontal feature dragging still edits sequence coordinates.
- Lock individual labels or features using the position lock checkboxes. Locks prevent direct dragging (including feature resizing), not table edits or whole-map transformations. Reset manual layout clears locks.
- Grid guides are never exported to SVG.

Manual label placement can introduce overlaps. Labels can be
repositioned independently as needed.

### Export and Project Management

- **Download SVG:** Export the current figure as an editable vector
  graphic suitable for publications and presentations.
- **Save Project:** Download a JSON file containing annotations,
  appearance settings, manual positions, axis configurations, and all molecules.
- **Open Project:** Restore a previously saved JSON project.
- **Download Python Script:** Export edited annotations for use with
  DNA Features Viewer and Matplotlib.

SVG exports preserve the customized drawing without displaying
editing handles, selection outlines, or optional grid guides. Existing single-molecule JSON projects can still be opened.

> **Note:** Unsaved edits are held in memory only. Save your project
> before closing or refreshing the browser.

## Python Compatibility

The original Python visualization workflow has been preserved for
users who prefer script-based figure generation.

### Launch the Browser Editor

```bash
python dnaFeaturesManual_custom.py
```

### Display the Original Python Plot

```bash
python dnaFeaturesManual_custom.py --plot
```

### Export the Original Python Plot

```bash
python dnaFeaturesManual_custom.py --output map.svg
```

The Python plotting and export commands require:

- [Matplotlib](https://matplotlib.org/)
- [DNA Features Viewer](https://github.com/Edinburgh-Genome-Foundry/DnaFeaturesViewer)

These dependencies can be installed using:

```bash
pip install matplotlib dna-features-viewer
```

Neither dependency is required to use the standalone browser editor.

Browser-specific appearance settings apply to SVG exports only.
Figures generated through Python may have different label placement
and styling.

For publication-quality figures that retain the customized design,
export SVG directly from the browser.

## Coordinate Convention and Limitations

- Coordinates are zero-based, with an exclusive end position.
- Reverse-strand features still require start coordinates to be
  smaller than end coordinates.
- Circular feature maps are not currently supported.
- SVG fonts may render differently on computers without the
  corresponding font installed.

## Acknowledgments

Figment originated as a graphical wrapper for **DNA Features Viewer**,
developed by the
[Edinburgh Genome Foundry](https://github.com/Edinburgh-Genome-Foundry).

All credit for the original Python library and its visualization
functionality belongs to its developers and contributors. Figment
contributes an accessible graphical interface, interactive editing
capabilities, and a standalone browser-based visualization workflow.

### Original Library and Resources

- [DNA Features Viewer — GitHub Repository](https://github.com/Edinburgh-Genome-Foundry/DnaFeaturesViewer)
- [DNA Features Viewer — Documentation](https://edinburgh-genome-foundry.github.io/DnaFeaturesViewer/)
- [Edinburgh Genome Foundry](https://github.com/Edinburgh-Genome-Foundry)

### Shared artboard and color tools

- Use the Color panel to set selected feature fills, text/outline, or background using swatches, a hex value, or the color picker.
- Select features, then use the eyedropper tool to sample another feature's fill.
- Add molecules with **+ Molecule**. Drag a molecule's caption or use the Move whole molecule tool to position it on the shared artboard. Molecule placement does not change sequence coordinates.
- Save projects to retain artboard positions; SVG export preserves the shared arrangement.
