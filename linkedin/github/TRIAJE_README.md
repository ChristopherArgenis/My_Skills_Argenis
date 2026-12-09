# TRIAJE: Hierarchical Classification of Financial Complaints

**TRIAJE** (*Textos de Reclamos Identificados Automáticamente por Jerarquía de Etiquetas*) reads a consumer's financial complaint and routes it in two steps, the way a service team works: first the **product** (credit card, mortgage, bank account...), then the **problem** inside that product.

Final project for *Text Mining*, B.S. in Data Science, Universidad Autónoma de Baja California (UABC). Presented on November 26, 2026.

> "I deposited $4,600 in the ATM. The screen went black. I still haven't received a credit."
>
> TRIAJE sends this (illustrative) complaint to **Bank account → Managing an account**, with a confidence margin of 1.54, well above the auto-routing threshold.

## Results at a glance

| | |
| --- | --- |
| Raw complaints explored | **2,023,066** (CFPB, 2015 to Jul 2024) |
| Clean training corpus | **383,944** (2023 to 2024) |
| Level 1: product, 11 classes | **0.789 macro F1** (95% CI 0.780 to 0.797), linear SVM |
| Level 2: problem within product | **0.813** mean macro F1 |
| Hierarchical vs flat, end to end | 0.731 vs 0.732 accuracy, 0.680 vs 0.672 macro F1 |
| With a confidence threshold | **70%** of complaints routed automatically at **93.2%** accuracy |

At about 1,414 complaints a day, the threshold leaves roughly 424 for a person to review instead of all of them.

<p align="center"><img src="docs/img/models.png" width="45%"> <img src="docs/img/threshold.png" width="45%"></p>

## What the data taught me first

Before training anything I explored the full corpus as it comes. Every finding became a preprocessing decision:

- **21.1% of complaints were exact copies**, rising to 45% in 2024 (template letters). Deduplicated before splitting, so the test set never contains text the model has seen.
- **Labels changed over time.** The CFPB renamed products in 2017 and 2023: 21 product names map to 11 stable products (32 mapping rules).
- **Severe imbalance:** credit reporting is 60% of the corpus; the largest original class is 50,456× the smallest. Handled with class weights and macro F1 as the main metric.
- **Censorship everywhere:** `XXXX` was the most frequent token. Removed, while keeping dates (`XX/XX/2019 → 2019`) and amounts (`{$450.00} → $450.00`).
- **Recent data beats more data:** with the same number of examples, training on 2023 alone predicted 2024 better (0.744) than training on 2015 to 2023 (0.725).

<p align="center"><img src="docs/img/funnel.png" width="45%"></p>

## Method

1. **Representation chosen without training models.** 16 alternatives (BoW, TF-IDF, stemming, lemmatization, Word2Vec, spaCy vectors, with and without stopwords) compared by centroid F1, kNN@10 purity and silhouette. Winner: **TF-IDF, unigrams + bigrams, no stopwords (negations kept)**, reduced from 2.4M n-grams to 200,000 features.
2. **Level 1, 9 models, same stratified 70/15/15 split, 21,191 test complaints.**

   | Model | Family | Macro F1 |
   | --- | --- | --- |
   | **Linear SVM** | classic | **0.789** |
   | Logistic regression | classic | 0.771 |
   | MLP on TF-IDF | neural | 0.760 |
   | CNN 1D | neural | 0.746 |
   | Embeddings + average | neural | 0.746 |
   | Complement Naive Bayes | classic | 0.711 |
   | kNN (LSA-300) | classic | 0.685 |
   | BiLSTM | neural | 0.678 |
   | Random forest (LSA-300) | classic | 0.662 |

   The linear SVM also trained in 21.5 s, against 411.7 s for the BiLSTM. Each product has its own vocabulary (*escrow*, *prepaid*, *overdraft*), so word presence mattered more than word order.
3. **Level 2:** one SVM per product, on its two most frequent problems.
4. **Hierarchical vs flat** compared end to end with a paired bootstrap confidence interval.
5. **Operation:** a margin threshold on the SVM decides what is routed automatically and what goes to a person.

All metrics include 95% bootstrap confidence intervals; the report also covers balanced accuracy, MCC, ROC-AUC, the confusion matrix and a manual error analysis.

## Repository

| File | What it does |
| --- | --- |
| `Etapa1_EDA_Corpus_Quejas.ipynb` | Data loading in 100k-row chunks and exploratory analysis |
| `Etapa2_Limpieza_Representaciones_N1.ipynb` | Taxonomy, cleaning, deduplication, length threshold, representation comparison, period choice |
| `Etapa3_Modelos_N1.ipynb` | Feature selection and the 9 level-1 models (run on Colab; outputs not saved) |
| `Etapa3b_Seleccion_y_Analisis_SVM.ipynb` | n-gram comparison, χ² selection, SVM analysis and confidence threshold |
| `Etapa4_Modelos_N2_Jerarquico.ipynb` | Level 2, hierarchical vs flat, paired confidence interval |
| `scripts/redes.py` | Trains the four neural networks (Keras) |
| `scripts/analisis_svm.py`, `palabras_clave.py`, `ejemplo_banco.py` | Figures and the end-to-end example used in the slides |
| `docs/TRIAJE_summary_EN.pdf` | 10-slide summary in English |
| `docs/TRIAJE_report_ES.pdf` | Full technical report (51 pages, Spanish) |
| `docs/TRIAJE_slides_ES.pdf` | Presentation slides (Spanish) |

Code comments and notebook text are in Spanish.

## How to run

1. Download the data: Kaggle dataset `namigabbasov/consumer-complaint-dataset` (`complaints.csv.zip`, 702 MB, 2.5 GB uncompressed), a copy of the CFPB Consumer Complaint Database with narratives.
2. `pip install -r requirements.txt` and `python -m spacy download en_core_web_sm en_core_web_md`.
3. Run the notebooks in order (1, 2, 3, 3b, 4). Each one expects the outputs of the previous stage in the same folder. Stages 1 to 3 were run on Google Colab; neural networks and stage 4 locally, without a GPU.

## Limitations

- Labels are chosen by the consumer, so some noise cannot be fixed by any model; several misclassified complaints genuinely describe two products.
- Small hyperparameter search; no transformer models (no GPU). CNN and BiLSTM trained on 40k complaints, up to 6 epochs.
- Level 2 covers only the two most frequent problems per product.
- Some of the strongest features are company names, a shortcut that could degrade if the market changes.
- English complaints from one US system; results do not transfer directly to Spanish or other institutions. Vocabulary drifts, so a production model would need periodic retraining.

## Data source

Consumer Financial Protection Bureau, *Consumer Complaint Database* (public). Consumer narratives are published with personal data redacted by the CFPB.

## Author

Christopher Argenis Preciado Silva, B.S. in Data Science, UABC (graduating August 2027).
Advisor: Dr. Jonathan Verdugo Olachea.
Open to Data Analyst roles, Mexico or remote. [LinkedIn]({{your LinkedIn URL}})
