# Quickest Way to Make the Graph in Google Sheets

## Super Simple Method (5 minutes)

### Step 1: Prepare Data

In a new sheet, create this table manually:

```
       A          B            C             D             E
1    bits    rew_base    rew_test    unrew_base    unrew_test
2      1       722.0       732.7        734.6         799.6
3      2      1229.0       502.3       1708.7        1069.6
```

Copy these values from your `plot_data.csv`:
- **Column B (rew_base)**: rows where condition="rewarded" AND phase="baseline"
- **Column C (rew_test)**: rows where condition="rewarded" AND phase="test"
- **Column D (unrew_base)**: rows where condition="unrewarded" AND phase="baseline"
- **Column E (unrew_test)**: rows where condition="unrewarded" AND phase="test"

### Step 2: Make Chart

1. **Select cells A1:E3** (the whole table)
2. **Insert > Chart**
3. Done! Google Sheets will create a line chart automatically

### Step 3: Quick Format

The chart editor opens on the right. Click **Customize** tab:

**Chart style:**
- Title: "Participant 1: Hick-Hyman Slopes"

**Series** (click each one):
- **Series 1 (rew_base)**: Blue, Solid line
- **Series 2 (rew_test)**: Blue, Dashed line
- **Series 3 (unrew_base)**: Red, Solid line
- **Series 4 (unrew_test)**: Red, Dashed line

**To make lines dashed:**
1. Click on the series in the dropdown
2. Scroll to "Line type"
3. Select the dashed option (- - -)

**Axes:**
- Horizontal axis title: "Bits (log₂ of choices)"
- Vertical axis title: "Mean RT (ms)"

Done! Your graph is ready.

---

## Even Simpler: Use This Google Sheets Formula

If your data is in columns A-F (participant_id, condition, phase, bits, rt_ms, slope), add this in a new area:

**Cell H1:** `bits`
**Cell H2:** `1`
**Cell H3:** `2`

**Cell I1:** `rew_base`
**Cell I2:** `=INDEX(E:E, MATCH(1, (B:B="rewarded")*(C:C="baseline")*(D:D=1), 0))`
**Cell I3:** `=INDEX(E:E, MATCH(1, (B:B="rewarded")*(C:C="baseline")*(D:D=2), 0))`

Repeat for J (rew_test), K (unrew_base), L (unrew_test).

Then select H1:L3 and insert chart.

---

## What You're Looking For

The final graph should look like:

```
RT (ms)
  |
1800|                    • (unrew baseline at 2 bits)
    |                  /
1500|                /
    |              /
1200|        • (rew baseline at 2 bits)
    |         \
900 |          \       ■ (unrew test at 2 bits)
    |  • ----•--\----•
600 |  ^      ^   ----■----■ (rew test)
    |  |      |        ^
300 |  |      |        |
    |  |      |        |
  0 +--+------+--------+------- Bits
     0.5     1       1.5    2

Legend:
• ─── Rewarded Baseline (blue, solid)
■ ─ ─ Rewarded Test (blue, dashed)
• ─── Unrewarded Baseline (red, solid)
■ ─ ─ Unrewarded Test (red, dashed)
```

The key findings:
- **Steeper slope** = more RT increase from 2→4 choices (worse)
- **Rewarded baseline**: Moderate slope (507 ms/bit)
- **Rewarded test**: NEGATIVE slope! (4-choice faster than 2-choice)
- **Unrewarded baseline**: Very steep (974 ms/bit)
- **Unrewarded test**: Reduced slope (270 ms/bit)

Both conditions improved, but rewarded improved more dramatically (slope drop of 737 vs 704 ms/bit).
