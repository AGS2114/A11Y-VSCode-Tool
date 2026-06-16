"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ExampleComponent = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const ExampleComponent = () => {
    return ((0, jsx_runtime_1.jsxs)("div", { children: [(0, jsx_runtime_1.jsx)("img", { src: "example.jpg" }), (0, jsx_runtime_1.jsx)("p", { style: { color: "#ccc", backgroundColor: "#fff" }, children: "Low contrast text example" }), (0, jsx_runtime_1.jsx)("form", { children: (0, jsx_runtime_1.jsx)("input", { type: "text", placeholder: "Name" }) })] }));
};
exports.ExampleComponent = ExampleComponent;
exports.default = exports.ExampleComponent;
