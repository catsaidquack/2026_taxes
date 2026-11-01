# How to Create the Hick-Hyman Graph in Google Sheets

## Step-by-Step Instructions

### 1. Import Your Data

1. Open Google Sheets
2. **File > Import > Upload**
3. Select `plot_data.csv`
4. Import settings:
   - **Import location**: "Replace spreadsheet"
   - **Separator type**: "Comma"
   - Click **Import data**

Your data should look like this:

| participant_id | condition | phase | bits | rt_ms | slope_ms_per_bit |
|---|---|---|---|---|---|
| 1 | rewarded | baseline | 1 | 722.0 | 507.0 |
| 1 | rewarded | baseline | 2 | 1229.0 | 507.0 |
| 1 | rewarded | test | 1 | 732.7 | -230.3 |
| 1 | rewarded | test | 2 | 502.3 | -230.3 |
| 1 | unrewarded | baseline | 1 | 734.6 | 974.1 |
| 1 | unrewarded | baseline | 2 | 1708.7 | 974.1 |
| 1 | unrewarded | test | 1 | 799.6 | 270.0 |
| 1 | unrewarded | test | 2 | 1069.6 | 270.0 |

### 2. Create the Chart

1. **Select all your data** (including headers): Click on cell A1, then Ctrl+Shift+End (or Cmd+Shift+End on Mac)
2. Click **Insert > Chart** in the menu
3. In the Chart editor (right sidebar):
   - **Chart type**: Click the dropdown and select **Line chart**

### 3. Set Up the Chart

#### Setup Tab (Chart editor):

**X-axis:**
1. Click **Setup** tab in Chart editor
2. Under **X-axis**, click the dropdown
3. Select the **bits** column

**Series (The 4 lines):**

You need to add 4 series manually. For each series:

1. Click **Add series**
2. Select the **rt_ms** column
3. Filter by condition+phase (explained below)

**How to filter each series:**

Google Sheets will try to plot everything at once. To get 4 separate lines, you need to either:

**Option A: Use the Chart editor's aggregation (easier but less control)**
- Let Google Sheets plot all points
- In the **Customize** tab, you'll style them differently (see step 4)

**Option B: Create separate data ranges (more control)**
- Instead of selecting all data, manually add each series:
  1. For "Rewarded Baseline": Select rows where condition=rewarded AND phase=baseline
  2. Click **Add series** and choose only those rows

### 4. Customize the Chart

Click the **Customize** tab in Chart editor:

#### Chart style:
- **Chart title**: "Participant 1: Hick-Hyman Slopes"
- **Chart subtitle**: "(Only correct, valid trials)"
- **Font size**: 14 for title, 11 for subtitle

#### Horizontal axis:
- **Title**: "Bits (log₂ of choices)"
- **Title font size**: 12
- **Min value**: 0.5
- **Max value**: 2.5

#### Vertical axis:
- **Title**: "Mean RT (ms)"
- **Title font size**: 12
- Check **Treat labels as text** (OFF)

#### Series:

Now you need to format each of the 4 lines. Click on each series:

**Series 1: Rewarded Baseline**
- **Line color**: Blue (#0000FF)
- **Line thickness**: 2-3
- **Line type**: Solid (—)
- **Point style**: Circle (○)
- **Point size**: 6

**Series 2: Rewarded Test**
- **Line color**: Blue (#0000FF)
- **Line thickness**: 2-3
- **Line type**: Dashed (- - -)
- **Point style**: Square (□)
- **Point size**: 6

**Series 3: Unrewarded Baseline**
- **Line color**: Red (#FF0000)
- **Line thickness**: 2-3
- **Line type**: Solid (—)
- **Point style**: Circle (○)
- **Point size**: 6

**Series 4: Unrewarded Test**
- **Line color**: Red (#FF0000)
- **Line thickness**: 2-3
- **Line type**: Dashed (- - -)
- **Point style**: Square (□)
- **Point size**: 6

#### Legend:
- **Position**: Right or Bottom (your choice)
- **Font size**: 10

#### Gridlines:
- **Major gridlines**: Check this ON for both axes
- **Color**: Light gray (#CCCCCC)

## Alternative: Pivot Table Method (If filtering is hard)

If the above is confusing, try this easier method:

### Method 2: Manual Data Preparation

1. **Create separate columns for each line:**

In a new area of your sheet (e.g., columns H-O), create:

| bits | rew_base | rew_test | unrew_base | unrew_test |
|---|---|---|---|---|
| 1 | 722.0 | 732.7 | 734.6 | 799.6 |
| 2 | 1229.0 | 502.3 | 1708.7 | 1069.6 |

2. **Use formulas to extract values:**

In cell I2 (rewarded baseline, 1 bit):
```
=FILTER(E:E, (B:B="rewarded")*(C:C="baseline")*(D:D=1))
```

Or manually type the values from your plot_data.csv:
- Row 1 (1 bit): Get values where bits=1
- Row 2 (2 bits): Get values where bits=2

3. **Select this new table** (H1:L3)
4. **Insert > Chart**
5. Chart type: **Line chart**
6. The chart will automatically create 4 series (one per column)
7. Customize as described above

## Quick Setup Version

If you just want to see the graph quickly:

1. Select columns D (bits) and E (rt_ms)
2. Insert > Chart
3. Chart type: Line chart
4. In Customize > Series:
   - You'll see multiple series automatically
   - Color them based on the pattern in column B (condition) and C (phase)

## Expected Result

Your final chart should show:
- **X-axis**: Goes from ~0.5 to ~2.5, labeled "Bits"
- **Y-axis**: Goes from ~0 to ~1800 ms (or whatever fits your data)
- **4 lines**:
  - Blue solid: Rewarded baseline (upward slope ~507 ms/bit)
  - Blue dashed: Rewarded test (downward slope ~-230 ms/bit)
  - Red solid: Unrewarded baseline (steep upward ~974 ms/bit)
  - Red dashed: Unrewarded test (upward ~270 ms/bit)

## Tips

- Make sure "bits" is on the X-axis, not rt_ms
- If lines don't connect properly, check that bits values are sorted
- The slope is visible as the steepness of each line
- A flatter line = better performance (faster RT at higher choices)

## Troubleshooting

**Problem: All points show up but not as 4 lines**
- Solution: Use Method 2 (manual data prep) to separate the data first

**Problem: Chart shows one continuous line**
- Solution: Make sure you're grouping by condition+phase, not connecting all points

**Problem: Colors won't change**
- Solution: Click on each individual series in Customize > Series dropdown

**Problem: Lines are too thin or hard to see**
- Solution: Increase line thickness to 3-4 in Series settings
