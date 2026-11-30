const object = name => ({ type: "object", name });
const question = (text, yes, no) => ({ type: "question", text, yes, no });

function initialKnowledge() {
  const seating = question("На предмете могут одновременно сидеть несколько человек?",
    question("У предмета мягкая обивка?",
      object("Диван"), object("Скамья")),
    question("У предмета есть спинка?",
      question("У предмета есть подлокотники?",
        object("Кресло"), object("Стул")),
      question("Высота сиденья рассчитана на барную стойку?",
        object("Барный табурет"),
        question("У предмета мягкий корпус?",
          object("Пуф"), object("Табурет")))));

  const resting = question("Это стационарная кровать?",
    question("Кровать рассчитана на двух человек?",
      object("Двуспальная кровать"), object("Односпальная кровать")),
    question("Предмет можно сложить?",
      object("Раскладушка"), object("Кушетка")));

  const storage = question("Основное отделение закрывается дверцами?",
    question("Предмет предназначен для хранения одежды на вешалках?",
      object("Платяной шкаф"),
      question("Предмет предназначен для хранения посуды?",
        object("Буфет"), object("Шкаф для документов"))),
    question("Предмет состоит преимущественно из выдвижных ящиков?",
      question("Предмет обычно ставят рядом с кроватью?",
        object("Прикроватная тумбочка"), object("Комод")),
      question("Полки крепятся непосредственно к стене?",
        object("Настенная полка"),
        question("Предмет предназначен для хранения книг?",
          object("Книжный стеллаж"), object("Стеллаж для хранения")))));

  const tables = question("За этим предметом обычно обедают?",
    object("Обеденный стол"),
    question("Предмет обычно ставят перед диваном?",
      object("Журнальный столик"),
      question("У предмета есть встроенное зеркало?",
        object("Туалетный столик"),
        question("Предмет специально предназначен для компьютера?",
          object("Компьютерный стол"), object("Письменный стол")))));

  const other = question("Предмет предназначен для разделения помещения?",
    object("Ширма"),
    question("Предмет предназначен для установки телевизора?",
      object("Тумба под телевизор"), object("Подставка для цветов")));

  return question("Этот предмет предназначен прежде всего для сидения?",
    seating,
    question("На этом предмете обычно лежат?",
      resting,
      question("Предмет предназначен прежде всего для хранения вещей?",
        storage,
        question("Это разновидность стола?",
          tables, other))));
}

function listObjects(root, path = []) {
  if (root.type === "object") return [{ name: root.name, path }];
  return [
    ...listObjects(root.yes, [...path, { text: root.text, answer: true }]),
    ...listObjects(root.no, [...path, { text: root.text, answer: false }])
  ];
}

function countRules(root) {
  if (root.type === "object") return 0;
  return 1 + countRules(root.yes) + countRules(root.no);
}

function teach(root, oldObject, newName, newQuestion, answerForNew) {
  if (root.type === "object") {
    if (root.name !== oldObject) return root;
    const newObject = object(newName);
    return answerForNew
      ? question(newQuestion, newObject, root)
      : question(newQuestion, root, newObject);
  }
  return {
    ...root,
    yes: teach(root.yes, oldObject, newName, newQuestion, answerForNew),
    no: teach(root.no, oldObject, newName, newQuestion, answerForNew)
  };
}

function normalize(value) {
  return value.trim().toLocaleLowerCase("ru").replace(/ё/g, "е");
}

function validKnowledge(root) {
  const seen = new Set();
  let nodes = 0;
  function valid(node, depth) {
    if (!node || typeof node !== "object" || ++nodes > 4000 || depth > 100) return false;
    if (node.type === "object") {
      if (typeof node.name !== "string" || !node.name.trim() || node.name.length > 120) return false;
      const key = normalize(node.name);
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    }
    return node.type === "question" && typeof node.text === "string" &&
      !!node.text.trim() && node.text.length <= 300 &&
      valid(node.yes, depth + 1) && valid(node.no, depth + 1);
  }
  return valid(root, 0);
}

if (typeof module !== "undefined") module.exports = {
  initialKnowledge, listObjects, countRules, teach, normalize, validKnowledge
};
