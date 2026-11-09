# Reward/Unreward Dropdown Guide

## How to Use

### Homepage
When you open `index.html`, you'll see:

1. **Participant ID field** - Enter a number (1, 2, 3, etc.)
2. **Select Condition dropdown** - Choose one:
   - **Rewarded (with points/stars)** - Shows stars and +1 points during training
   - **Unrewarded (no points)** - No points or stars during training
   - **Full Experiment (both)** - Runs both rewarded and unrewarded conditions
3. **Start Experiment button** - Click to begin

### What Each Mode Does

#### Rewarded (practice mode)
- Uses rewarded condition only
- Shows gold stars ⭐ for fast correct responses
- Shows +1 points during training
- Shows total points at end
- Test phase: New words (L3), NO stars/points shown

#### Unrewarded (test mode)
- Uses unrewarded condition only
- No stars or points shown during training
- No points display at end
- Test phase: New words (L4), NO stars/points shown

#### Full Experiment
- Runs BOTH rewarded and unrewarded conditions
- Order determined by participant ID (alternates)
- Only rewarded blocks earn points
- Final screen shows total points from rewarded blocks only

## Technical Details

### URL Parameters
The dropdown creates URLs like:
- `?mode=practice&participant=1`
- `?mode=test&participant=2`
- `?mode=experiment&participant=3`

### Code Flow
1. **Homepage (no mode)** → Shows dropdown
2. **User selects** → Clicks "Start Experiment"
3. **JavaScript** → Reads dropdown value and participant ID
4. **Redirect** → Goes to `?mode=[selected]&participant=[id]`
5. **Experiment** → `buildExperiment()` receives mode parameter

### Files Modified
- **index.html lines 148-154** - Dropdown select element
- **index.html lines 170-184** - Updated startExperiment() function

## No More Manual Config Changes!
You no longer need to edit `config.js` to switch between rewarded/unrewarded. Just use the dropdown on the homepage.
