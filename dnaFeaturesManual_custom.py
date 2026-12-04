"""Copy of dnaFeaturesManual.py with a local editor and SVG export.

Run with no arguments for the offline editor. Use --plot for the original
Matplotlib view, or --output map.svg to export the original annotations.
"""
import argparse
from pathlib import Path
import webbrowser

parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--plot', action='store_true', help='Show the original Python plot')
parser.add_argument('--output', type=Path, help='Save the original map as SVG')
args = parser.parse_args()
if not args.plot and args.output is None:
    webbrowser.open(Path(__file__).with_name('index.html').resolve().as_uri())
    raise SystemExit(0)

import matplotlib.pyplot as plt
from dna_features_viewer import GraphicFeature, GraphicRecord

features = [
    GraphicFeature(start=0, end=200, strand=1, color='#245A81', label='Promoter'),
    GraphicFeature(start=200, end=350, strand=1, color='#8BD9F6', label='5′ UTR'),
    GraphicFeature(start=350, end=1250, strand=1, color='#419B83', label='Coding sequence'),
    GraphicFeature(start=650, end=800, strand=0, color='#9B79C6', label='Functional motif'),
    GraphicFeature(start=1250, end=1650, strand=1, color='#E99A36', label='3′ UTR'),
    GraphicFeature(start=1650, end=1750, strand=1, color='#C97C86', label='Poly(A) signal'),
]
record = GraphicRecord(sequence_length=1750, features=features)
ax, _ = record.plot(figure_width=15.5)
if args.output:
    if args.output.suffix.lower() != '.svg':
        parser.error('--output must end in .svg')
    ax.figure.savefig(args.output, format='svg', bbox_inches='tight')
if args.plot:
    plt.show()
