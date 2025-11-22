# Design Guidelines: Electronic Medical Records System

## Design Approach

**Selected Framework**: Material Design principles with healthcare application optimization
**Rationale**: EMR systems require information density, clear hierarchy, and rapid data entry. Material Design provides robust patterns for forms, tables, and data visualization while maintaining clarity in complex interfaces.

## Typography System

**Font Family**: 
- Primary: Inter or Roboto (via Google Fonts)
- Monospace: Roboto Mono (for patient IDs, medical codes)

**Hierarchy**:
- Page Headers: text-2xl font-semibold
- Section Headers: text-xl font-semibold  
- Card/Module Titles: text-lg font-medium
- Body Text: text-base font-normal
- Labels: text-sm font-medium
- Helper/Meta Text: text-xs font-normal
- Data Tables: text-sm for efficiency

## Layout System

**Spacing Primitives**: Tailwind units of 2, 4, 6, 8
- Component padding: p-4, p-6
- Section spacing: space-y-6, space-y-8
- Form gaps: gap-4
- Card padding: p-6
- Table cells: px-4 py-3

**Grid System**:
- Main container: max-w-7xl mx-auto px-4
- Dashboard cards: grid-cols-1 md:grid-cols-2 lg:grid-cols-3
- Form layouts: Two-column for efficiency (grid-cols-1 md:grid-cols-2)
- Data tables: Full width with horizontal scroll on mobile

## Component Library

### Navigation
- **Sidebar Navigation**: Fixed left sidebar (w-64) with collapsible mobile drawer
- Logo/clinic name at top
- Menu items with icons (Heroicons) and labels
- Active state: Distinct background treatment
- Nested menus for sub-modules (expandable)
- User profile section at bottom with logout

### Dashboard (Beranda)
- **Stats Cards**: Three-column grid (Kunjungan, Diagnosa, Total Pasien)
  - Each card: Rounded corners, subtle elevation, icon + number + label
  - Large numbers (text-3xl font-bold)
- **Chart Section**: 
  - Line chart for daily visits (full-width card)
  - Bar chart for top 10 diagnoses (full-width card)
  - Charts with clear labels, gridlines, and legends

### Forms (Patient Registration, Service Assessment)
- **Layout**: Two-column grid on desktop, single column mobile
- **Input Fields**:
  - Clear labels above inputs (text-sm font-medium)
  - Inputs: Rounded borders, adequate height (h-10), px-3
  - Required field indicator
  - Helper text below when needed (text-xs)
- **Auto-calculated Fields**: Read-only styling with distinct background
- **Select Dropdowns**: Same height as inputs, clear arrow indicator
- **Date Pickers**: Calendar icon, standardized format display
- **Textarea**: min-h-24 for adequate input space
- **Radio/Checkbox Groups**: Vertical stack with gap-2, clear touch targets
- **Action Buttons**: 
  - Primary: Prominent, right-aligned
  - Secondary: Outlined style
  - Cancel: Ghost/text style

### Data Tables
- **Header Row**: Sticky positioning, font-medium, distinct background
- **Rows**: Hover state for interactivity, adequate row height (h-12)
- **Columns**: 
  - Patient ID: w-24 (fixed width)
  - Name: Flexible width
  - Actions: w-32 (fixed right)
- **Search/Filter Bar**: Above table, left-aligned search, right-aligned filters
- **Pagination**: Bottom-right, clear page indicators
- **Empty State**: Centered message with icon

### Patient Service Module
- **Patient Identity Card**: Top of page, distinct background, key info at a glance
  - Photo placeholder + Name, MR Number, Age, Gender in horizontal layout
- **Tab Navigation**: 
  - Horizontal tabs (Asesmen, Surat Keterangan, Riwayat)
  - Active tab with bottom border indicator
  - Adequate padding for touch targets (px-6 py-3)
- **Vital Signs Grid**: 4-column grid for quick scanning (Sistole, Diastole, Nadi, Pernafasan)
- **Medication Input**:
  - Dynamic add/remove rows
  - Drug autocomplete from inventory
  - Dosage + interval + usage rules in same row
- **Status Indicators**: 
  - "Menunggu" vs "Selesai" with distinct badges
  - Badge sizing: px-3 py-1 rounded-full text-xs

### Modal Dialogs
- **Confirmation Dialogs**: Centered, max-w-md, clear action buttons
- **View Medical Records**: Larger modal (max-w-4xl) with scrollable content
- **Backdrop**: Semi-transparent overlay

### Cards
- **Standard Card**: Rounded corners, subtle shadow, p-6
- **Interactive Cards**: Hover elevation increase
- **Stat Cards**: Icon + value + label, centered or left-aligned based on content

### Icons
- **Library**: Heroicons (via CDN)
- **Usage**: 
  - Navigation: w-5 h-5
  - Buttons: w-4 h-4
  - Cards: w-8 h-8 (larger for impact)
  - Status indicators: w-4 h-4

## Interaction Patterns

- **Loading States**: Skeleton screens for data tables, spinner for forms
- **Validation**: Inline error messages below fields (text-xs, error treatment)
- **Success Feedback**: Toast notifications (top-right, auto-dismiss)
- **Confirmations**: Modal dialogs for destructive actions
- **Multi-step Forms**: Progress indicator at top, clear step labels

## Accessibility
- Keyboard navigation throughout
- Focus states on all interactive elements (ring treatment)
- Adequate contrast ratios for medical data legibility
- Screen reader labels for icon-only buttons
- Form field associations with labels

## Responsive Behavior
- **Desktop (lg+)**: Sidebar always visible, multi-column layouts
- **Tablet (md)**: Collapsible sidebar, two-column forms, horizontal scrolling tables
- **Mobile (base)**: Drawer navigation, single-column everything, card-based data views instead of tables