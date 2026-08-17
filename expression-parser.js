/* =========================================================
   EXPRESSION PARSER / COMPILER
   Phiên bản 1

   Cho phép:
   x, y
   e = số Euler
   p = số Pi

   Hàm:
   sin, cos, tan
   log, ln
   sqrt
   abs

   Toán tử:
   + - * / ^
   ()

   Hỗ trợ:
   √x
   x²
   x³
   \frac{...}{...}

   Mục đích:
   Biên dịch biểu thức toán học
   → JavaScript expression
========================================================= */


/* =========================================================
   DANH SÁCH HÀM ĐƯỢC PHÉP
========================================================= */

const ALLOWED_FUNCTIONS = [

    "sin",
    "cos",
    "tan",

    "log",
    "ln",

    "sqrt",
    "abs"

];


/* =========================================================
   KẾT QUẢ BIÊN DỊCH
========================================================= */

function compilerResult(
    success,
    expression = "",
    javascript = "",
    error = ""
) {

    return {

        success,

        expression,

        javascript,

        error

    };

}


/* =========================================================
   CHUẨN HÓA BAN ĐẦU
========================================================= */

function normalizeExpression(input) {

    let s =
        String(input ?? "")
            .trim();


    if (!s) {

        return "";

    }


    /*
     * Unicode toán học
     */

    s =
        s
            .replace(/−/g, "-")
            .replace(/–/g, "-")
            .replace(/—/g, "-")

            .replace(/×/g, "*")
            .replace(/·/g, "*")
            .replace(/÷/g, "/")

            .replace(/π/g, "p")

            .replace(/√/g, "sqrt");


    /*
     * Superscript
     *
     * x² → x^2
     * x³ → x^3
     */

    s =
        convertSuperscript(s);


    /*
     * \frac{a}{b}
     */

    s =
        convertLatexFractions(s);


    /*
     * Loại khoảng trắng
     */

    s =
        s.replace(/\s+/g, "");


    return s;

}


/* =========================================================
   SUPERSCRIPT
========================================================= */

function convertSuperscript(s) {

    const map = {

        "⁰": "0",
        "¹": "1",
        "²": "2",
        "³": "3",
        "⁴": "4",
        "⁵": "5",
        "⁶": "6",
        "⁷": "7",
        "⁸": "8",
        "⁹": "9",

        "⁺": "+",
        "⁻": "-"

    };


    let result = "";

    let inPower = false;


    for (let char of s) {

        if (
            map[char] !== undefined
        ) {

            if (!inPower) {

                result += "^";

                inPower = true;

            }

            result +=
                map[char];

        }
        else {

            inPower = false;

            result += char;

        }

    }


    return result;

}


/* =========================================================
   LATEX FRACTION
   \frac{a}{b}
   → (a)/(b)
========================================================= */

function convertLatexFractions(s) {

    let result = s;


    /*
     * Lặp lại vì có thể có
     * phân số lồng nhau.
     */

    let guard = 0;


    while (
        /\\frac\{/.test(result) &&
        guard < 50
    ) {

        guard++;


        const start =
            result.indexOf(
                "\\frac{"
            );


        if (start < 0) {

            break;

        }


        const numeratorStart =
            start + 6;


        const numeratorEnd =
            findMatchingBrace(
                result,
                numeratorStart
            );


        if (
            numeratorEnd < 0
        ) {

            break;

        }


        const denominatorStart =
            numeratorEnd + 1;


        if (
            result[
                denominatorStart
            ] !== "{"
        ) {

            break;

        }


        const denominatorEnd =
            findMatchingBrace(
                result,
                denominatorStart
            );


        if (
            denominatorEnd < 0
        ) {

            break;

        }


        const numerator =
            result.slice(
                numeratorStart,
                numeratorEnd
            );


        const denominator =
            result.slice(
                denominatorStart + 1,
                denominatorEnd
            );


        const replacement =
            "(" +
            numerator +
            ")/(" +
            denominator +
            ")";


        result =
            result.slice(
                0,
                start
            ) +
            replacement +
            result.slice(
                denominatorEnd + 1
            );

    }


    return result;

}


/* =========================================================
   TÌM DẤU } ĐÓNG
========================================================= */

function findMatchingBrace(
    s,
    start
) {

    if (
        s[start] !== "{"
    ) {

        return -1;

    }


    let depth = 0;


    for (
        let i = start;
        i < s.length;
        i++
    ) {

        if (
            s[i] === "{"
        ) {

            depth++;

        }
        else if (
            s[i] === "}"
        ) {

            depth--;

            if (
                depth === 0
            ) {

                return i;

            }

        }

    }


    return -1;

}


/* =========================================================
   KIỂM TRA KÝ TỰ
========================================================= */

function validateCharacters(s) {

    /*
     * Chỉ cho phép:
     *
     * chữ cái
     * số
     * khoảng trắng
     * + - * / ^ ( ) . , _
     *
     * Các ký hiệu khác sẽ bị loại.
     */

    const invalid =
        s.match(
            /[^a-zA-Z0-9_+\-*/^().,]/g
        );


    if (invalid) {

        return {

            valid: false,

            error:
                "Biểu thức chứa ký hiệu không được phép: " +
                [...new Set(invalid)].join(", ")

        };

    }


    return {

        valid: true

    };

}


/* =========================================================
   KIỂM TRA TỪ / BIẾN
========================================================= */

function validateIdentifiers(s) {

    /*
     * Tìm tất cả chuỗi chữ cái.
     */

    const identifiers =
        s.match(
            /[a-zA-Z]+/g
        ) || [];


    const allowed =
        new Set([

            "x",
            "y",
            "e",
            "p",

            ...ALLOWED_FUNCTIONS

        ]);


    for (
        const word of identifiers
    ) {

        if (
            !allowed.has(word)
        ) {

            return {

                valid: false,

                error:
                    `Ký hiệu "${word}" không được phép. ` +
                    `Chỉ được sử dụng x, y, e, p và các hàm toán học được hỗ trợ.`

            };

        }

    }


    return {

        valid: true

    };

}


/* =========================================================
   KIỂM TRA HÀM
========================================================= */

function validateFunctions(s) {

    /*
     * Mọi chữ đứng trước "("
     * phải là hàm được phép,
     * hoặc x/y/e/p không được gọi như hàm.
     */

    const calls =
        s.match(
            /([a-zA-Z]+)\(/g
        ) || [];


    for (
        const call of calls
    ) {

        const name =
            call.slice(
                0,
                -1
            );


        if (
            !ALLOWED_FUNCTIONS.includes(
                name
            )
        ) {

            return {

                valid: false,

                error:
                    `"${name}()" không phải là hàm được hỗ trợ.`

            };

        }

    }


    return {

        valid: true

    };

}


/* =========================================================
   KIỂM TRA NGOẶC
========================================================= */

function validateBrackets(s) {

    let round = 0;


    for (
        const char of s
    ) {

        if (
            char === "("
        ) {

            round++;

        }
        else if (
            char === ")"
        ) {

            round--;

            if (
                round < 0
            ) {

                return {

                    valid: false,

                    error:
                        "Dấu ngoặc tròn không hợp lệ."

                };

            }

        }

    }


    if (
        round !== 0
    ) {

        return {

            valid: false,

            error:
                "Dấu ngoặc tròn chưa đóng."

        };

    }


    return {

        valid: true

    };

}


/* =========================================================
   CHUYỂN CÁC HÀM
========================================================= */

function convertFunctions(s) {

    /*
     * Thứ tự quan trọng:
     * ln trước log không bắt buộc,
     * nhưng giữ rõ ràng.
     */

    s =
        s.replace(
            /\bsin\b/g,
            "Math.sin"
        );


    s =
        s.replace(
            /\bcos\b/g,
            "Math.cos"
        );


    s =
        s.replace(
            /\btan\b/g,
            "Math.tan"
        );


    s =
        s.replace(
            /\bln\b/g,
            "Math.log"
        );


    s =
        s.replace(
            /\blog\b/g,
            "Math.log10"
        );


    s =
        s.replace(
            /\bsqrt\b/g,
            "Math.sqrt"
        );


    s =
        s.replace(
            /\babs\b/g,
            "Math.abs"
        );


    /*
     * e → Math.E
     * p → Math.PI
     */

    s =
        s.replace(
            /\be\b/g,
            "Math.E"
        );


    s =
        s.replace(
            /\bp\b/g,
            "Math.PI"
        );


    return s;

}


/* =========================================================
   PHÉP LŨY THỪA
========================================================= */

function convertPowers(s) {

    /*
     * Phiên bản đầu hỗ trợ:
     *
     * x^2
     * x^3
     * x^(x+1)
     * (x+1)^2
     *
     * Chuyển ^ → **
     */

    return s.replace(
        /\^/g,
        "**"
    );

}


/* =========================================================
   NHÂN ẨN
========================================================= */

function insertImplicitMultiplication(
    s
) {

    /*
     * 2x → 2*x
     */

    s =
        s.replace(
            /(\d|\))(?=(x|y|Math\.|Math\.sqrt))/g,
            "$1*"
        );


    /*
     * x2 → x*2
     */

    s =
        s.replace(
            /(x|y|\))(?=\d)/g,
            "$1*"
        );


    /*
     * xy → x*y
     */

    s =
        s.replace(
            /([xy])(?=[xy])/g,
            "$1*"
        );


    /*
     * x( → x*(
     */

    s =
        s.replace(
            /(x|y|\))(?=\()/g,
            "$1*"
        );


    /*
     * )( → )*(
     */

    s =
        s.replace(
            /\)(?=\()/g,
            ")*"
        );


    /*
     * 2Math.sqrt → 2*Math.sqrt
     */

    s =
        s.replace(
            /(\d|\))(?=Math\.)/g,
            "$1*"
        );


    /*
     * xMath.E → x*Math.E
     */

    s =
        s.replace(
            /(x|y|\))(?=Math\.E|Math\.PI)/g,
            "$1*"
        );


    /*
     * Math.E x → Math.E*x
     */

    s =
        s.replace(
            /(Math\.E|Math\.PI)(?=(x|y))/g,
            "$1*"
        );


    /*
     * Math.E( → Math.E*(
     */

    s =
        s.replace(
            /(Math\.E|Math\.PI)(?=\()/g,
            "$1*"
        );


    return s;

}


/* =========================================================
   KIỂM TRA CƠ BẢN
========================================================= */

function validateSyntax(s) {

    /*
     * Không được bắt đầu bằng **
     */

    if (
        s.includes("**")
    ) {

        /*
         * Cho phép ** chỉ sau khi
         * compiler chuyển từ ^.
         *
         * Ở đây s vẫn là biểu thức
         * trước convertPowers nên
         * không kiểm tra.
         */

    }


    /*
     * Không cho phép toán tử liên tiếp
     * kiểu:
     *
     * ++
     * +*
     * */
    if (
        /[+*/]{2,}/.test(
            s
        )
    ) {

        return {

            valid: false,

            error:
                "Có toán tử không hợp lệ."

        };

    }


    return {

        valid: true

    };

}


/* =========================================================
   COMPILER CHÍNH
========================================================= */

function compileExpression(
    input
) {

    const original =
        String(input ?? "")
            .trim();


    if (!original) {

        return compilerResult(
            false,
            "",
            "",
            "Biểu thức đang trống."
        );

    }


    /*
     * Bước 1:
     * Chuẩn hóa.
     */

    let s =
        normalizeExpression(
            original
        );


    if (!s) {

        return compilerResult(
            false,
            original,
            "",
            "Biểu thức đang trống."
        );

    }


    /*
     * Bước 2:
     * Kiểm tra ký tự.
     */

    let check =
        validateCharacters(
            s
        );


    if (!check.valid) {

        return compilerResult(
            false,
            original,
            "",
            check.error
        );

    }


    /*
     * Bước 3:
     * Kiểm tra biến.
     */

    check =
        validateIdentifiers(
            s
        );


    if (!check.valid) {

        return compilerResult(
            false,
            original,
            "",
            check.error
        );

    }


    /*
     * Bước 4:
     * Kiểm tra hàm.
     */

    check =
        validateFunctions(
            s
        );


    if (!check.valid) {

        return compilerResult(
            false,
            original,
            "",
            check.error
        );

    }


    /*
     * Bước 5:
     * Kiểm tra ngoặc.
     */

    check =
        validateBrackets(
            s
        );


    if (!check.valid) {

        return compilerResult(
            false,
            original,
            "",
            check.error
        );

    }


    /*
     * Bước 6:
     * Kiểm tra cú pháp.
     */

    check =
        validateSyntax(
            s
        );


    if (!check.valid) {

        return compilerResult(
            false,
            original,
            "",
            check.error
        );

    }


    /*
     * Bước 7:
     * Đưa các hàm về Math.xxx
     */

    let js =
        convertFunctions(
            s
        );


    /*
     * Bước 8:
     * Chuyển ^ thành **
     */

    js =
        convertPowers(
            js
        );


    /*
     * Bước 9:
     * Nhân ngầm.
     */

    js =
        insertImplicitMultiplication(
            js
        );


    /*
     * Bước 10:
     * Kiểm tra JavaScript expression
     *
     * Không chạy hàm.
     * Chỉ kiểm tra có thể parse.
     */

    try {

        Function(
            "x",
            "y",
            `"use strict"; return (${js});`
        );

    }
    catch (error) {

        return compilerResult(
            false,
            original,
            "",
            "Không thể hiểu biểu thức toán học."
        );

    }


    return compilerResult(
        true,
        original,
        js,
        ""
    );

}


/* =========================================================
   BIÊN DỊCH PHƯƠNG TRÌNH / BPT
========================================================= */

function compileEquation(
    input
) {

    const text =
        String(input ?? "")
            .trim();


    if (!text) {

        return compilerResult(
            false,
            "",
            "",
            "Biểu thức đang trống."
        );

    }


    /*
     * Tìm toán tử quan hệ.
     */

    const operators = [

        "<=",
        ">=",
        "<",
        ">",
        "="

    ];


    let foundOperator =
        null;


    for (
        const op of operators
    ) {

        if (
            text.includes(op)
        ) {

            foundOperator =
                op;

            break;

        }

    }


    /*
     * Không có quan hệ
     * → coi là biểu thức hàm.
     */

    if (!foundOperator) {

        return compileExpression(
            text
        );

    }


    const parts =
        text.split(
            foundOperator
        );


    if (
        parts.length !== 2
    ) {

        return compilerResult(
            false,
            text,
            "",
            "Phương trình hoặc bất phương trình không hợp lệ."
        );

    }


    const left =
        compileExpression(
            parts[0]
        );


    if (!left.success) {

        return left;

    }


    const right =
        compileExpression(
            parts[1]
        );


    if (!right.success) {

        return right;

    }


    return {

        success: true,

        expression: text,

        type:
            foundOperator === "="
                ? "equation"
                : "inequality",

        operator:
            foundOperator,

        left:
            left.javascript,

        right:
            right.javascript,

        javascript:

            "(" +
            left.javascript +
            ")" +
            foundOperator +
            "(" +
            right.javascript +
            ")",

        error: ""

    };

}


/* =========================================================
   BIÊN DỊCH TOÀN BỘ
========================================================= */

function compileMath(
    input
) {

    const text =
        String(input ?? "")
            .trim();


    /*
     * Có = < > → phương trình/BPT
     */

    if (
        /<=|>=|=|<|>/.test(
            text
        )
    ) {

        return compileEquation(
            text
        );

    }


    /*
     * Không có → biểu thức hàm
     */

    const result =
        compileExpression(
            text
        );


    if (
        result.success
    ) {

        result.type =
            "expression";

    }


    return result;

}


/* =========================================================
   HÀM ĐÁNH GIÁ
   Dùng thử để kiểm tra compiler.
========================================================= */

function evaluateCompiled(
    compiled,
    x = 0,
    y = 0
) {

    if (
        !compiled ||
        !compiled.success
    ) {

        throw new Error(
            "Biểu thức chưa được biên dịch."
        );

    }


    /*
     * Với expression:
     */

    if (
        compiled.type ===
        "expression"
    ) {

        return Function(
            "x",
            "y",
            `"use strict"; return (${compiled.javascript});`
        )(
            x,
            y
        );

    }


    /*
     * Với phương trình:
     *
     * trả về left - right
     */

    if (
        compiled.type ===
            "equation" ||
        compiled.type ===
            "inequality"
    ) {

        return {

            left:

                Function(
                    "x",
                    "y",
                    `"use strict"; return (${compiled.left});`
                )(x, y),

            right:

                Function(
                    "x",
                    "y",
                    `"use strict"; return (${compiled.right});`
                )(x, y)

        };

    }


    throw new Error(
        "Loại biểu thức không được hỗ trợ."
    );

}


/* =========================================================
   TEST NHANH TRONG CONSOLE
========================================================= */

function testExpressionCompiler() {

    const tests = [

        "x^2 + 2x - 3",

        "x² + 2x - 3",

        "sqrt(x+1)",

        "√(x+1)",

        "e^x",

        "p/2",

        "sin(x)",

        "cos(x)",

        "tan(x)",

        "log(x)",

        "ln(x)",

        "abs(x)",

        "\\frac{x^2+1}{x-1}",

        "x + y = 4",

        "x + y <= 4",

        "y >= x^2",

        "y = sin(x)"

    ];


    console.table(

        tests.map(
            expression => {

                const result =
                    compileMath(
                        expression
                    );


                return {

                    input:
                        expression,

                    success:
                        result.success,

                    type:
                        result.type || "",

                    javascript:
                        result.javascript || "",

                    error:
                        result.error || ""

                };

            }
        )

    );

}


/* =========================================================
   EXPORT
   Nếu dùng module
========================================================= */

if (
    typeof window !==
    "undefined"
) {

    window.MathCompiler = {

        compile:
            compileMath,

        compileExpression,

        compileEquation,

        evaluate:
            evaluateCompiled,

        normalize:
            normalizeExpression,

        test:
            testExpressionCompiler

    };

}


function testExpressionCompiler() {

    // ...

}


/* =========================================================
   EXPORT
   Nếu dùng module
========================================================= */

if (
    typeof window !==
    "undefined"
) {

    window.MathCompiler = {

        compile:
            compileMath,

        compileExpression,

        compileEquation,

        evaluate:
            evaluateCompiled,

        normalize:
            normalizeExpression,

        test:
            testExpressionCompiler

    };

}
