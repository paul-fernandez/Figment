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

features=[



    GraphicFeature(start=350, end=475, strand=+1, color="#1C7E8C",
                   label="miR Scaffold"),
    GraphicFeature(start=200, end=600, strand=+1, color="#8BD9F6",
                   label="5' UTR Intron"),
    GraphicFeature(start=378, end=408, strand=+1, color="purple",
                   label="HSUR4 miRNA"),
    GraphicFeature(start=595, end=635, strand=+1, color="blue",
                   label="minimal CMV Promoter"),
    GraphicFeature(start=675, end=1675, strand=+1, color="#25C93B",
                   label="eGFP"),
    GraphicFeature(start=1695, end=1820, strand=+1, color="gold",
                   label="attR1"),
    GraphicFeature(start=1825, end=2130, strand=+1, color="orange",
                   label="CCDB"),
    GraphicFeature(start=2140, end=2265, strand=-1, color="gold",
                   label="attR2"),
    GraphicFeature(start=2275, end=2297, strand=+1, color="pink",
                   label="HSUR4 Target"),
]
record = GraphicRecord(sequence_length=2297, features=features)
ax, _ = record.plot(figure_width=15.5)
if args.output:
    if args.output.suffix.lower() != '.svg':
        parser.error('--output must end in .svg')
    ax.figure.savefig(args.output, format='svg', bbox_inches='tight')
if args.plot:
    plt.show()
