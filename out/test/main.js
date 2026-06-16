"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
const jsx_runtime_1 = require("react/jsx-runtime");
const react_1 = require("react");
require("./styles.css");
// Component 1: Image Gallery with Missing Alt Text
function ImageGallery() {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "gallery", children: [(0, jsx_runtime_1.jsx)("h2", { children: "Photo Gallery" }), (0, jsx_runtime_1.jsxs)("div", { className: "gallery-grid", children: [(0, jsx_runtime_1.jsx)("img", { src: "nature-1.jpg" }), (0, jsx_runtime_1.jsx)("img", { src: "nature-2.jpg", alt: "" }), (0, jsx_runtime_1.jsx)("img", { src: "nature-3.jpg" }), (0, jsx_runtime_1.jsx)("img", { src: "nature-4.jpg" })] })] }));
}
// Component 2: Form with Unlabelled Inputs
function ContactForm() {
    const [formData, setFormData] = (0, react_1.useState)({ name: '', email: '', message: '' });
    return ((0, jsx_runtime_1.jsxs)("form", { className: "contact-form", children: [(0, jsx_runtime_1.jsx)("h2", { children: "Contact Us" }), (0, jsx_runtime_1.jsx)("input", { type: "text", placeholder: "Your name", value: formData.name, onChange: (e) => setFormData({ ...formData, name: e.target.value }) }), (0, jsx_runtime_1.jsx)("input", { type: "email", placeholder: "Email address", value: formData.email, onChange: (e) => setFormData({ ...formData, email: e.target.value }) }), (0, jsx_runtime_1.jsx)("textarea", { placeholder: "Your message", value: formData.message, onChange: (e) => setFormData({ ...formData, message: e.target.value }) }), (0, jsx_runtime_1.jsxs)("select", { children: [(0, jsx_runtime_1.jsx)("option", { children: "Choose topic" }), (0, jsx_runtime_1.jsx)("option", { children: "Sales" }), (0, jsx_runtime_1.jsx)("option", { children: "Support" })] }), (0, jsx_runtime_1.jsx)("button", { type: "submit" })] }));
}
// Component 3: Interactive Elements without Roles
function CustomControls() {
    const [count, setCount] = (0, react_1.useState)(0);
    const [isOpen, setIsOpen] = (0, react_1.useState)(false);
    return ((0, jsx_runtime_1.jsxs)("div", { className: "controls", children: [(0, jsx_runtime_1.jsx)("h2", { children: "Custom Controls" }), (0, jsx_runtime_1.jsxs)("div", { onClick: () => setCount(count + 1), children: ["Increment Counter: ", count] }), (0, jsx_runtime_1.jsx)("span", { onClick: () => setIsOpen(!isOpen), children: "Toggle Panel" }), (0, jsx_runtime_1.jsx)("div", { onClick: () => alert('Clicked!'), children: "Click Me" })] }));
}
// Component 4: Low Contrast Text
function LowContrastSection() {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "low-contrast", children: [(0, jsx_runtime_1.jsx)("h2", { children: "Special Offers" }), (0, jsx_runtime_1.jsx)("p", { style: { color: '#999999', backgroundColor: '#cccccc' }, children: "Limited time offer - 20% off all items!" }), (0, jsx_runtime_1.jsx)("div", { style: { color: '#ffff99', backgroundColor: '#ffffff' }, children: "Free shipping on orders over $50" }), (0, jsx_runtime_1.jsx)("span", { style: { color: '#aaaaaa', backgroundColor: '#bbbbbb' }, children: "Terms and conditions apply" })] }));
}
// Component 5: Links without Text
function Navigation() {
    return ((0, jsx_runtime_1.jsxs)("nav", { className: "navigation", children: [(0, jsx_runtime_1.jsx)("a", { href: "/home" }), (0, jsx_runtime_1.jsx)("a", { href: "/about", children: (0, jsx_runtime_1.jsx)("img", { src: "about-icon.png" }) }), (0, jsx_runtime_1.jsx)("a", { href: "/contact" }), (0, jsx_runtime_1.jsx)("a", { href: "/profile", children: (0, jsx_runtime_1.jsx)("span", {}) })] }));
}
// Component 6: Table without Headers
function DataTable() {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "table-container", children: [(0, jsx_runtime_1.jsx)("h2", { children: "Sales Data" }), (0, jsx_runtime_1.jsxs)("table", { children: [(0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: "Product" }), (0, jsx_runtime_1.jsx)("td", { children: "Q1" }), (0, jsx_runtime_1.jsx)("td", { children: "Q2" }), (0, jsx_runtime_1.jsx)("td", { children: "Q3" })] }), (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: "Widget A" }), (0, jsx_runtime_1.jsx)("td", { children: "$1,200" }), (0, jsx_runtime_1.jsx)("td", { children: "$1,500" }), (0, jsx_runtime_1.jsx)("td", { children: "$1,800" })] }), (0, jsx_runtime_1.jsxs)("tr", { children: [(0, jsx_runtime_1.jsx)("td", { children: "Widget B" }), (0, jsx_runtime_1.jsx)("td", { children: "$900" }), (0, jsx_runtime_1.jsx)("td", { children: "$1,100" }), (0, jsx_runtime_1.jsx)("td", { children: "$1,300" })] })] })] }));
}
// Component 7: Poor Heading Hierarchy
function ArticleSection() {
    return ((0, jsx_runtime_1.jsxs)("article", { className: "article", children: [(0, jsx_runtime_1.jsx)("h1", { children: "Main Article Title" }), (0, jsx_runtime_1.jsx)("h4", { children: "Subsection One" }), (0, jsx_runtime_1.jsx)("p", { children: "Some content here..." }), (0, jsx_runtime_1.jsx)("h6", { children: "Details" }), (0, jsx_runtime_1.jsx)("p", { children: "More content..." }), (0, jsx_runtime_1.jsx)("h2", { children: "Another Section" }), (0, jsx_runtime_1.jsx)("h5", { children: "Nested Content" })] }));
}
// Component 8: Duplicate IDs
function DuplicateIdForm() {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "duplicate-form", children: [(0, jsx_runtime_1.jsx)("h2", { children: "Registration Form" }), (0, jsx_runtime_1.jsx)("input", { type: "text", id: "username", placeholder: "Username" }), (0, jsx_runtime_1.jsx)("input", { type: "email", id: "email", placeholder: "Email" }), (0, jsx_runtime_1.jsx)("input", { type: "password", id: "username", placeholder: "Password" }), (0, jsx_runtime_1.jsx)("input", { type: "text", id: "email", placeholder: "Confirm Email" })] }));
}
// Component 9: Invalid ARIA Attributes
function AriaIssues() {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "aria-section", children: [(0, jsx_runtime_1.jsx)("h2", { children: "Dashboard" }), (0, jsx_runtime_1.jsx)("div", { "aria-custom": "true", "aria-status": "active", children: "Status Panel" }), (0, jsx_runtime_1.jsx)("button", { "aria-lable": "Submit", "aria-role": "button", children: "Submit" }), (0, jsx_runtime_1.jsx)("div", { "aria-labelby": "heading1", "aria-describeby": "desc1", children: "Content" })] }));
}
// Component 10: Empty Buttons
function ActionButtons() {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "action-buttons", children: [(0, jsx_runtime_1.jsx)("h2", { children: "Actions" }), (0, jsx_runtime_1.jsx)("button", { onClick: () => console.log('edit') }), (0, jsx_runtime_1.jsx)("button", { onClick: () => console.log('delete'), children: (0, jsx_runtime_1.jsx)("img", { src: "delete-icon.png" }) }), (0, jsx_runtime_1.jsx)("button", { onClick: () => console.log('save') })] }));
}
// Main App Component - Missing lang attribute in HTML
function App() {
    return ((0, jsx_runtime_1.jsxs)("div", { className: "app", children: [(0, jsx_runtime_1.jsxs)("header", { className: "header", children: [(0, jsx_runtime_1.jsx)("h1", { children: "Accessibility Test Suite" }), (0, jsx_runtime_1.jsx)("p", { children: "Components with various A11y issues for testing" })] }), (0, jsx_runtime_1.jsxs)("main", { className: "main-content", children: [(0, jsx_runtime_1.jsx)(ImageGallery, {}), (0, jsx_runtime_1.jsx)(ContactForm, {}), (0, jsx_runtime_1.jsx)(CustomControls, {}), (0, jsx_runtime_1.jsx)(LowContrastSection, {}), (0, jsx_runtime_1.jsx)(Navigation, {}), (0, jsx_runtime_1.jsx)(DataTable, {}), (0, jsx_runtime_1.jsx)(ArticleSection, {}), (0, jsx_runtime_1.jsx)(DuplicateIdForm, {}), (0, jsx_runtime_1.jsx)(AriaIssues, {}), (0, jsx_runtime_1.jsx)(ActionButtons, {})] }), (0, jsx_runtime_1.jsx)("footer", { className: "footer", children: (0, jsx_runtime_1.jsx)("p", { children: "Test Components \u00A9 2025" }) })] }));
}
exports.default = App;
