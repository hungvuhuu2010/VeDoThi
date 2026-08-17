/* =========================================================
   EXPRESSION EDITOR
   Giao diện nhập hàm số cho giáo viên
========================================================= */


/* =========================================================
   BIẾN TOÀN CỤC
========================================================= */

let expressionEditorOverlay = null;
let expressionMathField = null;


/* =========================================================
   MỞ HỘP THOẠI
========================================================= */

function openExpressionEditor() {

    /*
     * Nếu đã mở thì không tạo lại
     */

    if (expressionEditorOverlay) {

        expressionEditorOverlay.style.display = "flex";

        setTimeout(() => {

            expressionMathField?.focus();

        }, 50);

        return;

    }


    createExpressionEditor();


    setTimeout(() => {

        expressionMathField?.focus();

    }, 100);

}


/* =========================================================
   ĐÓNG HỘP THOẠI
========================================================= */

function closeExpressionEditor() {

    if (
        expressionEditorOverlay
    ) {

        expressionEditorOverlay.style.display =
            "none";

    }

}


/* =========================================================
   TẠO GIAO DIỆN
========================================================= */

function createExpressionEditor() {

    /*
     * Overlay
     */

    expressionEditorOverlay =
        document.createElement("div");

    expressionEditorOverlay.id =
        "expressionEditorOverlay";

    expressionEditorOverlay.className =
        "expression-editor-overlay";


    /*
     * Hộp thoại
     */

    const dialog =
        document.createElement("div");

    dialog.className =
        "expression-editor-dialog";


    /*
     * Header
     */

    const header =
        document.createElement("div");

    header.className =
        "expression-editor-header";


    const title =
        document.createElement("div");

    title.className =
        "expression-editor-title";

    title.textContent =
        "Thêm hàm số";


    const closeButton =
        document.createElement("button");

    closeButton.className =
        "expression-editor-close";

    closeButton.type =
        "button";

    closeButton.textContent =
        "×";

    closeButton.title =
        "Đóng";


    closeButton.addEventListener(
        "click",
        closeExpressionEditor
    );


    header.appendChild(title);

    header.appendChild(closeButton);


    /*
     * Khu vực nhập
     */

    const inputArea =
        document.createElement("div");

    inputArea.className =
        "expression-input-area";


    /*
     * y =
     */

    const prefix =
        document.createElement("span");

    prefix.className =
        "expression-prefix";

/*    prefix.textContent =
        "y =";
*/

    /*
     * MathLive
     */

    expressionMathField =
        document.createElement("math-field");

    expressionMathField.className =
        "expression-math-field";


    /*
     * Không tự bật bàn phím ảo
     *
     * manual:
     * - Không tự mở bàn phím.
     * - MathLive vẫn hỗ trợ nhập bằng bàn phím thật.
 

    expressionMathField.setAttribute(
        "math-virtual-keyboard-policy",
        "manual"
    );

    */

    /*
     * Không tự động biến đổi quá nhiều
     * ngoài những quy tắc nhập của MathLive.
     */

    expressionMathField.setAttribute(
        "smart-mode",
        "false"
    );


    expressionMathField.setAttribute(
        "placeholder",
        "Nhập biểu thức..."
    );


    /*
     * Giá trị ban đầu
     */

    expressionMathField.value =
        "";


    /*
     * Ghép y = và MathLive
     */

    inputArea.appendChild(prefix);

    inputArea.appendChild(
        expressionMathField
    );


    /*
     * Khu vực lỗi
     */

    const errorMessage =
        document.createElement("div");

    errorMessage.className =
        "expression-error";

    errorMessage.id =
        "expressionEditorError";


    /*
     * Footer
     */

    const footer =
        document.createElement("div");

    footer.className =
        "expression-editor-footer";


    /*
     * Hướng dẫn
     */

    const hint =
        document.createElement("div");

    hint.className =
        "expression-editor-hint";

    hint.textContent =
        "Cho phép x, y, e, π và các hàm toán học hỗ trợ.";


    /*
     * Các nút
     */

    const buttons =
        document.createElement("div");

    buttons.className =
        "expression-editor-actions";


    /*
     * Hủy
     */

    const cancelButton =
        document.createElement("button");

    cancelButton.type =
        "button";

    cancelButton.className =
        "expression-button cancel";

    cancelButton.textContent =
        "Hủy";


    cancelButton.addEventListener(
        "click",
        closeExpressionEditor
    );


    /*
     * Thêm hàm số
     */

    const addButton =
        document.createElement("button");

    addButton.type =
        "button";

    addButton.className =
        "expression-button add";

    addButton.textContent =
        "Thêm hàm số";


    addButton.addEventListener(
        "click",
        submitExpression
    );


    /*
     * Ghép nút
     */

    buttons.appendChild(
        cancelButton
    );

    buttons.appendChild(
        addButton
    );


    footer.appendChild(
        hint
    );

    footer.appendChild(
        buttons
    );


    /*
     * Ghép toàn bộ hộp thoại
     */

    dialog.appendChild(
        header
    );

    dialog.appendChild(
        inputArea
    );

    dialog.appendChild(
        errorMessage
    );

    dialog.appendChild(
        footer
    );


    expressionEditorOverlay.appendChild(
        dialog
    );


    document.body.appendChild(
        expressionEditorOverlay
    );


    /*
     * Click bên ngoài → đóng
     */

    expressionEditorOverlay.addEventListener(
        "mousedown",
        event => {

            if (
                event.target ===
                expressionEditorOverlay
            ) {

                closeExpressionEditor();

            }

        }
    );


    /*
     * ESC → đóng
     */

    document.addEventListener(
        "keydown",
        event => {

            if (
                event.key === "Escape" &&
                expressionEditorOverlay &&
                expressionEditorOverlay.style.display !== "none"
            ) {

                closeExpressionEditor();

            }

        }
    );


    /*
     * Kiểm tra biểu thức khi thay đổi
     */

    expressionMathField.addEventListener(
        "input",
        validateCurrentExpression
    );


    /*
     * Gõ p → π
     */

    expressionMathField.addEventListener(
        "keydown",
        handleMathFieldKeydown
    );

}


/* =========================================================
   THANH NÚT NHANH
========================================================= */

function createExpressionToolbar() {

    const toolbar =
        document.createElement(
            "div"
        );

    toolbar.className =
        "expression-toolbar";


    /*
     * Nhóm hàm cơ bản
     */

    const row1 =
        document.createElement(
            "div"
        );

    row1.className =
        "expression-toolbar-row";


    addToolButton(
        row1,
        "xⁿ",
        "superscript"
    );


    addToolButton(
        row1,
        "√x",
        "sqrt"
    );


    addToolButton(
        row1,
        "eˣ",
        "exp"
    );


    addToolButton(
        row1,
        "1/x",
        "fraction"
    );


    addToolButton(
        row1,
        "|x|",
        "abs"
    );


    /*
     * Hàm lượng giác / log
     */

    const row2 =
        document.createElement(
            "div"
        );

    row2.className =
        "expression-toolbar-row";


    addToolButton(
        row2,
        "sin",
        "sin"
    );


    addToolButton(
        row2,
        "cos",
        "cos"
    );


    addToolButton(
        row2,
        "tan",
        "tan"
    );


    addToolButton(
        row2,
        "log",
        "log"
    );


    addToolButton(
        row2,
        "ln",
        "ln"
    );


    /*
     * Ký hiệu
     */

    const row3 =
        document.createElement(
            "div"
        );

    row3.className =
        "expression-toolbar-row";


    addToolButton(
        row3,
        "( )",
        "parentheses"
    );


    addToolButton(
        row3,
        "÷",
        "divide"
    );


    addToolButton(
        row3,
        "×",
        "multiply"
    );


    addToolButton(
        row3,
        "+",
        "plus"
    );


    addToolButton(
        row3,
        "−",
        "minus"
    );


    addToolButton(
        row3,
        "π",
        "pi"
    );


    toolbar.appendChild(row1);

    toolbar.appendChild(row2);

    toolbar.appendChild(row3);


    return toolbar;

}


/* =========================================================
   TẠO NÚT TOOLBAR
========================================================= */

function addToolButton(
    parent,
    label,
    action
) {

    const button =
        document.createElement(
            "button"
        );

    button.type =
        "button";

    button.className =
        "expression-tool-button";

    button.textContent =
        label;


    button.addEventListener(
        "mousedown",
        event => {

            /*
             * Không để MathLive mất focus
             */

            event.preventDefault();

        }
    );


    button.addEventListener(
        "click",
        () => {

            insertExpressionTemplate(
                action
            );

        }
    );


    parent.appendChild(
        button
    );

}


/* =========================================================
   CHÈN MẪU CÔNG THỨC
========================================================= */

function insertExpressionTemplate(
    action
) {

    if (
        !expressionMathField
    ) {

        return;

    }


    /*
     * Giữ vị trí con trỏ
     */

    expressionMathField.focus();


    switch (action) {


        /* =====================================
           x^n
        ===================================== */

        case "superscript":

            expressionMathField.insert(
                "x^{#?}",
                {
                    selectionMode:
                        "placeholder"
                }
            );

            break;


        /* =====================================
           căn
        ===================================== */

        case "sqrt":

            expressionMathField.insert(
                "\\sqrt{#?}",
                {
                    selectionMode:
                        "placeholder"
                }
            );

            break;


        /* =====================================
           e^x
        ===================================== */

        case "exp":

            expressionMathField.insert(
                "e^{#?}",
                {
                    selectionMode:
                        "placeholder"
                }
            );

            break;


        /* =====================================
           phân số
        ===================================== */

        case "fraction":

            expressionMathField.insert(
                "\\frac{#?}{#?}",
                {
                    selectionMode:
                        "placeholder"
                }
            );

            break;


        /* =====================================
           trị tuyệt đối
        ===================================== */

        case "abs":

            expressionMathField.insert(
                "\\left|#?\\right|",
                {
                    selectionMode:
                        "placeholder"
                }
            );

            break;


        /* =====================================
           lượng giác
        ===================================== */

        case "sin":

            expressionMathField.insert(
                "\\sin\\left(#?\\right)",
                {
                    selectionMode:
                        "placeholder"
                }
            );

            break;


        case "cos":

            expressionMathField.insert(
                "\\cos\\left(#?\\right)",
                {
                    selectionMode:
                        "placeholder"
                }
            );

            break;


        case "tan":

            expressionMathField.insert(
                "\\tan\\left(#?\\right)",
                {
                    selectionMode:
                        "placeholder"
                }
            );

            break;


        /* =====================================
           log
        ===================================== */

        case "log":

            expressionMathField.insert(
                "\\log\\left(#?\\right)",
                {
                    selectionMode:
                        "placeholder"
                }
            );

            break;


        case "ln":

            expressionMathField.insert(
                "\\ln\\left(#?\\right)",
                {
                    selectionMode:
                        "placeholder"
                }
            );

            break;


        /* =====================================
           ngoặc
        ===================================== */

        case "parentheses":

            expressionMathField.insert(
                "\\left(#?\\right)",
                {
                    selectionMode:
                        "placeholder"
                }
            );

            break;


        /* =====================================
           ký hiệu phép toán
        ===================================== */

        case "divide":

            expressionMathField.insert(
                "\\div"
            );

            break;


        case "multiply":

            expressionMathField.insert(
                "\\cdot"
            );

            break;


        case "plus":

            expressionMathField.insert(
                "+"
            );

            break;


        case "minus":

            expressionMathField.insert(
                "-"
            );

            break;


        /* =====================================
           p = π
        ===================================== */

        case "pi":

            expressionMathField.insert(
                "p"
            );

            break;

    }


    validateCurrentExpression();

}


/* =========================================================
   LẤY LATEX
========================================================= */

function getCurrentLatex() {

    if (
        !expressionMathField
    ) {

        return "";

    }


    return expressionMathField.value
        .trim();

}


/* =========================================================
   CHUYỂN LATEX SANG DẠNG COMPILER
========================================================= */

function latexToCompilerExpression(
    latex
) {

    let s =
        String(latex ?? "")
            .trim();


    /*
     * \left và \right
     */

    s =
        s
            .replace(/\\left/g, "")
            .replace(/\\right/g, "");


    /*
     * \cdot
     */

    s =
        s.replace(
            /\\cdot/g,
            "*"
        );


    /*
     * \times
     */

    s =
        s.replace(
            /\\times/g,
            "*"
        );


    /*
     * \div
     */

    s =
        s.replace(
            /\\div/g,
            "/"
        );


    /*
     * sqrt
     */

    s =
        s.replace(
            /\\sqrt\{([^{}]*)\}/g,
            "sqrt($1)"
        );


    /*
     * frac
     *
     * Trường hợp đơn giản.
     */

    let guard = 0;


    while (
        /\\frac\{/.test(s) &&
        guard < 50
    ) {

        guard++;


        const index =
            s.indexOf(
                "\\frac{"
            );


        const numStart =
            index + 6;


        const numEnd =
            findLatexBrace(
                s,
                numStart
            );


        if (
            numEnd < 0
        ) {

            break;

        }


        const denStart =
            numEnd + 1;


        if (
            s[denStart] !== "{"
        ) {

            break;

        }


        const denEnd =
            findLatexBrace(
                s,
                denStart
            );


        if (
            denEnd < 0
        ) {

            break;

        }


        const numerator =
            s.slice(
                numStart,
                numEnd
            );


        const denominator =
            s.slice(
                denStart + 1,
                denEnd
            );


        s =
            s.slice(
                0,
                index
            ) +

            "(" +
            numerator +
            ")/(" +
            denominator +
            ")" +

            s.slice(
                denEnd + 1
            );

    }


    /*
     * Hàm lượng giác
     */

    s =
        s
            .replace(
                /\\sin/g,
                "sin"
            )
            .replace(
                /\\cos/g,
                "cos"
            )
            .replace(
                /\\tan/g,
                "tan"
            )
            .replace(
                /\\log/g,
                "log"
            )
            .replace(
                /\\ln/g,
                "ln"
            );


    /*
     * Trị tuyệt đối
     */

    s =
        s.replace(
            /\\left\|([^|]*)\\right\|/g,
            "abs($1)"
        );


    /*
     * π
     *
     * MathLive thường đưa π
     * dưới dạng \pi
     */

    s =
        s.replace(
            /\\pi/g,
            "p"
        );


    /*
     * Loại {}
     */

    s =
        s
            .replace(/\{/g, "(")
            .replace(/\}/g, ")");


    /*
     * Khoảng trắng
     */

    s =
        s.replace(
            /\s+/g,
            ""
        );


    return s;

}


/* =========================================================
   TÌM NGOẶC LATEX
========================================================= */

function findLatexBrace(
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
   KIỂM TRA BIỂU THỨC HIỆN TẠI
========================================================= */

function validateCurrentExpression() {

    const error =
        document.getElementById(
            "expressionEditorError"
        );


    if (!error) {

        return;

    }


    const latex =
        getCurrentLatex();


    if (!latex) {

        error.textContent =
            "";

        return;

    }


    const compilerExpression =
        latexToCompilerExpression(
            latex
        );


    /*
     * Cho phép MathLive đang ở trạng thái
     * có placeholder chưa nhập.
     */

    if (
        compilerExpression.includes(
            "#?"
        )
    ) {

        error.textContent =
            "";

        return;

    }


    const result =
        MathCompiler.compile(
            compilerExpression
        );


    if (
        result.success
    ) {

        error.textContent =
            "";

        return;

    }


    error.textContent =
        result.error;

}


/* =========================================================
   THÊM HÀM SỐ
========================================================= */

function submitExpression() {

    const latex =
        getCurrentLatex();


    if (!latex) {

        showExpressionError(
            "Vui lòng nhập hàm số."
        );

        return;

    }


    const expression =
        latexToCompilerExpression(
            latex
        );


    /*
     * Không cho phép placeholder
     */

    if (
        expression.includes(
            "#?"
        )
    ) {

        showExpressionError(
            "Bạn chưa nhập đầy đủ công thức."
        );

        return;

    }


    /*
     * Biên dịch
     */

    const result =
        MathCompiler.compile(
            expression
        );


    if (
        !result.success
    ) {

        showExpressionError(
            result.error
        );

        return;

    }


    /*
     * Đưa kết quả ra ngoài
     */

    if (
        typeof window.onExpressionCreated ===
        "function"
    ) {

        window.onExpressionCreated({

            latex,

            expression,

            compiled:
                result.javascript,

            type:
                result.type

        });

    }


    /*
     * Đóng
     */

    closeExpressionEditor();


    /*
     * Xóa công thức cũ
     */

    expressionMathField.value =
        "";

}


/* =========================================================
   HIỂN THỊ LỖI
========================================================= */

function showExpressionError(
    message
) {

    const error =
        document.getElementById(
            "expressionEditorError"
        );


    if (!error) {

        return;

    }


    error.textContent =
        message;

}


/* =========================================================
   EXPORT
========================================================= */

window.ExpressionEditor = {

    open:
        openExpressionEditor,

    close:
        closeExpressionEditor,

    getLatex:
        getCurrentLatex,

    getExpression:
        () => {

            return latexToCompilerExpression(
                getCurrentLatex()
            );

        }

};

document.addEventListener("DOMContentLoaded", () => {

    const addExpression =
        document.getElementById("addExpression");

    if (!addExpression) {
        return;
    }

    addExpression.addEventListener(
        "click",
        () => {

            ExpressionEditor.open();

        }
    );

});

function handleMathFieldKeydown(event) {

    if (
        event.key !== "p" ||
        event.ctrlKey ||
        event.altKey ||
        event.metaKey
    ) {
        return;
    }

    /*
     * Không cho MathLive nhập chữ p
     */
    event.preventDefault();

    /*
     * Chèn ký hiệu π thật sự
     */
    expressionMathField.insert("\\pi");

}