# Changelog

## 2.50.0 - 2026-12-30 (stable)

- **Code to diagram for C, C++, Java and C# keeps the meaning of the code:** whole-number division, numbers as conditions, characters as numbers, `case` without `break`, `return 0` inside functions, the value of the counter after a `for` loop, several variables in the header of `for`, `a ? b : c`, `#define` constants, variables outside `main`, matrices with values, C texts (`char s[20]`) and the decimals of `printf("%.2f")`.
- A statement without an exact counterpart (pointers, bit operators, `i++` inside an expression, structures) becomes a comment and is listed, also where it was changed without a word before.
- Fixed: a loop directly inside another loop without braces, and `else` after a comment.

## 2.49.2 - 2026-12-28 (stable)

- **Fixed: the Code panel showed an error instead of the program** in every programming language since 2.49.0 (only pseudo-code worked). Copy, Download, Run the code and Open in CodeLab got the same error text.

## 2.49.1 - 2026-12-27 (stable)

- **New icon:** the button in the editor and the plugin icon show a flowchart with a large decision diamond, easier to tell apart at small sizes. It follows the text colour, so it works in dark themes too.

## 2.49.0 - 2026-12-27 (stable)

- **Faster page loads (lazy code generation):** language metadata and pseudo-code are now in `codegenmeta.js` (5 KB), while full code generation (split into `codegen.js` and `codegen_typed.js` for VB, Go, Rust and Kotlin) loads only when the Code panel is opened in a programming language.
- **Dark theme support:** added styles for Bootstrap 5.3 (`[data-bs-theme="dark"]`) and dark Moodle themes (`.theme-dark`).
- **Accessibility:** keyboard navigation (arrow keys, `Home`/`End`, roving `tabindex`) in the Arrays panel (1D arrays and 2D matrices) and in the Call tree.
- **Structural mutations:** *Find the Bug* and *Check test quality* now include branch swaps (`then`/`else`) and statement removal.
- **Scratch import & exercise export:** VS Code `.sb3` `ask "n?"` + `set n to answer` collapses to a clean `read n`; improved variable type inference from initial values; *Copy for a question* includes exact chosen distractors and gap fields.
- **Translations & tests:** completed all 15 language packs (0 missing strings) and added `tests/privacy/provider_test.php`.

## 2.48.0 - 2026-12-22 (stable)

- **Make an exercise** (File menu of the TinyMCE editor, from three blocks on): a Parsons exercise with up to five wrong blocks, made from the algorithm with one small mistake (a comparison, a number, a variable); the teacher sees them, can leave any out or ask for others. Or fill-the-gaps with a number of gaps, or with the fields the teacher ticks, which are then the same for every student. A preview shows what a student may get. *Insert into the page* makes the exercise; *Copy for a question* copies it for the Algorithm question type. The chosen wrong blocks and fields need filter_algorithm 2.24.0; older versions make an ordinary exercise.

## 2.47.0 - 2026-12-22 (stable)

- **Parsons and fill-the-gaps exercises on a page:** the dialog has the choice *Exercise*. A Parsons problem gives the reader the blocks of the solution to put in order, with an optional *Check order* button; *Fill the gaps* empties 1 to 10 expressions. Each reader gets their own order or gaps, made from the solution with the same generator as qtype_algorithm, and the picture of the page never shows the solution. The solution stays in the page, so this is for practice; graded work belongs in the question type. Needs filter_algorithm 2.23.0.

## 2.46.1 - 2026-12-20

- Faster pages on the whole site: the internal modules of the editor are no longer part of the JavaScript that Moodle loads on every page (first.js). They are loaded only when needed.

## 2.46.0 – 2026-12-16 (stable)

- **Side-by-Side Race:** Compare plays both algorithms step by step on the same input (Play race, Pause, Next step, Reset, speed, a slider for the same number of steps) with counters of steps, decisions, writes and swaps.
- **Data structure annotations:** `@stack`, `@queue`, `@heap`, `@tree` and `@graph` in a comment mark an array; an adjacency matrix marked `@graph adj visited` is drawn as a graph with the visited vertices.
- **Test quality (mutation testing):** one expression at a time is changed and the editor reports how many of these small bugs the tests catch (score, surviving mutations).
- **JavaScript import** in Code to diagram (auto-detected), a **Run the code** and an **Open in CodeLab** button in the code panel, **Save run as video (WebM)**, and structural solution clusters in the class analysis.
- Lint: nested ternaries and the complexity of `ArrayView.fill` removed (strict CI).

## 2.45.0 – 2026-12-15 (stable)

- **Arrays that grow, `Append(a, value)`:** a call block adds an element at the end of a one-dimensional array; a Declare block with the size 0 makes an empty one. The value gets the type of the array. Errors: not declared, not an array, a value that does not fit the type, the number of arguments; the limits of a Declare block apply (100000 elements, memory). The Python import reads `a = []` and `a.append(x)` (the element type comes from the appended values), and Generate Code writes `append`, `push`, `[] =`, `push_back`, `Arrays.copyOf`, `Array.Resize` and `SetLength` (C keeps the call). The PHP interpreter of qtype_algorithm does the same (parity tests).

- **Code import, line numbers (internal):** the import functions take an option `lines`; with it every block keeps the number of the line it was made from (`block.line`; for pseudocode the line of the pseudocode itself, and the warnings of a pseudocode import now name the pseudocode line, not the line of the Python made from it). Without the option nothing changes. Used by the VS Code extension Algorithm Flowchart to jump from a block to its code.

## 2.44.0 – 2026-12-14 (stable)

- **draw.io import:** the File menu item Import draw.io / Scratch also opens a flowchart made in draw.io (diagrams.net): a .drawio file, an uncompressed .xml or a compressed diagram. A rhombus is a decision, a parallelogram is a read or a print (a name that has no value yet is read), any other box is the statement written in it (x = x + 1, print x, read n). The loops and branches are found in the graph: a while loop, a repeat loop (the test at the bottom) and an if with or without else. The arrows of a decision are told apart by their labels (Yes / No, Da / Ne, true / false), else the first one is Yes. The text goes through the pseudocode import, so the keywords of 2.41 work.
- **Scratch import:** a Scratch 3 project (.sb3, or its project.json) becomes an algorithm: set and change variable, say and think, ask and wait (reads answer), if, if else, repeat, forever, repeat until, My Blocks with inputs, the operators (arithmetic, comparisons, and, or, not, join, random, round and the math functions). The scripts under the green flag are used. A block with no counterpart (motion, sound, lists, sensing) stays as a comment and is listed; the types of the variables are guessed.
## 2.43.0 – 2026-12-14 (stable)

- **Accessibility:** when stepping, a screen reader hears the variables the step changed (at most three, for example "Changed: i = 3, s = 6.") after the step and the block. A locked block says "locked" in its name for a screen reader.

## 2.42.0 – 2026-12-14 (stable)

- **Print / save as PDF:** a new item in the File menu prints the diagram with its code beside it on one page, in the language chosen in the Code panel. The browser's print dialog prints it or saves it as a PDF.

## 2.41.0 – 2026-12-14 (stable)

- **Pseudocode to diagram:** the code import (File menu) also reads the pseudocode of a textbook, English or Serbian keywords: x <- 1, x := 1 or x = 1; if / else if / else with end if; while with end while; repeat ... until; for i = a to b (step, downto) with end for or next; function with return; read / input and print / write (& joins values); integer, real and string declarations, arrays such as integer a[10]; mod, div, and, or, not, <> and = in a condition. It is found automatically or chosen in the list. A line that is not understood stays as a comment and is listed.

## 2.40.0 – 2026-12-14 (stable)

- **Call tree, animated:** a call grows in when it is made and pulses when it returns (not with reduced motion).
- **Remember results:** a new option of the call tree fades the calls that a memory (memoization) would skip, the calls under a call made again with the arguments of a call that has already returned, and says how many calls it would skip. The call answered from memory is green.

## 2.39.0 – 2026-12-14 (stable)

- **Stacks, queues and heaps in the Arrays panel:** an array can be drawn as a stack, a queue or a binary tree (a heap kept in an array), chosen in a list on its card; an array named stack, queue or heap starts in that drawing. A stack and a queue fade the places that hold no element, from the variables top, tos, sp, size, count, front, head, rear and tail; the other index variables still point at their element, and the elements read and written keep their colours. The tree shows up to 31 elements.
- **Three examples:** Stack in an array, Queue in an array and Heap in an array (Arrays category of the templates).
- Locked blocks: the 12 other languages are translated.

## 2.38.0 – 2026-12-13 (stable)

- **Locked blocks:** a block of a starting template can be locked (padlock). In the editor a locked block cannot be changed, moved, cut or deleted (and neither can a block with a locked block inside it); blocks can still be added before, after and inside it. The teacher's template editor (option lockTools) has Lock / Unlock in the panel of a block and shows nothing as protected. Used by qtype_algorithm 2.31.0.

## 2.37.0 – 2026-12-13 (stable)

- **Mutations for find-the-bug questions:** a new module `mutate` lists the small changes of one expression of an algorithm (a comparison such as < instead of <=, + instead of -, and instead of or, a whole number one more or one less, the end of a For loop one more or one less), keeps the ones the tests notice and checks a student's fix with the tests. Used by qtype_algorithm 2.30.0.

## 2.36.1 – 2026-12-13 (stable)

- **Translations:** the strings added in 2.34–2.36 (compare, test explanation, Switch, sound) are translated into the 12 other languages (bs, cs, de, es, fr, hr, it, mk, pl, pt, sk, sl).

## 2.36.0 – 2026-12-12 (stable)

- **Compare two algorithms:** a new Compare… dialog (File menu in the editor, button in the viewer) runs the algorithm and one of the examples on the same input and shows steps, decisions and writes to arrays as bars, whether the outputs are the same, and the output of both after the same number of steps (slider).

## 2.35.0 – 2026-12-12 (stable)

- **Prediction questions (with qtype_algorithm 2.29):** new module predict.js lists the blocks a teacher can ask about and computes the value a variable has just before a block runs (the n-th time or the last time).

## 2.34.0 – 2026-12-12 (stable)

- **Why a test failed:** under the first different line of a failed test, the tests panel names the block that wrote the wrong line (or the last block that ran when output is missing) and the values of the variables before it. Call tests and runs that stop with an error are not explained.

## 2.33.0 – 2026-12-09 (stable)

- **Switch / Case block:** multi-way branching in the editor, layout, interpreter, initialization check, outline, Flowgorithm import and export, and code generation for 14 languages.
- **Code to diagram:** turn C, C++, Java and C# code into a flowchart.
- **CodeLab XML export:** export an exercise as CodeLab XML.
- **Call tree:** click a call node to inspect its local variables and stack.
- **Touch and tablet:** several improvements to the editor on touch screens.

## 2.32.1 - 2026-12-05 (stable)
- Added pix/icon.svg, the plugin icon for the admin pages.

## 2.32.0 – 2026-12-02 (stable)

- **Follow the teacher (with filter_algorithm 2.21):** the runner reports the step of its run (position) and can show a
  run up to a given step (follow), and the student workspace can show the teacher's algorithm in place of the
  student's copy without touching it (liveTarget); Take a copy keeps it.

## 2.31.0 – 2026-11-25 (stable)

- **Typed expected output:** each test of an exercise has Type the expected output. The teacher then types the
  expected output, and Compute expected outputs and Insert keep it instead of computing it from the solution.
- **Import .svg:** the File menu loads an SVG saved with Save as SVG back into the editor (the SVG keeps the algorithm).
- **Close the code panel:** the Code panel of the editor has a close button; Show code in the toolbar opens it again.
  The choice is remembered in the browser.

## 2.30.1 – 2026-11-22 (stable)

- Same code as 2.30.0. The Marketplace test run of 2.30.0 ended without logs, so the plugin is uploaded again with a
  new build number. The ZIP is built without .github, docs and tests again (they are export-ignored now), as before
  2.30.0: about 1 MB instead of 6 MB.

## 2.30.0 – 2026-11-22 (stable)

- **A range in the Arrays panel:** a comment "@range low high" on a block (or in a Comment block) draws a bracket under
  the elements from low to high, and low and high point at their elements, so binary search and two-pointer algorithms
  show the part they still work on; "@range a low high" marks it only in the array a. Screen readers hear the range.
  The Binary Search template has the comment on its While block.
- **Swaps are animated:** while stepping or running slowly, two elements that swap move into each other's place, one
  over and one under the other; the indexes and pointers stay. No animation when running fast or with reduced motion.
- **Sound cues (optional):** a Sound button next to the speed in the editor and the viewer turns on short quiet tones
  for a step, an error and the end of a run (Web Audio, no sound files). Off by default; the browser remembers it.
- 3 new strings in English and Serbian (Latin and Cyrillic).

## 2.29.0 – 2026-11-19 (stable)

- **Outline:** the algorithm as a tree for screen readers and the keyboard (File, Outline or Alt + O in the editor; an
  Outline button in the viewer of a page): functions, blocks, and the Then and Else parts of an If. Up and Down move,
  Right opens, Left closes, Home and End go to the ends, Enter shows the block in the diagram and focuses it (WAI-ARIA
  tree pattern).
- **The output is announced:** at the end of a run a screen reader hears Finished and the end of the output.
- **Dialogs keep the focus:** Tab and Shift + Tab stay inside an open dialog; Escape closes it and the focus returns.
- **High contrast:** with forced colours (Windows high contrast) the blocks, arrows and highlights use the system
  colours, the running block has a thick border and the selected one a dashed border; with prefers-contrast the
  secondary texts are darker; with reduced motion the bars and highlights change without animation.
- **axe:** no violations in the viewer, the editor with the arrays panel, counters and call tree, the outline, the
  records table and the Class work view and analysis (devtools/demo-video/axe-algorithm.mjs). Fixed on the way: the
  name of a block with a long comment, the console and the call tree can be scrolled with the keyboard, the Class
  work cards are named by their visible text.
- New module outline.js and tests/outline.test.mjs; 7 new strings in all 15 languages.

## 2.28.0 – 2026-11-19 (stable)

- **Counters in the Arrays panel:** under the arrays, the comparisons, swaps, element reads and element writes since
  the start of the run (Comparisons: 38 · Swaps: 12 · …), so sorting algorithms can be compared. The interpreter counts
  them with every step, so stepping back shows the counters of that moment. A swap is two writes in a row to the same
  array that exchange two different values (t = a[j]; a[j] = a[j + 1]; a[j + 1] = t).
- **Arrays of records as a table:** a row for each element and a column for each field; the row read is amber, the row
  written green, and the index variables point at their row.
- **Matrix heat map:** the boxes of a matrix of numbers are shaded from the smallest value (light) to the largest (dark).
- **New templates in the Arrays group:** Insertion Sort, Quick Sort (recursive, Lomuto), Merge Sort (recursive, with a
  helper array) and Counting Sort (marks 1 to 5); all sort, also with strict initialization.
- 1 new string in all 15 languages; tests for the counters, the record rows, the heat map and the new templates.

## 2.27.0 – 2026-11-19 (stable)

- **Strict initialization:** an algorithm can require that a variable gets a value before it is read, as in C, C++
  and Java. Then a declared variable, array element or record field has no value (shown as ? in the variables panel)
  until an assignment, Input or Read gives it one, and reading it stops the run with a clear error (Variable 'sum' has
  no value yet). Without it a declared variable still starts as 0, an empty text or false.
- A Strict box in the function panel of the editor turns it on for the algorithm (stored as strictInit); the new site
  setting Strict initialization by default turns it on for algorithms that do not say. A quiz question of
  qtype_algorithm 2.26 sets it itself.
- **Warning before the run:** the console names the variables that may be read before they get a value (an If that
  gives a value in one branch only, a loop that may not run), found without running, like the warning of a C compiler.
- **Generated code:** with strict initialization C, C++, Java and C# declare simple variables without a start value
  (int n; instead of int n = 0;) and C arrays without memset.
- The PHP interpreter of qtype_algorithm gives the same errors (parity fixtures for variables, elements, matrix
  elements and fields).
- New modules initcheck.js and tests/strictinit.test.mjs; the reads of elements and fields moved out of evalNode so deep
  recursion keeps working; 11 new strings in all 15 languages.

## 2.26.0 – 2026-11-19 (stable)

- **Fill-the-gaps mode of the editor** (for qtype_algorithm 2.25): the blocks are given and stay in place; the blocks
  with a gap (block.gaps lists the emptied fields) have a dashed blue border and show the blank as ___, and their
  panel has only the fields to type. Blocks cannot be added, moved, copied, pasted or deleted, and functions cannot be
  added or removed.
- **Check order** marks (red border) the blocks of a Parsons problem that are out of place (used by qtype_algorithm).
- New test tests/gaps.test.mjs; 7 new strings in all 15 languages.

## 2.25.0 – 2026-11-19 (stable)

- **Analysis tab in the class view** (for qtype_algorithm 2.24): the class view of a quiz question has two tabs,
  Answers (the cards as before) and Analysis. The analysis shows how many answers were analysed, graded and fail a
  test, the median number of blocks and steps against the solution, the grades in ten groups of 10 %, a table of the
  tests with the share of answers that pass each one and the most frequent wrong outputs, the most frequent errors,
  the missing required structures, and the solution with its blocks shaded by how many wrong answers have fewer
  blocks of that kind at that place (names and texts are not compared). Download CSV saves the tests and the errors.
- The tabs work with the arrow keys; the analysis is loaded when its tab is opened and again with Refresh.
- In a quiz the class view is titled Class work: the answers to this question.
- New module classanalysis.js and tests/classanalysis.test.mjs; 32 new strings in all 15 languages.

## 2.24.0 – 2026-11-18 (stable)

- **Class view with grades:** a copy can carry its grade (qtype_algorithm 2.23 sends the grade of a quiz answer); the
  card then shows it as a percent badge, green for full marks, instead of the visible tests. Used by the new Class work
  button of the algorithm question in a quiz.
- **Delete after a click:** a block chosen with the mouse can be deleted with the Delete (or Backspace) key, as with
  Delete in the right-click menu. Before, the redraw after the click took the focus from the diagram and the key did
  nothing; now the clicked block keeps the focus.

## 2.23.0 – 2026-11-17 (stable)

- **Twelve new languages:** German, French, Spanish, Italian, Portuguese, Polish, Croatian, Bosnian, Slovenian,
  Macedonian, Slovak and Czech (lang/de, fr, es, it, pt, pl, hr, bs, sl, mk, sk, cs), every string of the plugin. A
  language works once the site has its Moodle language pack. The translations were made with the help of AI and
  checked for the placeholders and HTML of every string; they will also be offered to AMOS (lang.moodle.org).
- Bosnian and Croatian start from the Serbian translation (ijekavian, Croatian words and infinitives).

## 2.22.0 – 2026-11-17 (stable)

- **TypeScript and PHP:** two new languages in the code panel, the File menu and the language settings (thirteen in
  all). TypeScript is the JavaScript code with types: number, string, boolean, arrays such as number[] and Student[],
  typed parameters and return values, record types as classes with typed fields; it passes tsc --strict. PHP 8: $
  variables, arrays passed by reference (array &$a), typed parameters and return values, records as classes copied with
  clone, input with read_line(), real numbers written as the interpreter writes them (fmt), truth values as true and
  false, texts compared as texts (=== and strcmp), a real number stored in an Integer cut with (int).
- Sites that offered every language offer TypeScript and PHP too (an upgrade step); other sites add them in the
  settings.
- JavaScript: a real number stored in an Integer is cut with Math.trunc, as in the interpreter (mid = (low + high) / 2).
- The tests compile and run the TypeScript (tsc --strict) and PHP code of the test programs, the records and the names
  that are words of a language, and compare them with the interpreter; the CI installs the TypeScript compiler.

## 2.21.0 – 2026-11-17 (stable)

- **Records:** an algorithm can have record types (File, Records…, or the button in the panel of a function): a name
  and fields of the types Integer, Real, String and Boolean, for example Student with name: String and avg: Real. A
  Declare block of the type Student makes a record or an array of records; fields are read and set with s.name,
  a[i].avg and F(x).y, Input fills one field, Output writes a record as Student(name = Ana, avg = 4.5). Records are
  values: an assignment, an argument and a parameter get a copy; arrays of records are passed by reference like other
  arrays. Comparing records, arithmetic and built-in functions on a whole record, matrices of records and Input into a
  whole record stop with a clear error. Renaming a type renames it in the declarations, parameters and return types.
- The code of every language has the record types: Python dataclasses (replace for copies), C structs, C++ structs,
  Java and C# classes with a copy method, JavaScript classes, Pascal records, Visual Basic classes, Go structs, Rust
  structs with Clone and Default, Kotlin data classes; pseudo-code starts with RECORD … END RECORD. The tests compile
  and run the Students template and a program with copies in all eleven languages.
- A truth value in a text or in the output is written true or false in Python, C and C# too, as the interpreter does.
- Code to diagram reads Python dataclasses: the fields make a record type, Student() a Declare, [Student() for _ in
  range(n)] an array of records, replace(x) the record itself, and the fields a function reads give its parameters
  their record type.
- Flowgorithm files cannot hold records: the export says so and does not start.
- New template Students (records) in a new Records category; new module records.js; tests/records.test.mjs; new
  strings in English, Serbian Latin and Serbian Cyrillic.

## 2.20.0 – 2026-11-17 (stable)

- **AI hints** (optional, off by default; Site administration, Plugins, Text editors, TinyMCE, Algorithm, AI hints):
  with an AI provider of the site that generates text, an error in the console gets an Explain with AI button and a
  failed test a Hint from AI button. The AI gets the algorithm as pseudo-code, the error or the test (input, expected
  and actual output) and, in a question, the question text, and is told to answer in the user's language in a few
  sentences without the solution. The answer is shown as plain text with a note that it can be wrong.
- Web service tiny_algorithm_ai_hint (AJAX) with the capability tiny/algorithm:aihint, the AI policy of Moodle (the
  policy dialog opens once), a limit of requests per user and hour (setting AI hints per hour, 10 by default, cache
  aihints) and, in a quiz, only for a question of that quiz whose option AI hints is on (qtype_algorithm 2.20).
- code_language::for_context tells the widgets whether AI hints are available (ai). New modules aibox.js (button,
  texts sent) and aihint.js (the request, loaded on the first click).
- The privacy provider links the AI subsystem; PHPUnit tests/local/ai_hint_test.php and Node tests/aibox.test.mjs;
  new strings in English, Serbian Latin and Serbian Cyrillic.

## 2.19.0 – 2026-11-16 (stable)

- **The copy follows the student** (with filter_algorithm 2.19): the workspace of an exercise gets a new option
  loadMine; when the page opens it asks for the student's copy on the server and uses the newer of the two copies
  (this browser keeps the time of its copy). A copy being edited is never replaced, and an older copy of this browser
  without a time is kept. A short note says when the copy from another device was loaded.
- The test runner (runProgram) reports the steps of a run, for the efficiency options of qtype_algorithm 2.18.
- New string in English, Serbian Latin and Serbian Cyrillic.

## 2.17.0 – 2026-11-16 (stable)

- **Call tree**: a new panel (a tab beside Arrays in the editor, below the console in pages) draws every call of a
  function under the call that made it while the algorithm runs or steps. The running call is blue, the calls waiting
  for it light blue, a finished call shows the value it returned, and a call made again with the same arguments is
  amber; the summary counts the calls, the repeated ones and the deepest level. Step back and the timeline rebuild it.
  Big trees draw the first 200 calls and count the rest. Shown for algorithms with more than one function.
- The interpreter has a new option calls: call and return events (only for the panel; grading is unchanged).
- **Recursion templates**: Factorial, Fibonacci and Towers of Hanoi in a new Recursion category.
- Code to diagram: the types of the parameters of a function come from the arguments of its calls (a string makes a
  String parameter, a number with a decimal point a Real).
- New module calltree.js and tests/calltree.test.mjs; new strings in English, Serbian Latin and Serbian Cyrillic.

## 2.16.0 – 2026-11-12 (stable)

- **Run the code** (with the CodeLab plugins, optional): when tiny_codelab with a Jobe server can run the language of
  the code panel, the panel has Run the code. The generated program runs on Jobe with the input of a small box, and its
  output stands beside the diagram, to compare with the run of the flowchart. code_language::for_context gives the
  languages (codelab) to every page, the editor and the question type; without tiny_codelab nothing changes.
- **Open in CodeLab**: a new CodeLab example in the same editor starts from the code (tiny_codelab 1.12); the message
  says so.
- New strings in English, Serbian Latin and Serbian Cyrillic; PHPUnit test of the CodeLab languages.

## 2.15.0 – 2026-11-11 (stable)

- **Class work** (with filter_algorithm 2.15): in an exercise of a page, a student's changed copy is also sent to the
  server a moment after each change (and removed when it is back to the original). The teacher has a Class work
  button: a grid of the copies of the class as small diagrams, each with the name, the time and the result of the
  tests of the exercise (worked out in the teacher's browser, once for each version), refreshed every 10 seconds. A
  click shows a copy large, to run and step through it on the projector; Hide the names shows Student 1, 2, … instead.
- New module classview.js and tests/classview.test.mjs; options share and loadClass of the workspace; new strings in
  English, Serbian Latin and Serbian Cyrillic.

## 2.14.0 – 2026-11-11 (stable)

- **Parsons mode of the editor** (for the Parsons problems of qtype_algorithm 2.14): the given blocks can be moved
  (drag onto a + sign, Move to, Up, Down, Alt + arrows) and deleted, but no block can be added, copied, pasted or
  duplicated, and their text cannot be changed; a + sign opens no block list. The panel says what to do, and the
  functions cannot be added, removed or renamed.
- New strings in English, Serbian Latin and Serbian Cyrillic.

## 2.13.0 – 2026-11-11 (stable)

- **Code to diagram:** File, Code to diagram… in the editor makes a flowchart from pasted Python: def (functions with
  parameters, array and matrix parameters, return values), input() with int(), float() and a prompt, print() with
  several values, sep and end, f-strings, if / elif / else, while (while True ending in if …: break is a Do … While),
  for … in range() up or down, break, continue, return, +=, //, **, lists made with [0] * n, matrices made with
  [[0] * m for _ in range(n)], list literals, a[i] and m[i][j], comments, math and random functions. The types of
  the variables come from the values given to them; Declare blocks are added. The diagram replaces the old one in one
  Undo step.
- A line with no block (for c in text, max(), a tuple) becomes a Comment with the line, and the dialog lists these
  lines, so nothing is lost.
- The Python the plugin generates comes back as the same algorithm: all templates and the PHP/JS parity programs print
  the same after diagram, Python, diagram.
- **Python code fixes:** an Integer that gets a division is int(…) (mid = int((low + high) / 2); before, Python made it
  a real number and a[mid] failed), and an Input or Read of a Boolean is input().strip().lower() == "true" (before, it
  was not valid Python).
- New module codeimport.js and tests/codeimport.test.mjs (also runs the generated Python); new strings in English,
  Serbian Latin and Serbian Cyrillic.

## 2.12.0 – 2026-11-11 (stable)

- **Complexity:** File, Complexity… in the editor and a Complexity… button in the reader view run the algorithm for
  several sizes n (10, 20, 50, 100, 200, 500 or the reader's own) and count its steps. n is the value of an Assign of a
  whole number (n = 8; the variable n first) or the first value the algorithm reads; the values it reads after n are
  random numbers, the same in every measuring. A chart draws the steps against n with the grey curves n, n log n and
  n² from the first point, and names the growth that fits best (the steps grow like O(n²)), from O(1) to O(n³).
- **Compare:** a template (e.g. Selection Sort beside Bubble Sort) is measured with the same sizes and drawn in a
  second colour, with a legend; a table lists the steps of both.
- A size that needs more than 1,000,000 steps ends the measuring with a note; closing the dialog stops it; the page
  can draw every 50,000 steps.
- New module complexity.js and tests/complexity.test.mjs; new strings in English, Serbian Latin and Serbian Cyrillic.

## 2.11.0 – 2026-11-11 (stable)

- **Arrays panel:** an algorithm with arrays has a panel beside the console (and under the reader view) that draws the
  arrays and matrices of the running function while it runs or steps. Numbers are bars that grow and shrink smoothly,
  other values are boxes, a matrix is a grid. The elements the last block read are amber and those it wrote green, so
  a comparison and a swap can be seen; the variables used as the index of an array (a[i], a[j + 1], a[low]) point at
  their element (↑i ↑j). Up to 200 elements and 50 columns of each array are drawn (more are counted in a note), up to
  40 with their values; a screen reader gets the values as text.
- The interpreter sends the arrays and the elements read and written with every step only for this panel (option
  track); grading and the PHP interpreter of qtype_algorithm are unchanged.
- **Templates:** Bubble Sort, Selection Sort (random numbers) and Binary Search (low, mid, high) in the Arrays group.
- On a narrow screen the editor has an Arrays tab.
- New module arrayview.js and tests/arrayview.test.mjs; new strings in English, Serbian Latin and Serbian Cyrillic.

## 2.10.0 – 2026-11-10 (stable)

- **Step back and a timeline:** a Back button (◀, key F8) beside Step in the editor and in the reader view takes the
  algorithm one step back, and a slider under the bar (above the console in the editor) goes to any step of the run,
  also after it has ended (Step 12 of 40). The variables, the console, the drawing of the turtle and the files are as
  they were at that step; Step and Continue go on from there.
- How it works: every run gets a seed for Random and keeps the values entered, so the run is repeated up to the
  chosen step without pauses and without drawing (a long repeat lets the page draw every 20,000 steps). A step back
  before an Input asks for the value again, and a new value makes the later steps unknown until they run. A change of
  the algorithm in the editor ends the timeline.
- **Run and Step wait for a value:** pressing them while the algorithm asks for a value gave the value null and ended
  the run with an error; now they wait (Stop and Reset still end the run).
- New module timeline.js and tests/stepback.test.mjs; the shortcuts list has F8; new strings in English, Serbian Latin
  and Serbian Cyrillic.

## 2.9.0 – 2026-11-10 (stable)

- **Files:** four new blocks, Open (a file name, for reading, writing or appending), Read (the next line into a
  variable, checked like Input), Write (a value and a new line) and Close, and the function EOF() for a loop that reads
  a file to its end. As in Flowgorithm, one file can be open for reading and one for writing.
- There is no disk: the files of an algorithm are kept with it. The Files panel (beside the console, and under the
  reader view) lists them; teachers and students can add, change, upload and delete them in the editor, and the files
  the algorithm writes appear there with a Download button.
- Clear errors: a missing file, no file open, reading after the last line; written text counts toward the output limit.
- Flowgorithm files keep the open, read, write and close shapes; Python opens, reads and writes real files (with an EOF
  helper); the other languages get a comment; pseudo-code has OPEN, READ, WRITE and CLOSE.
- New module files.js and tests/files.test.mjs; Random and EOF share a helper in the interpreter.

## 2.8.0 – 2026-11-10 (stable)

- **Code language on three levels:**
  - Site: Site administration, Plugins, TinyMCE, Algorithm has a default code language and the languages offered.
  - Course, category or activity: the local settings of the Algorithm viewer filter (Course, More, Filters) choose a
    language, may use it for every algorithm and may lock it for students (needs filter_algorithm 2.8.0).
  - Algorithm: the language chosen in the code panel of the dialog, and a new option, Students see only this language.
  The algorithm comes before the course unless the course forces its language; a student's own choice is remembered per
  course when nothing is locked. Teachers' editors always offer every language of the site.
- New modules codelang.js and options.js, class local/code_language and settings.php; Node and PHPUnit tests.

## 2.7.1 – 2026-11-10 (stable)

- The style of the full screen button of the editor dialog has no !important (the stylelint check of 2.7.0 failed);
  the same look with a more specific selector.

## 2.7.0 – 2026-11-10 (stable)

- **Turtle graphics:** five new blocks, Forward (with the pen down or up), Turn (right or left, in degrees), Pen (ten
  colours), Home and Clear. The turtle starts at the centre and looks up. A Drawing panel beside the console (and under
  the reader view) shows the lines while the algorithm runs or steps; it appears only for an algorithm that uses the
  turtle and keeps up to 20,000 lines.
- The blocks have their own look (a rounded light green box) and English labels, like the other blocks.
- Flowgorithm files: forward, turn, pen, home and clear shapes are imported and exported with their attributes.
- Generated code: Python draws with the turtle module; the other languages get a comment for each turtle block;
  pseudo-code has FORWARD, TURN, PEN, HOME and CLEAR.
- The distance and the angle must be numbers (the same check as in the PHP interpreter of qtype_algorithm).
- **Full screen dialog:** a button beside the close button of the editor dialog makes it fill the window (the diagram
  and the side panel grow, and on a wide screen the code moves to its own column); the same button makes it small again.
- Flowgorithm is a separate program by Devin Cook; this plugin is not affiliated with it.

## 2.6.0 – 2026-11-10 (stable)

Suggestions of a student of TSP Pirot:
- **Help for the expressions:** Operators and functions in the File menu, and a link under the fields of every block with
  an expression, open a table of the operators and the functions with their meaning and an example. The result of each
  example is computed by the interpreter when the help opens, so it always matches what an algorithm does.
- **Variable declared twice:** before a run, the console warns when a function declares the same variable in more than
  one Declare block, or declares a parameter again (a second Declare makes a new variable and the old value is lost).
  One Declare inside a loop is not reported.
- New strings in English, Serbian Latin and Serbian Cyrillic.

## 2.5.3 – 2026-11-09 (stable)

- **Comments button in the reader view:** when some block has a comment, the bar has a Comments switch. It numbers the
  bubbles of the blocks and lists all the comments under the diagram (block and comment), for a projector or a printout
  where nobody holds the mouse over a block. A click on a block in the list marks it in the diagram and in the code; the
  choice is remembered in the browser. The tooltips stay as they were.
- **Safer interpreter:** a string can have at most 100,000 characters, and the arrays of the calls running at the same
  time at most 1,000,000 elements together (a row of a matrix counts as 10). Declaring an array costs one step for every
  20 elements, so a loop that declares big arrays stops quickly. A matrix with no columns cannot have more rows than an
  array can have elements. The PHP interpreter of qtype_algorithm has the same limits, so a response cannot fill the
  memory or the time of the grading server.
- New error messages for the two limits (English, Serbian Latin and Cyrillic).
- **Fast steps with big arrays:** a step copies only the start of an array for the variables panel and the trace table
  (16 elements, and the length), so Run, Step and the tests in the browser no longer slow down with the size of the
  arrays, and a long trace of a big array no longer fills the memory of the browser.
- **Exercise dialog:** a note under the separate template says that the solution is always saved in the page, also when
  students cannot show it, and that graded work belongs in the Algorithm question type (also in the README).
- An image whose attributes were removed by the HTML cleaning is read back only from a file of the same site and only
  up to 5 MB.
- The Node tests use module.registerHooks() where Node has it (module.register() is deprecated).

## 2.5.2 – 2026-11-08 (stable)

- **Reader view toolbar:** the zoom buttons and a new full screen button sit in the corner of the diagram, as in the
  editor; the bar keeps Run, Step, Reset, the speed and the status, then Trace table, Variables and Code.
- **Full screen for the reader view:** the diagram, the bar, the console, the variables and the code cover the screen
  (through the browser, or by covering the window where the browser cannot, e.g. on an iPhone); Esc, the same button
  or the F key leave it. On a wide screen the code stays beside the diagram.
- **Variables and Code are switches:** pressed (blue) means the panel is shown; the label stays the same.
- **Input on phones:** the field where the algorithm reads a value has a check button, and the Go / Done key of a phone
  keyboard confirms it (phone keyboards often send no Enter key). It never submits a quiz page around the widget.
- **Narrow screens:** the speed slider loses its Slow / Fast words and the bar uses smaller gaps.

## 2.5.1 – 2026-11-08 (stable)

- **Algorithm templates library:** added standard school programming templates (Swap, Rectangle, Max of 2, Even/Odd, Sum 1..N, Factorial, Euclid GCD, Linear search) accessible from the File menu.
- **Copy image to clipboard:** one-click high-resolution PNG export directly to system clipboard for pasting into presentations and worksheets.
- **CodeLab bridge:** added button to prepare and copy generated code for the CodeLab execution environment.

## 2.5.0 – 2026-11-08 (stable)

- **Synchronized 2.5.0 release:** unified versioning and build alignment with filter_algorithm and qtype_algorithm (build 2026111500).
- **Verified translation integrity:** complete Ekavian Serbian and English language strings.
- **Maintenance & QA:** rebuilt all AMD modules with Moodle Grunt, validated copyright headers across all files.

## 2.4.4 – 2026-11-05 (stable)

- **File menu:** it opens under the File button (it opened at the left edge of the toolbar, because the toolbar is a
  flex row), and its items have their own padding and colours, so a theme cannot paint the focused item dark with
  dark text.

## 2.4.3 – 2026-11-05 (stable)

- Same code as 2.4.2, with a new version number: the Moodle Plugins directory test run of 2.4.2 failed before it
  started (no log files), and an uploaded version number cannot be used again.

## 2.4.2 – 2026-11-05 (stable)

- **Accessibility (axe: no violations in the viewer, the trace table, the editor, the shortcuts and a quiz question):**
  the diagram of a page takes the keyboard focus and can be scrolled with the arrow keys; the function list and the
  speed slider have names; the panel titles no longer break the heading order of the page; the zoom button is named
  by the zoom it shows; the list of shortcuts is a correct definition list.

## 2.4.1 – 2026-11-05 (stable)

- **Default code language:** the language chosen in the code panel of the insert dialog (or of the question form)
  becomes the language every reader sees first; new diagrams start with the teacher's last choice. A student's choice
  in an attempt does not change the answer. The language list also shows the language really shown (it showed
  Pseudo-code above Python code).
- **Wide editor (full screen):** the code has its own column right of the diagram; the diagram uses the whole width
  again; the File button stays next to the other buttons.
- **Menus are not cut off:** the block menu and the menu of a block open inside the editor, not inside the scrolling
  diagram, and move left or up when there is no room.
- **Viewer:** the Text description goes under the diagram and the code.
- **Fix:** a click in the side panel of the insert dialog switched its tabs (the panel used the dialog's attributes).
- Checked with the Boost and Moove themes.

## 2.4.0 – 2026-11-05 (stable)

Interpreter (the same in qtype_algorithm's PHP interpreter, checked by the parity fixtures):
- **Break and Continue** blocks (only inside a loop; outside a loop the run stops before it starts).
- **Limits:** at most 200 nested calls of user functions and 100000 characters of output, with clear errors.
- **Typed input:** an Integer takes only a whole number, a Real only a number, a Boolean only true or false.
- **Random** gives the same numbers in every test and grading run (a seed), so expected outputs stay valid.
- **Pi** without a variable of that name is the number pi; Flowgorithm's **ToInteger, Sgn, Size, Arcsin, Arccos,
  Arctan, Log10, ToFixed**.
- Variables named like JavaScript object properties (constructor, toString) work.
- **Function tests** can pass arrays and matrices (`[1, 2, 3]`, `[[1, 2], [3, 4]]`); the result shows them after the
  call, so a procedure that sorts or fills an array can be tested.

Editor and viewer:
- **Debugging:** breakpoints (F9, the block menu, Alt + click in pages), Continue, a status, the call stack above the
  variables, the block and code lines of an error in red with Show the block, F5 / F10.
- **Trace table** of the last run (File menu, viewer button): values after each step, Copy, Download CSV.
- **Break, Continue and early Return** are drawn with a dashed line to where they go; blocks after a jump are faded;
  the run warns about them and about functions that may end without Return.
- **Comments on blocks** shown as tooltips and written above the block's code.
- A value that does not fit the type is asked again with a hint; a screen reader hears every step.
- **File menu** (import, export, pictures, trace table, shortcuts), zoom in the corner of the diagram, Slow / Fast on
  the speed slider, **?** lists the keyboard shortcuts, Undo right after Delete, a hint on an empty diagram, a long
  press opens the block menu, tabs for the console, the variables and the code on narrow screens.
- Options `showCode` and `fileTools` of the editor (qtype_algorithm's "hide the code and the file tools").
- A failed test of a quiz question can be stepped through with its input.

Generated code:
- **Pseudo-code** in the user's language, and a **Text description** (the pseudo-code) under every diagram of a page.
- **Visual Basic .NET, Go, Rust and Kotlin** (a typed generator that converts numbers like the interpreter).
- Break and Continue, Pi and the new functions in every language; names that are words of the language get "_";
  Java and C read whole lines (text input with spaces works); Len of an array; a function of the algorithm named like
  a built-in one is called as written.

Flowgorithm files:
- The return variable of a function is imported as a Return block and exported back (no `<return>` elements).
- A stricter XML reader (closing tags, `&#x...;` entities, CDATA, limits) and translated import messages.
- The export reports functions Flowgorithm does not have and writes comments of blocks as Comment blocks.

2.3.0 and 2.3.1 (not on the Marketplace on their own) are part of this release.

## 2.3.1 – 2026-11-06 (stable)

- **A click on a block shows its code in the viewer too:** in pages and quiz questions (no editing) a click on a
  block marks it and its lines in the code panel; a click on it again, beside the blocks or Escape removes the mark.
  Without the code panel (hidden or turned off) the click does nothing and the blocks no longer look clickable.

## 2.3.0 – 2026-11-06 (stable)

- **A click on the code finds the block:** clicking a line of the generated code selects the block it comes from
  and scrolls the diagram to it (it also switches to the function of the block). The lines of the selected block are
  marked blue in the code, so a click on a block shows its code too. In the code panel the arrow keys go from block
  to block and Enter moves the focus to the block in the diagram. In the viewer of filter_algorithm and quiz
  questions the click marks the block without editing it, Escape removes the mark. While a program runs the clicks
  do nothing and the orange mark of the running block stays. (`blockAt`, `nextBlock` and `revealNode` in
  `codeview.js`; new `tests/codeview.test.mjs`.)

## 2.2.1 – 2026-11-05 (stable)

- **Run and Step do not make the test results old:** a student who edits a copy of an exercise and steps through it
  no longer sees "You changed the algorithm since this run"; only a real change of the algorithm does that
  (`workspace.js`).

## 2.2.0 – 2026-11-05 (stable)

- **The running block is marked in the code too:** during Run and Step the lines of the generated code that belong to
  the current block are highlighted and scrolled into view, in the editor, the viewer of filter_algorithm and quiz
  questions (`generateLines` in `codegen.js` tells the block of every line, `codeview.js` shows and marks them).
- **Matrices as parameters:** a parameter written `m: Integer[,]` (or `Integer[][]`) is a matrix, passed by reference
  like an array and used as `m[i, j]`. Passing an array, a number or a matrix of the wrong kind gives a clear error.
  The generated code supports it in all seven languages (in C the function also gets the numbers of rows and
  columns, in Pascal the matrix has a named type).
- **Do...While shows its F branch:** the line below the condition is labelled F and is marked while running when the
  loop ends, like the F branch of the other conditions.
- **Pascal: Char(s, i) compiles with ToCode:** `Char(s, i)` is now `Copy(s, i + 1, 1)`, a string of one character;
  `s[i + 1]` was a Char, so `ToCode(Char(s, i))` did not compile.
- **CI runs the Pascal test again:** only `fp-compiler` is installed (the `fpc` package took 18 minutes on a slow
  mirror), and a program that does not compile now fails the test instead of skipping it as "no compiler".

## 2.1.0 – 2026-11-04 (stable)

- **Arrows on the connections:** a line that enters a block, the line back to the condition of a loop, the exit of a
  loop and the two branches of an If that meet below it end in an arrowhead (`layout.js` marks the lines, `render.js`
  draws a small triangle, no SVG marker ids). Lines that only run on into another line stay plain. Saved images get
  the arrows when the diagram is opened and inserted again. New `tests/layout.test.mjs`.
- **Names as declared in the generated code:** the interpreter ignores capital letters in names, the languages do not.
  The code now writes every variable, parameter and function the way it was declared (`Suma` also where the diagram
  says `suma`), and knows its type there too (C printed such a Real with `%d`).
- **Save as SVG or PNG:** two new toolbar buttons download all functions of the diagram as one picture, for handouts,
  tests on paper and slides. The PNG is twice the size on screen; the SVG keeps the model like the inserted image.
- **The branch taken is marked while running:** after every condition of an If, While, For or Do...While, Run and
  Step colour the T or F branch the algorithm takes (thicker line, bold label), in the editor, the viewer of
  filter_algorithm and quiz questions. The interpreter reports it with a new `branch` event.

## 2.0.0 – 2026-11-02 (stable)

- **One storage format:** the image keeps only its source, classes and alt text; the model, the options, the solution and
  the tests are only in the SVG (`embed.js`). Images written by 1.x (with `data-algorithm` attributes) are still read. The
  alt text comes from the new `imagealt` string (name, number of functions and blocks).
- **Drag and drop:** blocks are dragged onto a **+** sign with the mouse, a pen or a finger (pointer events, one undo step);
  a finger on the background still scrolls, two fingers zoom. No text selection while dragging.
- **Copy and paste:** Ctrl/Cmd + C, X, V and D copy, cut, paste and duplicate the selected block (system clipboard as JSON,
  with a fallback in memory), **Paste** in the block menu, a **Duplicate** button; Alt + arrow moves the selected block.
- **Context menu:** a right click (or the Menu key, Shift + F10) on a block offers Copy, Cut, Duplicate, Paste below, Delete,
  **Move to…** and **Copy to…**: the + signs are marked and the one clicked (or chosen with Enter) receives the block;
  Escape cancels. A right click on a + sign opens the block menu.
- The dialog asks before Cancel, the X, Escape or a click outside throw away changes; the fields are locked while the
  algorithm runs; array parameters keep their `[]` when the parameter list is edited; larger targets for fingers.
- **Matrices:** Declare has a second size (`size2`); `m[i, j]` and `m[i][j]`; the interpreter checks the number of indexes
  (new error `e.dimensions`) and each index, the size limit counts all elements; code in all seven languages; the variable
  watch shows a matrix as a table; the `.fprg` export refuses a matrix (`fprgmatrix`).
- **Function tests:** a test with `call` runs one function with the inputs as arguments and compares the value it returns
  (`execute(program, {call})`, `callText`). **Comparison options** `ignorecase`, `ignorespaces`, `tolerance` (`sameLine`).
  The tests panel lets the teacher choose what a test runs, and (question type) its weight.
- Generated code fixed: C arrays start from zeros (`memset`), Java writes whole Reals as `7` (`fmt`) and String arrays start
  as `""`, C# writes Reals with a dot whatever the language of the computer, Python `[0] * (n + 1)`.
- New Node tests: storage format, copy and move of blocks, matrices (compiled in C, C++, C#, Java, JavaScript, Pascal,
  Python), function tests, comparison options.

## 1.2.0 – 2026-11-02 (stable)

- **Fixed: diagrams disappeared in forum posts, assignment text and other content that Moodle cleans.** The HTML cleaning
  removes `data:` images and `data-*` attributes. Where the editor has a file area the SVG is now uploaded as a file of the
  text; the options, the solution and the tests are written into the SVG as well (new module `embed.js`), and the image
  gets the classes `tiny_algorithm-image` and `tiny_algorithm-run`, which the cleaning keeps. Without a file area the image
  is a data URI as before. Content saved with an older version keeps its HTML in the database: open the diagram in the
  editor and click **Insert** to store it as a file.
- Renaming a function renames its calls in every expression of the program (names compare without case, text in quotes
  is left alone; nothing changes when the name is invalid or used by another function).
- **CSS classes renamed** from `alg-*` to `tiny_algorithm-*` (frankenstyle). A theme that styled the old classes must use the
  new names.
- Double-click also opens an algorithm image that lost its attributes.

## 1.1.0 – 2026-11-01 (stable)

- **Keyboard:** the blocks of the editor take the focus (one tab stop, roving tabindex). The arrow keys, Home and End move
  between the blocks and the **+** signs; Enter or Space on a **+** opens the block menu, on a block selects it and moves to
  its first field; Enter in a field applies the value and returns to the block; Delete removes the selected block; Escape
  deselects it. The block menu works with the arrow keys, Home, End, Escape and Tab. Undo / redo also with Cmd on a Mac
  and Ctrl+Shift+Z. A hint under the function fields lists the keys (`ui_keyhint`).
- Enter in a field of the editor and in the console input no longer submits the form around the editor (quiz page).
- **Translated error messages:** the interpreter and the expression parser throw `AlgorithmError` with a code and values
  (new `e.*` strings, `ui_e_*` in the language files); `errorText()` shows them in the user's language in the console,
  the code panel and the tests. The `message` stays English, so the PHP interpreter of qtype_algorithm is still compared
  with the browser.
- Arrays are limited to 100000 elements (`MAX_ARRAY_SIZE`, new error `e.arraysize`), the same limit as on the server.
- `fill()` replaces the placeholders in one pass (a value that contains `{name}` is not replaced again).
- The running block has a dark border too, the focused block a dashed one, and the **+** signs more contrast.
- `privacy:metadata` mentions what the browser keeps in its local storage.
- Serbian translations are ekavian (rešenje, vrednost, posle, ocena).

## 1.0.0 – 2026-10-31 (stable)

- **Stable release.**
- **Code generation in C++, JavaScript and Pascal**, next to Python, C, Java and C#. C++ uses `iostream`, `string` and
  `vector`; JavaScript runs with Node.js and reads the input from standard input; Pascal is for Free Pascal
  (`{$mode objfpc}`, a `var` section per function, `repeat … until`, strings from index 1).
- **Fixed:** the generated code lost the parentheses of the expression (`(a + b) * 2` became `a + b * 2`,
  `not (a or b)` became `!a || b`) in every language. Parentheses now follow the operator precedence of the target language.
- **Translation:** the texts of the editor, viewer, workspace and tests panel moved from `amd/src/strings.js` to the language
  files (`ui_*` strings in en, sr_lt, sr_cr) and are loaded through `core/str` by the new `tiny_algorithm/langstrings`
  module, so they can be translated in AMOS. `strings.js` keeps the English texts as a fallback (Fixes #2).
- Every source file has the Moodle GPL boilerplate (Fixes #1).
- The tests compile and run the generated C++, JavaScript and Pascal programs and compare them with the interpreter;
  the GitHub workflow runs the Node tests (with .NET and Free Pascal).

## 0.5.2 – 2026-10-28 (alpha)

- Tests: a line with only `""` in the inputs is an empty value, so a test can enter an empty text.
- After the student changes the algorithm, the last test results are greyed out with a note to test again.
- C code: string assignment uses `strcpy`, and a joined string (`r = r & c`) is formatted with `snprintf` first.
- `tests` module: `runProgram` also returns the output written after the last input; `checkedOutput` compares only that part
  and/or only the numbers in it (`runTests`, `computeExpected`, `TestsPanel` take the same `check` option). Used by
  qtype_algorithm 0.3.0, which also uses the new `hiddenOption` and `onChange` of the teacher's test list.

## 0.5.1 – 2026-10-28 (alpha)

- Flowgorithm string functions: **`Char(s, i)`** returns the character at index `i` (from 0), **`ToChar(n)`** the character
  with code `n`, **`ToCode(s)`** the code of the first character. Python, C, Java and C# code uses them too.
  `Char(n)` with one argument still means `ToChar(n)`, so older diagrams keep working.
- `Char` with an index outside the string and `ToCode` of an empty string stop the run with an error, as in Flowgorithm.

## 0.5.0 – 2026-10-28 (alpha)

- **Students can edit and test** a diagram in any content (Page, Text and media area, Book, Lesson…) when the teacher ticks
  *Students can edit and test the algorithm*. Students get an **Edit** button for their own copy (kept in their browser),
  **Restore original**, **Full screen** and, when allowed, **Show solution** (new `workspace` module).
- **Tests**: the teacher enters only the inputs (one value per line); the expected outputs are computed from the teacher's
  solution. Students run the tests and see ✓/✗ with the expected and actual output side by side and the first different line
  highlighted (new `tests` module, Node tests in `tests/tests.test.mjs`).
- **Starting template**: students can start from a separate template (empty, or copied from the solution) instead of the
  solution. The dialog has the tabs *Solution*, *Starting template* and *Tests*.
- New attributes: `data-algorithm-edit`, `data-algorithm-solution`, `data-algorithm-tests`, `data-algorithm-showsolution`.
  Diagrams without them behave as before.
- `AlgorithmEditor.setProgram()` (undoable).

## 0.4.0 – 2026-10-16 (alpha)

- Supports **Moodle 4.5 LTS** (`requires` lowered to 4.5, `supported` 4.5 – 5.3); tested on 4.5, 5.0 – 5.3.
- Moodle coding standard: phpcs, ESLint and stylelint report no problems; GitHub Actions (moodle-plugin-ci) added.
- New README and `description.html` for the Moodle plugins directory.
- **Serbian Cyrillic (sr_cr)** language files and UI strings; the UI picks Latin or Cyrillic from the Moodle language.

## 0.3.0 – 2026-10-17 (alpha)

- **Variable watch** panel (editor and reader view): shows the value of every variable at each step, highlights values that
  changed, and truncates long arrays.
- The code panel in the reader view can be **hidden or shown** with a button that remembers the choice; on a narrow content area
  it moves below the diagram (layout follows the width of the content, not of the screen).
- Per-diagram author options in the dialog: **Show generated code** and **Show variable watch** (`data-algorithm-code="0"` and
  `data-algorithm-watch="0"` hide them, for example in quiz questions that would reveal the answer).
- `AlgorithmEditor` gets an `onChange` callback (used by `qtype_algorithm`).
- The viewer styles moved from `filter_algorithm` to this plugin, next to the runner that builds the markup.

## 0.2.0 – 2026-10-16 (alpha)

- Code generation for **C#** (compiled and run in the tests when the .NET SDK is available).
- The reader view (`runner`) shows the generated code next to the diagram, with a language selector (Python, C, Java, C#),
  a Copy button and a **Code** button that hides or shows the panel.

## 0.1.0 – 2026-10-16 (alpha)

- Visual flowchart editor in TinyMCE (declare, assign, input, output, if, for, while, do…while, call, return, comment;
  several functions; undo / redo).
- Interpreter with console, input prompts, Run / Step / Stop, highlighting and an infinite-loop guard.
  Case-insensitive variable names and multi-name declarations, as in Flowgorithm.
- Flowgorithm `.fprg` import and export (real file format).
- Code generation for Python, C and Java.
- Zoom (−, +, 100%, Fit, Ctrl + mouse wheel).
- Long and multi-line comment blocks are wrapped.
- Diagrams are inserted as SVG images that keep their model (`data-algorithm`) and can be edited again by double-click.
- **Interactive** option (`data-algorithm-run`) for the companion filter `filter_algorithm`.
- English and Serbian (Latin) strings.
