// This file is part of Moodle - http://moodle.org/
//
// Moodle is free software: you can redistribute it and/or modify
// it under the terms of the GNU General Public License as published by
// the Free Software Foundation, either version 3 of the License, or
// (at your option) any later version.
//
// Moodle is distributed in the hope that it will be useful,
// but WITHOUT ANY WARRANTY; without even the implied warranty of
// MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
// GNU General Public License for more details.
//
// You should have received a copy of the GNU General Public License
// along with Moodle.  If not, see <http://www.gnu.org/licenses/>.

/**
 * UI strings of the editor widget. In Moodle they come from the language files (ui_* strings of tiny_algorithm, loaded by
 * tiny_algorithm/langstrings); the English table below is the fallback that keeps the widget and its tests working
 * without Moodle.
 *
 * @module tiny_algorithm/strings
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
export const STR = {
    en: {
        reset: 'Reset', showcode: 'Show code', hidecode: 'Hide code', variables: 'Variables', showwatch: 'Show variables',
        hidewatch: 'Hide variables', watchempty: 'Run or step the algorithm to see the variables.', zoomin: 'Zoom in',
        zoomout: 'Zoom out', zoomreset: 'Reset zoom (100%)', fit: 'Fit', undo: 'Undo', redo: 'Redo', run: 'Run', step: 'Step',
        stop: 'Stop', addfn: '+ Function', delfn: '− Function',
        'import': 'Import .fprg', 'export': 'Export .fprg', exportsvg: 'Save as SVG', exportpng: 'Save as PNG',
        exportwebm: 'Save run as video (WebM)', exportwebmnosupport: 'Video recording is not supported in this browser.',
        importsvg: 'Import .svg', importedsvg: 'Algorithm imported from the SVG file.',
        importother: 'Import draw.io / Scratch',
        importeddrawio: 'Algorithm imported from the draw.io file.',
        importedscratch: 'Algorithm imported from the Scratch project.',
        importnoflow: 'No flowchart was found in this file.',
        importnoscratch: 'No script was found in this Scratch project.',
        importdrawionolabel: 'The decision "{text}" has no Yes / No labels on its arrows; the first arrow is taken as Yes.',
        importdrawiomanyedges: 'The box "{text}" has more than one arrow out; only the first is followed.',
        importdrawiotoobig: 'The flowchart is too tangled to read completely; the rest is left out.',
        importscratchskipped: 'The Scratch block {block} has no counterpart; it is left as a comment.',
        importscratchscripts: 'Only the scripts under the green flag and the My Blocks are imported; other scripts are skipped.',
        svgnomodel: 'This SVG file has no algorithm. Only an SVG saved with Save as SVG can be imported.',
        copyimage: 'Copy image', copiedimage: 'Image copied to clipboard.',
        templates: 'Templates…', 'templates_title': 'Algorithm Templates',
        'templates_all': 'All', 'templates_linear': 'Linear', 'templates_branching': 'Branching',
        'templates_loops': 'Loops', 'templates_arrays': 'Arrays', 'templates_recursion': 'Recursion',
        'templates_records': 'Records',
        loadtemplate: 'Load template', confirmtemplate: 'Loading a template will replace the current diagram. Continue?',
        loadedtemplate: 'Template loaded.',
        opencodelab: 'Open in CodeLab',
        codelabcopied: 'Code prepared for CodeLab: a new CodeLab example in this editor starts from it ' +
            '(also copied to the clipboard).',
        copy: 'Copy', download: 'Download', speed: 'Speed',
        console: 'Console', code: 'Code',
        codehint: 'Click a line of the code to find its block in the diagram; the arrow keys go from block to block.',
        'function': 'Function', name: 'Name',
        params: 'Parameters (a: Integer, b: Real[], m: Integer[,])',
        returns: 'Return type', hint: 'Click a + to insert a block, click a block to edit it.',
        keyhint: 'Keyboard: the arrow keys move between the blocks and the + signs, Enter edits or inserts, ' +
            'Delete removes the selected block, Alt + arrow moves it, Ctrl + C, X, V and D copy, cut, paste and duplicate it, ' +
            'Escape cancels. With the mouse or a finger, drag a block onto a + sign to move it.',
        up: 'Up', down: 'Down', 'delete': 'Delete', duplicate: 'Duplicate', paste: 'Paste', cut: 'Cut',
        moveto: 'Move to…', copyto: 'Copy to…', placehint: 'Click the + sign where the block should go (Escape cancels).',
        imported: 'Flowgorithm file imported.', stopped: 'Stopped.',
        fprgmatrix: 'Flowgorithm files cannot hold matrices (arrays with two sizes), so the algorithm was not exported.',
        fprgrecord: 'Flowgorithm files cannot hold records, so the algorithm was not exported.',
        fprginvalid: 'This is not a valid XML file.', fprgmismatch: 'The XML file is broken near the element <{name}>.',
        fprgnotflowgorithm: 'This is not a Flowgorithm file.', fprgnofunctions: 'The Flowgorithm file has no functions.',
        fprgtoolarge: 'The file is too large or too deeply nested.', fprgskipped: 'Unsupported element <{name}> was skipped.',
        fprgreturn: 'Flowgorithm returns a value only at the end of a function: the Return blocks of {name} that are not ' +
            'the last step became assignments, so the function goes on after them.',
        fprgswitch: 'Flowgorithm has no Switch block; exported as nested If blocks.',
        fprgbreak: 'Flowgorithm has no Break and Continue blocks; they were left out.',
        fprgbuiltin: 'Flowgorithm does not have these functions: {names}.',
        finished: 'Program finished.', error: 'Error',
        'f.name': 'Name', 'f.varType': 'Type', 'f.size': 'Array size (empty = single value)',
        'f.size2': 'Second size (matrix: columns; empty = array)', 'f.target': 'Variable',
        'f.expr': 'Expression', 'f.newline': 'New line', 'f.cond': 'Condition', 'f.variable': 'Variable', 'f.start': 'From',
        'f.end': 'To', 'f.step': 'Step', 'f.text': 'Text',
        'b.declare': 'Declare', 'b.assign': 'Assign', 'b.input': 'Input', 'b.output': 'Output', 'b.if': 'If',
        'b.switch': 'Switch',
        'b.for': 'For', 'b.while': 'While', 'b.dowhile': 'Do … While', 'b.call': 'Call', 'b.return': 'Return',
        'b.comment': 'Comment', 'b.break': 'Break', 'b.continue': 'Continue',
        noreturn: '{name} may end without Return: a call of it then has no value.',
        unreachable: 'Blocks after a Break, Continue or Return never run: {count}.', runinputs: 'Step with this input',
        diagram: 'Diagram', pseudocode: 'Pseudo-code', note: 'Comment', addnote: 'Add a comment',
        comments: 'Comments', showcomments: 'Show all comments', hidecomments: 'Hide the comments',
        codelock: 'Students see only this language',
        'b.open': 'Open',
        'b.read': 'Read',
        'b.write': 'Write',
        'b.close': 'Close',
        'f.file': 'File name',
        'f.mode': 'Mode',
        'o.read': 'Read',
        'o.write': 'Write (a new file)',
        'o.append': 'Append (add at the end)',
        'o.closeread': 'The file open for reading',
        'o.closewrite': 'The file open for writing',
        'files': 'Files',
        'filesnew': 'New file',
        'filesupload': 'Upload a text file',
        'filesdelete': 'Delete',
        'filesname': 'File name',
        'filesempty': 'No files yet. A file the algorithm reads must be here.',
        'fileswritten': 'Written by the algorithm',
        'filesdownload': 'Download',
        'pcopen': 'OPEN',
        'pcread': 'READ',
        'pcwrite': 'WRITE',
        'pcclose': 'CLOSE',
        'pcforread': 'FOR READING',
        'pcforwrite': 'FOR WRITING',
        'pcforappend': 'FOR APPENDING',
        'b.forward': 'Forward',
        'b.turn': 'Turn',
        'b.pen': 'Pen',
        'b.home': 'Home',
        'b.clear': 'Clear',
        'f.distance': 'Distance',
        'f.pen': 'Pen',
        'f.angle': 'Angle (degrees)',
        'f.rotate': 'Direction',
        'f.color': 'Colour',
        'o.down': 'Down (draws a line)',
        'o.up': 'Up (only moves)',
        'o.right': 'Right',
        'o.left': 'Left',
        'c.black': 'Black',
        'c.gray': 'Grey',
        'c.red': 'Red',
        'c.orange': 'Orange',
        'c.yellow': 'Yellow',
        'c.green': 'Green',
        'c.cyan': 'Cyan',
        'c.blue': 'Blue',
        'c.purple': 'Purple',
        'c.brown': 'Brown',
        'turtle': 'Drawing',
        'turtlelimit': 'Only the first {max} lines are drawn.',
        'pcforward': 'FORWARD',
        'pcturn': 'TURN',
        'pcleft': 'LEFT',
        'pcright': 'RIGHT',
        'pcpen': 'PEN',
        'pcpenup': 'PEN UP',
        'pchome': 'HOME',
        'pcclear': 'CLEAR',
        'exprhelp': 'Operators and functions',
        'helpoperator': 'Operator',
        'helpfunction': 'Function',
        'helpmeaning': 'Meaning',
        'helpexample': 'Example',
        'helpresult': 'Result',
        'helpnotes': 'Indexes start from 0: a[0] is the first element of an array and m[i, j] an element of a ' +
            'matrix. Capital and small letters are the same in the names of variables and functions. Text ' +
            'is written between quotation marks. The call Append(a, v) adds the value v at the end of the array a; ' +
            'a Declare block with the size 0 makes an empty array.',
        'redeclared': 'In {name} these variables are declared more than once: {names}. A second Declare makes a new ' +
            'variable, and the old value is lost.',
        'h.arith': 'Addition, subtraction, multiplication and division (/ can give a real number)',
        'h.power': 'Power',
        'h.mod': 'Remainder of a division',
        'h.join': 'Joins text and values',
        'h.compare': 'Equal, not equal, less, less or equal, greater, greater or equal; the result is true or false',
        'h.logic': 'Logical not, and, or (also !, && and ||)',
        'h.abs': 'Absolute value',
        'h.sqrt': 'Square root',
        'h.round': 'Rounds to the nearest whole number',
        'h.int': 'Whole part of a number (the decimals are dropped)',
        'h.floorceil': 'Rounds down and rounds up',
        'h.random': 'A random whole number from 0 to n - 1',
        'h.trig': 'Sine, cosine and tangent of an angle in radians',
        'h.arc': 'Inverse functions, the angle in radians',
        'h.log': 'Natural logarithm, logarithm to base 10, and e to the power x',
        'h.pi': 'The number pi',
        'h.sgn': 'Sign of a number: -1, 0 or 1',
        'h.len': 'Number of characters of a text, or of elements of an array',
        'h.char': 'Character of a text at index i (from 0)',
        'h.code': 'Code of a character, and the character with a code',
        'h.convert': 'Text to an Integer or a Real number, and a value to text',
        'h.tofixed': 'A number as text with d decimals',
        'h.isnumeric': 'Is the text a number?',
        textdescription: 'Text description',
        pcrecord: 'RECORD', pcendrecord: 'END RECORD',
        pcfunction: 'FUNCTION', pcendfunction: 'END FUNCTION', pcdeclare: 'DECLARE', pcinput: 'INPUT', pcoutput: 'OUTPUT',
        pcif: 'IF', pcthen: 'THEN', pcelse: 'ELSE', pcendif: 'END IF', pcwhile: 'WHILE', pcendwhile: 'END WHILE',
        pcrepeat: 'REPEAT', pcfor: 'FOR', pcfrom: 'FROM', pcto: 'TO', pcstep: 'STEP', pcendfor: 'END FOR', pccall: 'CALL',
        pcreturn: 'RETURN', pcbreak: 'EXIT LOOP', pccontinue: 'NEXT ROUND',
        resume: 'Continue', breakpoint: 'Set a breakpoint', breakpointoff: 'Remove the breakpoint',
        breakpointset: 'Breakpoint set', breakpointremoved: 'Breakpoint removed',
        breakpointhit: 'Stopped at a breakpoint: {block}', stepannounce: 'Step {step}: {block}',
        stepchanged: 'Changed: {vars}.',
        lockedlabel: 'locked',
        statusrunning: 'Running · step {step}', statuspaused: 'Paused · step {step}', statusdone: 'Finished · {step} steps',
        stepback: '◀ Back', stepbackhint: 'Step back (F8): repeats the run up to the step before',
        timeline: 'Timeline of the run', timelinestep: 'Step {step} of {total}',
        complexity: 'Complexity…', compare: 'Compare…',
        makeexercise: 'Make an exercise…', exkind: 'Kind', exparsons: 'Arrange the blocks (Parsons)', exgaps: 'Fill the gaps',
        exwrong: 'Wrong blocks to add', exother: 'Other wrong blocks', excheck: 'Offer Check order',
        exgapcount: 'Number of gaps', exfields: 'Or choose the fields to empty; then every student gets the same gaps.',
        exstart: 'from', exend: 'to', expreview: 'Preview: what a student may get', exshuffle: 'Show another student',
        exinsert: 'Insert into the page', excopy: 'Copy for a question',
        excopied: 'Copied. In the form of the Algorithm question press Paste exercise.',
        cmptitle: 'Compare two algorithms',
        cmpintro: 'Both algorithms run on the same input. Compare how much work each one does and what it writes.',
        cmpother: 'Compare with', cmpinputs: 'Input values (one per line)', cmprun: 'Compare', cmpthis: 'This algorithm',
        cmpsteps: 'Steps', cmpdecisions: 'Decisions', cmpwrites: 'Writes to arrays', cmpstep: 'Step',
        cmplockstep: 'After the same number of steps:', cmpstepof: 'step {n} of {max}',
        cmpsame: 'Both algorithms write the same output.', cmpdiff: 'The outputs are different (or one of the runs failed).',
        cmperror: 'Error: {error}',
        cmpplay: 'Play race', cmppause: 'Pause', cmpnext: 'Next step', cmpreset: 'Reset',
        cmpspeed: 'Speed', cmpswaps: 'Swaps', cmpdone: 'Finished at step {n}',
        cxchart: 'Steps for each size n, with the curves n, n log n and n²',
        cxcompare: 'Compare with',
        cxerror: 'With n = {n} the algorithm stopped with an error.',
        cxfailed: 'stopped',
        cxfewsizes: 'Enter at least two sizes, for example 10, 20, 50.',
        cxinput: 'the first value it reads',
        cxintro: 'The algorithm runs once for each size n and its steps are counted. The values it reads after n are ' +
            'random numbers, always the same.',
        cxlimit: 'With n = {n} it needs more than {max} steps, so the measuring stopped there.',
        cxlooks: '{name}: the steps grow like {growth}.',
        cxmeasure: 'Measure',
        cxnocompare: 'nothing',
        cxnosize: 'The algorithm has no size n: it reads no value and has no Assign of a whole number such as n = 8.',
        cxnote: 'All steps are counted, also those that fill or print the arrays. The grey curves start at the first ' +
            'point of this algorithm.',
        cxo1: 'O(1)',
        cxologn: 'O(log n)',
        cxon: 'O(n)',
        cxon2: 'O(n²)',
        cxon3: 'O(n³)',
        cxonlogn: 'O(n log n)',
        cxprogress: '{name}: measuring n = {n}…',
        cxsize: 'n is',
        cxsizes: 'Sizes n',
        cxsteps: 'steps',
        cxthis: 'This algorithm',
        cxtitle: 'Complexity: steps for each size n',
        cxunknown: '{name}: too few sizes to say how the steps grow.',
        cxvariable: 'the value of {name} (now {value})',
        importcode: 'Code to diagram…',
        ciarea: 'Python code',
        ciintro: 'Paste Python code and make a flowchart from it: def, input(), print(), if / elif / else, while, for ' +
            '… in range(), lists and matrices. Lines that have no block become comments.',
        cimake: 'Make the diagram',
        ciempty: 'No blocks could be made from this code.',
        ciconfirm: 'The diagram is replaced by the one made from the code (Undo brings it back). Continue?',
        cidone: 'The diagram was made from the code: {blocks} blocks.',
        ciwarnings: 'These lines have no block and became comments in the diagram:',
        ciline: 'Line {line}: {text}',
        parsonstask: 'Put the given blocks in the right order, inside the right loops and branches, so the algorithm ' +
            'passes the tests. Some blocks may not belong.',
        parsonshint: 'Drag a block onto a + sign, or select it and choose Move to. Delete the blocks that do not belong ' +
            '(Undo brings one back).',
        classwork: 'Class work',
        classtitle: 'Class work: the copies of this exercise',
        classcount: 'Students: {count}',
        classempty: 'No student has changed this exercise yet.',
        classerror: 'The copies could not be loaded.',
        classhide: 'Hide the names (projector)',
        classloading: 'Loading…',
        classnote: 'Refreshed every {seconds} s. Click a diagram to show it large and run it.',
        classstudent: 'Student {n}',
        classtests: 'Tests {passed}/{total}',
        classanswers: 'Answers',
        classanalysis: 'Analysis',
        classtitlequiz: 'Class work: the answers to this question',
        classemptyquiz: 'No student has answered this question yet.',
        anaerror: 'The analysis could not be loaded.',
        anaempty: 'There are no answers to analyse yet.',
        anasummary: 'Answers analysed: {count}; graded: {graded}; failing at least one test: {failing}.',
        anablocks: 'Median number of blocks: {answers} (the solution has {solution}). Median steps in all tests together: {steps}.',
        ananorun: 'Answers that end with an error in every test: {count}.',
        anaefficiency: 'Answers that are not efficient enough: {count}.',
        anaother: 'Answers to another version of the question, left out: {count}.',
        anagrades: 'Grades',
        anagradebar: '{from}–{to} %: {count}',
        anatests: 'Tests',
        anatest: 'Test',
        anainputs: 'Inputs or call',
        anapassed: 'Passed',
        anafailed: 'Failed',
        anaerrors: 'Errors',
        anawrong: 'Most frequent wrong outputs',
        anacount: 'Answers',
        anaemptyoutput: '(no output)',
        anatimes: '{count}×',
        anatesterrors: 'Ended with an error: {count}',
        anahidden: 'hidden',
        anastructures: 'Missing required structures',
        anaclusters: 'Solution clusters (similar structures)', anaclusterstrategy: 'Structure',
        anaclusteridentical: 'same structure',
        anaheat: 'Blocks of the solution that wrong answers miss',
        anaheatnote: 'The darker a block, the more wrong answers have fewer blocks of its kind in its place ' +
            '(in the same loops and branches); names and texts are not compared. Hover over a block for the share.',
        anaheatitem: '{block}: missing in {percent} of the wrong answers',
        ananone: 'Every wrong answer has the blocks of the solution.',
        anacsv: 'Download CSV',
        anarefresh: 'Refresh',
        gapstask: 'Fill the gaps: the blocks are given and stay in place. ' +
            'Select a block with a blank (___) and type what is missing.',
        gapshint: 'Only the blanks (___) of the marked blocks can be typed; the blocks cannot be added, moved or deleted.',
        gapsfield: 'Type the missing part.',
        printpage: 'Print / save as PDF',
        printdiagram: 'Diagram',
        printcode: 'Code',
        arrayshape: 'Draw as',
        shapebars: 'Bars',
        shapestack: 'Stack',
        shapequeue: 'Queue',
        shapetree: 'Tree (heap)',
        lock: 'Lock',
        unlock: 'Unlock',
        lockedhint: 'This block is given by the teacher (padlock) and cannot be changed, moved or deleted. ' +
            'You can add blocks before, after and inside it.',
        checkorder: 'Check order',
        checkquality: 'Check test quality',
        muttitle: 'Test quality (mutation testing)',
        mutscore: 'Test quality: {score}% ({killed} of {total} small bugs caught)',
        mutallcaught: 'Great! Your tests caught every tested mutation.',
        mutsurvived: '{count} small mutations passed all tests — consider adding boundary tests:',
        mutnotests: 'Add at least one test first to check test quality.',
        orderresult: 'Blocks in their place: {placed} of {total}. The marked blocks are not where they belong.',
        orderdone: 'Every block is in its place.',
        strictinit: 'Strict: a variable must get a value before it is used (as in C, C++, Java)',
        switchcases: 'Cases', addcase: 'Add case', switchdefault: 'Default',
        noinitwarn: 'In {name} these variables may be used before they get a value: {names}. ' +
            'Here they start as 0 or empty; in C or C++ their value would be unknown.',
        noinitwarnstrict: 'In {name} these variables may be used before they get a value: {names}. ' +
            'With strict initialization the algorithm stops there.',
        ordererror: 'The order could not be checked.',
        arrays: 'Arrays', arraysempty: 'The arrays appear here when the algorithm runs or steps.',
        calltree: 'Call tree',
        calltreeempty: 'The calls of the functions appear here as a tree when the algorithm runs or steps.',
        calltreesummary: 'Calls: {calls} · repeated: {repeated} · deepest: {depth}',
        calltreemore: '{count} more calls are not drawn',
        calltreememo: 'Remember results (fade the calls a memory would skip)',
        calltreememosaved: 'a memory would skip {saved} calls',
        arraycut: 'Only the first {shown} of {length} elements are shown.', arrayvalues: '{name}: {values}',
        arrayrange: 'Range {low} to {high}: elements {from} to {to}',
        arraycounts: 'Comparisons: {compares} · Swaps: {swaps} · Element reads: {reads} · Element writes: {writes}',
        outline: 'Outline',
        outlinehint: 'The algorithm as a tree: arrow keys move, Right opens and Left closes a part, ' +
            'Enter shows the block in the diagram.',
        outlinefunction: 'Function {name}',
        outlinethen: 'Then (true)',
        outlineelse: 'Else (false)',
        scoutline: 'Outline of the algorithm (a tree for screen readers)',
        outputannounce: 'Output: {text}',
        statusstopped: 'Stopped · step {step}', statuserror: 'Error · step {step}', showblock: 'Show the block',
        callstack: 'Calls running now', inputhintinteger: 'Enter a whole number, for example 4.',
        inputhintreal: 'Enter a number, for example 2.5.', inputok: 'Confirm the value', inputhintboolean: 'Enter true or false.',
        file: 'File',
        sound: 'Sound', soundhint: 'Short quiet tones for a step, an error and the end of a run',
        slow: 'Slow',
        fast: 'Fast',
        trace: 'Trace table',
        traceempty: 'Run or step the algorithm first; the trace table shows its last run.',
        traceblock: 'Block',
        traceoutput: 'Output',
        tracecsv: 'Download CSV',
        tracecut: 'The first {max} steps of the run; a row selects its block.',
        tracesteps: '{count} steps; a row selects its block.',
        close: 'Close',
        deleted: 'Block deleted.',
        emptyhint: 'Click a + to add the first block.',
        shortcuts: 'Keyboard shortcuts',
        scrun: 'Run, or continue after a pause',
        scstep: 'One step',
        scstepback: 'One step back',
        scbreakpoint: 'Set or remove a breakpoint on the selected block',
        scmove: 'Move between the blocks and the + signs',
        scedit: 'Edit the block, or insert a block at a + sign',
        scmoveblock: 'Move the selected block up or down',
        scclipboard: 'Copy, cut, paste and duplicate blocks',
        scdelete: 'Delete the selected block',
        scundo: 'Undo and redo',
        scescape: 'Close a menu, a dialog or a hint',
        scshortcuts: 'This list',
        scmouse: 'With the mouse or a finger: drag a block onto a + sign to move it; a right click (or a long press) opens ' +
            'the menu of a block.',
        edit: 'Edit', done: 'Done editing', resetwork: 'Restore original',
        resetconfirm: 'Discard your changes and restore the original algorithm?', modified: 'Your version',
        workfromserver: 'Your newer version from another device was loaded.',
        records: 'Records…', recordstitle: 'Record types', recordname: 'Name', recordfields: 'Fields (name: Type, …)',
        recordadd: '+ Record', recordapply: 'Apply',
        recordsnote: 'A record keeps several values under one name, for example Student with the fields name: String, ' +
            'avg: Real. Declare a variable or an array of the type Student and use s.name or a[i].avg. A field has the type ' +
            'Integer, Real, String or Boolean.',
        aiexplain: 'Explain with AI', aitesthint: 'Hint from AI', aithinking: 'Asking the AI…',
        aiwarning: 'Answer of the AI: it can be wrong, and it does not give the solution.',
        aierror: 'The AI could not answer: {message}',
        fullscreen: 'Full screen', exitfullscreen: 'Exit full screen', showsolution: 'Show solution',
        hidesolution: 'Hide solution', solutionconfirm: "Show the teacher's solution?", solution: 'Solution', tests: 'Tests',
        runcode: 'Run the code',
        runcodehint: 'Run this program with CodeLab on the server and compare its output with the run of the diagram.',
        runcodeinput: 'Input of the program (one value per line)',
        runtests: 'Test', testcase: 'Test {n}', passed: '{passed} of {total} tests passed', inputs: 'Input',
        inputshint: 'One value per line, "" for an empty value',
        testtype: 'What the test runs', testio: 'Algorithm: inputs → output',
        testcall: 'Function {name}: arguments → returned value', arguments: 'Arguments',
        argumentshint: 'Values of the arguments, e.g. 2, 3 or one per line; an array [1, 2, 3], a matrix [[1, 2], [3, 4]]',
        weight: 'Weight',
        expected: 'Expected output', actual: 'Your output', noinputs: '(no input)',
        stale: 'You changed the algorithm since this run. Test again.',
        hiddentest: 'Hidden from students', manualexpected: 'Type the expected output',
        addtest: '+ Test', refreshexpected: 'Compute expected outputs',
        notests: 'No tests yet. Enter the inputs; the expected outputs are computed from the solution.',
        noinput: 'The algorithm asks for more input than the test provides.', difffirst: 'First difference in line {n}.',
        diffwrong: 'Line {n} should be "{expected}", but the block "{block}" wrote "{got}".',
        diffextra: 'The block "{block}" wrote line {n} ("{got}"), but no more output was expected.',
        diffmissing: 'The algorithm ended after "{block}" without writing line {n} ("{expected}").',
        diffvars: 'Values before that block: {vars}',
        insertblock: 'Insert block', passmark: 'Passed', failmark: 'Failed',
        solutionfails: 'The solution fails on test {n}: {error}',
        'e.unterminated': 'Unterminated string', 'e.badchar': "Unexpected character '{c}'", 'e.expected': "Expected '{op}'",
        'e.unexpectedend': 'Unexpected end of expression', 'e.unexpected': "Unexpected '{token}'",
        'e.charindex': 'Char: index {index} is outside the string "{text}"', 'e.tocodeempty': 'ToCode: empty string',
        'e.assigninteger': "Cannot assign '{value}' to Integer {name}",
        'e.assignreal': "Cannot assign '{value}' to Real {name}",
        'e.assignboolean': "Cannot assign '{value}' to Boolean {name}",
        'e.notdeclared': "Variable '{name}' is not declared", 'e.notarray': "'{name}' is not an array",
        'e.noinit': "Variable '{name}' has no value yet (give it a value before using it)",
        'e.noinitelement': "Element {name}[{index}] has no value yet (give it a value before using it)",
        'e.noinitfield': "Field {name} has no value yet (give it a value before using it)",
        'e.badrecord': "The record type '{name}' is not valid (a name, and fields with names and the types Integer, Real, " +
            "String or Boolean)",
        'e.unknowntype': "Unknown type '{type}'", 'e.notrecord': "'{name}' is not a record",
        'e.recordmatrix': 'A matrix cannot hold records of the type {type}; use an array of records',
        'e.nofield': "The record {record} has no field '{name}'",
        'e.assignrecord': "Cannot assign '{value}' to {name}: it needs a record of the type {type}",
        'e.recordvalue': 'A record cannot be stored in {name} of the type {type}',
        'e.recordop': 'Records cannot be compared or used with {op}; use their fields',
        'e.inputrecord': 'Input cannot fill the whole record {name}; read its fields one by one',
        'e.indexrange': "Index {index} out of range for '{name}'", 'e.divzero': 'Division by zero',
        'e.badoperator': 'Bad operator {op}', 'e.unknownfunction': "Unknown function '{name}'",
        'e.badexpression': 'Bad expression', 'e.badtarget': 'Invalid assignment target',
        'e.steplimit': 'Step limit exceeded (possible infinite loop)', 'e.invalidinput': "'{text}' is not a valid {type}",
        'e.forstepzero': 'For loop step cannot be 0', 'e.argcount': "Function '{name}' expects {count} argument(s)",
        'e.arraysize': 'Array size {size} is larger than {max}',
        'e.dimensions': 'The number of indexes for {name} must be {count}',
        'e.calldepth': 'Too many nested function calls (more than {max}). ' +
            'Does the recursion have a stop condition that is reached?',
        'e.outputlimit': 'The output is longer than {max} characters',
        'e.stringlimit': 'A string is longer than {max} characters',
        'e.filenotfound': "There is no file '{name}'",
        'e.noreadfile': 'No file is open for reading',
        'e.nowritefile': 'No file is open for writing',
        'e.fileend': "The file '{name}' has no more lines",
        'e.memorylimit': 'The arrays have more than {max} elements in all',
        'e.notinloop': '{block} can only be inside a loop',
        'e.argshape': 'The value for {name} does not fit the parameter (a single value, an array or a matrix with rows of ' +
            'the same length)',
    },
};

/** Strings loaded from Moodle (key without the ui_ prefix => text). */
let loaded = {};

/**
 * Language string identifier in lang/<lang>/tiny_algorithm.php for a widget key ('f.name' => 'ui_f_name').
 *
 * @param {string} key widget key
 * @returns {string}
 */
export const langKey = (key) => `ui_${key.replace(/\./g, '_')}`;

/**
 * Use these strings instead of the English fallback.
 *
 * @param {Object} strings widget key => text
 */
export const setStrings = (strings) => {
    loaded = {...loaded, ...strings};
};

/**
 * Fill {$a->name} (Moodle) and {name} placeholders.
 *
 * @param {string} text string with placeholders
 * @param {Object} values name => value
 * @returns {string}
 */
export const fill = (text, values = {}) => text.replace(/\{(?:\$a->)?(\w+)\}/g,
    (m, k) => (Object.prototype.hasOwnProperty.call(values, k) ? String(values[k]) : m));

/**
 * Text of a widget string. The language is the one Moodle loaded for the user (the second argument is kept for older
 * callers and ignored).
 *
 * @param {string} key widget key
 * @param {string|Object} [values] placeholder values (a language code from older callers is ignored)
 * @returns {string}
 */
export const t = (key, values) => {
    const text = loaded[key] ?? STR.en[key] ?? key;
    return values && typeof values === 'object' ? fill(text, values) : text;
};

/**
 * An error that stops the algorithm. The message is always English (the PHP interpreter in qtype_algorithm throws the
 * same messages); errorText() shows it in the user's language.
 */
export class AlgorithmError extends Error {
    /**
     * @param {string} code key of the e.* string
     * @param {Object} [values] placeholder values
     */
    constructor(code, values = {}) {
        super(fill(STR.en[`e.${code}`], values));
        this.code = code;
        this.values = values;
    }
}

/**
 * The message of an error in the user's language.
 *
 * @param {Error} err error thrown while parsing or running an algorithm
 * @returns {string}
 */
export const errorText = (err) => (err instanceof AlgorithmError ? t(`e.${err.code}`, err.values) : err.message);
