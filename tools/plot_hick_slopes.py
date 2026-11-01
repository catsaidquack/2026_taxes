#!/usr/bin/env python3
"""
Plot Hick-Hyman slopes for individual participants

Shows 4 lines per participant:
- Rewarded baseline (learning)
- Rewarded test
- Unrewarded baseline (learning)
- Unrewarded test

X-axis: Bits (1 = 2 choices, 2 = 4 choices)
Y-axis: Mean RT in ms (only correct, valid trials)
"""

import pandas as pd
import matplotlib.pyplot as plt
import sys
import os

def plot_participant_slopes(participant_data, participant_id, output_path=None):
    """Plot Hick slopes for one participant"""

    # Extract the 4 lines (each has 2 points: 1 bit and 2 bits)
    lines = {
        'Rewarded Baseline': {
            'bits': [1, 2],
            'rt': [participant_data['rew_base_rtmean2'], participant_data['rew_base_rtmean4']],
            'color': 'blue',
            'linestyle': '-',
            'marker': 'o'
        },
        'Rewarded Test': {
            'bits': [1, 2],
            'rt': [participant_data['rew_test_rtmean2'], participant_data['rew_test_rtmean4']],
            'color': 'blue',
            'linestyle': '--',
            'marker': 's'
        },
        'Unrewarded Baseline': {
            'bits': [1, 2],
            'rt': [participant_data['unrew_base_rtmean2'], participant_data['unrew_base_rtmean4']],
            'color': 'red',
            'linestyle': '-',
            'marker': 'o'
        },
        'Unrewarded Test': {
            'bits': [1, 2],
            'rt': [participant_data['unrew_test_rtmean2'], participant_data['unrew_test_rtmean4']],
            'color': 'red',
            'linestyle': '--',
            'marker': 's'
        }
    }

    # Create figure
    fig, ax = plt.subplots(figsize=(10, 7))

    # Plot each line
    for label, line_data in lines.items():
        # Skip if data is missing
        if pd.isna(line_data['rt'][0]) or pd.isna(line_data['rt'][1]):
            continue

        ax.plot(line_data['bits'], line_data['rt'],
                label=label,
                color=line_data['color'],
                linestyle=line_data['linestyle'],
                marker=line_data['marker'],
                markersize=8,
                linewidth=2)

    # Add slope annotations
    for label, line_data in lines.items():
        if pd.isna(line_data['rt'][0]) or pd.isna(line_data['rt'][1]):
            continue

        # Compute slope
        slope = line_data['rt'][1] - line_data['rt'][0]

        # Position annotation near the line
        mid_x = 1.5
        mid_y = (line_data['rt'][0] + line_data['rt'][1]) / 2

        ax.annotate(f'{slope:.1f} ms/bit',
                   xy=(mid_x, mid_y),
                   xytext=(10, 10),
                   textcoords='offset points',
                   fontsize=9,
                   color=line_data['color'],
                   bbox=dict(boxstyle='round,pad=0.3',
                           facecolor='white',
                           edgecolor=line_data['color'],
                           alpha=0.8))

    # Formatting
    ax.set_xlabel('Bits (log₂ of choices)', fontsize=12, fontweight='bold')
    ax.set_ylabel('Mean RT (ms)', fontsize=12, fontweight='bold')
    ax.set_title(f'Participant {participant_id}: Hick-Hyman Slopes\n(Only correct, valid trials)',
                fontsize=14, fontweight='bold')

    ax.set_xticks([1, 2])
    ax.set_xticklabels(['1 bit\n(2 choices)', '2 bits\n(4 choices)'])
    ax.grid(True, alpha=0.3, linestyle='--')
    ax.legend(loc='best', fontsize=10, framealpha=0.9)

    # Add effect size text
    rew_drop = participant_data.get('rew_drop_rtmean', None)
    unrew_drop = participant_data.get('unrew_drop_rtmean', None)
    effect = participant_data.get('effect_rtmean', None)

    if not pd.isna(rew_drop) and not pd.isna(unrew_drop) and not pd.isna(effect):
        textstr = f'Slope Drop (Baseline - Test):\n'
        textstr += f'  Rewarded: {rew_drop:.1f} ms/bit\n'
        textstr += f'  Unrewarded: {unrew_drop:.1f} ms/bit\n'
        textstr += f'  Effect: {effect:.1f} ms/bit'

        props = dict(boxstyle='round', facecolor='wheat', alpha=0.8)
        ax.text(0.02, 0.98, textstr, transform=ax.transAxes, fontsize=10,
               verticalalignment='top', bbox=props, family='monospace')

    plt.tight_layout()

    if output_path:
        plt.savefig(output_path, dpi=300, bbox_inches='tight')
        print(f'Saved plot to {output_path}')
    else:
        plt.show()

    return fig, ax


def plot_all_participants(summary_csv, output_dir='plots'):
    """Plot slopes for all participants in the summary file"""

    # Read summary data
    df = pd.read_csv(summary_csv)

    # Create output directory
    os.makedirs(output_dir, exist_ok=True)

    print(f'Found {len(df)} participant(s)')

    # Filter for non-excluded participants
    included = df[df['excluded'] == 0]
    print(f'{len(included)} included (not excluded)')

    # Plot each participant
    for idx, row in included.iterrows():
        pid = row['participant_id']
        print(f'\nPlotting P{pid}...')

        output_path = os.path.join(output_dir, f'P{pid}_hick_slopes.png')
        plot_participant_slopes(row, pid, output_path)

    print(f'\nAll plots saved to {output_dir}/')


def main():
    if len(sys.argv) < 2:
        print('Usage: python plot_hick_slopes.py <participant_summary.csv> [output_dir]')
        print('   or: python plot_hick_slopes.py <participant_summary.csv> <participant_id>')
        sys.exit(1)

    summary_csv = sys.argv[1]

    if not os.path.exists(summary_csv):
        print(f'Error: File not found: {summary_csv}')
        sys.exit(1)

    # Check if we're plotting one participant or all
    if len(sys.argv) >= 3:
        try:
            # Try to parse as participant ID
            pid = int(sys.argv[2])
            df = pd.read_csv(summary_csv)
            participant = df[df['participant_id'] == pid]

            if len(participant) == 0:
                print(f'Error: Participant {pid} not found in {summary_csv}')
                sys.exit(1)

            print(f'Plotting Participant {pid}...')
            output_path = f'P{pid}_hick_slopes.png'
            plot_participant_slopes(participant.iloc[0], pid, output_path)

        except ValueError:
            # Not a number, treat as output directory
            output_dir = sys.argv[2]
            plot_all_participants(summary_csv, output_dir)
    else:
        # Plot all to default directory
        plot_all_participants(summary_csv)


if __name__ == '__main__':
    main()
