# Making a Proper Hick Slope Graph

## What is a Hick Slope Graph?

A **Hick slope graph** shows how reaction time increases with the amount of information (measured in bits).

- **X-axis**: Information in bits (log₂ of number of choices)
- **Y-axis**: Reaction time in milliseconds
- **The slope**: How much RT increases per bit of information

A **steeper slope** = slower processing of information
A **flatter slope** = faster processing of information

## Your Graph Should Look Like This

```
RT (ms)
  |
1800|                         ● ← Unrewarded Baseline (2 bits)
    |                        /
    |                      /  steep slope = 974 ms/bit
1500|                    /
    |                  /
    |                /
1200|          ● ← Rewarded Baseline (2 bits)
    |           \    slope = 507 ms/bit
    |            \
900 |      ● ← Unrewarded Test (2 bits)
    |       \     slope = 270 ms/bit
    |        \
600 |  ●------● ← Rewarded Test NEGATIVE slope = -230 ms/bit
    |  ↑      ↑
    |  1 bit  2 bits
300 |
    |
  0 +---------------------------- Bits
    0       1       2

Legend:
● ── Blue solid:   Rewarded Baseline
● ── Blue dashed:  Rewarded Test
● ── Red solid:    Unrewarded Baseline
● ── Red dashed:   Unrewarded Test
```

## Setting Up in Google Sheets

### Step 1: Create Your Data Table

In Google Sheets, set up this exact table:

|   | A | B | C | D | E |
|---|---|---|---|---|---|
| **1** | **bits** | **Rewarded Baseline** | **Rewarded Test** | **Unrewarded Baseline** | **Unrewarded Test** |
| **2** | 1 | 722.0 | 732.7 | 734.6 | 799.6 |
| **3** | 2 | 1229.0 | 502.3 | 1708.7 | 1069.6 |

**Where these numbers come from:**

From your `plot_data.csv`:
- Row where bits=1, condition="rewarded", phase="baseline" → 722.0 → goes in B2
- Row where bits=2, condition="rewarded", phase="baseline" → 1229.0 → goes in B3
- Row where bits=1, condition="rewarded", phase="test" → 732.7 → goes in C2
- Row where bits=2, condition="rewarded", phase="test" → 502.3 → goes in C3
- And so on for unrewarded...

### Step 2: Create the Chart

1. **Select cells A1:E3**
2. **Insert > Chart**
3. Google Sheets should automatically create a line chart

### Step 3: Format the Chart

Click **Customize** in the Chart editor:

#### Chart & Axis Titles
- **Chart title**: `Participant 1: Hick-Hyman Slopes`
- **Chart subtitle**: `(Correct, valid trials only)`
- **Horizontal axis title**: `Information (bits)`
- **Vertical axis title**: `Mean Reaction Time (ms)`

#### Horizontal Axis
- Click "Horizontal axis"
- **Min**: 0.5
- **Max**: 2.5
- **Gridlines**: Major gridlines ON

#### Vertical Axis
- Click "Vertical axis"
- **Min**: 0 (or leave auto)
- **Max**: Auto (or set to 2000 if needed)

#### Series Formatting

Now format each line individually. Click "Series" dropdown and select each one:

**Series: Rewarded Baseline**
- Color: **Blue** (#4285F4 or #0000FF)
- Opacity: 100%
- Line thickness: **3**
- Line type: **Solid** (——)
- Point shape: **Circle** (●)
- Point size: **6**

**Series: Rewarded Test**
- Color: **Blue** (#4285F4)
- Opacity: 100%
- Line thickness: **3**
- Line type: **Dashed** (- - - -)
  - Click "Line type" dropdown
  - Select the dashed option
- Point shape: **Square** (■)
- Point size: **6**

**Series: Unrewarded Baseline**
- Color: **Red** (#EA4335 or #FF0000)
- Opacity: 100%
- Line thickness: **3**
- Line type: **Solid** (——)
- Point shape: **Circle** (●)
- Point size: **6**

**Series: Unrewarded Test**
- Color: **Red** (#EA4335)
- Opacity: 100%
- Line thickness: **3**
- Line type: **Dashed** (- - - -)
- Point shape: **Square** (■)
- Point size: **6**

#### Legend
- Position: **Right** or **Bottom**
- Font size: 10

### Step 4: Add Slope Annotations (Optional)

To show the slope values on the graph:

1. Right-click on the chart
2. Select **Advanced Edit**
3. In the editor, you can manually add text annotations

Or create them in separate cells:

```
Cell G1: "Slopes (ms/bit):"
Cell G2: "Rew Base: 507"
Cell G3: "Rew Test: -230"
Cell G4: "Unrew Base: 974"
Cell G5: "Unrew Test: 270"
```

## What You Should See

Your final graph will show:

1. **Unrewarded Baseline (red solid)**: Steep upward line
   - Goes from 735 ms at 1 bit to 1709 ms at 2 bits
   - Slope = 974 ms/bit (very steep!)

2. **Unrewarded Test (red dashed)**: Moderate upward line
   - Goes from 800 ms at 1 bit to 1070 ms at 2 bits
   - Slope = 270 ms/bit (much flatter!)
   - **Improvement**: 974 - 270 = 704 ms/bit drop

3. **Rewarded Baseline (blue solid)**: Moderate upward line
   - Goes from 722 ms at 1 bit to 1229 ms at 2 bits
   - Slope = 507 ms/bit

4. **Rewarded Test (blue dashed)**: DOWNWARD line!
   - Goes from 733 ms at 1 bit to 502 ms at 2 bits
   - Slope = -230 ms/bit (negative! 4-choice faster than 2-choice)
   - **Improvement**: 507 - (-230) = 737 ms/bit drop

**Main finding**: Rewarded improved more (737 ms/bit drop) than unrewarded (704 ms/bit drop), difference = 33 ms/bit

## Interpreting the Slopes

### What Makes a "Good" Slope?

- **Flatter** (smaller number) = Better
  - Less RT increase from 2 → 4 choices
  - More efficient information processing

- **Steeper** (larger number) = Worse
  - Big RT increase from 2 → 4 choices
  - Slower information processing

- **Negative slope** = Unusual but great!
  - 4-choice is actually faster than 2-choice
  - Strong evidence of chunking/pattern learning

### The Hick-Hyman Law

The classic law predicts:

$$RT = a + b \times H$$

Where:
- $H$ = information in bits = $\log_2(n)$ choices
- $b$ = slope (how much RT increases per bit)
- $a$ = intercept (base RT)

For your participant:
- At **baseline**: Both conditions follow the law (positive slopes)
- At **test**:
  - Unrewarded still follows (positive slope, but flatter)
  - Rewarded **violates** the law (negative slope!)

This suggests the rewarded condition led to such strong learning that the 4-choice items became easier than 2-choice items.

## Troubleshooting

**Problem: Lines don't show up**
- Make sure column A (bits) has numbers 1 and 2, not text
- Check that rt_ms values are numbers, not text

**Problem: All points connected in one line**
- You need separate columns for each series (B, C, D, E)
- Don't use the raw plot_data.csv format directly

**Problem: Can't make lines dashed**
- Select the series first in the dropdown
- Then look for "Line type" or "Line dash"
- Select the dashed pattern (- - - -)

**Problem: Wrong colors**
- Click on each series individually
- Change color to blue or red
- Make sure you've selected the right series

**Problem: X-axis shows wrong values**
- Should show 1 and 2 (bits)
- If it shows 0-3, adjust the horizontal axis min/max
- Set min=0.5, max=2.5

## Alternative: Using the Raw CSV

If the manual method is tedious, use this approach:

1. Import `plot_data.csv` into Google Sheets
2. Create a **pivot table**:
   - Rows: bits
   - Columns: condition + phase (combined)
   - Values: rt_ms (average)
3. This automatically creates the wide format needed
4. Select the pivot table and insert chart

## Quick Checklist

✅ X-axis labeled "Information (bits)" or "Bits"
✅ Y-axis labeled "Mean Reaction Time (ms)" or "RT (ms)"
✅ Four lines visible
✅ Blue lines for rewarded, red for unrewarded
✅ Solid for baseline, dashed for test
✅ Points at x=1 and x=2 for each line
✅ Legend shows all four conditions
✅ Title includes participant number

When you have all these, your graph is ready!
