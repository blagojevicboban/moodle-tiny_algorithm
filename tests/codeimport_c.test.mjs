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
 * Tests for C / C++ / Java / C# Code to diagram import (codeimport_c.js).
 *
 * @copyright  2026 Boban Blagojević
 * @license    http://www.gnu.org/copyleft/gpl.html GNU GPL v3 or later
 */
import test from 'node:test';
import assert from 'node:assert/strict';
import {detectCodeLang, importCFamily} from '../amd/src/codeimport_c-lazy.js';
import {runSync} from '../amd/src/interpreter.js';
import {generate} from '../amd/src/codegen.js';
import {TEMPLATES} from '../amd/src/templates-lazy.js';

test('detectCodeLang distinguishes Python from C/C++/Java/C#', () => {
    assert.equal(detectCodeLang('n = int(input())\nfor i in range(n):\n    print(i)'), 'python');
    assert.equal(detectCodeLang('#include <stdio.h>\nint main() { printf("Hi\\n"); }'), 'c');
    assert.equal(detectCodeLang('using namespace std;\nint main() { int x; cin >> x; cout << x << endl; }'), 'c');
    assert.equal(detectCodeLang('public class Main { public static void main(String[] args) { System.out.println(1); } }'), 'c');
    assert.equal(detectCodeLang('class Program { static void Main() { Console.WriteLine(42); } }'), 'c');
});

test('C program with scanf, for loop, switch and printf runs identically', () => {
    const src = `
#include <stdio.h>
int main(void) {
    int n, i, s = 0;
    scanf("%d", &n);
    for (i = 1; i <= n; i++) {
        switch (i % 2) {
            case 0:
                s += i;
                break;
            default:
                break;
        }
    }
    printf("Sum = %d\\n", s);
    return 0;
}
`;
    const res = importCFamily(src);
    assert.equal(res.warnings.length, 0);
    assert.equal(runSync(res.program, ['6']), 'Sum = 12\n');
});

test('C++ program with cin, cout, vector and function runs identically', () => {
    const src = `
#include <iostream>
#include <vector>
using namespace std;

int sq(int x) {
    return x * x;
}

int main() {
    int n;
    cin >> n;
    vector<int> a(n);
    int i;
    for (i = 0; i < n; i++) {
        a[i] = sq(i + 1);
    }
    cout << a[n - 1] << endl;
    return 0;
}
`;
    const res = importCFamily(src);
    assert.equal(res.warnings.length, 0);
    assert.equal(runSync(res.program, ['5']), '25\n');
});

test('Java program with Scanner, if/else if/else and recursion runs identically', () => {
    const src = `
import java.util.Scanner;
public class Main {
    static int fact(int n) {
        if (n <= 1) {
            return 1;
        } else {
            return n * fact(n - 1);
        }
    }
    public static void main(String[] args) {
        Scanner in = new Scanner(System.in);
        int n = Integer.parseInt(in.nextLine().trim());
        System.out.println(fact(n));
    }
}
`;
    const res = importCFamily(src);
    assert.equal(res.warnings.length, 0);
    assert.equal(runSync(res.program, ['5']), '120\n');
});

test('C# program with Console.ReadLine, switch and Console.WriteLine runs identically', () => {
    const src = `
using System;
class Program {
    static void Main(string[] args) {
        int d = int.Parse(Console.ReadLine());
        switch (d) {
            case 1:
            case 2:
                Console.WriteLine("Early");
                break;
            default:
                Console.WriteLine("Other");
                break;
        }
    }
}
`;
    const res = importCFamily(src);
    assert.equal(res.warnings.length, 0);
    assert.equal(runSync(res.program, ['2']), 'Early\n');
    assert.equal(runSync(res.program, ['5']), 'Other\n');
});

test('round-trip: generated C, C++, Java and C# from standard templates import and run identically', () => {
    const cases = [
        {id: 'sum_1_to_n', inputs: ['5']},
        {id: 'factorial_rec', inputs: ['5']},
        {id: 'max_of_three', inputs: ['3', '9', '5']},
    ];
    for (const tc of cases) {
        const tmpl = TEMPLATES.find((x) => x.id === tc.id);
        if (!tmpl) {
            continue;
        }
        const orig = tmpl.build();
        const want = runSync(orig, tc.inputs);
        for (const lang of ['c', 'cpp', 'java', 'csharp']) {
            const code = generate(lang, orig);
            const imp = importCFamily(code);
            assert.equal(runSync(imp.program, tc.inputs), want, `Mismatch for ${tc.id} via ${lang}`);
        }
    }
});
