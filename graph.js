/* =========================================================
   GRAPH ENGINE
   Hỗ trợ:
   - y = f(x)        → đồ thị hàm số
   - ax + by = c     → đường thẳng
   - ax + by <... c  → miền nghiệm
   - Đúp chuột vùng trống → tạo điểm
   - Đúp chuột điểm → xóa điểm
   - Bảng giá trị
   - Kéo / zoom bằng requestAnimationFrame
========================================================= */


/* =========================================================
   DOM
========================================================= */

const svg = document.getElementById("graph");
const expressionList = document.getElementById("expressionList");
const tableList = document.getElementById("tableList");
const regions = document.getElementById("regions");
const grid = document.getElementById("grid");
const axes = document.getElementById("axes");
const lines = document.getElementById("lines");
const pointsGroup = document.getElementById("points");
const tablePoints = document.getElementById("tablePoints");
const settings = document.getElementById("settings");


/*
 * Tạo group cho đồ thị hàm số ngay trong SVG.
 * Không cần sửa HTML.
 */
let functionsGroup =
    document.getElementById("functions");

if (!functionsGroup) {

    functionsGroup =
        svgElement("g");

    functionsGroup.setAttribute(
        "id",
        "functions"
    );

    if (lines) {

        svg.insertBefore(
            functionsGroup,
            lines
        );

    }
    else {

        svg.appendChild(
            functionsGroup
        );

    }
}


/* =========================================================
   DỮ LIỆU
========================================================= */

let expressions = [];
let tables = [];
let points = [];



const colors = [
    "#1a73e8",
    "#d93025",
    "#188038",
    "#9334e6",
    "#f29900",
    "#00838f"
];


window.onExpressionCreated = function (data) {

    console.log("Nhận hàm số:", data);

    expressions.push({

        text: data.expression,

        latex: data.latex,

        compiled: data.compiled,

        type: data.type || "function",

        visible: true,

        color: "#2563eb"

    });

    draw();

};

/* =========================================================
   HỆ TỌA ĐỘ
========================================================= */

let view = {

    xmin: -5,
    xmax: 7,

    ymin: -2,
    ymax: 7,

    step: 1
};


/* =========================================================
   KÍCH THƯỚC
========================================================= */

let width = 0;
let height = 0;


/* =========================================================
   KÉO
========================================================= */

let dragging = false;
let moved = false;

let lastPointerX = 0;
let lastPointerY = 0;

let pendingDX = 0;
let pendingDY = 0;

let animationFrame = null;


/* =========================================================
   SVG ELEMENT
========================================================= */

function svgElement(name) {

    return document.createElementNS(
        "http://www.w3.org/2000/svg",
        name
    );

}


/* =========================================================
   TỌA ĐỘ
========================================================= */

function X(x) {

    return (
        (x - view.xmin) /
        (view.xmax - view.xmin)
    ) * width;

}


function Y(y) {

    return height -
        (
            (y - view.ymin) /
            (view.ymax - view.ymin)
        ) * height;

}


function worldX(px) {

    return view.xmin +
        (
            px / width
        ) *
        (
            view.xmax -
            view.xmin
        );

}


function worldY(py) {

    return view.ymin +
        (
            (height - py) / height
        ) *
        (
            view.ymax -
            view.ymin
        );

}


/* =========================================================
   PARSER
========================================================= */

function parseExpression(text) {

    text = String(text || "")
        .trim()
        .replace(/\s+/g, "")
        .replace(/≤/g, "<=")
        .replace(/≥/g, ">=")
        .replace(/²/g, "^2");

    if (!text) {

        return null;

    }


    let op = null;


    if (text.includes("<=")) {

        op = "<=";

    }
    else if (text.includes(">=")) {

        op = ">=";

    }
    else if (text.includes("<")) {

        op = "<";

    }
    else if (text.includes(">")) {

        op = ">";

    }
    else if (text.includes("=")) {

        op = "=";

    }
    else {

        return null;

    }


    const parts =
        text.split(op);


    if (
        parts.length !== 2 ||
        !parts[0] ||
        !parts[1]
    ) {

        return null;

    }


    const left = parts[0];
    const right = parts[1];


    /*
     * =====================================
     * HÀM SỐ y = f(x)
     * =====================================
     */

    if (
        (
            left === "y" ||
            left === "Y"
        ) &&
        op === "="
    ) {

        return {

            type: "function",

            expression: right,

            op: "="

        };

    }


    /*
     * =====================================
     * BẤT PHƯƠNG TRÌNH HÀM SỐ
     * y < f(x)
     * y > f(x)
     * ...
     * =====================================
     */

    if (
        (
            left === "y" ||
            left === "Y"
        ) &&
        op !== "="
    ) {

        return {

            type: "functionInequality",

            expression: right,

            op: op

        };

    }


    /*
     * =====================================
     * PHƯƠNG TRÌNH / BPT BẬC NHẤT 2 ẨN
     * =====================================
     */

    const linear =
        parseLinearEquation(
            left,
            right
        );


    if (!linear) {

        return null;

    }


    return {

        type:
            op === "="
                ? "equation"
                : "inequality",

        a: linear.a,

        b: linear.b,

        c: linear.c,

        op: op

    };

}


/* =========================================================
   PHÂN TÍCH BIỂU THỨC TUYẾN TÍNH
========================================================= */

function parseLinearSide(text) {

    let s =
        String(text)
            .replace(/−/g, "-");


    if (
        s[0] !== "+" &&
        s[0] !== "-"
    ) {

        s = "+" + s;

    }


    const terms =
        s.match(
            /[+-][^+-]+/g
        );


    if (!terms) {

        return null;

    }


    let a = 0;
    let b = 0;
    let c = 0;


    for (let term of terms) {

        let sign = 1;


        if (term[0] === "-") {

            sign = -1;

        }


        let body =
            term.slice(1);


        if (!body) {

            return null;

        }


        /*
         * ax
         */

        if (/x$/i.test(body)) {

            const coefficient =
                body.slice(0, -1);


            let value =
                coefficient === ""
                    ? 1
                    : Number(
                        coefficient
                    );


            if (
                !Number.isFinite(value)
            ) {

                return null;

            }


            a +=
                sign * value;


            continue;

        }


        /*
         * by
         */

        if (/y$/i.test(body)) {

            const coefficient =
                body.slice(0, -1);


            let value =
                coefficient === ""
                    ? 1
                    : Number(
                        coefficient
                    );


            if (
                !Number.isFinite(value)
            ) {

                return null;

            }


            b +=
                sign * value;


            continue;

        }


        /*
         * Hằng số
         */

        const value =
            Number(body);


        if (
            !Number.isFinite(value)
        ) {

            return null;

        }


        c +=
            sign * value;

    }


    return {

        a,
        b,
        c

    };

}


function parseLinearEquation(
    left,
    right
) {

    const L =
        parseLinearSide(left);

    const R =
        parseLinearSide(right);


    if (!L || !R) {

        return null;

    }


    /*
     * L = R
     *
     * => (L.a-R.a)x
     *  + (L.b-R.b)y
     *  = R.c-L.c
     */

    const a =
        L.a - R.a;

    const b =
        L.b - R.b;

    const c =
        R.c - L.c;


    if (
        Math.abs(a) < 1e-12 &&
        Math.abs(b) < 1e-12
    ) {

        return null;

    }


    return {

        a,
        b,
        c

    };

}


/* =========================================================
   KIỂM TRA NGHIỆM
========================================================= */

function satisfies(p, x, y) {

    const value =
        p.a * x +
        p.b * y;


    const eps = 1e-9;


    switch (p.op) {

        case "<=":

            return value <=
                p.c + eps;


        case ">=":

            return value >=
                p.c - eps;


        case "<":

            return value <
                p.c - eps;


        case ">":

            return value >
                p.c + eps;


        case "=":

            return Math.abs(
                value - p.c
            ) < eps;

    }


    return false;

}


/* =========================================================
   BIỂU THỨC
========================================================= */

function renderExpressions() {

    expressionList.innerHTML = "";


    expressions.forEach(e => {

        const row =
            document.createElement(
                "div"
            );

        row.className =
            "expression";


        const dot =
            document.createElement(
                "div"
            );

        dot.className =
            "color-dot";

        dot.style.background =
            e.color;


        const input =
            document.createElement(
                "input"
            );

        input.className =
            "expression-input";

        input.value =
            e.text;

        input.placeholder =
            "y = x²,  x + y = 4,  x + y ≤ 4";


        input.addEventListener(
            "input",
            () => {

                e.text =
                    input.value;

                scheduleDraw();

            }
        );


        const visibility =
            document.createElement(
                "button"
            );

        visibility.className =
            "icon-button";

        visibility.innerHTML =
            e.visible
                ? "◉"
                : "○";


        visibility.addEventListener(
            "click",
            () => {

                e.visible =
                    !e.visible;

                renderExpressions();

                scheduleDraw();

            }
        );


        const remove =
            document.createElement(
                "button"
            );

        remove.className =
            "icon-button";

        remove.innerHTML =
            "×";


        remove.addEventListener(
            "click",
            () => {

                expressions =
                    expressions.filter(
                        item =>
                            item.id !== e.id
                    );

                renderExpressions();

                scheduleDraw();

            }
        );


        row.appendChild(dot);

        row.appendChild(input);

        row.appendChild(
            visibility
        );

        row.appendChild(
            remove
        );

        expressionList.appendChild(
            row
        );

    });

}


/* =========================================================
   THÊM BIỂU THỨC
========================================================= 

function addExpression(text = "") {

    expressions.push({

        id:
            Date.now() +
            Math.random(),

        text,

        color:
            colors[
                expressions.length %
                colors.length
            ],

        visible: true

    });


    renderExpressions();

    scheduleDraw();

}
*/

function addExpression(text = "") {

    expressions.push({

        id:
            Date.now() +
            Math.random(),

        text: text,

        latex: "",

        compiled: "",

        type: "function",

        color:
            colors[
                expressions.length %
                colors.length
            ],

        visible: true

    });

    renderExpressions();

    scheduleDraw();

}


/* =========================================================
   BẢNG GIÁ TRỊ
========================================================= */

function addTable() {

    const index =
        tables.length + 1;


    tables.push({

        id:
            Date.now() +
            Math.random(),

        title:
            "Bảng giá trị " +
            index,

        color:
            colors[
                (
                    expressions.length +
                    tables.length
                ) %
                colors.length
            ],

        visible: true,

        rows: [

            {
                x: 0,
                y: 0
            },

            {
                x: 1,
                y: 1
            },

            {
                x: 2,
                y: 4
            }

        ]

    });


    renderTables();

    scheduleDraw();

}


function renderTables() {

    tableList.innerHTML = "";


    tables.forEach(table => {

        const box =
            document.createElement(
                "div"
            );

        box.className =
            "value-table";


        const header =
            document.createElement(
                "div"
            );

        header.className =
            "table-header";


        const color =
            document.createElement(
                "input"
            );

        color.type = "color";

        color.className =
            "table-color";

        color.value =
            table.color;


        color.addEventListener(
            "input",
            () => {

                table.color =
                    color.value;

                scheduleDraw();

            }
        );


        const title =
            document.createElement(
                "input"
            );

        title.className =
            "table-title";

        title.value =
            table.title;


        title.addEventListener(
            "input",
            () => {

                table.title =
                    title.value;

            }
        );


        const visibility =
            document.createElement(
                "button"
            );

        visibility.className =
            "icon-button";

        visibility.innerHTML =
            table.visible
                ? "◉"
                : "○";


        visibility.addEventListener(
            "click",
            () => {

                table.visible =
                    !table.visible;

                renderTables();

                scheduleDraw();

            }
        );


        const removeTable =
            document.createElement(
                "button"
            );

        removeTable.className =
            "icon-button";

        removeTable.innerHTML =
            "×";


        removeTable.addEventListener(
            "click",
            () => {

                tables =
                    tables.filter(
                        t =>
                            t.id !== table.id
                    );

                renderTables();

                scheduleDraw();

            }
        );


        header.appendChild(color);

        header.appendChild(title);

        header.appendChild(
            visibility
        );

        header.appendChild(
            removeTable
        );


        box.appendChild(header);


        const columnTitle =
            document.createElement(
                "div"
            );

        columnTitle.className =
            "table-column-title";


        const tx =
            document.createElement(
                "div"
            );

        tx.textContent = "x";


        const ty =
            document.createElement(
                "div"
            );

        ty.textContent = "y";


        columnTitle.appendChild(tx);

        columnTitle.appendChild(ty);

        columnTitle.appendChild(
            document.createElement("div")
        );


        box.appendChild(
            columnTitle
        );


        table.rows.forEach(
            (row, rowIndex) => {

                const tr =
                    document.createElement(
                        "div"
                    );

                tr.className =
                    "table-row";


                const inputX =
                    document.createElement(
                        "input"
                    );

                inputX.className =
                    "table-cell";

                inputX.type =
                    "number";

                inputX.step =
                    "any";

                inputX.value =
                    row.x;


                inputX.addEventListener(
                    "input",
                    () => {

                        row.x =
                            parseFloat(
                                inputX.value
                            );

                        scheduleDraw();

                    }
                );


                const inputY =
                    document.createElement(
                        "input"
                    );

                inputY.className =
                    "table-cell";

                inputY.type =
                    "number";

                inputY.step =
                    "any";

                inputY.value =
                    row.y;


                inputY.addEventListener(
                    "input",
                    () => {

                        row.y =
                            parseFloat(
                                inputY.value
                            );

                        scheduleDraw();

                    }
                );


                const deleteRow =
                    document.createElement(
                        "button"
                    );

                deleteRow.className =
                    "delete-row";

                deleteRow.innerHTML =
                    "×";


                deleteRow.addEventListener(
                    "click",
                    () => {

                        table.rows.splice(
                            rowIndex,
                            1
                        );

                        renderTables();

                        scheduleDraw();

                    }
                );


                tr.appendChild(
                    inputX
                );

                tr.appendChild(
                    inputY
                );

                tr.appendChild(
                    deleteRow
                );


                box.appendChild(tr);

            }
        );


        const addRow =
            document.createElement(
                "button"
            );

        addRow.className =
            "add-row";

        addRow.textContent =
            "＋ Thêm dòng";


        addRow.addEventListener(
            "click",
            () => {

                table.rows.push({

                    x: 0,
                    y: 0

                });

                renderTables();

                scheduleDraw();

            }
        );


        box.appendChild(
            addRow
        );


        tableList.appendChild(
            box
        );

    });

}


/* =========================================================
   GRID
========================================================= */

function drawGrid() {

    grid.innerHTML = "";


    const startX =
        Math.ceil(
            view.xmin /
            view.step
        ) *
        view.step;


    const endX =
        Math.floor(
            view.xmax /
            view.step
        ) *
        view.step;


    for (
        let x = startX;
        x <= endX + 1e-9;
        x += view.step
    ) {

        const line =
            svgElement("line");


        line.setAttribute(
            "x1",
            X(x)
        );

        line.setAttribute(
            "x2",
            X(x)
        );

        line.setAttribute(
            "y1",
            0
        );

        line.setAttribute(
            "y2",
            height
        );


        line.setAttribute(
            "class",
            "grid-line"
        );


        grid.appendChild(line);

    }


    const startY =
        Math.ceil(
            view.ymin /
            view.step
        ) *
        view.step;


    const endY =
        Math.floor(
            view.ymax /
            view.step
        ) *
        view.step;


    for (
        let y = startY;
        y <= endY + 1e-9;
        y += view.step
    ) {

        const line =
            svgElement("line");


        line.setAttribute(
            "x1",
            0
        );

        line.setAttribute(
            "x2",
            width
        );

        line.setAttribute(
            "y1",
            Y(y)
        );

        line.setAttribute(
            "y2",
            Y(y)
        );


        line.setAttribute(
            "class",
            "grid-line"
        );


        grid.appendChild(line);

    }

}


/* =========================================================
   AXES
========================================================= */

function drawAxes() {

    axes.innerHTML = "";


    /*
     * Trục Ox
     */

    if (
        view.xmin <= 0 &&
        view.xmax >= 0
    ) {

        const line =
            svgElement("line");


        line.setAttribute(
            "x1",
            0
        );

        line.setAttribute(
            "x2",
            width
        );

        line.setAttribute(
            "y1",
            Y(0)
        );

        line.setAttribute(
            "y2",
            Y(0)
        );


        line.setAttribute(
            "class",
            "axis"
        );


        axes.appendChild(line);

    }


    /*
     * Trục Oy
     */

    if (
        view.ymin <= 0 &&
        view.ymax >= 0
    ) {

        const line =
            svgElement("line");


        line.setAttribute(
            "x1",
            X(0)
        );

        line.setAttribute(
            "x2",
            X(0)
        );

        line.setAttribute(
            "y1",
            0
        );

        line.setAttribute(
            "y2",
            height
        );


        line.setAttribute(
            "class",
            "axis"
        );


        axes.appendChild(line);

    }


    /*
     * Nhãn trên Ox
     */

    const startX =
        Math.ceil(
            view.xmin /
            view.step
        ) *
        view.step;


    const endX =
        Math.floor(
            view.xmax /
            view.step
        ) *
        view.step;


    for (
        let x = startX;
        x <= endX + 1e-9;
        x += view.step
    ) {

        if (
            Math.abs(x) < 1e-9
        ) {

            continue;

        }


        const text =
            svgElement("text");


        text.setAttribute(
            "x",
            X(x) + 3
        );

        text.setAttribute(
            "y",
            Y(0) + 18
        );

        text.setAttribute(
            "class",
            "tick-label"
        );


        text.textContent =
            formatNumber(x);


        axes.appendChild(text);

    }


    /*
     * Nhãn trên Oy
     */

    const startY =
        Math.ceil(
            view.ymin /
            view.step
        ) *
        view.step;


    const endY =
        Math.floor(
            view.ymax /
            view.step
        ) *
        view.step;


    for (
        let y = startY;
        y <= endY + 1e-9;
        y += view.step
    ) {

        if (
            Math.abs(y) < 1e-9
        ) {

            continue;

        }


        const text =
            svgElement("text");


        text.setAttribute(
            "x",
            X(0) + 6
        );

        text.setAttribute(
            "y",
            Y(y) - 4
        );

        text.setAttribute(
            "class",
            "tick-label"
        );


        text.textContent =
            formatNumber(y);


        axes.appendChild(text);

    }


    /*
     * Gốc O
     */

    if (
        view.xmin <= 0 &&
        view.xmax >= 0 &&
        view.ymin <= 0 &&
        view.ymax >= 0
    ) {

        const origin =
            svgElement("text");


        origin.setAttribute(
            "x",
            X(0) + 7
        );

        origin.setAttribute(
            "y",
            Y(0) + 18
        );


        origin.setAttribute(
            "class",
            "axis-label"
        );


        origin.textContent =
            "O";


        axes.appendChild(
            origin
        );

    }


    /*
     * Nhãn x
     */

    const xlabel =
        svgElement("text");


    xlabel.setAttribute(
        "x",
        width - 18
    );


    xlabel.setAttribute(
        "y",
        (
            view.xmin <= 0 &&
            view.xmax >= 0
        )
            ? Y(0) - 8
            : height - 8
    );


    xlabel.setAttribute(
        "class",
        "axis-label"
    );


    xlabel.textContent =
        "x";


    axes.appendChild(
        xlabel
    );


    /*
     * Nhãn y
     */

    const ylabel =
        svgElement("text");


    ylabel.setAttribute(
        "x",
        (
            view.xmin <= 0 &&
            view.xmax >= 0
        )
            ? X(0) + 8
            : 8
    );


    ylabel.setAttribute(
        "y",
        18
    );


    ylabel.setAttribute(
        "class",
        "axis-label"
    );


    ylabel.textContent =
        "y";


    axes.appendChild(
        ylabel
    );

}


/* =========================================================
   CẮT ĐA GIÁC THEO NỬA MẶT PHẲNG
========================================================= */

function clipHalfPlane(
    polygon,
    p
) {

    const result = [];


    function value(P) {

        return (
            p.a * P.x +
            p.b * P.y -
            p.c
        );

    }


    function inside(P) {

        return satisfies(
            p,
            P.x,
            P.y
        );

    }


    function intersection(
        A,
        B
    ) {

        const fa =
            value(A);

        const fb =
            value(B);


        const denominator =
            fa - fb;


        if (
            Math.abs(
                denominator
            ) < 1e-12
        ) {

            return A;

        }


        const t =
            fa /
            denominator;


        return {

            x:
                A.x +
                t *
                (B.x - A.x),

            y:
                A.y +
                t *
                (B.y - A.y)

        };

    }


    for (
        let i = 0;
        i < polygon.length;
        i++
    ) {

        const A =
            polygon[i];


        const B =
            polygon[
                (i + 1) %
                polygon.length
            ];


        const insideA =
            inside(A);

        const insideB =
            inside(B);


        if (
            insideA &&
            insideB
        ) {

            result.push(B);

        }
        else if (
            insideA &&
            !insideB
        ) {

            result.push(
                intersection(
                    A,
                    B
                )
            );

        }
        else if (
            !insideA &&
            insideB
        ) {

            result.push(
                intersection(
                    A,
                    B
                )
            );

            result.push(B);

        }

    }


    return result;

}


/* =========================================================
   MIỀN NGHIỆM
========================================================= */

function drawRegions() {

    regions.innerHTML = "";


    const viewport = [

        {
            x: view.xmin,
            y: view.ymin
        },

        {
            x: view.xmax,
            y: view.ymin
        },

        {
            x: view.xmax,
            y: view.ymax
        },

        {
            x: view.xmin,
            y: view.ymax
        }

    ];


    expressions.forEach(e => {

        if (!e.visible) {

            return;

        }


        const p =
            parseExpression(
                e.text
            );


        if (!p) {

            return;

        }


        if (
            p.type !==
            "inequality"
        ) {

            return;

        }


        const polygon =
            clipHalfPlane(
                viewport,
                p
            );


        if (
            polygon.length < 3
        ) {

            return;

        }


        const poly =
            svgElement(
                "polygon"
            );


        poly.setAttribute(
            "points",

            polygon
                .map(
                    P =>
                        `${X(P.x)},${Y(P.y)}`
                )
                .join(" ")
        );


        poly.setAttribute(
            "fill",
            e.color
        );


        poly.setAttribute(
            "class",
            "solution-region"
        );


        regions.appendChild(
            poly
        );

    });

}


/* =========================================================
   ĐƯỜNG THẲNG
========================================================= */

function drawLines() {

    lines.innerHTML = "";


    expressions.forEach(e => {

        if (!e.visible) {

            return;

        }


        const p =
            parseExpression(
                e.text
            );


        if (!p) {

            return;

        }


        if (
            p.type !== "equation" &&
            p.type !== "inequality"
        ) {

            return;

        }


        const line =
            svgElement("line");


        let x1;
        let y1;
        let x2;
        let y2;


        if (
            Math.abs(p.b) >
            1e-12
        ) {

            const yy1 =
                (
                    p.c -
                    p.a *
                    view.xmin
                ) / p.b;


            const yy2 =
                (
                    p.c -
                    p.a *
                    view.xmax
                ) / p.b;


            x1 =
                X(view.xmin);

            y1 =
                Y(yy1);


            x2 =
                X(view.xmax);

            y2 =
                Y(yy2);

        }
        else {

            const xx =
                p.c /
                p.a;


            x1 =
                X(xx);

            x2 =
                X(xx);


            y1 = 0;
            y2 = height;

        }


        line.setAttribute(
            "x1",
            x1
        );

        line.setAttribute(
            "y1",
            y1
        );

        line.setAttribute(
            "x2",
            x2
        );

        line.setAttribute(
            "y2",
            y2
        );


        line.setAttribute(
            "stroke",
            e.color
        );


        line.setAttribute(
            "class",
            "graph-line"
        );


        /*
         * Bất phương trình nghiêm ngặt
         * → đường biên nét đứt.
         */

        if (
            p.type ===
            "inequality" &&
            (
                p.op === "<" ||
                p.op === ">"
            )
        ) {

            line.classList.add(
                "dashed"
            );

        }


        lines.appendChild(
            line
        );

    });

}


/* =========================================================
   ĐỒ THỊ HÀM SỐ
========================================================= */

function drawFunctions() {

    functionsGroup.innerHTML = "";


    expressions.forEach(e => {

        if (!e.visible) {

            return;

        }


        const p =
            parseExpression(
                e.text
            );


        if (!p) {

            return;

        }


        if (
            p.type !== "function" &&
            p.type !==
                "functionInequality"
        ) {

            return;

        }


        const expr =
            p.expression;


        const path =
            svgElement("path");


        let d = "";
        let drawing = false;


        /*
         * Lấy mẫu theo pixel.
         * Đủ mượt nhưng vẫn nhanh.
         */

        const sampleCount =
            Math.max(
                250,

                Math.min(
                    1400,
                    Math.round(
                        width * 1.5
                    )
                )
            );


        const xmin =
            view.xmin;

        const xmax =
            view.xmax;


        const step =
            (
                xmax - xmin
            ) /
            Math.max(
                1,
                sampleCount - 1
            );


        let previousY =
            null;


        for (
            let i = 0;
            i < sampleCount;
            i++
        ) {

            const x =
                xmin +
                i * step;


            let y;


            try {

                y =
                    evaluateFunction(
                        expr,
                        x
                    );

            }
            catch (_) {

                drawing = false;

                previousY =
                    null;

                continue;

            }


            if (
                !Number.isFinite(y)
            ) {

                drawing = false;

                previousY =
                    null;

                continue;

            }


            const sx =
                X(x);

            const sy =
                Y(y);


            /*
             * Tránh nối hai nhánh của:
             * 1/x
             * tan(x)
             * ...
             */

            if (
                previousY !== null
            ) {

                const jump =
                    Math.abs(
                        sy -
                        previousY
                    );


                if (
                    jump >
                    height * 1.5
                ) {

                    drawing =
                        false;

                }

            }


            /*
             * Cho phép hàm ra ngoài vùng nhìn
             * một khoảng nhỏ, nhưng không quá lớn.
             */

            if (
                sy <
                    -height * 20 ||
                sy >
                    height * 21
            ) {

                drawing =
                    false;

                previousY =
                    sy;

                continue;

            }


            if (!drawing) {

                d +=
                    `M ${sx.toFixed(2)} ${sy.toFixed(2)}`;

                drawing = true;

            }
            else {

                d +=
                    ` L ${sx.toFixed(2)} ${sy.toFixed(2)}`;

            }


            previousY =
                sy;

        }


        path.setAttribute(
            "d",
            d
        );


        path.setAttribute(
            "class",
            "function-graph"
        );


        path.setAttribute(
            "fill",
            "none"
        );


        path.setAttribute(
            "stroke",
            e.color
        );


        /*
         * Nếu là y < f(x) hoặc y > f(x)
         * thì đường biên nét đứt.
         */

        if (
            p.type ===
                "functionInequality" &&
            (
                p.op === "<" ||
                p.op === ">"
            )
        ) {

            path.setAttribute(
                "stroke-dasharray",
                "7 5"
            );

        }


        functionsGroup.appendChild(
            path
        );

    });

}


/* =========================================================
   ĐÁNH GIÁ HÀM SỐ
========================================================= */

function evaluateFunction(
    expr,
    x
) {

    let s =
        String(expr || "")
            .trim()
            .replace(/−/g, "-")
            .replace(
                /π/g,
                "Math.PI"
            )
            .replace(
                /√/g,
                "sqrt"
            );


    /*
     * Hằng số e
     */

    s =
        s.replace(
            /\be\b/g,
            "Math.E"
        );


    /*
     * Lũy thừa
     */

    s =
        s.replace(
            /\^/g,
            "**"
        );


    /*
     * Hàm cơ bản
     */

    s =
        s
            .replace(
                /\bsin\b/g,
                "Math.sin"
            )
            .replace(
                /\bcos\b/g,
                "Math.cos"
            )
            .replace(
                /\btan\b/g,
                "Math.tan"
            )
            .replace(
                /\bsqrt\b/g,
                "Math.sqrt"
            )
            .replace(
                /\babs\b/g,
                "Math.abs"
            )
            .replace(
                /\bln\b/g,
                "Math.log"
            )
            .replace(
                /\blog\b/g,
                "Math.log10"
            )
            .replace(
                /\bexp\b/g,
                "Math.exp"
            );


    /*
     * 2x → 2*x
     */

    s =
        s.replace(
            /(\d|\))(?=x|Math\.|sqrt)/g,
            "$1*"
        );


    /*
     * x( ... ) → x*( ... )
     */

    s =
        s.replace(
            /x(?=\()/g,
            "x*"
        );


    /*
     * )( → )*(
     */

    s =
        s.replace(
            /(\))(?=x|\d|Math\.|sqrt)/g,
            "$1*"
        );


    return Function(
        "x",
        `"use strict"; return (${s});`
    )(x);

}


/* =========================================================
   ĐIỂM
========================================================= */

function drawPoints() {

    pointsGroup.innerHTML = "";


    points.forEach(point => {

        const circle =
            svgElement(
                "circle"
            );


        circle.setAttribute(
            "cx",
            X(point.x)
        );


        circle.setAttribute(
            "cy",
            Y(point.y)
        );


        circle.setAttribute(
            "r",
            6
        );


        circle.setAttribute(
            "class",
            "point"
        );


        circle.style.cursor =
            "pointer";


        /*
         * Tooltip
         */

        const title =
            svgElement(
                "title"
            );


        title.textContent =
            `${point.name}(${formatNumber(point.x)}; ${formatNumber(point.y)}) — đúp chuột để xóa`;


        circle.appendChild(
            title
        );


        /*
         * Nhãn điểm
         */

        const label =
            svgElement(
                "text"
            );


        label.setAttribute(
            "x",
            X(point.x) + 9
        );


        label.setAttribute(
            "y",
            Y(point.y) - 9
        );


        label.setAttribute(
            "class",
            "point-label"
        );


        label.textContent =
            `${point.name}(${formatNumber(point.x)};${formatNumber(point.y)})`;


        pointsGroup.appendChild(
            circle
        );


        pointsGroup.appendChild(
            label
        );

    });

}


/* =========================================================
   ĐIỂM TỪ BẢNG
========================================================= */

function drawTablePoints() {

    tablePoints.innerHTML = "";


    tables.forEach(table => {

        if (!table.visible) {

            return;

        }


        table.rows.forEach(row => {

            if (
                !isFinite(row.x) ||
                !isFinite(row.y)
            ) {

                return;

            }


            const circle =
                svgElement(
                    "circle"
                );


            circle.setAttribute(
                "cx",
                X(row.x)
            );


            circle.setAttribute(
                "cy",
                Y(row.y)
            );


            circle.setAttribute(
                "r",
                5.5
            );


            circle.setAttribute(
                "fill",
                table.color
            );


            circle.setAttribute(
                "class",
                "table-point"
            );


            const title =
                svgElement(
                    "title"
                );


            title.textContent =
                `${table.title}: (${formatNumber(row.x)}; ${formatNumber(row.y)})`;


            circle.appendChild(
                title
            );


            tablePoints.appendChild(
                circle
            );

        });

    });

}


/* =========================================================
   DRAW
========================================================= */

function draw() {

    updateSize();

    drawGrid();

    drawRegions();

    drawFunctions();

    drawLines();

    drawAxes();

    drawPoints();

    drawTablePoints();

}


/* =========================================================
   SIZE
========================================================= */

function updateSize() {

    const rect =
        svg.getBoundingClientRect();


    width =
        rect.width;

    height =
        rect.height;


    const clipRect =
        document.getElementById(
            "clipRect"
        );


    if (clipRect) {

        clipRect.setAttribute(
            "width",
            width
        );


        clipRect.setAttribute(
            "height",
            height
        );

    }

}


/* =========================================================
   REQUEST ANIMATION FRAME
========================================================= */

function scheduleDraw() {

    if (animationFrame) {

        return;

    }


    animationFrame =
        requestAnimationFrame(
            () => {

                animationFrame =
                    null;

                draw();

            }
        );

}


/* =========================================================
   KÉO MẶT PHẲNG
========================================================= */

svg.addEventListener(
    "pointerdown",
    e => {

        dragging = true;

        moved = false;


        lastPointerX =
            e.clientX;

        lastPointerY =
            e.clientY;


        pendingDX = 0;

        pendingDY = 0;


        svg.classList.add(
            "dragging"
        );


        try {

            svg.setPointerCapture(
                e.pointerId
            );

        }
        catch (_) {}

    }
);


svg.addEventListener(
    "pointermove",
    e => {

        if (!dragging) {

            return;

        }


        const dx =
            e.clientX -
            lastPointerX;


        const dy =
            e.clientY -
            lastPointerY;


        if (
            Math.abs(dx) > 1 ||
            Math.abs(dy) > 1
        ) {

            moved = true;

        }


        pendingDX += dx;

        pendingDY += dy;


        lastPointerX =
            e.clientX;

        lastPointerY =
            e.clientY;


        if (!animationFrame) {

            animationFrame =
                requestAnimationFrame(
                    updatePan
                );

        }

    }
);


function updatePan() {

    animationFrame =
        null;


    const dx =
        pendingDX;

    const dy =
        pendingDY;


    pendingDX = 0;

    pendingDY = 0;


    if (
        !width ||
        !height
    ) {

        return;

    }


    const worldDX =
        dx /
        width *
        (
            view.xmax -
            view.xmin
        );


    const worldDY =
        dy /
        height *
        (
            view.ymax -
            view.ymin
        );


    view.xmin -=
        worldDX;

    view.xmax -=
        worldDX;


    view.ymin +=
        worldDY;

    view.ymax +=
        worldDY;


    draw();

}


function stopDragging(e) {

    if (!dragging) {

        return;

    }


    dragging = false;


    svg.classList.remove(
        "dragging"
    );


    try {

        svg.releasePointerCapture(
            e.pointerId
        );

    }
    catch (_) {}

}


svg.addEventListener(
    "pointerup",
    stopDragging
);


svg.addEventListener(
    "pointercancel",
    stopDragging
);


/* =========================================================
   ĐÚP CHUỘT
   - Đúp vào điểm → xóa
   - Đúp vùng trống → tạo
========================================================= */

svg.addEventListener(
    "dblclick",
    e => {

        e.preventDefault();

        e.stopPropagation();


        const rect =
            svg.getBoundingClientRect();


        const px =
            e.clientX -
            rect.left;


        const py =
            e.clientY -
            rect.top;


        const hitRadius =
            12;


        let clickedPointIndex =
            -1;


        for (
            let i = 0;
            i < points.length;
            i++
        ) {

            const point =
                points[i];


            const pointX =
                X(point.x);


            const pointY =
                Y(point.y);


            const dx =
                px -
                pointX;


            const dy =
                py -
                pointY;


            const distance =
                Math.sqrt(
                    dx * dx +
                    dy * dy
                );


            if (
                distance <=
                hitRadius
            ) {

                clickedPointIndex =
                    i;

                break;

            }

        }


        /*
         * Đúp vào điểm → XÓA
         */

        if (
            clickedPointIndex !== -1
        ) {

            points.splice(
                clickedPointIndex,
                1
            );


            points.forEach(
                (p, i) => {

                    p.name =
                        "M" +
                        (i + 1);

                }
            );


            draw();

            return;

        }


        /*
         * Đúp vùng trống → TẠO
         */

        const x =
            worldX(px);


        const y =
            worldY(py);


        const roundedX =
            Math.round(
                x * 100
            ) / 100;


        const roundedY =
            Math.round(
                y * 100
            ) / 100;


        points.push({

            name:
                "M" +
                (
                    points.length +
                    1
                ),

            x:
                roundedX,

            y:
                roundedY

        });


        draw();

    }
);


/* =========================================================
   ZOOM
========================================================= */

function zoom(factor) {

    const cx =
        (
            view.xmin +
            view.xmax
        ) / 2;


    const cy =
        (
            view.ymin +
            view.ymax
        ) / 2;


    const halfX =
        (
            view.xmax -
            view.xmin
        ) *
        factor /
        2;


    const halfY =
        (
            view.ymax -
            view.ymin
        ) *
        factor /
        2;


    view.xmin =
        cx - halfX;


    view.xmax =
        cx + halfX;


    view.ymin =
        cy - halfY;


    view.ymax =
        cy + halfY;


    scheduleDraw();

}


const zoomIn =
    document.getElementById(
        "zoomIn"
    );


if (zoomIn) {

    zoomIn.addEventListener(
        "click",
        () => zoom(0.75)
    );

}


const zoomOut =
    document.getElementById(
        "zoomOut"
    );


if (zoomOut) {

    zoomOut.addEventListener(
        "click",
        () => zoom(1.333333)
    );

}


/* =========================================================
   RESET
========================================================= */

const resetView =
    document.getElementById(
        "resetView"
    );


if (resetView) {

    resetView.addEventListener(
        "click",
        () => {

            view = {

                xmin: -5,
                xmax: 7,

                ymin: -2,
                ymax: 7,

                step: 1

            };


            updateSettingsInputs();

            scheduleDraw();

        }
    );

}


/* =========================================================
   SETTINGS
========================================================= */

const settingsButton =
    document.getElementById(
        "settingsButton"
    );


if (settingsButton) {

    settingsButton.addEventListener(
        "click",
        () => {

            settings.classList.toggle(
                "show"
            );

        }
    );

}


[
    "xmin",
    "xmax",
    "ymin",
    "ymax",
    "step"
]
.forEach(id => {

    const el =
        document.getElementById(id);


    if (el) {

        el.addEventListener(
            "change",
            updateFromSettings
        );

    }

});


function updateFromSettings() {

    const xmin =
        parseFloat(
            document.getElementById(
                "xmin"
            ).value
        );


    const xmax =
        parseFloat(
            document.getElementById(
                "xmax"
            ).value
        );


    const ymin =
        parseFloat(
            document.getElementById(
                "ymin"
            ).value
        );


    const ymax =
        parseFloat(
            document.getElementById(
                "ymax"
            ).value
        );


    const step =
        parseFloat(
            document.getElementById(
                "step"
            ).value
        );


    if (
        !isFinite(xmin) ||
        !isFinite(xmax) ||
        !isFinite(ymin) ||
        !isFinite(ymax) ||
        !isFinite(step)
    ) {

        return;

    }


    if (
        xmin >= xmax ||
        ymin >= ymax ||
        step <= 0
    ) {

        return;

    }


    view = {

        xmin,
        xmax,
        ymin,
        ymax,
        step

    };


    scheduleDraw();

}


function updateSettingsInputs() {

    const xmin =
        document.getElementById(
            "xmin"
        );


    const xmax =
        document.getElementById(
            "xmax"
        );


    const ymin =
        document.getElementById(
            "ymin"
        );


    const ymax =
        document.getElementById(
            "ymax"
        );


    const step =
        document.getElementById(
            "step"
        );


    if (xmin) {

        xmin.value =
            view.xmin;

    }


    if (xmax) {

        xmax.value =
            view.xmax;

    }


    if (ymin) {

        ymin.value =
            view.ymin;

    }


    if (ymax) {

        ymax.value =
            view.ymax;

    }


    if (step) {

        step.value =
            view.step;

    }

}


/* =========================================================
   NÚT THÊM
========================================================= */

const addExpressionButton =
    document.getElementById(
        "addExpression"
    );


if (addExpressionButton) {

    addExpressionButton.addEventListener(
        "click",
        () => addExpression("")
    );

}


const addTableButton =
    document.getElementById(
        "addTable"
    );


if (addTableButton) {

    addTableButton.addEventListener(
        "click",
        addTable
    );

}


/* =========================================================
   FORMAT
========================================================= */

function formatNumber(value) {

    if (
        Math.abs(
            value -
            Math.round(value)
        ) < 1e-9
    ) {

        return String(
            Math.round(value)
        );

    }


    return Number(value)
        .toFixed(2)
        .replace(
            /0+$/,
            ""
        )
        .replace(
            /\.$/,
            ""
        );

}


/* =========================================================
   RESIZE
========================================================= */

window.addEventListener(
    "resize",
    scheduleDraw
);


/* =========================================================
   KHỞI TẠO
========================================================= */

renderExpressions();

renderTables();

updateSettingsInputs();

draw();


/*
 * =========================================================
 * NHẬN HÀM SỐ TỪ EXPRESSION EDITOR
 * =========================================================
 */



/*
 * =========================================================
 * NHẬN HÀM SỐ TỪ EXPRESSION EDITOR
 * =========================================================
 */

function getNextExpressionColor() {

    const colors = [
        "#2563eb",
        "#dc2626",
        "#16a34a",
        "#9333ea",
        "#ea580c",
        "#0891b2",
        "#db2777",
        "#65a30d"
    ];

    return colors[
        expressions.length % colors.length
    ];
}

window.onExpressionCreated = function (data) {

    console.log(
        "Nhận hàm số:",
        data
    );


    /*
     * Thêm biểu thức theo đúng cấu trúc
     * mà drawFunctions() đang sử dụng.
     */

    expressions.push({

        text:
            data.expression,

        latex:
            data.latex,

        compiled:
            data.compiled,

        type:
            data.type || "function",

        visible:
            true,

        color:
            getNextExpressionColor()

    });


    /*
     * Vẽ lại đồ thị
     */

    draw();

};

