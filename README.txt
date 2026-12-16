PAGE- https://anishkumal-code.github.io/FullStackAssignment2/

CET138 Full Stack Development — Assignment 1 (ePortfolio)
=========================================================

Student Name : Anish Kumal
Student ID   : 250970552
College      : ISMT College
Programme    : BSc.IT (Expected Graduation: 2029)
Location     : Bharatpur, Chitwan
Email        : anishkumal1000@gmail.com
Module Tutor : Rupak Sir
Submitted    : December 2026


INCLUDED SECTIONS & STANDALONE WORKING EXAMPLES
-----------------------------------------------
- Main ePortfolio : index.html
- Section 01 — What is Full Stack Development?
    Demo: demos/full-stack-demo.html (TaskFlow 3-Tier Request/Response Simulator)
- Section 02 — HTML
    Demo: demos/html-demo.html (DevSummit 2026 — Pure Semantic HTML5, 0 JS)
- Section 03 — CSS
    Demo: demos/css-demo.html (Narayani Roasters — Pure CSS3 & Layout Lab, 0 JS)
- Section 04 — Bootstrap Framework
    Demo: demos/bootstrap-demo.html (GradLaunch — Bootstrap 5.3.9 Job Portal)
- Section 05 — JavaScript
    Demo: demos/javascript-demo.html (DevTrack — Vanilla ES6+ Application Tracker)

FOLDER STRUCTURE
----------------
index.html
README.txt
assets/
  css/style.css
  js/main.js
  fonts/ (self-hosted Inter, Plus Jakarta Sans, JetBrains Mono WOFF2)
  vendor/bootstrap/ (official Bootstrap 5.3.9 CSS & bundle JS)
demos/
  full-stack-demo.html, fullstack-demo.css, fullstack-demo.js
  html-demo.html
  css-demo.html, css-demo.css
  bootstrap-demo.html
  javascript-demo.html, js-demo.css, js-demo.js

NOTE ON OFFLINE ARCHITECTURE
----------------------------
Because a static ZIP opened via file:// cannot run a live backend server or
ES module imports without CORS errors:
- All scripts use classic 'use strict' IIFEs with `defer`.
- Demo 01 (TaskFlow) and Demo 05's mock sync simulate asynchronous HTTP/JSON
  API calls and persist state safely in `localStorage`.
