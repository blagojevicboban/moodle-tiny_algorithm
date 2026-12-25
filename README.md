# Tiny Algorithm - Flowchart Editor for Moodle

**Website:** [Algorithm on CodeLab Edu](https://codelabedu.com/flowchart-algorithm-moodle) · [playground](https://codelabedu.com/play-algorithm) · [free question packs](https://codelabedu.com/packs)

[![Moodle Plugin CI](https://github.com/blagojevicboban/moodle-tiny_algorithm/actions/workflows/ci.yml/badge.svg)](https://github.com/blagojevicboban/moodle-tiny_algorithm/actions/workflows/ci.yml)
[![Moodle](https://img.shields.io/badge/Moodle-4.5%20to%205.3-orange.svg)](https://moodle.org)
[![PHP](https://img.shields.io/badge/PHP-8.2%2B-purple.svg)](https://php.net)
[![License](https://img.shields.io/badge/License-GPL%20v3-blue.svg)](LICENSE)

**Tiny Algorithm** is a TinyMCE plugin for Moodle that lets teachers and students draw algorithms as
[Flowgorithm](https://www.flowgorithm.org/)-style flowcharts directly in the text editor, run them step by step, import and
export Flowgorithm `.fprg` files and generate pseudo-code and **Python**, **C**, **C++**, **Java**, **C#**, **JavaScript**, **TypeScript**, **PHP**, **Pascal**, **Visual Basic .NET**, **Go**, **Rust** or **Kotlin** code -
without leaving the editor.

> Status: **stable** (2.37). Inspired by Flowgorithm, not affiliated with it.
>
> 🌐 **Live demo:** [demo.codelabedu.com](https://demo.codelabedu.com) (log in as a guest, or use `teacher` / `student` with password `Demo-2026`; reset every night)
>
> **Video:** [Algorithm for Moodle walkthrough](https://youtu.be/RA2PL18nB7o) (executable flowcharts, 14 code languages, animated arrays, call tree and auto-grading)

![Algorithm for Moodle interactive demo](docs/screenshots/hero.gif)

## ✨ Features

| Feature | Description |
|---------|-------------|
| 🧱 **Visual Editor** | Declare, Assign, Input, Output, If, For, While, Do…While, Break, Continue, Call, Return, Comment; several functions, undo / redo (also right after Delete); renaming a function also renames its calls |
| 🔀 **Break, Continue, early Return** | A dashed line shows where the jump goes (out of the loop, back to its condition, to End); blocks after a jump are faded and the run warns about them and about functions that may end without Return |
| 💬 **Comments on Blocks** | Any block may have a comment: a bubble on the block shows it as a tooltip (hover, keyboard focus or a tap), and it is a comment above the block's code |
| ✋ **Drag, Copy and Paste** | Drag a block onto a **+** sign with the mouse or a finger; **Ctrl + C / X / V / D** copy, cut, paste and duplicate blocks, also between diagrams; a right click (or Shift + F10) on a block opens a menu with Copy, Cut, Duplicate, Paste, Delete and **Move to… / Copy to…**, which lets you click the **+** sign where the block should go; the dialog asks before closing with changes that are not inserted |
| 🗂️ **Records** | Record types such as Student with the fields name: String and avg: Real (File, Records…); `s.name`, arrays of records `a[i].avg`, a record written as Student(name = Ana, avg = 4.5); records are copied on assignment and as arguments; generated in all thirteen languages (dataclass, struct, class, record, data class) and read from Python dataclasses |
| 🔢 **Arrays and Matrices** | A Declare block with one size is an array `a[i]`, with two sizes a matrix `m[i, j]` (or `m[i][j]`); the variable watch shows a matrix as a table; functions take arrays (`a: Integer[]`) and matrices (`m: Integer[,]`) as parameters, passed by reference |
| ▶️ **Interpreter** | Run / Step / Stop with a speed slider, the running block and the branch each condition takes (T or F) are highlighted, console with input prompts; a value that does not fit the type is asked again |
| 📊 **Arrays panel** | While the algorithm runs or steps, its arrays are drawn as **bars** (numbers) or boxes, a matrix as a grid; the elements a block **read** are amber and those it **wrote** green, and index variables point at their element (↑i ↑j). Templates **Bubble Sort**, **Selection Sort** and **Binary Search** show it at work |
| 💡 **AI Hints (optional)** | Off by default. With an AI provider of the site, an error gets **Explain with AI** and a failed test **Hint from AI**; the AI gets the algorithm as pseudo-code and the error or the test and is told never to give the solution; a limit per user and hour; in quizzes only questions with the option AI hints |
| 🌳 **Call tree** | While the algorithm runs or steps, every call of a function is drawn under the call that made it: the running call blue, a finished call with the value it returned, calls made again with the same arguments amber (Fibonacci shows its repeated work); clicking any call inspects its local variables and call stack; templates **Factorial**, **Fibonacci** and **Towers of Hanoi** |
| 📈 **Complexity** | **Complexity…** runs the algorithm for n = 10 … 500, counts its steps, draws them beside the curves n, n log n and n² and names the growth (O(n²)); a template such as Selection Sort can be measured beside it |
| 🐍 **Code to diagram** | **Code to diagram…** turns pasted Python (def, input, print, if / elif / else, while, for … in range, lists, matrices, f-strings) into a flowchart with its Declare blocks; lines with no block become comments and are listed |
| 👩‍🏫 **Class work** | With filter_algorithm 2.15 the teacher opens **Class work** in an exercise: the copies the students are changing, as small diagrams with their test results, refreshed every 10 s; one click shows a copy large on the projector, names can be hidden. With qtype_algorithm 2.23 the same view shows the answers to a quiz question, with their grades, and (2.25) an Analysis tab: tests passed, wrong outputs, errors, grades and the solution shaded where the wrong answers lack blocks |
| 🔒 **Strict initialization** | Optional (per algorithm, site default): reading a variable, element or field before it has a value stops the run, as in C, C++ and Java; a warning before the run names such variables, and the generated C, C++, Java and C# code declares variables without a start value |
| 📐 **Ranges and swaps** | A comment `@range low high` on a block marks the part of an array between two index variables with a bracket (binary search, two pointers); a swap of two elements is animated while stepping or running slowly |
| 🔊 **Sound cues** | Optional short tones for a step, an error and the end of a run (Sound button, off by default) |
| 📊 **Array counters** | The Arrays panel counts comparisons, swaps, element reads and writes; arrays of records are tables, matrices heat maps; templates for Bubble, Selection, Insertion, Quick, Merge and Counting Sort |
| ♿ **Accessibility** | Keyboard editing, an Outline tree for screen readers (Alt + O), announced steps, errors and output, focus kept in dialogs, Windows high contrast, reduced motion; axe finds no violations |
| 🐞 **Debugging** | **Step back** (◀ Back, F8) and a **timeline** slider take the run back to any earlier step (the same random numbers and input values); **Breakpoints** (F9, the block menu, Alt + click in pages), Run becomes **Continue** while paused, a status (paused · step 12), the **call stack** above the variables, an error marks its block and code lines red with **Show the block** |
| 📋 **Trace Table** | One row per step: the block, the branch taken, the input, the values after the step (changes marked) and the output; Copy, Download CSV, a row selects its block |
| 🛡️ **Safe Execution** | Infinite-loop guard, at most 200 nested calls and 100000 characters of output, arrays and matrices up to 100000 elements, typed input (3.7 is not an Integer), and clear errors in the user's language |
| ⌨️ **Keyboard** | Arrow keys move between the blocks and the **+** signs, **Enter** or **Space** edits a block or opens the block menu, **Delete** removes, **Escape** cancels, **F5** runs, **F10** steps, **F8** steps back, **?** lists all shortcuts; Enter in a field never submits the form around the editor; a screen reader hears every step |
| 🔍 **Variable Watch** | Current value of every variable while stepping, changed values highlighted, long arrays shortened |
| 🔎 **Zoom** | **−**, **+**, **100%**, **Fit** buttons in the corner of the diagram or **Ctrl + mouse wheel**; the file actions are in the **File** menu |
| 📂 **Flowgorithm Files** | Import and export real `.fprg` files, also the return variable of a function and the functions Flowgorithm names differently (ToInteger, Sgn, Size, Arcsin, Arccos, Arctan, Log10, ToFixed, Pi); what Flowgorithm cannot hold is reported |
| 💻 **Code Generation** | The teacher chooses the language readers see first; pseudo-code in the user's language and Python, C, C++, Java, C#, JavaScript, TypeScript, PHP, Pascal, Visual Basic .NET, Go, Rust and Kotlin; names that are words of the language get "_"; during Run and Step the lines of the current block are highlighted, and a click on a line selects its block in the diagram; the tests compile and run the generated programs in every language and compare them with the interpreter |
| ➡️ **Arrows** | Every connection that enters a block, goes back to a loop condition or joins another line ends in an arrow |
| 🖼️ **Editable Images** | The diagram is a normal SVG image that stores its model - double-click it to edit again; **Save as SVG** or **Save as PNG** downloads it for handouts and slides |
| 💬 **Forums and Assignments** | Where Moodle cleans the HTML (forum posts, assignment text, glossary…) the diagram is saved as an image file of the text, so it stays visible, editable and interactive |
| ✍️ **Students Edit and Test** | Let students change their own copy of a diagram in any content, run the teacher's tests and see the differences (with `filter_algorithm`) |
| 🧪 **Tests from the Solution** | The teacher enters only the inputs; the expected outputs are computed from the teacher's solution. A test can also call one function with arguments and check the value it returns |
| 🧩 **Starting Template** | Students can start from an empty or partial template instead of the solution; the solution can be shown on request |
| ⚙️ **Per-diagram Options** | *Interactive*, *Show generated code*, *Show variable watch* (turn code off in quiz questions) |
| 🌐 **Languages** | English, Serbian Latin and Serbian Cyrillic, German, French, Spanish, Italian, Portuguese, Polish, Croatian, Bosnian, Slovenian, Macedonian, Slovak and Czech |
| 🔒 **Privacy** | GDPR compliant (Privacy API, no personal data on the server; display settings and students' edited copies stay in the browser) |

## 🖼️ Screenshots

| | |
|---|---|
| **Editor (Step: current block, branch taken, variables)** | **Reader view (Step, with the line of the code marked)** |
| ![Editor](docs/screenshots/editor.png) | ![Reader view](docs/screenshots/reader-view.png) |
| **Quiz: analyse an algorithm** | **Quiz: draw an algorithm** |
| ![Quiz analyse](docs/screenshots/quiz-analyse.png) | ![Quiz draw](docs/screenshots/quiz-draw.png) |
| **A matrix as a function parameter (watch and Pascal code)** | |
| ![Matrix](docs/screenshots/matrix.png) | ![Arrays panel](docs/screenshots/arrays.png) |
| ![Step back and timeline](docs/screenshots/step-back.png) | ![Complexity](docs/screenshots/complexity.png) |
| ![Code to diagram](docs/screenshots/code-to-diagram.png) | ![Class work](docs/screenshots/class-work.png) |

## 📋 Requirements

- **Moodle**: 4.5 LTS or newer (4.5, 5.0, 5.1, 5.2 and 5.3 tested)
- **PHP**: 8.2+
- **Editor**: TinyMCE (the default editor)
- **Database**: MySQL, MariaDB or PostgreSQL (the plugin has no tables)

## 🔌 Related Plugins

| Plugin | Purpose |
|--------|---------|
| [filter_algorithm](https://github.com/blagojevicboban/moodle-filter_algorithm) | Gives readers **Run / Step / Reset** on diagrams marked *Interactive* |
| [qtype_algorithm](https://github.com/blagojevicboban/moodle-qtype_algorithm) | Quiz question type where the student draws the algorithm |

Both depend on this plugin, so install it first.

## 🚀 Installation

### Via Git
```bash
cd /path/to/moodle/public/lib/editor/tiny/plugins     # Moodle 5.1+; use lib/editor/tiny/plugins before 5.1
git clone https://github.com/blagojevicboban/moodle-tiny_algorithm.git algorithm
php admin/cli/upgrade.php
```

### Via Download
1. Download the [latest release](https://github.com/blagojevicboban/moodle-tiny_algorithm/releases)
2. Extract to `lib/editor/tiny/plugins/algorithm` (`public/lib/...` in Moodle 5.1+)
3. Visit Site Administration → Notifications

The **Algorithm** button appears in the *advanced* toolbar group and under **Insert → Algorithm…**. To move it, edit the toolbar
under Site administration → Plugins → Text editors → TinyMCE editor → General settings. The compiled AMD modules are included
in `amd/build`.

## 📖 Usage

### For Teachers and Students

1.  **Open the editor**: In any TinyMCE field (Page, course summary, forum post…) click **Algorithm** (or **Insert → Algorithm…**).
2.  **Build the flowchart**:
    -   Click a **+** between blocks to insert a block.
    -   Click a block to edit its properties; use **Up / Down / Delete** to arrange.
    -   Without a mouse: Tab into the diagram, move with the arrow keys, **Enter** on a **+** opens the block menu
        (arrow keys, Enter to insert, Escape to close), **Enter** on a block edits it, **Enter** in a field applies the value
        and returns to the block, **Delete** removes the selected block.
3.  **Test it**: **Run** or **Step**; the console asks for *Input* values and the variable watch shows the state.
    The **×** of the Code panel closes it; **Show code** in the toolbar opens it again.
4.  **Import / Export**: **Import .fprg** loads a Flowgorithm file, **Export** saves one; **Import .svg** loads
    an SVG saved with **Save as SVG** back into the editor.
5.  **Insert**: Optionally tick **Interactive**, then click **Insert**. Double-click the image later to edit it.

### Exercises: Students Edit and Test

1.  Draw the solution in the **Solution** tab and tick **Students can edit and test the algorithm**.
2.  Optionally, in **Starting template**, tick *Students start from a separate template* and click **Empty** or
    **Copy from the solution**, then remove the parts students should add.
3.  In **Tests**, add tests and type the inputs (one value per line; a line with only `""` is an
    empty value, e.g. an empty text). The expected outputs are computed from the solution
    when you click **Compute expected outputs** and again on **Insert**; if the solution fails on a test, the dialog says so.
    Tick **Type the expected output** on a test to type its expected output yourself; the solution then does not change it.
4.  Tick **Students can show the solution** if they may look at it, then **Insert** and save.

With `filter_algorithm` enabled, students see **Edit**, **Restore original**, **Full screen**, **Show solution** (when allowed)
and **Test**: every test is marked ✓ or ✗, failed tests show the expected and actual output side by side with the first
different line highlighted. When the student changes the algorithm after a test run, the results are greyed out until
they test again. The student's copy is kept in their browser, so it is still there after a reload.

> **Note:** an exercise is not a test. The solution is saved in the page (in the image and its attributes) even when
> students cannot show it, so a student who knows how can read it in the page source. The expected outputs of the tests
> are there too. For graded work use the [Algorithm question type](https://github.com/blagojevicboban/moodle-qtype_algorithm),
> which keeps the solution and the hidden tests on the server.

### Files

**Open** (a file name, for reading, writing or appending), **Read** (the next line into a variable), **Write** and
**Close**, and the function `EOF()`, work as in Flowgorithm: one file open for reading and one for writing. There is no
disk: the files are kept with the algorithm and edited in the **Files** panel (add, upload, change, delete); the files
the algorithm writes appear there and can be downloaded. In a quiz question, the tests read the files of the solution.

### Code Language

The code panel shows the algorithm in pseudo-code or one of thirteen programming languages. Which one is shown first:

1. **Site:** Site administration, Plugins, Text editors, TinyMCE, Algorithm: the default language and the languages
   offered.
2. **Course, category or activity:** Course, More, Filters, *Algorithm viewer*, Settings: a language for this course,
   whether it replaces the language saved in each algorithm, and whether students may change it.
3. **Algorithm:** the language chosen in the code panel of the dialog, and *Students see only this language*.

The algorithm comes before the course unless the course forces its language. When nothing is locked, a student's own
choice is remembered for the course.

### Turtle Graphics

The blocks **Forward** (with the pen down or up), **Turn** (right or left, in degrees), **Pen** (ten colours), **Home**
and **Clear** move a turtle that starts at the centre and looks up. While the algorithm runs or steps, the **Drawing**
panel shows its lines. Flowgorithm files keep these shapes, and the Python code uses the `turtle` module.

### Expressions

The editor has a short help: **File → Operators and functions**, or the link under the fields of a block with an
expression. It lists the operators and functions with an example and its result.

Follow Flowgorithm: `+ - * / ^ mod`, comparisons `= <> < <= > >=`, logic `and or not`, string join `&`, and functions such as
`Sqrt`, `Abs`, `Floor`, `Ceiling`, `Round`, `Len`, `ToInt`, `ToReal`, `ToString`, `Random`, and for strings `Char(s, i)`
(character at index `i`, from 0), `ToChar(n)` and `ToCode(s)`. Variable names are case insensitive,
one *Declare* block may list several names (`a, b, p`), arrays use `name[index]`, user functions may be recursive.

## 🔑 Permissions

| Capability | Purpose | Default roles |
|------------|---------|---------------|
| `tiny/algorithm:viewplugin` | Shows the **Algorithm** button in the editor | Manager, Teacher, Editing Teacher, Student |

## 🛠️ Development

```bash
# Rebuild AMD modules after changing amd/src (from the Moodle root)
npx grunt amd --root=public/lib/editor/tiny/plugins/algorithm

# Run the Node tests (parser, interpreter, code generator, .fprg import / export, renderer)
node --import ./tests/register.mjs --test "tests/*.test.mjs"
```

The generators are checked by running the generated code and comparing it with the interpreter: Python, JavaScript (Node),
C (`gcc`, or `python -m ziglang cc`), C++ (`g++`, or `python -m ziglang c++`), Java (`javac`), C# and Visual Basic (the .NET
SDK), Pascal (`fpc`), Go (`go`), Rust (`rustc`), Kotlin (`kotlinc`), TypeScript (`tsc`, or the path in the TSC variable) and PHP (`php`); a test is skipped when its tool is missing.
The GitHub workflow installs and runs all of them.

## 📁 Structure

```
lib/editor/tiny/plugins/algorithm/
├── amd/
│   ├── src/          # JavaScript modules (model, parser, interpreter, layout, render, codegen, editor, runner…)
│   └── build/        # Compiled modules
├── classes/          # plugininfo, privacy provider
├── db/               # Capabilities
├── lang/             # en, sr_lt, sr_cr and 12 more
├── tests/            # Node tests
├── styles.css
└── version.php       # Plugin metadata
```

## ⚠️ Known Limitations

- Arrays, functions and `.fprg` import are verified by the Node tests and real Flowgorithm files, not inside the Moodle dialog.
- Exercises are for practice, not for assessment: the solution and the expected outputs are part of the diagram (its SVG
  file), and nothing is graded or sent to the server. For graded work use `qtype_algorithm`.
- Flowgorithm `.fprg` files cannot hold matrices, also not as parameters (the export says so).
- Break, Continue and a Return before the end of a function have no Flowgorithm block: the export writes the return
  variable and reports what it leaves out.
- A student's edited copy lives in the browser (`localStorage`) and, with filter_algorithm 2.19 and the capability
  `filter/algorithm:sharework`, on the server too, so it follows the student to another device (the newer copy wins).
  When the teacher changes the diagram or its tests, students start again from the new version.

## 🌍 Languages

- 🇬🇧 English
- 🇷🇸 Srpski (Serbian, Latin: sr_lt)
- 🇷🇸 Српски (Serbian, Cyrillic: sr_cr)
- 🇩🇪 Deutsch (de), 🇫🇷 Français (fr), 🇪🇸 Español (es), 🇮🇹 Italiano (it), 🇵🇹 Português (pt), 🇵🇱 Polski (pl)
- 🇭🇷 Hrvatski (hr), 🇧🇦 Bosanski (bs), 🇸🇮 Slovenščina (sl), 🇲🇰 Македонски (mk), 🇸🇰 Slovenčina (sk), 🇨🇿 Čeština (cs)

The twelve translations of 2.23 were made with the help of AI and checked for the Moodle placeholders; corrections are
welcome as issues or on [AMOS](https://lang.moodle.org).

## 📝 Changelog

See [CHANGELOG.md](CHANGELOG.md).

## 📄 License

GNU GPL v3 or later - see [LICENSE](LICENSE).

## 👤 Author

**Boban Blagojević**  
[GitHub](https://github.com/blagojevicboban)

## 🙏 Credits

- [Flowgorithm](https://www.flowgorithm.org/) - the flowchart style and `.fprg` file format that inspired this plugin
- [TinyMCE](https://www.tiny.cloud/) - the editor it extends

---

Made with ❤️ for teaching programming

Flowgorithm is a separate program by Devin Cook; this plugin reads and writes its file format and is not affiliated with it.

## Support the project

This plugin is free and open source, and every feature in it stays free. If it is useful in your teaching, you can support its development:

- [Sponsor on GitHub](https://github.com/sponsors/blagojevicboban)
- [Donate via PayPal](https://paypal.me/blagojevicboban)

A donation is voluntary. It does not unlock features or buy support. Bug reports and ideas are just as welcome in the issue tracker of this repository.
