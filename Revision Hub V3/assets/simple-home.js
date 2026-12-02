(function () {
  const panel = document.getElementById("simple-panel-content");
  const stage = document.getElementById("simple-panel");
  const choices = [...document.querySelectorAll("[data-simple-choice]")];
  if (!panel || !stage || !choices.length) return;

  // The prototype reuses the published textbook chapter links.
  const books = {
    7: [
      ["Analysing & Displaying Data", "1G7L8o3RPjWFOjGIh2eCoGJvAGlXdjmyl"],
      ["Number Skills", "1Xc9yKEavJwFO0IMcdoMu6I13sN0dlvwP"],
      ["Equations, Functions & Formulae", "1UhOT77f1s_540E8kVsiV6G8FvD-TaH7I"],
      ["Fractions", "1D7tTSSJYXL_lkDSwUuGpQCLa08VG1Fdc"],
      ["Angles & Shapes", "1rjVaMjbb_yqlQOUQzMM-W3d3v1rK7-u3"],
      ["Decimals", "1cAy4Uir1fWBil9nNhrP8P3mrAH_YzUx4"],
      ["Equations", "1KXZB9_ZWayU1ZAo6KOzOirYotnw6cByF"],
      ["Multiplicative Reasoning", "1ADTRwNJAa6IJcr52bCpJgVOxeUJSJZQ-"],
      ["Perimeter, Area & Volume", "1hs_AC1tTtHhph2zu4UvMTB6Iqnf02LBe"],
      ["Sequences & Graphs", "1D1EnmR4Y0oPThUQT36b2pVsLaiH-98zP"]
    ],
    8: [
      ["Factors & Powers", "1EpoB6hKfse3KDTUEdMKBnlQftnfpV0rW"],
      ["Working with Powers", "1_ZJwwfmNKzwXfdKObJbxR71SFWd7ugGt"],
      ["2D Shapes & 3D Solids", "1BpqiUGujuTK57o7mK7Hv0X9CA8VIqQm-"],
      ["Real-Life Graphs", "1GQ9catkH-8ypqUjhJvu-r16lvaxkKhxl"],
      ["Transformations", "1XxRs7Cc6wJ_9kIRx7HRteektdANIangh"],
      ["Fractions, Decimals & Percentages", "1bTJ9Y2kvncHC0ZMFc_olexfWzGcHR-7_"],
      ["Construction & Loci", "1S-UJWODkNQUfhi_LcWWCMJegqqz6gw0w"],
      ["Probability", "1I0Ttc1_LqjnkBIKoFToQoZfdrtIfL1bk"],
      ["Scale Drawings & Measures", "1FHF-KoGyhuYOEK2rVmg85bHAR7iQKEA8"],
      ["Graphs", "1M7185sXmJr61okgwyO3nx7bR82nTBvHW"]
    ],
    9: [
      ["Powers & Roots", "1tflubYILk9MnqU2kvbCx7l61FCnZmCzM"],
      ["Quadratics", "1YRD6xZ8Ge4SJX6nY0T3YLoX26mcnuhfp"],
      ["Inequalities & Formulae", "1E1x4yOdiPXoWHv9CXLFUrwjJ3z5y9p_H"],
      ["Collecting & Analysing Data", "1ouXPkwre5NlPRZZfTb5zUm1MPZmo4a52"],
      ["Multiplicative Reasoning", "1U6k5eZEGdmGHAw1Ko1G0J9L5Cj1x8SCL"],
      ["Non-linear Graphs", "1HSw_YAfFfYl8Gb9rVxx2ceXH0HyDq7wy"],
      ["Accuracy & Measures", "1s02OPT7dx5lCO24oKw335bpYyvDsrviP"],
      ["Graphical Solutions", "1B1wIQEzfL0cz8AB9ZM3MkjyqDHGES6I1"],
      ["Trigonometry", "1VZLYIsY9rzqRpnZ02oTbds7D-1-QZ3hJ"],
      ["Proof", "1ubYgixXwYcLN3BS_2pYXoHJa67vlEEje"]
    ]
  };

  const state = { area: "textbooks", year: 7, worksheetYear: "y7", worksheetUnit: null, query: "", moreSection: "sparx", labsOpen: false, labsPrinted: false };
  let worksheets = [];
  let worksheetLoadState = "idle";
  let worksheetLoadPromise;
  let worksheetFailedFiles = 0;
  let stageFrame;
  let stageTimer;
  let revealTimer;

  function transitionPanel(render, reveal = true) {
    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const startHeight = stage.getBoundingClientRect().height;
    cancelAnimationFrame(stageFrame);
    clearTimeout(stageTimer);
    clearTimeout(revealTimer);
    stage.style.height = `${startHeight}px`;
    panel.classList.remove("is-switching");
    if (reveal && !reduceMotion) {
      void panel.offsetWidth;
      panel.classList.add("is-switching");
    }
    render();
    panel.querySelectorAll(".simple-result__number, .simple-paper-stack, .simple-info-icon").forEach((icon, index) => {
      icon.style.setProperty("--simple-icon-delay", `${Math.min(index, 10) * 30}ms`);
    });
    const minHeight = Number.parseFloat(getComputedStyle(stage).minHeight) || 0;
    const endHeight = Math.max(minHeight, panel.scrollHeight + 2);
    if (reduceMotion || Math.abs(endHeight - startHeight) < 2) {
      stage.style.height = "";
    } else {
      void stage.offsetHeight;
      stageFrame = requestAnimationFrame(() => { stage.style.height = `${endHeight}px`; });
      stageTimer = setTimeout(() => { stage.style.height = ""; }, 560);
    }
    if (reveal && !reduceMotion) revealTimer = setTimeout(() => { panel.classList.remove("is-switching"); }, 650);
  }

  const safeExternal = (value) => {
    try {
      const url = new URL(value);
      return url.protocol === "https:" ? url.href : null;
    } catch { return null; }
  };

  function resultLink(title, href, detail, badge) {
    const link = document.createElement("a");
    link.className = "simple-result";
    link.href = href;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    const number = document.createElement("span");
    number.className = "simple-result__number";
    number.textContent = badge;
    number.setAttribute("aria-hidden", "true");
    const copy = document.createElement("span");
    const heading = document.createElement("strong");
    heading.textContent = title;
    const sub = document.createElement("small");
    sub.textContent = detail;
    copy.append(heading, sub);
    link.append(number, copy);
    return link;
  }

  function updateButtons() {
    choices.forEach((button) => {
      const selected = button.dataset.simpleChoice === state.area;
      button.classList.toggle("is-selected", selected);
      button.setAttribute("aria-pressed", String(selected));
    });
  }

  function renderTextbooks() {
    panel.innerHTML = '<span class="simple-kicker">KS3 textbooks</span><h2>Pick your year. Open your chapter.</h2><p>Choose the unit you are working on in class. Your school Google account is needed for these files.</p><div class="simple-filter-row" role="group" aria-label="Textbook year"></div><div class="simple-result-grid" aria-label="Textbook chapters"></div><p class="simple-note">Each chapter opens in a new tab.</p>';
    const filters = panel.querySelector(".simple-filter-row");
    [7, 8, 9].forEach((year) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "simple-filter";
      button.textContent = `Year ${year}`;
      button.setAttribute("aria-pressed", String(state.year === year));
      button.addEventListener("click", () => { state.year = year; transitionPanel(renderTextbooks); });
      filters.append(button);
    });
    const grid = panel.querySelector(".simple-result-grid");
    grid.classList.add("simple-textbook-grid");
    grid.replaceChildren(...books[state.year].map(([title, id], index) => resultLink(title, `https://drive.google.com/file/d/${id}/view`, `Year ${state.year} · Unit ${index + 1}`, String(index + 1).padStart(2, "0"))));
  }

  function worksheetTitleParts(title) {
    const role = /(?:\s*\((?:questions?|worksheets?|answers?|solutions?)\)|\s*\|\s*(?:questions?|worksheets?|answers?|solutions?))\s*$/i;
    const answer = /(?:answers?|solutions?)\)?\s*$/i.test(title);
    return { base: title.replace(role, "").trim(), answer };
  }

  function worksheetTasks(items) {
    const tasks = [];
    items.forEach((item) => {
      const { base, answer } = worksheetTitleParts(item.title);
      const slot = answer ? "solution" : "question";
      let task = tasks.find((entry) => entry.base.toLowerCase() === base.toLowerCase() && !entry[slot]);
      if (!task) { task = { base }; tasks.push(task); }
      task[slot] = item;
    });
    return tasks;
  }

  function worksheetList() {
    const grid = panel.querySelector(".simple-result-grid");
    if (!grid) return;
    const query = state.query.trim().toLowerCase();
    const grouped = new Map();
    worksheets.forEach((item) => {
      if (state.worksheetYear !== "all" && item.year !== state.worksheetYear) return;
      const key = item.unitNumber
        ? `${item.year}:unit:${item.unitNumber}`
        : `${item.year}:assessment:${item.groupTitle.toLowerCase()}`;
      if (!grouped.has(key)) grouped.set(key, {
        title: item.groupTitle,
        year: item.year,
        unitNumber: item.unitNumber,
        items: []
      });
      grouped.get(key).items.push(item);
    });
    const matching = [...grouped.values()].map((group) => ({
      ...group,
      items: !query || `${group.title} year ${group.year.slice(1)} unit ${group.unitNumber || ""}`.toLowerCase().includes(query)
        ? group.items
        : group.items.filter((item, _index, all) => all.some((other) =>
          worksheetTitleParts(other.title).base.toLowerCase() === worksheetTitleParts(item.title).base.toLowerCase() &&
          `${other.title} ${other.description || ""}`.toLowerCase().includes(query)))
    })).filter((group) => group.items.length).sort((a, b) =>
      Number(a.year.slice(1)) - Number(b.year.slice(1)) ||
      (a.unitNumber ? 0 : 1) - (b.unitNumber ? 0 : 1) ||
      (a.unitNumber || 0) - (b.unitNumber || 0) ||
      a.title.localeCompare(b.title)
    );
    const year = Number(state.worksheetYear.slice(1));
    const assessmentGroups = matching.filter((group) => !group.unitNumber);
    const unitGroups = books[year].map(([title], index) => ({
      title, year: state.worksheetYear, unitNumber: index + 1,
      items: matching.find((group) => group.unitNumber === index + 1)?.items || []
    })).filter((group) => !query || `${group.title} unit ${group.unitNumber}`.toLowerCase().includes(query) || group.items.length);
    const selected = state.worksheetUnit === "assessment"
      ? { title: "Assessment revision", items: assessmentGroups.flatMap((group) => group.items), assessment: true }
      : unitGroups.find((group) => group.unitNumber === state.worksheetUnit);
    const searchInput = panel.querySelector(".simple-search");
    if (searchInput) searchInput.hidden = Boolean(selected);
    grid.classList.toggle("simple-worksheet-documents", Boolean(selected));
    if (selected) {
      const back = document.createElement("button");
      back.type = "button";
      back.className = "simple-worksheet-back";
      back.textContent = "All units";
      back.addEventListener("click", () => { state.worksheetUnit = null; transitionPanel(worksheetList); });
      const heading = document.createElement("div");
      heading.className = "simple-worksheet-heading";
      heading.innerHTML = `<span>${selected.assessment ? "ASSESSMENT REVISION" : `UNIT ${String(selected.unitNumber).padStart(2, "0")}`}</span><h3></h3><p></p>`;
      heading.querySelector("h3").textContent = selected.title;
      const tasks = worksheetTasks(selected.items);
      heading.querySelector("p").textContent = `${tasks.length} ${tasks.length === 1 ? "task" : "tasks"}`;
      const cards = tasks.map((task) => {
        const card = document.createElement("article");
        card.className = "simple-worksheet-task";
        const title = document.createElement("strong");
        title.textContent = task.base;
        card.append(title);
        if (task.question) {
          const link = document.createElement("a");
          link.href = task.question.url;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.textContent = task.solution ? "Open questions" : "Open document";
          card.append(link);
        }
        if (task.solution) {
          const link = document.createElement("a");
          link.href = task.solution.url;
          link.target = "_blank";
          link.rel = "noopener noreferrer";
          link.className = "simple-worksheet-task__solution";
          link.textContent = "Check solutions";
          card.append(link);
        }
        return card;
      });
      grid.replaceChildren(back, heading, ...cards);
      if (!cards.length) { const empty = document.createElement("p"); empty.textContent = "No worksheets for this unit yet."; grid.append(empty); }
    } else {
      const cards = unitGroups.map((group) => {
        const button = document.createElement("button");
        button.type = "button";
        button.className = "simple-worksheet-unit";
        button.innerHTML = `<span class="simple-worksheet-unit__number"></span><span class="simple-worksheet-unit__copy"><strong></strong><small></small></span><span class="simple-worksheet-unit__chevron" aria-hidden="true">›</span>`;
        button.querySelector(".simple-worksheet-unit__number").textContent = String(group.unitNumber).padStart(2, "0");
        button.querySelector("strong").textContent = group.title;
        const count = worksheetTasks(group.items).length;
        button.querySelector("small").textContent = count ? `${count} ${count === 1 ? "task" : "tasks"}` : "No worksheets yet";
        button.addEventListener("click", () => { state.worksheetUnit = group.unitNumber; state.query = ""; panel.querySelector(".simple-search").value = ""; transitionPanel(worksheetList); });
        return button;
      });
      if (assessmentGroups.length) {
        const assessment = document.createElement("button");
        assessment.type = "button";
        assessment.className = "simple-worksheet-unit simple-worksheet-unit--assessment";
        assessment.innerHTML = `<span class="simple-worksheet-unit__number" aria-hidden="true">✎</span><span class="simple-worksheet-unit__copy"><strong>Assessment revision</strong><small></small></span><span class="simple-worksheet-unit__chevron" aria-hidden="true">›</span>`;
        const count = worksheetTasks(assessmentGroups.flatMap((group) => group.items)).length;
        assessment.querySelector("small").textContent = `${count} ${count === 1 ? "task" : "tasks"}`;
        assessment.addEventListener("click", () => { state.worksheetUnit = "assessment"; state.query = ""; panel.querySelector(".simple-search").value = ""; transitionPanel(worksheetList); });
        cards.push(assessment);
      }
      grid.replaceChildren(...cards);
    }
    if (!selected && !grid.children.length) {
      const message = document.createElement("p");
      message.textContent = worksheetLoadState === "loading" || worksheetLoadState === "idle"
        ? "Loading unit worksheets…"
        : worksheets.length ? "No worksheets match this selection." : "Worksheets could not be loaded. Please try again later.";
      grid.append(message);
    }
    const notice = panel.querySelector(".simple-worksheet-notice");
    if (notice) {
      notice.hidden = worksheetFailedFiles === 0 || worksheetLoadState === "loading";
      notice.textContent = worksheetFailedFiles ? `${worksheetFailedFiles} resource ${worksheetFailedFiles === 1 ? "list" : "lists"} could not be loaded. Some worksheets may be missing.` : "";
    }
  }

  function renderWorksheets() {
    panel.innerHTML = '<span class="simple-kicker">Practice worksheets</span><h2>Find questions to try.</h2><p>Choose your year, then open a unit to find its worksheets.</p><div class="simple-filter-row" role="group" aria-label="Worksheet year"></div><input class="simple-search" type="search" placeholder="Search units or worksheets" aria-label="Search units or worksheets"><div class="simple-result-grid simple-worksheet-grid" aria-label="Available worksheets" style="margin-top:1rem"></div><p class="simple-worksheet-notice" hidden></p>';
    const filters = panel.querySelector(".simple-filter-row");
    [["y7", "Year 7"], ["y8", "Year 8"], ["y9", "Year 9"]].forEach(([value, label]) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "simple-filter";
      button.textContent = label;
      button.setAttribute("aria-pressed", String(state.worksheetYear === value));
      button.addEventListener("click", () => { state.worksheetYear = value; state.worksheetUnit = null; state.query = ""; transitionPanel(renderWorksheets); });
      filters.append(button);
    });
    const search = panel.querySelector(".simple-search");
    search.value = state.query;
    search.addEventListener("input", () => { state.query = search.value; transitionPanel(worksheetList, false); });
    worksheetList();
    loadWorksheets();
  }

  function loadWorksheets() {
    if (worksheetLoadPromise) return worksheetLoadPromise;
    worksheetLoadState = "loading";
    worksheetList();
    const unitFiles = Object.entries(books).flatMap(([year, units]) => units.map(([title], index) => ({
      year,
      number: index + 1,
      title,
      url: `assets/data/year${year}_unit${String(index + 1).padStart(2, "0")}.json`
    })));
    const files = [
      ...unitFiles,
      { url: "assets/data/ks3_eoy_resources.json", assessment: true }
    ];
    worksheetLoadPromise = Promise.all(files.map(async (file) => {
      try {
        const response = await fetch(file.url);
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.json();
        const items = Array.isArray(data.items) ? data.items : [];
        if (file.assessment) return items.filter((item) =>
          String(item.active ?? true).toLowerCase() !== "false" && /^y[789]$/.test(item.year) && item.type === "pdf" && item.title &&
          !/coming soon/i.test(item.title || "") && safeExternal(item.url)
        ).map((item) => {
          let groupTitle = (item.title || "").split("|")[0].trim();
          if (/^(?:non-calculator|calculator) mixed revision$/i.test(groupTitle)) groupTitle = "Mixed Revision";
          return { ...item, url: safeExternal(item.url), groupTitle };
        });
        return items.filter((item) =>
          String(item.active ?? true).toLowerCase() !== "false" &&
          (item.blockkey === "worksheets" || /\.pdf(?:$|[?#])/i.test(item.url || "")) &&
          item.title && safeExternal(item.url)
        ).map((item) => ({
          ...item,
          url: safeExternal(item.url),
          year: `y${file.year}`,
          unitNumber: file.number,
          groupTitle: file.title
        }));
      } catch {
        worksheetFailedFiles += 1;
        return [];
      }
    })).then((groups) => {
      worksheets = groups.flat();
      worksheetLoadState = "ready";
      if (state.area === "worksheets") transitionPanel(worksheetList);
    });
    return worksheetLoadPromise;
  }

  function renderAi() {
    panel.innerHTML = `<span class="simple-kicker">AI guidance</span><h2>Use AI to help you learn.</h2><p>Try a question yourself first. AI can give a hint or explain a method, but you should be able to show and explain each step.</p><div class="simple-info-grid"><article class="simple-info-card"><span class="simple-info-icon" aria-hidden="true">?</span><h3>Ask for a hint</h3><p>Request the first step or ask where your working went wrong before asking for a full solution.</p></article><article class="simple-info-card"><span class="simple-info-icon" aria-hidden="true">✓</span><h3>Check the maths</h3><p>AI can sound confident and still be wrong. Compare its answer with your notes or check it another way.</p></article><article class="simple-info-card"><span class="simple-info-icon" aria-hidden="true">!</span><h3>Keep details private</h3><p>Never share personal information or school logins. Ask your teacher before using AI for assessed work.</p></article></div><p class="simple-inline-note"><strong>Try asking:</strong> “Find the first mistake in my working and give me one hint. Do not give the final answer.”</p><section class="simple-approved" aria-labelledby="simple-approved-title"><h3 id="simple-approved-title">School-approved AI tools</h3><p>Use these responsibly, and ask your teacher before using AI for assessed work.</p><div class="simple-approved-grid"><a href="https://gemini.google.com" target="_blank" rel="noopener noreferrer"><span class="simple-info-icon" aria-hidden="true">G</span><span><strong>Google Gemini</strong><small>Explanations and practice</small></span><b aria-hidden="true">↗</b></a><a href="https://notebooklm.google.com" target="_blank" rel="noopener noreferrer"><span class="simple-info-icon" aria-hidden="true">N</span><span><strong>NotebookLM</strong><small>Study from your own materials</small></span><b aria-hidden="true">↗</b></a><a href="https://www.canva.com" target="_blank" rel="noopener noreferrer"><span class="simple-info-icon" aria-hidden="true">C</span><span><strong>Canva AI</strong><small>Revision posters and diagrams</small></span><b aria-hidden="true">↗</b></a></div></section>`;
    panel.querySelector('.simple-info-grid').insertAdjacentHTML('beforebegin', `<div class="simple-ai-banner"><span>THE IMPORTANT BIT</span><strong>AI should not replace you.</strong><p>Use it to practise, question and understand. The thinking still needs to be yours.</p></div>`);
    panel.insertAdjacentHTML('beforeend', `<section class="simple-ai-environment" aria-labelledby="simple-ai-environment-title"><span class="simple-ai-environment__kicker">Think before you prompt</span><h3 id="simple-ai-environment-title">AI has an environmental cost.</h3><p>Running AI uses electricity. Use it when it genuinely helps you understand something, not for every small task you could try yourself.</p><strong>Think first. Prompt with purpose.</strong></section>`);
  }

  function renderUkmt() {
    return `<div class="simple-ukmt"><div class="simple-ukmt-hero"><span class="simple-kicker">Problem solving at SJWMS</span><div class="simple-ukmt-partners"><span>SJWMS Maths</span><b aria-hidden="true">×</b><span>UKMT</span></div><h2>Think beyond the textbook.</h2><p>These challenges are about noticing patterns, testing ideas and finding a route through an unfamiliar problem. You are not expected to finish everything.</p></div><section class="simple-ukmt-section" aria-labelledby="simple-ukmt-why"><h3 id="simple-ukmt-why">The question looks unfamiliar. That is the point.</h3><div class="simple-ukmt-ideas"><article><span class="simple-info-icon" aria-hidden="true">?</span><strong>Notice</strong><p>Spot what matters and ignore the details that do not help.</p></article><article><span class="simple-info-icon" aria-hidden="true">↗</span><strong>Explore</strong><p>Draw, list, simplify or work backwards when your first idea stalls.</p></article><article><span class="simple-info-icon" aria-hidden="true">∴</span><strong>Reason</strong><p>Check that your answer fits the conditions and explain why.</p></article></div><p class="simple-ukmt-stat"><strong>700,000+</strong> young people take part in UKMT competitions each year.</p></section><section class="simple-ukmt-section" aria-labelledby="simple-ukmt-levels"><h3 id="simple-ukmt-levels">Find your challenge</h3><div class="simple-ukmt-levels"><a href="https://ukmt.org.uk/junior-challenges/junior-mathematical-challenge" target="_blank" rel="noopener noreferrer"><b>J</b><strong>Junior</strong><small>Year 8 and below · 25 questions · 60 minutes</small></a><a href="https://ukmt.org.uk/intermediate-challenges/intermediate-mathematical-challenge" target="_blank" rel="noopener noreferrer"><b>I</b><strong>Intermediate</strong><small>Year 11 and below · 25 questions · 60 minutes</small></a><a href="https://ukmt.org.uk/senior-challenges/senior-mathematical-challenge" target="_blank" rel="noopener noreferrer"><b>S</b><strong>Senior</strong><small>Year 13 and below · 90 minutes</small></a></div></section><section class="simple-ukmt-section simple-ukmt-section--dates" aria-labelledby="simple-ukmt-dates"><span class="simple-kicker">Confirmed dates · 2026–27</span><h3 id="simple-ukmt-dates">Dates to know</h3><p>School organises entries. Speak to your maths teacher if you would like to take part.</p><ol class="simple-ukmt-dates"><li><time datetime="2026-10-07"><strong>07</strong><small>OCT 2026</small></time><div><strong>Senior Mathematical Challenge</strong><small>Years 12 and 13</small></div></li><li><time datetime="2027-01-27"><strong>27</strong><small>JAN 2027</small></time><div><strong>Intermediate Mathematical Challenge</strong><small>Years 9, 10 and 11</small></div></li><li><time datetime="2027-05-05"><strong>05</strong><small>MAY 2027</small></time><div><strong>Junior Mathematical Challenge</strong><small>Years 7 and 8</small></div></li></ol><p class="simple-ukmt-followons">Follow-on rounds: Intermediate Kangaroos and Olympiads on 18 March 2027; Junior rounds on 15 June 2027.</p><a href="https://ukmt.org.uk/competition-calendar" target="_blank" rel="noopener noreferrer">View the full UKMT calendar ↗</a></section><section class="simple-ukmt-section" aria-labelledby="simple-ukmt-practice"><h3 id="simple-ukmt-practice">Get used to being stuck.</h3><p>Try a problem, pause, then compare another approach. One carefully understood problem is worth more than ten guesses.</p><div class="simple-ukmt-resources"><a href="https://ukmt.org.uk/competition-papers" target="_blank" rel="noopener noreferrer"><span class="simple-info-icon" aria-hidden="true">▤</span><span><strong>UKMT past papers</strong><small>Official papers and solutions</small></span><b aria-hidden="true">↗</b></a><a href="https://www.drfrost.org/" target="_blank" rel="noopener noreferrer"><span class="simple-info-icon" aria-hidden="true">√</span><span><strong>Dr Frost Maths</strong><small>Interactive UKMT practice</small></span><b aria-hidden="true">↗</b></a><a href="https://ukmt.org.uk/puzzles" target="_blank" rel="noopener noreferrer"><span class="simple-info-icon" aria-hidden="true">◇</span><span><strong>UKMT puzzles</strong><small>Short problem-solving challenges</small></span><b aria-hidden="true">↗</b></a></div></section></div>`;
  }

  function renderLabs() {
    if (state.labsOpen) {
      const games = [
        ["Indices Quickfire", "Number · Algebra", "games/year9_indices_quiz.html", "xⁿ"],
        ["IsoBuilder 3D", "Geometry", "games/Cube_Manipulation.html", "◇"],
        ["Bounds Builder", "Number", "games/bounds_quiz.html", "±"],
        ["Elimination Agent", "Algebra", "games/elimination_agent.html", "×"],
        ["Surd Conquest", "Number · Algebra", "games/learn_surds.html", "√"],
        ["Surd-O", "Number · Algebra", "games/surd-o.html", "√O"],
        ["Trig Commander", "Geometry", "games/trig_identify.html", "△"]
      ];
      return `<div class="simple-labs-store"><div class="simple-labs-store__head"><button type="button" class="simple-labs-back" data-labs-back>Back to entrance</button><span class="simple-labs-store__eyebrow">SJWMS Maths · Maths Labs</span><h2>Pick a lab.</h2><p>Explore a themed lesson or try a quick maths game.</p></div><div class="simple-labs-featured"><a class="simple-labs-feature simple-labs-feature--shakes" href="bishop_shakes.html"><span class="simple-labs-shakes-art" aria-hidden="true"><img src="bishop_shakes/shakes_hero.svg" alt=""></span><span class="simple-labs-feature__body"><small>Ratio and ingredients</small><strong>Bishop Shakes</strong><span>Mix a drink and put your maths to work.</span><b>Explore the lab</b></span></a><div class="simple-labs-feature simple-labs-feature--botanics is-locked" aria-label="Bishop Botanics is teacher-led and locked"><img src="assets/bishop-botanics/monstera.webp" alt="Monstera leaves" loading="lazy"><span class="simple-labs-feature__body"><small>Percentage change</small><strong>Bishop Botanics</strong><span>Shop plants, work out discounts and check the final price.</span><b>Ask your teacher</b></span></div><div class="simple-labs-feature simple-labs-feature--airways" aria-label="Bishop Airways is teacher-led and locked"><img src="assets/Airways-hero.jpg" alt="Aircraft" loading="lazy"><span class="simple-labs-feature__body"><small>Teacher-led · Locked</small><strong>Bishop Airways</strong><span>A flight-planning lab for a specific lesson.</span><b>Ask your teacher</b></span></div></div><div class="simple-labs-games"><h3>Pick up and play</h3><p>Short challenges to practise one skill at a time.</p><div class="simple-labs-game-grid">${games.map(([name, topic, href, symbol]) => `<a href="${href}" class="simple-labs-game"><span class="simple-labs-game__symbol" aria-hidden="true">${symbol}</span><small>${topic}</small><strong>${name}</strong><span>Play game</span></a>`).join("")}</div></div></div>`;
    }
    return `<div class="simple-labs-page simple-labs-printer-scene"><div class="simple-labs-printer-intro"><span class="simple-labs-kicker">A different kind of maths lesson</span><h2>Maths Labs</h2><p>Print your entry pass, then choose a themed lesson or a quick game.</p></div><div class="simple-labs-printer${state.labsPrinted ? " is-printed" : ""}" aria-label="Maths Labs entry-pass printer"><div class="simple-labs-printer__body"><div class="simple-labs-printer__brand"><span aria-hidden="true">✳</span> SJWMS MATHS <small>LABS ACCESS</small></div><div class="simple-labs-printer__screen"><strong>${state.labsPrinted ? "PASS READY" : "READY TO PRINT"}</strong><span>${state.labsPrinted ? "Collect your pass below" : "Your next maths challenge awaits"}</span></div><button type="button" class="simple-labs-print-button" data-labs-print>${state.labsPrinted ? "Print another pass" : "Print entry pass"}</button><div class="simple-labs-printer__slot" aria-hidden="true"></div></div><div class="simple-labs-receipt"><div class="simple-labs-receipt__paper"><span class="simple-labs-receipt__mark" aria-hidden="true">✳</span><small>SJWMS MATHS / ADMIT ONE</small><strong>MATHS LABS</strong><span class="simple-labs-receipt__rule"></span><span>THEMED LESSONS · GAMES · IDEAS</span><span class="simple-labs-receipt__code" aria-hidden="true">┃│┃┃││┃│┃┃│┃││┃</span><button type="button" data-labs-enter ${state.labsPrinted ? "" : "disabled"}>Open the store</button></div></div></div><p class="simple-labs-printer-note" aria-live="polite">${state.labsPrinted ? "Your pass is ready. Open the store below." : "Press print to reveal your pass."}</p></div>`;
  }

  function renderMore() {
    const feature = state.moreSection === "ukmt" || state.moreSection === "labs";
    const featureMarkup = feature
      ? (state.moreSection === "ukmt" ? renderUkmt() : renderLabs())
      : "";
    const intro = feature ? "" : '<span class="simple-kicker">More help</span><h2>What do you need?</h2><p>Choose a quick guide or open Farsight here without leaving the page.</p>';
    panel.innerHTML = `${intro}<div class="simple-more-tabs" role="group" aria-label="More topics"><button type="button" data-more-topic="sparx">SPARX</button><button type="button" data-more-topic="farsight">Farsight</button><button type="button" data-more-topic="privacy">Privacy</button><button type="button" data-more-topic="ukmt">UKMT</button><button type="button" data-more-topic="labs">Maths Labs</button></div><div class="simple-more-detail${feature ? " simple-more-detail--feature" : ""}">${featureMarkup}</div>`;
    const detail = panel.querySelector(".simple-more-detail");
    const topics = {
      sparx: `<div class="simple-detail-heading"><span class="simple-info-icon" aria-hidden="true">√</span><div><h3>SPARX homework</h3><p>Choose SJWMS and sign in with the details given by school.</p></div></div><ol class="simple-step-list"><li><strong>Write the bookwork code.</strong> Keep it with your answer in your orange book.</li><li><strong>Show your working.</strong> Write each step and the final answer clearly.</li><li><strong>Finish the full task.</strong> Homework is normally Wednesday to Wednesday, unless your teacher says otherwise.</li></ol><p class="simple-inline-note">Try the question yourself before using AI. A solver can make SPARX set work that is too hard for you.</p><a class="simple-action" href="https://selectschool.sparx-learning.com/" target="_blank" rel="noopener noreferrer">Open SPARX ↗</a>`,
      farsight: `<div class="simple-detail-heading"><span class="simple-info-icon" aria-hidden="true">ƒ</span><div><h3>Farsight</h3><p>Explore graphs, calculations and mathematical ideas in a workspace built by an SJWMS student.</p></div></div><iframe class="simple-farsight-frame" src="farsight.html" title="Farsight maths workspace" loading="lazy" allow="fullscreen" allowfullscreen></iframe><p class="simple-inline-note">Use Farsight's full-screen control if you need more room.</p>`,
      privacy: `<div class="simple-detail-heading"><span class="simple-info-icon" aria-hidden="true">i</span><div><h3>Privacy and access</h3><p>This website has no student accounts and does not store names, answers, scores or progress.</p></div></div><div class="simple-info-grid simple-info-grid--two"><article class="simple-info-card"><h4>School sign-in</h4><p>Textbooks and SPARX may ask you to sign in on their own websites. Never enter a password on an SJWMS Maths page.</p></article><article class="simple-info-card"><h4>External links</h4><p>Other websites have their own rules and privacy policies. Check the address before sharing anything.</p></article></div><p class="simple-inline-note">If a link looks wrong, tell your teacher or the site administrator through school.</p>`
    };
    if (!feature) detail.innerHTML = topics[state.moreSection];
    if (state.moreSection === "sparx") detail.querySelector(".simple-step-list").insertAdjacentHTML("beforebegin", `<div class="simple-sparx-banner"><strong>100%</strong><p>Completion needed to finish your SPARX homework.</p></div>`);
    panel.querySelectorAll("[data-more-topic]").forEach((button) => {
      button.setAttribute("aria-pressed", String(button.dataset.moreTopic === state.moreSection));
      button.addEventListener("click", () => {
        state.moreSection = button.dataset.moreTopic;
        transitionPanel(renderMore);
      });
    });
    panel.querySelector("[data-labs-print]")?.addEventListener("click", () => {
      state.labsPrinted = false;
      const printer = panel.querySelector(".simple-labs-printer");
      const printButton = panel.querySelector("[data-labs-print]");
      const passButton = panel.querySelector("[data-labs-enter]");
      printer.classList.remove("is-printed");
      printer.classList.add("is-printing");
      printButton.disabled = true;
      panel.querySelector(".simple-labs-printer-note").textContent = "Printing your entry pass…";
      window.setTimeout(() => {
        if (!printer.isConnected) return;
        state.labsPrinted = true;
        printer.classList.remove("is-printing");
        printer.classList.add("is-printed");
        printer.querySelector(".simple-labs-printer__screen strong").textContent = "PASS READY";
        printer.querySelector(".simple-labs-printer__screen span").textContent = "Collect your pass below";
        printButton.textContent = "Print another pass";
        printButton.disabled = false;
        passButton.disabled = false;
        panel.querySelector(".simple-labs-printer-note").textContent = "Your pass is ready. Open the store below.";
      }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 1450);
    });
    panel.querySelector("[data-labs-enter]")?.addEventListener("click", () => {
      state.labsOpen = true;
      transitionPanel(renderMore);
    });
    panel.querySelector("[data-labs-back]")?.addEventListener("click", () => {
      state.labsOpen = false;
      transitionPanel(renderMore);
    });
  }

  function select(area) {
    const requestedArea = area;
    if (area === "labs-store") {
      state.labsOpen = true;
      area = "labs";
    }
    if (["farsight", "ukmt", "labs", "sparx", "privacy"].includes(area)) {
      state.moreSection = area;
      area = "more";
    }
    if (!["textbooks", "worksheets", "ai", "more"].includes(area)) return;
    state.area = area;
    updateButtons();
    transitionPanel(({ textbooks: renderTextbooks, worksheets: renderWorksheets, ai: renderAi, more: renderMore })[area]);
    const nextHash = requestedArea === "labs-store" ? "labs-store" : area;
    if (window.location.hash !== `#${nextHash}`) history.replaceState(null, "", `#${nextHash}`);
  }

  choices.forEach((button) => button.addEventListener("click", () => select(button.dataset.simpleChoice)));
  window.addEventListener("hashchange", () => select(window.location.hash.slice(1)));
  select(window.location.hash.slice(1) || "textbooks");

}());
