# Plotting Hick-Hyman Slopes

## Quick Start (No Python Required)

The easiest way to plot your data is using the CSV output:

```bash
node tools/extract_plot_data.js participant_summary.csv
```

This creates `plot_data.csv` with 8 rows per participant (4 lines × 2 points each):

| participant_id | condition | phase | bits | rt_ms | slope_ms_per_bit |
|---|---|---|---|---|---|
| 1 | rewarded | baseline | 1 | 722.0 | 507.0 |
| 1 | rewarded | baseline | 2 | 1229.0 | 507.0 |
| 1 | rewarded | test | 1 | 732.7 | -230.3 |
| 1 | rewarded | test | 2 | 502.3 | -230.3 |
| ... | ... | ... | ... | ... | ... |

### Plot in Google Sheets

1. Go to Google Sheets and **File > Import > Upload** `plot_data.csv`
2. Select all data
3. **Insert > Chart**
4. Chart type: **Line chart**
5. Set up the chart:
   - **X-axis**: `bits` column
   - **Series**: Group by `condition` and `phase`
   - Add series for each combination:
     - Rewarded Baseline (blue, solid)
     - Rewarded Test (blue, dashed)
     - Unrewarded Baseline (red, solid)
     - Unrewarded Test (red, dashed)

6. Customize:
   - X-axis title: "Bits (log₂ of choices)"
   - Y-axis title: "Mean RT (ms)"
   - Title: "Participant X: Hick-Hyman Slopes"

### Plot in Excel

1. Open `plot_data.csv` in Excel
2. Select the data
3. **Insert > Line Chart > Line with Markers**
4. Right-click chart > **Select Data**
5. Add 4 series (one per condition+phase):
   - Filter rows where `condition='rewarded'` and `phase='baseline'`
   - Use `bits` for X-values, `rt_ms` for Y-values
   - Repeat for other 3 combinations
6. Format lines to match the color scheme above

## Advanced: Python Plotting

If you have Python with matplotlib and pandas installed, you can use the plotting script:

```bash
python3 tools/plot_hick_slopes.py participant_summary.csv
```

This creates publication-quality plots in `plots/` directory.

### Install Dependencies

```bash
pip3 install pandas matplotlib
```

Or using conda:

```bash
conda install pandas matplotlib
```

### Usage

Plot all participants:
```bash
python3 tools/plot_hick_slopes.py participant_summary.csv
```

Plot one participant:
```bash
python3 tools/plot_hick_slopes.py participant_summary.csv 1
```

Plot to custom directory:
```bash
python3 tools/plot_hick_slopes.py participant_summary.csv my_plots/
```

## Understanding the Data

### The Four Lines

Each participant gets 4 lines showing how RT changes with information content (bits):

1. **Rewarded Baseline** (blue, solid): Learning phase with rewards
2. **Rewarded Test** (blue, dashed): Test phase for rewarded items
3. **Unrewarded Baseline** (red, solid): Learning phase without rewards
4. **Unrewarded Test** (red, dashed): Test phase for unrewarded items

### The X-Axis: Bits

Choices are measured in **bits** (log₂):
- **1 bit** = 2 choices (log₂(2) = 1)
- **2 bits** = 4 choices (log₂(4) = 2)

This is the standard unit for Hick-Hyman law.

### The Slopes

The **slope** is how much RT increases per bit:

$$\text{slope} = \frac{RT_{4\text{-choice}} - RT_{2\text{-choice}}}{2\text{ bits} - 1\text{ bit}} = RT_4 - RT_2$$

A **flatter slope** (smaller number) means faster processing of more choices.

### Key Results

- **Slope drop** = Baseline slope - Test slope
  - Positive = slope got flatter (faster at 4-choice)
- **Effect of reward** = Rewarded drop - Unrewarded drop
  - Positive = reward helped more than practice alone

## Example: Participant 1

From the data:

| Condition | Phase | Slope (ms/bit) |
|---|---|---|
| Rewarded | Baseline | 507.0 |
| Rewarded | Test | -230.3 |
| Unrewarded | Baseline | 974.1 |
| Unrewarded | Test | 270.0 |

**Results:**
- Rewarded slope drop: **737.3 ms/bit** (507.0 - (-230.3))
- Unrewarded slope drop: **704.1 ms/bit** (974.1 - 270.0)
- **Effect of reward: 33.2 ms/bit** (737.3 - 704.1)

This means reward helped flatten the slope by an additional 33.2 ms/bit compared to practice alone.

**Note:** The rewarded test slope is negative (-230.3), meaning 4-choice was actually *faster* than 2-choice at test! This is unusual and suggests the participant learned the 4-choice items better than the 2-choice items.
