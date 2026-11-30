"use strict";

const $ = id => document.getElementById(id);
const storageKey = "furniture-expert-system-v2";
let root = initialKnowledge();
let node = root;
let trace = [];
let checking = false;

try {
  const saved = localStorage.getItem(storageKey);
  if (saved) {
    const parsed = JSON.parse(saved);
    if (validKnowledge(parsed)) root = parsed;
  }
} catch (error) {}

function element(tag, text, className) {
  const el = document.createElement(tag);
  if (text) el.textContent = text;
  if (className) el.className = className;
  return el;
}

function addButton(parent, text, action) {
  const btn = element("button", text);
  btn.type = "button";
  btn.addEventListener("click", action);
  parent.append(btn);
}

function startGame(isCheck) {
  checking = isCheck;
  node = root;
  trace = [];
  $("game-view").hidden = false;
  $("knowledge-view").hidden = true;
  $("game-title").textContent = checking
    ? "Проверка: загадайте известный предмет мебели"
    : "Загадайте предмет мебели";
  $("explanation").hidden = true;
  renderQuestion();
}

function answer(value) {
  trace.push({ text: node.text, answer: value });
  node = value ? node.yes : node.no;
  renderQuestion();
}

function renderQuestion() {
  const main = $("game-main");
  const actions = $("game-actions");
  main.replaceChildren();
  actions.replaceChildren();
  $("why-button").hidden = true;
  $("explanation").hidden = true;

  if (node.type === "question") {
    main.append(element("p", node.text, "prompt"));
    addButton(actions, "Да", () => answer(true));
    addButton(actions, "Нет", () => answer(false));
  } else {
    main.append(element("p", "Это " + node.name.toLocaleLowerCase("ru") + "?", "prompt"));
    $("why-button").hidden = false;
    addButton(actions, "Да", () => finish(checking ? "Проверка пройдена." : "Угадал!"));
    addButton(actions, "Нет", () => {
      if (checking) finish("Проверка не пройдена.");
      else teachGame();
    });
  }
}

function finish(message) {
  $("game-main").replaceChildren(element("p", message, "prompt"));
  $("game-actions").replaceChildren();
  addButton($("game-actions"), "Начать заново", () => startGame(checking));
  $("why-button").hidden = false;
}

function teachGame() {
  const main = $("game-main");
  const oldName = node.name;
  $("game-actions").replaceChildren();
  $("why-button").hidden = true;
  $("explanation").hidden = true;
  main.replaceChildren(element("h3", "Не угадал. Режим обучения."));
  main.append(element("p", "Введите предмет и вопрос, который отличает его от предмета «" + oldName + "»."));
  const form = element("form");
  form.innerHTML = '<div class="field"><label for="new-name">Название предмета:</label><input id="new-name" type="text" required maxlength="120"></div>' +
    '<div class="field"><label for="new-question">Отличительный вопрос с ответом Да/Нет:</label><input id="new-question" type="text" required maxlength="299"></div>' +
    '<p>Правильный ответ для нового предмета:</p><label><input type="radio" name="new-answer" value="yes" checked> Да</label> ' +
    '<label><input type="radio" name="new-answer" value="no"> Нет</label>' +
    '<p id="learn-error" class="error"></p><button type="submit">Сохранить</button>';
  main.append(form);

  form.addEventListener("submit", event => {
    event.preventDefault();
    const name = $("new-name").value.trim();
    let text = $("new-question").value.trim();
    if (!name || !text) {
      $("learn-error").textContent = "Заполните все поля.";
      return;
    }
    if (listObjects(root).some(item => normalize(item.name) === normalize(name))) {
      $("learn-error").textContent = "Такой предмет уже есть в базе знаний.";
      return;
    }
    if (!text.endsWith("?")) text += "?";
    const newAnswer = form.querySelector("input[name=new-answer]:checked").value === "yes";
    const updated = teach(root, oldName, name, text, newAnswer);
    if (!validKnowledge(updated)) {
      $("learn-error").textContent = "Не удалось добавить новый объект.";
      return;
    }
    root = updated;
    node = object(name);
    trace.push({ text, answer: newAnswer });
    try {
      localStorage.setItem(storageKey, JSON.stringify(root));
      finish("Новый предмет добавлен. База знаний сохранена.");
    } catch (error) {
      finish("Предмет добавлен, но браузер не разрешил сохранить базу.");
    }
  });
}

function makeTrace(rules) {
  const list = element("ol");
  for (const rule of rules) {
    list.append(element("li", rule.text + " — " + (rule.answer ? "Да" : "Нет")));
  }
  return list;
}

$("why-button").addEventListener("click", () => {
  const area = $("explanation");
  area.replaceChildren(makeTrace(trace), element("p", "Вывод системы: " + node.name + "."));
  area.hidden = !area.hidden;
});

function treeText(current, prefix = "") {
  if (current.type === "object") return current.name + "\n";
  return current.text + "\n" +
    prefix + "├─ Да: " + treeText(current.yes, prefix + "│  ") +
    prefix + "└─ Нет: " + treeText(current.no, prefix + "   ");
}

function showKnowledge() {
  $("game-view").hidden = true;
  $("knowledge-view").hidden = false;
  $("counts").textContent = "Предметов: " + listObjects(root).length + ". Правил: " + countRules(root) + ".";
  $("tree").replaceChildren(element("pre", treeText(root)));
  $("search").value = "";
  $("search-result").replaceChildren();
}

function findObject() {
  const name = normalize($("search").value);
  const area = $("search-result");
  area.replaceChildren();
  if (!name) {
    area.append(element("p", "Введите название предмета."));
    return;
  }
  const item = listObjects(root).find(item => normalize(item.name) === name);
  if (item) {
    area.append(element("p", "Предмет есть в базе: " + item.name + "."), makeTrace(item.path));
  } else {
    area.append(element("p", "Предмет отсутствует в базе знаний."));
  }
}

$("game-button").addEventListener("click", () => startGame(false));
$("check-button").addEventListener("click", () => startGame(true));
$("knowledge-button").addEventListener("click", showKnowledge);
$("find-button").addEventListener("click", findObject);
startGame(false);
