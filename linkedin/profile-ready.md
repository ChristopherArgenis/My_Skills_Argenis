# Perfil LinkedIn: listo para pegar (Dec 8-9, 2026)

## 1. Headline
```
Junior Data Analyst in the making | Built an NLP model that auto-routes 70% of financial complaints at 93% accuracy | Python, ML, automation | Graduating Aug 2027, open to remote
```

## 2. About (v2, more human; humanizer 76.5 PASS, 1,903 chars)
```
I'm the person who gets curious when a dataset looks messy. Give me raw data and a question, and I'll stay with it until there's a model that answers it, and a report nobody has to build by hand again.

I'm in my last semester of Data Science, graduating in August 2027, and I'm looking for my first Data Analyst role, in Mexico or remote, where I can keep doing exactly that with real data and real stakes.

My favorite moment in any project is the first time a model predicts something right on data it has never seen. It never gets old.

Getting there is mostly the unglamorous part: cleaning, questioning the labels, trying the simple version first. I've learned to enjoy that part too, because that's where most projects are won or lost.

Some of what I've built:
- A model that reads consumer financial complaints and routes each one to the right team. 70% get sorted automatically with 93.2% accuracy.
- Python apps at UNAM that automate reports people used to put together by hand.
- An information retrieval project for Mexican Sign Language (LSM) at CICESE. It reminded me that data is about people first.
- A pipeline that turns a script into a narrated video with Python, ffmpeg, text-to-speech and Whisper.

Outside of that, I run a YouTube channel where I explain data and programming the way I wish someone had explained it to me. Teaching is how I check that I really understand something. If I can't explain it simply, I go back.

I haven't worked at a big-name company yet. That's fair to say. What I bring is the habit of finishing things, asking why before how, and learning fast. I've done freelance work, finished my internship and social service, and given talks at my university.

If you're hiring for data roles, or you just have a dataset worth talking about, send me a message. I always reply.

Tools I use most: Python, pandas, NumPy, scikit-learn, Jupyter and Git.
```

Top skills (About section, 5 max): Data Analysis, Python, Machine Learning, Data Cleaning, Natural Language Processing (NLP)

## 3. Experience (title / organization / description)
- Data Science Intern | {{organization}} | {{dates}}: description: one line of what you did + 1-2 results.
- Report Automation Developer | UNAM | {{dates}}
  `Built Python applications that automate report generation, replacing manual report building.`
- Research Assistant, Mexican Sign Language Information Retrieval | CICESE | {{dates}}
  `Worked on information retrieval for Mexican Sign Language (LSM) using Python and machine learning.`
- Freelance Data & Python Developer | Self-employed | {{dates}}
- Education: B.S. Data Science | {{university}} | 2023-2027 (adjust years)

## 4. Projects (v2)

### TRIAJE: Hierarchical Classification of Financial Complaints (NLP)
Dates: Aug 2026 - Nov 2026 (adjust) | Associated with: UABC | Skills: Natural Language Processing (NLP), Machine Learning, Text Classification, Data Cleaning, Python
```
Behind every complaint there's a person waiting for an answer. Before anyone can help them, someone has to read the complaint and decide where it goes. I wanted to see how much of that first read a model could take off people's hands.

TRIAJE sorts consumer financial complaints in two steps, the way a service team works: first the product (credit card, mortgage, bank account...), then the specific problem.

I started with 2,023,066 real complaints from the US Consumer Financial Protection Bureau. Before training anything, I looked at the raw data. It changed the plan. Labels had been renamed over the years, 21.1% of the texts were copies, and the biggest class was 50,456 times larger than the smallest. After cleaning, 383,944 complaints were left.

I compared 9 models, from classic ones to a BiLSTM. The simplest one won. That surprised me. A linear SVM on TF-IDF reached a 0.789 macro F1, ahead of every neural network (the BiLSTM got 0.678).

The part I'm proudest of: with a confidence threshold, 70% of complaints get routed on their own with 93.2% accuracy, and only the doubtful ones go to a person. At about 1,414 complaints a day, that's roughly 424 left to review instead of all of them.

What I learned: look at the data before the model. And the best model is the one you can explain to the people who'll use it and defend step by step.

Python, pandas, scikit-learn, Keras/TensorFlow, NLP. Final project for Text Mining, UABC (Nov 2026).
```
Source: Reporte_Final_TRIAJE.pdf + Codigo_TRIAJE.zip (Drive). All numbers come from the report.

### Automated Video Pipeline: from script to narrated video
```
A script goes in. A finished, narrated video comes out.

I built a pipeline that generates institutional videos end to end with Python. Text-to-speech (Piper) records the narration, Whisper checks that it's understandable and returns word-level timestamps, and each graphic appears exactly when the voice mentions it. ffmpeg and HyperFrames render the final cut.

What used to be hours of manual editing is now a script I can rerun whenever the text changes.

Python, ffmpeg, Piper TTS, Whisper, HyperFrames, GSAP.
```

## 5. Featured (v2)
Order: 1) TRIAJE carousel (media now; swap for the Dec 15 post once it has engagement) 2) YouTube channel (link) 3) Portfolio repo with all projects (link, when it exists).

1. Media | `linkedin/carousel/TRIAJE_carousel.pdf`
   Title: `TRIAJE: routing 2M financial complaints with NLP`
   Description: `70% of complaints routed automatically at 93.2% accuracy. Linear SVM beat 8 models, including a BiLSTM. 10 slides.`
2. Link | {{English ML channel URL}}  (Featured: English channel only; recruiters read English)
   Title: `Machine Learning, explained: my YouTube channel`
   Description: `Supervised, unsupervised, semi-supervised, reinforcement and deep learning, explained step by step, in English.`
   Spanish channel: Contact info > Website (type "Other"), and as a second experience entry, not in Featured.
   Experience entry: Content Creator, Machine Learning | YouTube | Self-employed | Remote
   `I run two channels: one in English focused on machine learning (supervised, unsupervised, semi-supervised, reinforcement and deep learning) and one in Spanish on data and programming. Teaching is how I check that I really understand something.`
3. Link (later) | {{portfolio repo URL}}
   Title: `All my data projects, in one place`
   Description: `Code, results and write-ups: NLP, machine learning, automation.`
Note: the GitHub README for TRIAJE (`linkedin/github/TRIAJE_README.md`) is reusable as the TRIAJE section of the future portfolio repo.

## 6. Skills / Aptitudes
Technical: Data Analysis, Python, Machine Learning, Data Cleaning, Natural Language Processing (NLP), pandas, NumPy, scikit-learn, Data Visualization, Text Classification, Process Automation, Jupyter, Git
Human: Technical Communication, Public Speaking, Teaching, Problem Solving, Self-directed Learning
Add only if true: SQL, Power BI, Tableau, Excel, TensorFlow/PyTorch

## 7. Settings
- Open to work: Recruiters only | Data Analyst, Junior Data Scientist, Python Developer | Mexico + Remote | Full-time, Internship
- Custom URL: linkedin.com/in/nombre-apellido
- Profile language: English (add a Spanish profile later as secondary if you want)
