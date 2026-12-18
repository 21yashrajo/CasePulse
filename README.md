# CasePulse | Seller escalation analytics

An independent learning project using synthetic messages and seller IDs. No employer records, operational tools or internal procedures are required.

[Open the live dashboard](https://casepulse-yash-raj.ceruleanpanel33.chatgpt.site) · [Read the launch post](https://www.linkedin.com/feed/update/urn:li:share:7539751152691826688/)

## Can the repeat count fall without improving service?

The dashboard covers 1,709 fictional cases from 837 sellers. A repeat means the same seller contacted support about the same category within a defined window. Shortening that window removes 39 cases from the count without changing any seller outcome.

| Window | Repeat contacts | Share of cases |
| --- | ---: | ---: |
| 14 days | 388 | 22.7% |
| 7 days | 349 | 20.4% |

Run `python sensitivity.py` after building to reproduce both figures. The analysis includes 14 days of prior history. Removing that history too early loses 20 repeat contacts in the longer window.

## Explore the demo

In the live dashboard, select Review repeat cases, inspect the prior contact dates and export the results. Try “my payout is delayed” and “hello” in the classifier. The second example needs human review because it has no recognised terms.

## Architecture

Python generates fictional cases. SQLite computes flags using window functions. Scikit-learn trains a six-category text classifier. JavaScript loads the precomputed records and model weights for browser inference. The generated CSVs and data.js are created by build.py and excluded from source control. Development used AI assistance.

## Rebuild from scratch

Install Python 3.11 or 3.12 and Node.js 20 or later. In Windows PowerShell open the repository root and run these commands.

    py -3.11 -m venv .venv
    .\.venv\Scripts\python.exe -m pip install -r requirements.txt
    .\.venv\Scripts\python.exe build.py
    python sensitivity.py
    node test.js
    .\.venv\Scripts\python.exe -m http.server 8000 --directory dist --bind 127.0.0.1

On macOS or Linux use python3.11 instead of py -3.11 and .venv/bin/python instead of the Windows executable. Open http://127.0.0.1:8000 and press Ctrl+C in the terminal to stop the server.

For offline use, double-click dist/index.html after the build. The build copies the three web source files from the repository root into dist. Edit the root files and rebuild to keep your changes.

## Learn the pipeline

1. Read build.py from the random seed onwards. Each row in raw.csv is one simulated case with a seller, market, opening day, subject, issue and resolution duration. Negative days supply two weeks of prior history. A seeded increase in listing issues makes a spike visible.
2. Read analysis.sql. LAG looks back one row per seller and topic, ordered by day then ID. Two tickets on days 1 and 15 qualify. Days 1 and 16 do not. A repeat is a proxy. Different products can produce unrelated contacts. The 24-hour threshold is a fictional service target.
3. Compare scored.csv with raw.csv. Count repeat=1 for Listing issues. You should get 119. Filter late=1 for Inventory to get 160. The dashboard filters precomputed flags so selecting the last four weeks preserves earlier history.
4. Read the top of build.py. CountVectorizer counts words and MultinomialNB learns how frequently each occurs per category. Each class has the same number of examples. dist/data.js stores the resulting log weights, evaluation and fictional cases. dist/app.js adds weights, converts scores to relative probabilities and displays the top three. No server processes the typed message.
5. Run node test.js after edits. It independently recalculates flags, checks SQL counts and compares JavaScript and Python predictions. The test CSV reader assumes the generated comma-free fields. Do not substitute production data.

## Evaluation and interview demo

Training uses 36 base examples with five prefix variations, not 180 distinct scenarios. The evaluation uses 18 separate phrases including ambiguous cases. On this set the classifier got 14 correct, with macro F1 of 0.776. Inspect mistakes under Methods. Scores may be overconfident. The review threshold is illustrative. Dashboard labels are generated ground truth, independent of predictions.

For a two-minute demo, compare the 119 listing repeats with 91 inventory repeats. Then explain how inventory accounts for 160 cases taking longer than 24 hours. If the goal is reducing repeat workload, audit listing cases first. If the goal is reducing delays, inspect inventory. Account access has the highest late proportion at 83/178, so distinguish volume from rate. No real-world savings were measured.

Practice exercise: Change the repeat window to seven days in a working copy of analysis.sql. Rebuild and explain why the original test fails. Update the independent test threshold and UI labels, then compare the two counts. Keep an untouched copy for comparison.

## Deployment and limitations

Publish only the contents of dist on a static HTTPS host. Set index.html as the entry point. Test the landing page, review button, market filters, CSV and unknown text after each release. Keep the prior dist for rollback. Every visitor can download the entire synthetic dataset. Never use real tickets or credentials in this architecture. For a real deployment add authenticated server-side access, data minimisation, audit controls and monitoring. Evaluate with independently labelled, time-separated examples and human approval before operational routing.

## Optional generative AI comparison

The deployed baseline is classical machine learning. compare_llm.py optionally evaluates a separate local generative model against the same examples. With Ollama running locally and a model installed, run python compare_llm.py MODEL_NAME using your installed model name. No external API key is needed. It sends only the synthetic test phrases to localhost. Compare accuracy, ambiguous errors and latency. Record the model version and avoid tuning on the test set. This optional step requires a separate local model and is outside the hosted app.
