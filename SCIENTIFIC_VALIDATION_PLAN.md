# BloomRakshak AI — Scientific Validation Plan for Flower Infection Screening

## 1. Purpose & Scope Distinction

**Important Scientific Disclosure:**  
The current version of **BloomRakshak AI** operates as an **AI-assisted visual screening and decision-support MVP** powered by the Google Gemini multimodal foundation model (`GEMINI_MODEL`) combined with rule-based weather risk heuristics.

- **It is NOT a clinically or agronomically certified diagnostic laboratory assay.**
- A smartphone photograph alone cannot confirm pathogen species, spore identity, or sub-surface systemic infection without microscopic, molecular (PCR), or moist-chamber laboratory confirmation.
- All outputs are framed as **suspected visual observations**, include explicit uncertainty qualifiers, and recommend qualified horticultural/plant pathology verification whenever symptoms are ambiguous or economically critical.

This document defines the rigorous multi-stage validation protocol required to benchmark the current Gemini-powered screening MVP and subsequently train, calibrate, and independently validate a dedicated flower-specific vision classifier.

---

## 2. Target Validation Dataset Design

To evaluate screening accuracy without selection bias or data leakage, curate an independently annotated reference benchmark dataset across **pilot crops** (`Solanum lycopersicum` — Tomato, and `Fragaria × ananassa` — Strawberry) plus **negative/out-of-domain controls**:

| Cohort | Description | Minimum Target Sample Size (Pilot) | Required Metadata |
| --- | --- | --- | --- |
| **1. Expert-Labelled Healthy Flowers** | Healthy blossoms across early bud, full bloom, and late petal-drop stages | 300 images per pilot crop | Crop, cultivar, growth stage, lab/expert verification ID |
| **2. Expert-Labelled Infected Flowers** | Confirmed fungal (e.g., *Botrytis cinerea*, *Alternaria* blossom blight, powdery mildew), bacterial, and viral blossom symptoms | 400 images per pilot crop (stratified by causal group) | Pathogen confirmation method (visual expert panel, culture, or PCR) |
| **3. Environmental & Abiotic Stress** | Frost damage, sunscald, heat-induced pollen sterility, blossom drop from water stress, nutrient deficiency, herbicide/spray burn | 200 images per pilot crop | Recorded environmental/abiotic stressor |
| **4. Physical & Insect Damage** | Thrips scarring, aphid distortion, wind/hail bruising, mechanical abrasion | 150 images per pilot crop | Entomologist/agronomist label |
| **5. Low-Quality & Edge-Case Images** | Motion blur, severe under/over-exposure, harsh shadows, backlit petals, raindrops, low resolution | 200 images | Measured blur/luminance metrics + expected `imageQuality` rejection label |
| **6. Unrelated / Out-of-Domain Images** | Soil, hands, leaves without flowers, weeds, non-agricultural objects | 200 images | Expected `imageRelevance = unrelated` rejection label |

### Stratification Controls
- **Lighting conditions:** Morning golden hour, harsh midday sun, overcast shade, polyhouse diffused light, LED/flash low-light.
- **Multiple crop varieties:** Minimum 4 distinct cultivars per pilot crop (e.g., determinate/indeterminate tomato hybrids; short-day and day-neutral strawberry cultivars).
- **Geography & Farm Splitting:** Train/validation/test splits **must be grouped by farm and capture date** (never splitting sequential burst photos from the same plant across sets).

---

## 3. Evaluation Metrics

Because agricultural screening requires balancing missed early infections (false negatives) against unnecessary pesticide interventions (false positives), evaluate across four orthogonal metric families:

1. **Image Gatekeeper Performance (Quality & Relevance Filtering)**
   - Precision, Recall, and F1 for rejecting unrelated (`unrelated`) and unusable (`blurry` / `too_dark`) submissions before screening.
2. **Coarse Screening Classification (`healthy` vs. `suspected_issue` vs. `uncertain`)**
   - Sensitivity (Recall) for true infection (`suspected_issue` when pathogen is present) — critical for early warning.
   - Specificity on healthy blossoms and abiotic stress cases.
   - Macro-averaged F1 score and balanced accuracy.
3. **Causal Category Separation (Fungal vs. Bacterial vs. Pest vs. Environmental Stress)**
   - Confusion matrix across top-level causal categories (explicitly checking whether abiotic frost/heat stress is misclassified as *Botrytis* or bacterial blight).
4. **Abstention & Uncertainty Calibration**
   - Coverage-accuracy curves: verify that when `uncertaintyLevel = high` or `screeningStatus = uncertain`, the system appropriately escalates to `expertVerificationRecommended = true`.
   - Consistency across all 7 UI languages (ensuring structured labels remain invariant across English, Hindi, Kannada, Marathi, Tamil, Telugu, and Konkani translations).

---

## 4. Phased Validation Roadmap

1. **Phase A — Baseline Audit (Current Gemini Screening MVP):**
   - Run zero-shot/prompt-engineered Gemini screening across the held-out expert-labelled dataset without tuning on test labels.
   - Report real observed precision, recall, F1, confusion matrices, and failure modes (never fabricate baseline numbers before execution).
2. **Phase B — Agronomist Blind Inter-Rater Agreement:**
   - Have 3 independent plant pathologists label the same 200-image subset blind to AI outputs to establish human inter-rater baseline (Fleiss' kappa).
3. **Phase C — Dedicated Fine-Tuned Flower Vision Model (Future Release):**
   - Train a domain-specific multimodal or vision-backbone model on region-representative Indian horticultural blossom data with calibrated uncertainty thresholds.
   - Compare statistically (McNemar's test / bootstrap CIs) against the Phase A Gemini baseline before claiming diagnostic improvement.
4. **Phase D — Field Prospective Trial:**
   - Prospective field evaluation across partner KVKs (Krishi Vigyan Kendras) and horticultural cooperatives comparing early-warning lead time, expert agreement rate, and farmer usability across regional languages.
