# LinkedIn profile: score and rewrites

Rubric: `.claude/skills/li-profile/rubric.json`. Fill the `{{ }}` before pasting.

## Score today (from your description: photo + basic info only)

```
PROFILE SCORE  ~10/100  (estimate)

  headline             1/12   default / empty
  about first 2 lines  0/10   empty
  about body           0/10   empty
  featured             0/8    empty
  banner               0/6    default
  photo               4/6    exists (check: face ~60% of frame, recent)
  current role         0/10   no entries
  experience depth     0/8    internship, social service, freelance not listed
  skills               2/6    unknown
  recommendations      0/8    none
  activity             0/10   no posts/comments in last 7 days
  contact              2/6    check custom URL
```

Fix in this order. Each step is one paste.

## 1. Headline (220 chars max) — pick one

```
Data Science student (graduating {{2027}}) | Python & Machine Learning: text classification, report automation | Open to Data Analyst roles, Mexico or remote
```
```
Junior Data Analyst in the making | Built an ML model that routes bank customer issues by category | Python, ML, automation | Graduating {{2027}}, open to remote
```
```
I turn raw data into models that make decisions | Data Science @ {{university}} | Data Analyst / Python | Open to work: Mexico & remote
```

Recommended: the second. It carries proof, not just a title.

## 2. About (first 2 lines are what recruiters see)

```
I take data from messy and raw to a model that makes a decision, then automate the reporting so nobody has to do it by hand.

I'm finishing my B.S. in Data Science at {{university}} ({{graduation month year}}) and looking for my first Data Analyst role, in Mexico or remote.

What I've built:
- A text classification model that predicts the category of bank customers' problems and routes each ticket to the right team. {{accuracy}} on {{n}} categories.
- Report automation apps at UNAM that cut {{report task}} from {{before}} to {{after}}.
- An information retrieval project for Mexican Sign Language (LSM) at {{institution}}.
- A YouTube channel where I explain data and programming topics: {{channel name}}.

Stack: Python (pandas, NumPy, scikit-learn, {{...}}), {{SQL}}, {{BI tool}}.

I've also freelanced, finished my professional internship and social service, and given talks at my university.

If you're hiring for data roles, or want to talk about a dataset, message me or email {{email}}.
```

## 3. Featured (3 items)

1. Your best post (start with draft 01, the bank classifier).
2. GitHub repo of ML projects ({{link}}), ideally with a README showing results.
3. YouTube channel or one best video.

## 4. Experience entries

```
Professional Internship — {{organization}}            {{dates}}
{{one line of scope}}
- {{outcome with number}}
- {{outcome with number}}

Report Automation (Social service / project) — UNAM    {{dates}}
Built applications that automate {{which}} reports.
- Reduced {{task}} from {{X}} to {{Y}}

Research Assistant — Mexican Sign Language retrieval — {{CICESE?}}   {{dates}}
- {{what you built / dataset size / result}}

Freelance Data & Python Developer                      {{dates}}
- {{client type}}: {{what you delivered}}
```

## 5. Skills (top 3 pinned)

Data Analysis · Python · Machine Learning. Then SQL, pandas, scikit-learn, Data Visualization.

## 6. Banner

One line + contact, 1584x396:
`Data Analyst · Python · Machine Learning — open to work (MX & remote) · {{github or email}}`
(I can generate it as a PNG if you want.)

## 7. Settings

- "Open to work": recruiters only (no green frame needed), titles: Data Analyst, Junior Data Scientist, Python Developer; locations: Mexico + Remote.
- Custom URL: linkedin.com/in/{{name-lastname}}
- Ask 2-3 professors / internship supervisors for a recommendation naming a specific outcome.
