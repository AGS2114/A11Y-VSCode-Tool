"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.UnlabelledInputExample = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const UnlabelledInputExample = () => {
    return ((0, jsx_runtime_1.jsx)("form", { children: (0, jsx_runtime_1.jsx)("input", { type: "text", placeholder: "Email" }) }));
};
exports.UnlabelledInputExample = UnlabelledInputExample;
exports.default = exports.UnlabelledInputExample;
