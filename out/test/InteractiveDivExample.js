"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.InteractiveDivExample = void 0;
const jsx_runtime_1 = require("react/jsx-runtime");
const InteractiveDivExample = () => {
    return ((0, jsx_runtime_1.jsx)("div", { children: (0, jsx_runtime_1.jsx)("div", { onClick: () => alert('Clicked!'), children: " Click Me " }) }));
};
exports.InteractiveDivExample = InteractiveDivExample;
exports.default = exports.InteractiveDivExample;
