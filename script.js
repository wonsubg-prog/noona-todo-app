(function () {
  "use strict";

  var STORAGE_KEY = "calendar-todos";
  var MONTH_NAMES = [
    "JANUARY", "FEBRUARY", "MARCH", "APRIL", "MAY", "JUNE",
    "JULY", "AUGUST", "SEPTEMBER", "OCTOBER", "NOVEMBER", "DECEMBER"
  ];

  var grid = document.getElementById("calendarGrid");
  var monthLabel = document.getElementById("monthLabel");
  var prevBtn = document.getElementById("prevBtn");
  var nextBtn = document.getElementById("nextBtn");

  var panelDate = document.getElementById("panelDate");
  var panelCount = document.getElementById("panelCount");
  var form = document.getElementById("todoForm");
  var input = document.getElementById("todoInput");
  var list = document.getElementById("todoList");
  var emptyMsg = document.getElementById("emptyMsg");

  var today = new Date();
  var viewYear = today.getFullYear();
  var viewMonth = today.getMonth();
  var selectedKey = dateKey(today);

  // ---------- Storage ----------
  function loadData() {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || {};
    } catch (e) {
      return {};
    }
  }

  function saveData(data) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  }

  var store = loadData();

  function getTodos(key) {
    return store[key] || [];
  }

  function setTodos(key, todos) {
    if (todos.length) {
      store[key] = todos;
    } else {
      delete store[key];
    }
    saveData(store);
  }

  // ---------- Helpers ----------
  function pad(n) {
    return n < 10 ? "0" + n : "" + n;
  }

  function dateKey(d) {
    return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate());
  }

  function keyParts(key) {
    var p = key.split("-");
    return { y: +p[0], m: +p[1], d: +p[2] };
  }

  function isSameYMD(key, y, m, d) {
    return key === y + "-" + pad(m + 1) + "-" + pad(d);
  }

  // ---------- Calendar ----------
  function renderCalendar() {
    grid.innerHTML = "";
    monthLabel.textContent = MONTH_NAMES[viewMonth] + " " + viewYear;

    var firstDay = new Date(viewYear, viewMonth, 1).getDay();
    var daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();

    for (var b = 0; b < firstDay; b++) {
      var blank = document.createElement("div");
      blank.className = "cell cell--empty";
      grid.appendChild(blank);
    }

    for (var day = 1; day <= daysInMonth; day++) {
      var key = viewYear + "-" + pad(viewMonth + 1) + "-" + pad(day);
      var cell = document.createElement("div");
      cell.className = "cell";
      cell.dataset.key = key;
      cell.textContent = day;

      if (isSameYMD(key, today.getFullYear(), today.getMonth(), today.getDate())) {
        cell.classList.add("cell--today");
      }
      if (key === selectedKey) {
        cell.classList.add("cell--selected");
      }

      var todos = getTodos(key);
      if (todos.length) {
        var dots = document.createElement("div");
        dots.className = "cell__dots";
        var hasUrgent = false;
        var hasNormal = false;
        for (var i = 0; i < todos.length; i++) {
          if (todos[i].priority === "urgent") hasUrgent = true;
          else hasNormal = true;
        }
        if (hasNormal) dots.appendChild(makeDot(false));
        if (hasUrgent) dots.appendChild(makeDot(true));
        cell.appendChild(dots);
      }

      grid.appendChild(cell);
    }
  }

  function makeDot(urgent) {
    var dot = document.createElement("span");
    dot.className = "dot" + (urgent ? " dot--urgent" : "");
    return dot;
  }

  grid.addEventListener("click", function (e) {
    var cell = e.target.closest(".cell");
    if (!cell || cell.classList.contains("cell--empty")) return;
    selectedKey = cell.dataset.key;
    renderCalendar();
    renderPanel();
  });

  prevBtn.addEventListener("click", function () {
    viewMonth--;
    if (viewMonth < 0) {
      viewMonth = 11;
      viewYear--;
    }
    renderCalendar();
  });

  nextBtn.addEventListener("click", function () {
    viewMonth++;
    if (viewMonth > 11) {
      viewMonth = 0;
      viewYear++;
    }
    renderCalendar();
  });

  // ---------- Panel / Todos ----------
  function renderPanel() {
    if (!selectedKey) {
      panelDate.textContent = "날짜를 선택하세요";
      panelCount.textContent = "";
      list.innerHTML = "";
      emptyMsg.classList.remove("empty--hidden");
      return;
    }

    var p = keyParts(selectedKey);
    panelDate.textContent = p.y + "년 " + p.m + "월 " + p.d + "일";

    var todos = getTodos(selectedKey);
    var doneCount = todos.filter(function (t) { return t.done; }).length;
    panelCount.textContent = todos.length
      ? doneCount + " / " + todos.length + " 완료"
      : "";

    list.innerHTML = "";
    if (!todos.length) {
      emptyMsg.classList.remove("empty--hidden");
      return;
    }
    emptyMsg.classList.add("empty--hidden");

    todos.forEach(function (todo) {
      list.appendChild(buildItem(todo));
    });
  }

  function buildItem(todo) {
    var li = document.createElement("li");
    li.className = "todo-item" + (todo.done ? " done" : "") +
      (todo.priority === "urgent" ? " todo-item--urgent" : "");

    var check = document.createElement("input");
    check.type = "checkbox";
    check.className = "check";
    check.checked = todo.done;
    check.addEventListener("change", function () {
      toggleTodo(todo.id);
    });

    var title = document.createElement("span");
    title.className = "todo-item__title";
    title.textContent = todo.title;

    li.appendChild(check);
    li.appendChild(title);

    if (todo.priority === "urgent") {
      var tag = document.createElement("span");
      tag.className = "todo-item__tag";
      tag.textContent = "URGENT";
      li.appendChild(tag);
    }

    var del = document.createElement("button");
    del.className = "del-btn";
    del.type = "button";
    del.setAttribute("aria-label", "삭제");
    del.textContent = "\u00D7";
    del.addEventListener("click", function () {
      removeTodo(todo.id);
    });
    li.appendChild(del);

    return li;
  }

  function addTodo(title, priority) {
    var todos = getTodos(selectedKey).slice();
    todos.push({
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      title: title,
      priority: priority,
      done: false
    });
    // 긴급 항목을 위로 정렬
    todos.sort(function (a, b) {
      if (a.priority === b.priority) return 0;
      return a.priority === "urgent" ? -1 : 1;
    });
    setTodos(selectedKey, todos);
    renderPanel();
    renderCalendar();
  }

  function toggleTodo(id) {
    var todos = getTodos(selectedKey).map(function (t) {
      if (t.id === id) t.done = !t.done;
      return t;
    });
    setTodos(selectedKey, todos);
    renderPanel();
    renderCalendar();
  }

  function removeTodo(id) {
    var todos = getTodos(selectedKey).filter(function (t) {
      return t.id !== id;
    });
    setTodos(selectedKey, todos);
    renderPanel();
    renderCalendar();
  }

  form.addEventListener("submit", function (e) {
    e.preventDefault();
    var title = input.value.trim();
    if (!title || !selectedKey) return;
    var priority = form.querySelector('input[name="priority"]:checked').value;
    addTodo(title, priority);
    input.value = "";
    input.focus();
  });

  // ---------- Init ----------
  renderCalendar();
  renderPanel();
})();
