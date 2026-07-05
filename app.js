const STORAGE_KEY = "cartoon-feedback-generator-v1";

const defaults = {
  activeTab: 0,
  editMode: false,
  headings: {
    opening: "Artwork Feedback:",
    comments: "To Improve / Good Points:",
    suggestion: "Teacher Suggestion:",
  },
  overall:
    "Good effort! The artwork has a clear idea and shows careful practice.",
  suggestion:
    "Next class, focus on making the drawing clearer, more expressive, and more complete.",
  suggestionTabTitle: "Teacher Suggestion",
  suggestionPresets: [
    "Next class, focus on cleaner line work and clearer shapes.",
    "Next class, focus on stronger expression and more confident body action.",
    "Next class, focus on adding more background details to support the story.",
    "Next class, focus on making the composition bigger and easier to see.",
    "Next class, focus on finishing the small details more carefully.",
    "Next class, keep developing the creative idea and make the story clearer.",
  ],
  tabs: [
    {
      title: "Line & Shapes",
      presets: [
        "Try to use cleaner and more confident lines.",
        "Make the main shapes clearer so the character is easier to read.",
        "Good effort on the line control. Keep this part neat and confident.",
        "Use bigger and simpler shapes before adding small details.",
        "Check the outline carefully so the drawing looks more finished.",
        "Try to avoid messy repeated lines and choose the best line.",
      ],
    },
    {
      title: "Composition & Size",
      presets: [
        "Make the character bigger so it fills the page better.",
        "Leave enough space around the character so the drawing does not feel squeezed.",
        "The main subject is clear. Keep the focus strong in the centre of the artwork.",
        "Try to balance the drawing better between the left and right side.",
        "Move the important parts higher or lower so the whole picture feels more planned.",
        "Make the important idea easier to notice at first glance.",
      ],
    },
    {
      title: "Overlapping & Depth",
      presets: [
        "Add more overlapping so the picture has better depth.",
        "Some parts look flat. Try placing objects in front and behind each other.",
        "Good use of layering. Keep showing which object is closer.",
        "Make the foreground, middle ground, and background easier to see.",
        "Avoid making objects look like they are floating without support.",
        "Use size differences to show which objects are nearer or farther away.",
      ],
    },
    {
      title: "Design & Detail",
      presets: [
        "Add more small details to make the character design more interesting.",
        "The idea is nice. Try to finish the details more carefully.",
        "Good design choice. This part makes the artwork more special.",
        "Make the costume, hair, or accessories clearer.",
        "Try to repeat some design patterns so the character feels more complete.",
        "Clean up the details so parents can understand the design easily.",
      ],
    },
    {
      title: "Creativity & Story",
      presets: [
        "The artwork has a nice creative idea. Keep developing this direction.",
        "Add more story details so we can understand what is happening.",
        "The character can show a stronger emotion to support the story.",
        "Try to make the action more exciting by changing the pose.",
        "Good imagination. Next, make the story message clearer.",
        "Add background clues so the scene feels more complete.",
      ],
    },
  ],
  comments: [],
  finalText: "",
};

let state = loadState();

const tabsEl = document.getElementById("tabs");
const viewModeEl = document.getElementById("viewMode");
const editModeEl = document.getElementById("editMode");
const commentsEl = document.getElementById("comments");
const editToggle = document.getElementById("editToggle");
const resetDefaults = document.getElementById("resetDefaults");
const copyButton = document.getElementById("copyButton");
const clearComments = document.getElementById("clearComments");
const refreshFinal = document.getElementById("refreshFinal");
const finalText = document.getElementById("finalText");
const overallInput = document.getElementById("overallInput");
const suggestionInput = document.getElementById("suggestionInput");
const openingHeading = document.getElementById("openingHeading");
const commentHeading = document.getElementById("commentHeading");
const suggestionHeading = document.getElementById("suggestionHeading");
const headingEditor = document.getElementById("headingEditor");
const toast = document.getElementById("toast");

function loadState() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (!stored) return structuredClone(defaults);
    const parsed = JSON.parse(stored);
    return {
      ...structuredClone(defaults),
      ...parsed,
      editMode: false,
      headings: { ...defaults.headings, ...(parsed.headings || {}) },
      suggestionTabTitle:
        parsed.suggestionTabTitle || defaults.suggestionTabTitle,
      suggestionPresets:
        parsed.suggestionPresets || structuredClone(defaults.suggestionPresets),
    };
  } catch {
    return structuredClone(defaults);
  }
}

function saveState() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

function render() {
  renderTabs();
  renderPresets();
  renderEditor();
  renderComments();
  syncFormFields();
  saveState();
}

function renderTabs() {
  tabsEl.innerHTML = "";
  getAllTabs().forEach((tab, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = `tab${index === state.activeTab ? " active" : ""}`;
    button.textContent = tab.title;
    button.setAttribute("role", "tab");
    button.setAttribute("aria-selected", String(index === state.activeTab));
    button.addEventListener("click", () => {
      state.activeTab = index;
      render();
    });
    tabsEl.append(button);
  });
}

function renderPresets() {
  viewModeEl.classList.toggle("hidden", state.editMode);
  editModeEl.classList.toggle("hidden", !state.editMode);
  editToggle.classList.toggle("active", state.editMode);
  editToggle.textContent = state.editMode ? "Done Editing" : "Edit Presets";
  headingEditor.classList.toggle("hidden", !state.editMode);

  const active = getActiveTab();
  viewModeEl.innerHTML = "";

  const grid = document.createElement("div");
  grid.className = "preset-grid";

  active.presets.forEach((preset, index) => {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "preset";
    button.innerHTML = `
      <span class="keycap">${index + 1}</span>
      <span class="preset-text">${escapeHtml(preset)}</span>
    `;
    button.addEventListener("click", () => usePreset(preset));
    grid.append(button);
  });

  const custom = document.createElement("button");
  custom.type = "button";
  custom.className = "preset";
  custom.innerHTML = `
    <span class="keycap">0</span>
    <span class="preset-text">${isSuggestionTab() ? "Custom suggestion" : "Custom comment"}</span>
  `;
  custom.addEventListener("click", addCustomPreset);
  grid.append(custom);

  viewModeEl.append(grid);
}

function renderEditor() {
  editModeEl.innerHTML = "";
  if (!state.editMode) return;

  const panel = document.createElement("div");
  panel.className = "editor-panel";

  const tabEditor = document.createElement("div");
  tabEditor.className = "tab-editor";
  getAllTabs().forEach((tab, index) => {
    const row = document.createElement("label");
    row.className = "editor-row";
    row.innerHTML = `<span>${index + 1}</span>`;
    const input = document.createElement("input");
    input.value = tab.title;
    input.addEventListener("input", () => {
      if (index === state.tabs.length) {
        state.suggestionTabTitle = input.value || defaults.suggestionTabTitle;
      } else {
        state.tabs[index].title = input.value || `Category ${index + 1}`;
      }
      renderTabs();
      saveState();
    });
    row.append(input);
    tabEditor.append(row);
  });

  const presetEditor = document.createElement("div");
  presetEditor.className = "preset-editor";
  getActivePresets().forEach((preset, index) => {
    const row = document.createElement("label");
    row.className = "editor-row";
    row.innerHTML = `<span>${index + 1}</span>`;
    const input = document.createElement("input");
    input.value = preset;
    input.addEventListener("input", () => {
      getActivePresets()[index] = input.value;
      saveState();
    });
    row.append(input);
    row.append(smallButton("Remove", "x", () => removeActivePreset(index)));
    presetEditor.append(row);
  });

  if (getActivePresets().length < 9) {
    const addButton = document.createElement("button");
    addButton.type = "button";
    addButton.className = "add-preset";
    addButton.textContent = isSuggestionTab()
      ? "Add suggestion preset"
      : "Add preset";
    addButton.addEventListener("click", addActivePreset);
    presetEditor.append(addButton);
  }

  panel.append(tabEditor, presetEditor);
  editModeEl.append(panel);
}

function renderComments() {
  commentsEl.innerHTML = "";

  if (state.comments.length === 0) {
    const empty = document.createElement("p");
    empty.className = "empty";
    empty.textContent = "No comments yet.";
    commentsEl.append(empty);
    return;
  }

  state.comments.forEach((comment, index) => {
    const item = document.createElement("article");
    item.className = "comment-item";

    const number = document.createElement("div");
    number.className = "comment-number";
    number.textContent = String(index + 1);

    const textarea = document.createElement("textarea");
    textarea.value = comment;
    textarea.addEventListener("input", () => {
      state.comments[index] = textarea.value;
      regenerateFinal();
      saveState();
    });

    const actions = document.createElement("div");
    actions.className = "comment-actions";
    actions.append(
      smallButton("Up", "↑", () => moveComment(index, -1)),
      smallButton("Down", "↓", () => moveComment(index, 1)),
      smallButton("Delete", "×", () => deleteComment(index))
    );

    item.append(number, textarea, actions);
    commentsEl.append(item);
  });
}

function syncFormFields() {
  overallInput.value = state.overall;
  suggestionInput.value = state.suggestion;
  openingHeading.value = state.headings.opening;
  commentHeading.value = state.headings.comments;
  suggestionHeading.value = state.headings.suggestion;
  finalText.value = state.finalText || buildFinalText();
}

function smallButton(label, text, handler) {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "small";
  button.title = label;
  button.textContent = text;
  button.addEventListener("click", handler);
  return button;
}

function getAllTabs() {
  return [
    ...state.tabs,
    { title: state.suggestionTabTitle, presets: state.suggestionPresets },
  ];
}

function isSuggestionTab() {
  return state.activeTab === state.tabs.length;
}

function getActiveTab() {
  return getAllTabs()[state.activeTab];
}

function getActivePresets() {
  return isSuggestionTab()
    ? state.suggestionPresets
    : state.tabs[state.activeTab].presets;
}

function usePreset(text) {
  if (isSuggestionTab()) {
    setSuggestion(text);
    return;
  }

  addComment(text);
}

function addComment(text) {
  if (!text.trim()) return;
  state.comments.push(text.trim());
  regenerateFinal();
  render();
}

function addCustomPreset() {
  const label = isSuggestionTab() ? "Custom suggestion" : "Custom comment";
  const text = window.prompt(label);
  if (!text || !text.trim()) return;
  usePreset(text.trim());
}

function addActivePreset() {
  const text = isSuggestionTab()
    ? "New teacher suggestion."
    : "New preset comment.";
  getActivePresets().push(text);
  render();
}

function removeActivePreset(index) {
  getActivePresets().splice(index, 1);
  render();
}

function setSuggestion(text) {
  state.suggestion = text;
  regenerateFinal();
  render();
}

function deleteComment(index) {
  state.comments.splice(index, 1);
  regenerateFinal();
  render();
}

function moveComment(index, direction) {
  const next = index + direction;
  if (next < 0 || next >= state.comments.length) return;
  const [comment] = state.comments.splice(index, 1);
  state.comments.splice(next, 0, comment);
  regenerateFinal();
  render();
}

function undoLastComment() {
  if (state.comments.length === 0) return;
  state.comments.pop();
  regenerateFinal();
  render();
}

function regenerateFinal() {
  state.finalText = buildFinalText();
}

function buildFinalText() {
  const lines = [
    state.headings.opening,
    state.overall,
    "",
    state.headings.comments,
  ];

  if (state.comments.length === 0) {
    lines.push("No comments added yet.");
  } else {
    state.comments.forEach((comment, index) => {
      lines.push(`${index + 1}. ${comment}`);
    });
  }

  lines.push("", state.headings.suggestion, state.suggestion);
  return lines.join("\n");
}

async function copyFinalText() {
  const text = finalText.value.trim();
  if (!text) return;

  try {
    await navigator.clipboard.writeText(text);
  } catch {
    finalText.focus();
    finalText.select();
    document.execCommand("copy");
  }

  showToast();
}

function showToast() {
  toast.classList.add("show");
  window.setTimeout(() => toast.classList.remove("show"), 1200);
}

function isTypingTarget(target) {
  const tag = target.tagName;
  return tag === "INPUT" || tag === "TEXTAREA" || target.isContentEditable;
}

function changeTab(direction) {
  const count = getAllTabs().length;
  state.activeTab = (state.activeTab + direction + count) % count;
  render();
}

function resetToDefaults() {
  const ok = window.confirm("Reset tabs, presets, and comments to defaults?");
  if (!ok) return;
  state = structuredClone(defaults);
  regenerateFinal();
  render();
}

function escapeHtml(value) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

editToggle.addEventListener("click", () => {
  state.editMode = !state.editMode;
  render();
});

resetDefaults.addEventListener("click", resetToDefaults);
copyButton.addEventListener("click", copyFinalText);
refreshFinal.addEventListener("click", () => {
  regenerateFinal();
  render();
});

clearComments.addEventListener("click", () => {
  state.comments = [];
  regenerateFinal();
  render();
});

overallInput.addEventListener("input", () => {
  state.overall = overallInput.value;
  regenerateFinal();
  render();
});

suggestionInput.addEventListener("input", () => {
  state.suggestion = suggestionInput.value;
  regenerateFinal();
  render();
});

openingHeading.addEventListener("input", () => {
  state.headings.opening = openingHeading.value || defaults.headings.opening;
  regenerateFinal();
  render();
});

commentHeading.addEventListener("input", () => {
  state.headings.comments = commentHeading.value || defaults.headings.comments;
  regenerateFinal();
  render();
});

suggestionHeading.addEventListener("input", () => {
  state.headings.suggestion =
    suggestionHeading.value || defaults.headings.suggestion;
  regenerateFinal();
  render();
});

finalText.addEventListener("input", () => {
  state.finalText = finalText.value;
  saveState();
});

window.addEventListener("keydown", (event) => {
  if (event.ctrlKey && event.key === "Enter") {
    event.preventDefault();
    copyFinalText();
    return;
  }

  if (event.ctrlKey && event.key.toLowerCase() === "z" && !isTypingTarget(event.target)) {
    event.preventDefault();
    undoLastComment();
    return;
  }

  if (isTypingTarget(event.target) || event.altKey || event.metaKey || event.ctrlKey) {
    return;
  }

  if (event.key === "Tab") {
    event.preventDefault();
    changeTab(event.shiftKey ? -1 : 1);
    return;
  }

  if (/^[1-9]$/.test(event.key)) {
    const index = Number(event.key) - 1;
    const preset = getActivePresets()[index];
    if (preset) {
      event.preventDefault();
      usePreset(preset);
    }
    return;
  }

  if (event.key === "0") {
    event.preventDefault();
    addCustomPreset();
  }
});

if (!state.finalText) regenerateFinal();
render();

if ("serviceWorker" in navigator && window.location.protocol !== "file:") {
  navigator.serviceWorker.register("./sw.js");
}
