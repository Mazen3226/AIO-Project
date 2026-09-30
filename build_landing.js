const fs = require('fs');
const path = require('path');

const targetPath = path.join(__dirname, 'dashboard', 'landing.html');

// Read and convert local image files to base64 Data URIs so landing.html is completely self-contained
function getBase64Image(relPath, mime) {
  const fullPath = path.join(__dirname, relPath);
  if (fs.existsSync(fullPath)) {
    return `data:${mime};base64,${fs.readFileSync(fullPath).toString('base64')}`;
  }
  return relPath;
}

const staLogoData = getBase64Image('dashboard/Images/STA logo.jpg', 'image/jpeg');
const aioLogoData = getBase64Image('dashboard/Images/AIO.png', 'image/png');
const heroImgData = getBase64Image('dashboard/Images/signspeaker_hero.jpg', 'image/jpeg');

const htmlContent = `<!DOCTYPE html>
<html lang="en" dir="ltr">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>SignSpeaker — STA × AIO Smart Glove</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link href="https://fonts.googleapis.com/css2?family=Cairo:wght@400;600;700;800;900&family=Inter:wght@300;400;500;600;700;800&display=swap" rel="stylesheet">
  <style>
    :root {
      --bg: #050a18;
      --bg-gradient: radial-gradient(circle at 50% 0%, #0d1e47 0%, #050a18 70%);
      --card-bg: rgba(16, 26, 56, 0.72);
      --card-hover: rgba(22, 36, 76, 0.85);
      --card-border: rgba(56, 189, 248, 0.16);
      --card-border-hover: rgba(56, 189, 248, 0.45);
      --text: #f8fafc;
      --text-muted: #94a3b8;
      --accent: #38bdf8;
      --accent-hover: #7dd3fc;
      --accent-glow: rgba(56, 189, 248, 0.35);
      --accent-soft: rgba(56, 189, 248, 0.12);
      --sta-red: #e50914;
      --aio-blue: #0284c7;
      --green: #10b981;
      --amber: #f59e0b;
      --nav-bg: rgba(5, 10, 24, 0.82);
      --lcd-bg: #031424;
      --lcd-border: #0ea5e9;
      --lcd-text: #38bdf8;
      --lcd-glow: rgba(56, 189, 248, 0.5);
      --font-en: 'Inter', -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      --font-ar: 'Cairo', 'Inter', -apple-system, sans-serif;
      --font: var(--font-en);
      --shadow-lg: 0 20px 45px -12px rgba(0, 0, 0, 0.65), 0 0 25px rgba(56, 189, 248, 0.1);
      --radius-sm: 8px;
      --radius-md: 14px;
      --radius-lg: 22px;
      --transition: all 0.3s cubic-bezier(0.16, 1, 0.3, 1);
    }

    [data-theme="light"] {
      --bg: #f8fafc;
      --bg-gradient: radial-gradient(circle at 50% 0%, #e0f2fe 0%, #f8fafc 70%);
      --card-bg: rgba(255, 255, 255, 0.92);
      --card-hover: rgba(255, 255, 255, 1);
      --card-border: rgba(148, 163, 184, 0.28);
      --card-border-hover: rgba(2, 132, 199, 0.45);
      --text: #0f172a;
      --text-muted: #64748b;
      --accent: #0284c7;
      --accent-hover: #0369a1;
      --accent-glow: rgba(2, 132, 199, 0.25);
      --accent-soft: rgba(2, 132, 199, 0.08);
      --nav-bg: rgba(248, 250, 252, 0.88);
      --lcd-bg: #082f49;
      --lcd-border: #0284c7;
      --lcd-text: #7dd3fc;
      --lcd-glow: rgba(2, 132, 199, 0.4);
      --shadow-lg: 0 16px 36px -10px rgba(15, 23, 42, 0.12), 0 0 15px rgba(2, 132, 199, 0.06);
    }

    html[dir="rtl"] {
      --font: var(--font-ar);
    }

    * { box-sizing: border-box; margin: 0; padding: 0; }
    html { scroll-behavior: smooth; font-size: 16px; }
    body {
      background: var(--bg);
      background-image: var(--bg-gradient);
      background-attachment: fixed;
      color: var(--text);
      font-family: var(--font);
      line-height: 1.6;
      overflow-x: hidden;
      transition: background 0.4s ease, color 0.4s ease;
    }

    /* Container */
    .container {
      max-width: 1260px;
      margin: 0 auto;
      padding: 0 20px;
    }

    /* =============================================================
       TOP NAVIGATION BAR HEADER
       ============================================================= */
    #topNav {
      position: sticky;
      top: 0;
      z-index: 100;
      background: var(--nav-bg);
      backdrop-filter: blur(16px);
      -webkit-backdrop-filter: blur(16px);
      border-bottom: 1px solid var(--card-border);
      transition: var(--transition);
    }
    .nav-inner {
      display: flex;
      align-items: center;
      justify-content: space-between;
      height: 72px;
      gap: 14px;
    }
    .brand-group {
      display: inline-flex;
      align-items: center;
      gap: 12px;
      text-decoration: none;
      color: inherit;
      flex-shrink: 0;
      white-space: nowrap;
    }
    .brand-logos {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      background: #ffffff;
      padding: 4px 10px;
      border-radius: 9px;
      box-shadow: 0 2px 8px rgba(0, 0, 0, 0.12);
      height: 40px;
      box-sizing: border-box;
      flex-shrink: 0;
    }
    .brand-logos img {
      height: 26px;
      width: auto;
      max-width: 74px;
      object-fit: contain;
      display: block;
    }
    .logo-sep {
      color: #94a3b8;
      font-weight: 700;
      font-size: 13px;
      line-height: 1;
      user-select: none;
    }
    .brand-text {
      display: flex;
      flex-direction: column;
      justify-content: center;
      white-space: nowrap;
    }
    .brand-name {
      font-size: 18px;
      font-weight: 800;
      letter-spacing: -0.02em;
      line-height: 1.15;
      display: flex;
      align-items: center;
      gap: 6px;
      color: var(--text);
      white-space: nowrap;
    }
    .brand-sub {
      font-size: 10.5px;
      font-weight: 700;
      color: var(--accent);
      text-transform: uppercase;
      letter-spacing: 0.05em;
      line-height: 1.2;
      margin-top: 2px;
      white-space: nowrap;
    }

    .nav-links {
      display: flex;
      align-items: center;
      gap: clamp(10px, 1.5vw, 20px);
      list-style: none;
      margin: 0;
      padding: 0;
      flex-shrink: 1;
    }
    .nav-links li {
      display: inline-flex;
      align-items: center;
      white-space: nowrap !important;
      flex-shrink: 0;
    }
    .nav-links a {
      color: var(--text-muted);
      text-decoration: none;
      font-size: 13.5px;
      font-weight: 600;
      padding: 6px 0;
      display: inline-flex;
      align-items: center;
      transition: var(--transition);
      position: relative;
      white-space: nowrap !important; /* CRITICAL: keeps each link button strictly on ONE line */
      line-height: 1;
    }
    .nav-links a::after {
      content: '';
      position: absolute;
      bottom: -2px;
      left: 0;
      width: 0%;
      height: 2px;
      background: var(--accent);
      border-radius: 2px;
      transition: width 0.25s ease;
    }
    .nav-links a:hover {
      color: var(--accent);
    }
    .nav-links a:hover::after {
      width: 100%;
    }

    .nav-actions {
      display: flex;
      align-items: center;
      gap: 8px;
      flex-shrink: 0;
      white-space: nowrap;
    }
    .pill-btn {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      color: var(--text);
      height: 38px;
      padding: 0 14px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 700;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      box-sizing: border-box;
      transition: var(--transition);
      white-space: nowrap !important;
      flex-shrink: 0;
    }
    .pill-btn:hover {
      border-color: var(--accent);
      background: var(--card-hover);
      color: var(--accent);
      transform: translateY(-1px);
    }
    .icon-btn {
      width: 38px;
      height: 38px;
      border-radius: 50%;
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      color: var(--text);
      display: inline-flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      font-size: 15px;
      box-sizing: border-box;
      transition: var(--transition);
      flex-shrink: 0;
    }
    .icon-btn:hover {
      border-color: var(--accent);
      color: var(--accent);
      transform: rotate(15deg);
    }
    .cta-btn {
      background: linear-gradient(135deg, #0284c7 0%, #38bdf8 100%);
      color: #ffffff !important;
      border: none;
      height: 38px;
      padding: 0 16px;
      border-radius: 9px;
      font-size: 13px;
      font-weight: 700;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 7px;
      cursor: pointer;
      box-sizing: border-box;
      box-shadow: 0 4px 16px var(--accent-glow);
      transition: var(--transition);
      white-space: nowrap !important;
      flex-shrink: 0;
    }
    .cta-btn:hover {
      box-shadow: 0 6px 24px var(--accent-glow);
      transform: translateY(-2px);
      filter: brightness(1.08);
    }

    /* =============================================================
       HERO HEADER SECTION
       ============================================================= */
    .hero-section {
      padding: 64px 0 54px;
      position: relative;
    }
    .hero-grid {
      display: grid;
      grid-template-columns: 1.18fr 0.82fr;
      gap: 48px;
      align-items: center;
    }
    .hero-content {
      display: flex;
      flex-direction: column;
      align-items: flex-start;
      justify-content: center;
      text-align: left;
    }
    .eyebrow-pill {
      display: inline-flex;
      align-items: center;
      gap: 10px;
      background: var(--accent-soft);
      border: 1px solid var(--card-border);
      height: 34px;
      padding: 0 16px;
      border-radius: 999px;
      font-size: 12.5px;
      font-weight: 700;
      color: var(--accent);
      margin-bottom: 20px;
      line-height: 1;
    }
    .pulse-dot {
      width: 8px;
      height: 8px;
      border-radius: 50%;
      background: var(--green);
      box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7);
      animation: pulse 2s infinite;
      flex-shrink: 0;
    }
    @keyframes pulse {
      0% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0.7); }
      70% { transform: scale(1); box-shadow: 0 0 0 8px rgba(16, 185, 129, 0); }
      100% { transform: scale(0.95); box-shadow: 0 0 0 0 rgba(16, 185, 129, 0); }
    }
    .hero-title {
      font-size: clamp(34px, 4.2vw, 52px);
      font-weight: 800;
      line-height: 1.18;
      letter-spacing: -0.025em;
      margin-bottom: 20px;
      color: var(--text);
    }
    .gradient-text {
      background: linear-gradient(135deg, #38bdf8 10%, #818cf8 50%, #f472b6 100%);
      -webkit-background-clip: text;
      -webkit-text-fill-color: transparent;
      display: inline-block;
    }
    .hero-desc {
      font-size: 16.5px;
      color: var(--text-muted);
      line-height: 1.75;
      margin-bottom: 30px;
      max-width: 570px;
    }
    .hero-actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 14px;
      margin-bottom: 42px;
    }
    .hero-actions .cta-btn {
      height: 48px;
      padding: 0 24px;
      border-radius: 12px;
      font-size: 15px;
      font-weight: 700;
      gap: 10px;
    }
    .btn-secondary {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      color: var(--text);
      height: 48px;
      padding: 0 22px;
      border-radius: 12px;
      font-size: 15px;
      font-weight: 700;
      text-decoration: none;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 8px;
      box-sizing: border-box;
      transition: var(--transition);
      white-space: nowrap;
    }
    .btn-secondary:hover {
      border-color: var(--accent);
      background: var(--card-hover);
      color: var(--accent);
      transform: translateY(-2px);
    }

    .hero-metrics {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 24px;
      padding-top: 24px;
      border-top: 1px solid var(--card-border);
      width: 100%;
      align-items: start;
    }
    .metric-item {
      display: flex;
      flex-direction: column;
    }
    .metric-item b {
      font-size: 28px;
      font-weight: 800;
      color: var(--text);
      letter-spacing: -0.02em;
      line-height: 1.15;
      margin-bottom: 4px;
      display: block;
    }
    .metric-item span {
      font-size: 12px;
      color: var(--text-muted);
      font-weight: 600;
      text-transform: uppercase;
      letter-spacing: 0.05em;
      line-height: 1.4;
      display: block;
    }

    /* Hero Visual Card */
    .hero-visual {
      display: flex;
      justify-content: center;
      align-items: center;
    }
    .hero-visual-card {
      position: relative;
      border-radius: var(--radius-lg);
      overflow: hidden;
      border: 1px solid var(--card-border);
      box-shadow: var(--shadow-lg);
      background: var(--card-bg);
      transform: perspective(1000px) rotateY(-4deg);
      transition: transform 0.5s ease;
      width: 100%;
      max-width: 500px;
    }
    .hero-visual-card:hover {
      transform: perspective(1000px) rotateY(0deg) scale(1.02);
    }
    .hero-visual-card img {
      width: 100%;
      height: auto;
      display: block;
      object-fit: cover;
      aspect-ratio: 4 / 3;
    }
    .hero-floating-badge {
      position: absolute;
      top: 16px;
      right: 16px;
      background: rgba(5, 10, 24, 0.78);
      backdrop-filter: blur(10px);
      border: 1px solid var(--accent);
      height: 32px;
      padding: 0 12px;
      border-radius: 999px;
      font-size: 12px;
      font-weight: 700;
      color: var(--accent);
      display: inline-flex;
      align-items: center;
      gap: 6px;
      box-sizing: border-box;
    }
    .hero-overlay-card {
      position: absolute;
      bottom: 16px;
      left: 16px;
      right: 16px;
      background: rgba(16, 26, 56, 0.90);
      backdrop-filter: blur(16px);
      border: 1px solid var(--card-border);
      padding: 14px 18px;
      border-radius: var(--radius-md);
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      box-sizing: border-box;
    }
    .overlay-text b {
      display: block;
      font-size: 14px;
      font-weight: 700;
      color: #ffffff;
      line-height: 1.25;
    }
    .overlay-text span {
      font-size: 12px;
      color: var(--accent);
      line-height: 1.2;
    }
    .hero-overlay-card .pill-btn {
      height: 34px;
      padding: 0 12px;
      font-size: 12.5px;
      flex-shrink: 0;
    }

    /* =============================================================
       SECTION GENERAL HEADERS
       ============================================================= */
    section {
      padding: 76px 0;
    }
    .section-head {
      text-align: center;
      max-width: 720px;
      margin: 0 auto 52px;
      display: flex;
      flex-direction: column;
      align-items: center;
    }
    .section-tag {
      font-size: 12px;
      font-weight: 800;
      text-transform: uppercase;
      letter-spacing: 0.1em;
      color: var(--accent);
      background: var(--accent-soft);
      border: 1px solid var(--card-border);
      height: 28px;
      padding: 0 14px;
      border-radius: 999px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      margin-bottom: 14px;
    }
    .section-title {
      font-size: clamp(28px, 3.4vw, 40px);
      font-weight: 800;
      letter-spacing: -0.025em;
      line-height: 1.25;
      margin-bottom: 14px;
      color: var(--text);
    }
    .section-desc {
      font-size: 16.5px;
      color: var(--text-muted);
      line-height: 1.7;
      max-width: 640px;
      margin: 0 auto;
    }

    /* Institutional Alliance (About) */
    .alliance-grid {
      display: grid;
      grid-template-columns: repeat(2, 1fr);
      gap: 32px;
      margin-bottom: 32px;
    }
    .partner-card {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: var(--radius-lg);
      padding: 36px;
      transition: var(--transition);
      position: relative;
      overflow: hidden;
    }
    .partner-card:hover {
      border-color: var(--card-border-hover);
      transform: translateY(-4px);
      box-shadow: var(--shadow-lg);
    }
    .partner-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 20px;
      gap: 12px;
    }
    .partner-logo-box {
      height: 52px;
      padding: 6px 14px;
      background: #ffffff;
      border-radius: 10px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      box-shadow: 0 2px 8px rgba(0,0,0,0.1);
    }
    .partner-logo-box img {
      max-height: 38px;
      width: auto;
      max-width: 110px;
      object-fit: contain;
      display: block;
    }
    .partner-badge {
      font-size: 11.5px;
      font-weight: 700;
      padding: 5px 12px;
      border-radius: 6px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
    }
    .partner-name {
      font-size: 21px;
      font-weight: 800;
      line-height: 1.25;
      margin-bottom: 6px;
    }
    .partner-sub {
      font-size: 13px;
      font-weight: 700;
      color: var(--accent);
      margin-bottom: 14px;
    }
    .partner-desc {
      font-size: 14.5px;
      color: var(--text-muted);
      line-height: 1.7;
      margin-bottom: 20px;
    }
    .partner-list {
      list-style: none;
      display: flex;
      flex-direction: column;
      gap: 10px;
    }
    .partner-list li {
      font-size: 13.5px;
      color: var(--text);
      display: flex;
      align-items: center;
      gap: 8px;
    }
    .partner-list li::before {
      content: '✔';
      color: var(--accent);
      font-size: 12px;
      font-weight: bold;
    }

    .alliance-banner {
      background: linear-gradient(135deg, rgba(2, 132, 199, 0.15) 0%, rgba(229, 9, 20, 0.15) 100%);
      border: 1px solid var(--card-border);
      border-radius: var(--radius-md);
      padding: 24px 32px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 24px;
    }
    .alliance-banner-text b {
      display: block;
      font-size: 16px;
      margin-bottom: 4px;
    }
    .alliance-banner-text span {
      font-size: 14px;
      color: var(--text-muted);
    }

    /* Core Capabilities (Features) */
    .features-grid {
      display: grid;
      grid-template-columns: repeat(3, 1fr);
      gap: 24px;
    }
    .feature-card {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: var(--radius-md);
      padding: 30px;
      transition: var(--transition);
      display: flex;
      flex-direction: column;
      justify-content: space-between;
    }
    .feature-card:hover {
      border-color: var(--card-border-hover);
      transform: translateY(-4px);
      box-shadow: var(--shadow-lg);
    }
    .feature-icon-box {
      width: 48px;
      height: 48px;
      border-radius: var(--radius-sm);
      background: var(--accent-soft);
      border: 1px solid var(--card-border);
      color: var(--accent);
      display: flex;
      align-items: center;
      justify-content: center;
      font-size: 22px;
      margin-bottom: 20px;
    }
    .feature-title {
      font-size: 19px;
      font-weight: 700;
      line-height: 1.3;
      margin-bottom: 10px;
    }
    .feature-desc {
      font-size: 14px;
      color: var(--text-muted);
      line-height: 1.65;
      margin-bottom: 20px;
    }
    .feature-badge {
      font-size: 11px;
      font-weight: 600;
      color: var(--accent);
      background: var(--accent-soft);
      padding: 4px 10px;
      border-radius: 6px;
      display: inline-block;
      width: fit-content;
    }

    /* Interactive Demo Console */
    .demo-console {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: var(--radius-lg);
      padding: 36px;
      box-shadow: var(--shadow-lg);
    }
    .demo-topbar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 24px;
      padding-bottom: 16px;
      border-bottom: 1px solid var(--card-border);
    }
    .demo-topbar-title h3 {
      font-size: 21px;
      font-weight: 800;
      line-height: 1.25;
      margin-bottom: 4px;
    }
    .demo-topbar-title p {
      font-size: 13.5px;
      color: var(--text-muted);
    }
    .demo-grid {
      display: grid;
      grid-template-columns: 1.15fr 0.85fr;
      gap: 32px;
    }

    /* LCD Screen */
    .lcd-preview-card {
      margin-bottom: 24px;
    }
    .lcd-label {
      font-size: 11px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.08em;
      color: var(--text-muted);
      margin-bottom: 8px;
      display: flex;
      align-items: center;
      justify-content: space-between;
    }
    .lcd-screen {
      background: var(--lcd-bg);
      border: 2px solid var(--lcd-border);
      border-radius: 10px;
      padding: 16px 20px;
      font-family: ui-monospace, "Cascadia Mono", Consolas, monospace;
      font-size: 20px;
      line-height: 1.35;
      color: var(--lcd-text);
      text-shadow: 0 0 8px var(--lcd-glow);
      box-shadow: inset 0 0 16px rgba(0, 0, 0, 0.7);
      min-height: 80px;
      display: flex;
      flex-direction: column;
      justify-content: center;
      transition: var(--transition);
    }
    .lcd-line {
      white-space: pre;
      overflow: hidden;
      text-overflow: ellipsis;
      letter-spacing: 0.04em;
    }
    .lcd-line.sub {
      opacity: 0.8;
      font-size: 16px;
    }

    /* Gesture Button Grid */
    .gesture-group-title {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-muted);
      margin: 16px 0 10px;
      display: flex;
      align-items: center;
      gap: 6px;
    }
    .gesture-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 8px;
    }
    .gesture-chip {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      color: var(--text);
      padding: 8px 14px;
      border-radius: 999px;
      font-size: 13px;
      font-weight: 600;
      cursor: pointer;
      display: inline-flex;
      align-items: center;
      gap: 6px;
      transition: var(--transition);
      user-select: none;
    }
    .gesture-chip:hover {
      border-color: var(--accent);
      background: var(--card-hover);
      color: var(--accent);
      transform: translateY(-2px);
    }
    .gesture-chip.active {
      border-color: var(--accent);
      background: var(--accent-soft);
      color: var(--accent);
      box-shadow: 0 0 12px var(--accent-glow);
    }
    .gesture-chip.highlight {
      border-color: #60a5fa;
      background: rgba(96, 165, 250, 0.15);
      color: #93c5fd;
    }

    /* Waveform Canvas & Telemetry */
    .telemetry-card {
      display: flex;
      flex-direction: column;
      height: 100%;
    }
    .waveform-box {
      background: rgba(0, 0, 0, 0.25);
      border: 1px solid var(--card-border);
      border-radius: var(--radius-md);
      padding: 16px;
      flex: 1;
      display: flex;
      flex-direction: column;
    }
    .waveform-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 12px;
    }
    .waveform-title {
      font-size: 12px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-muted);
    }
    .confidence-badge {
      font-size: 12px;
      font-weight: 700;
      padding: 3px 10px;
      border-radius: 999px;
      background: rgba(16, 185, 129, 0.15);
      color: var(--green);
      border: 1px solid rgba(16, 185, 129, 0.3);
    }
    #waveCanvas {
      width: 100%;
      height: 190px;
      background: transparent;
      border-radius: var(--radius-sm);
      display: block;
    }
    .waveform-legend {
      display: flex;
      align-items: center;
      justify-content: center;
      gap: 18px;
      margin-top: 14px;
      font-size: 12px;
      font-weight: 600;
      color: var(--text-muted);
    }
    .legend-dot {
      display: inline-block;
      width: 8px;
      height: 8px;
      border-radius: 50%;
      margin-right: 5px;
    }
    html[dir="rtl"] .legend-dot {
      margin-right: 0;
      margin-left: 5px;
    }

    /* Pipeline Architecture */
    .pipeline-grid {
      display: grid;
      grid-template-columns: repeat(4, 1fr);
      gap: 20px;
      position: relative;
    }
    .pipeline-card {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: var(--radius-md);
      padding: 26px;
      position: relative;
      transition: var(--transition);
    }
    .pipeline-card:hover {
      border-color: var(--accent);
      transform: translateY(-4px);
    }
    .pipeline-step {
      font-size: 30px;
      font-weight: 900;
      color: var(--accent);
      opacity: 0.45;
      line-height: 1;
      margin-bottom: 14px;
    }
    .pipeline-title {
      font-size: 17px;
      font-weight: 700;
      line-height: 1.3;
      margin-bottom: 8px;
    }
    .pipeline-desc {
      font-size: 13.5px;
      color: var(--text-muted);
      line-height: 1.6;
    }

    /* Specifications Table */
    .specs-card {
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      border-radius: var(--radius-lg);
      overflow: hidden;
      box-shadow: var(--shadow-lg);
    }
    table.specs-table {
      width: 100%;
      border-collapse: collapse;
      text-align: left;
    }
    html[dir="rtl"] table.specs-table {
      text-align: right;
    }
    table.specs-table th {
      background: rgba(0, 0, 0, 0.2);
      padding: 16px 22px;
      font-size: 12.5px;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--text-muted);
      border-bottom: 1px solid var(--card-border);
    }
    table.specs-table td {
      padding: 16px 22px;
      font-size: 14px;
      border-bottom: 1px solid var(--card-border);
    }
    table.specs-table tr:last-child td {
      border-bottom: none;
    }
    .spec-tag {
      font-weight: 700;
      color: var(--text);
    }
    .spec-meta {
      font-size: 12px;
      color: var(--accent);
      background: var(--accent-soft);
      padding: 3px 8px;
      border-radius: 6px;
      display: inline-block;
    }

    /* Call To Action Banner */
    .cta-banner-section {
      padding: 60px 0 80px;
    }
    .cta-banner-card {
      background: linear-gradient(135deg, rgba(2, 132, 199, 0.22) 0%, rgba(56, 189, 248, 0.12) 50%, rgba(229, 9, 20, 0.18) 100%);
      border: 1px solid var(--card-border-hover);
      border-radius: var(--radius-lg);
      padding: 48px;
      text-align: center;
      position: relative;
      overflow: hidden;
      box-shadow: var(--shadow-lg);
    }
    .cta-banner-card h2 {
      font-size: clamp(28px, 3.4vw, 42px);
      font-weight: 800;
      line-height: 1.25;
      margin-bottom: 16px;
    }
    .cta-banner-card p {
      font-size: 16px;
      color: var(--text-muted);
      max-width: 600px;
      margin: 0 auto 32px;
      line-height: 1.7;
    }
    .cta-banner-buttons {
      display: flex;
      justify-content: center;
      gap: 16px;
      flex-wrap: wrap;
    }
    .cta-banner-buttons .cta-btn,
    .cta-banner-buttons .btn-secondary {
      height: 48px;
      padding: 0 24px;
      border-radius: 12px;
      font-size: 15px;
      font-weight: 700;
    }

    /* Footer */
    footer {
      border-top: 1px solid var(--card-border);
      padding: 48px 0 36px;
      background: rgba(0, 0, 0, 0.2);
    }
    .footer-inner {
      display: flex;
      flex-direction: column;
      align-items: center;
      text-align: center;
      gap: 20px;
    }
    .footer-logos {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 10px;
      background: #ffffff;
      padding: 6px 14px;
      border-radius: 10px;
      height: 44px;
      box-sizing: border-box;
    }
    .footer-logos img {
      height: 28px;
      width: auto;
      max-width: 80px;
      object-fit: contain;
      display: block;
    }
    .footer-title {
      font-size: 17px;
      font-weight: 800;
      margin-top: 4px;
    }
    .footer-credits {
      font-size: 13.5px;
      color: var(--text-muted);
      max-width: 580px;
      line-height: 1.65;
    }
    .footer-links {
      display: flex;
      gap: 20px;
      list-style: none;
      margin-top: 8px;
    }
    .footer-links a {
      color: var(--accent);
      text-decoration: none;
      font-size: 13.5px;
      font-weight: 600;
    }

    /* Scroll To Top */
    #scrollUpBtn {
      position: fixed;
      bottom: 24px;
      right: 24px;
      z-index: 90;
      width: 44px;
      height: 44px;
      border-radius: 50%;
      background: var(--card-bg);
      border: 1px solid var(--card-border);
      color: var(--accent);
      display: flex;
      align-items: center;
      justify-content: center;
      cursor: pointer;
      box-shadow: 0 4px 14px rgba(0,0,0,0.3);
      opacity: 0;
      pointer-events: none;
      transition: var(--transition);
    }
    #scrollUpBtn.visible {
      opacity: 1;
      pointer-events: auto;
      transform: translateY(0);
    }
    #scrollUpBtn:hover {
      background: var(--accent);
      color: #ffffff;
      transform: translateY(-3px);
    }

    /* =============================================================
       ARABIC & RTL REFINED OVERRIDES
       ============================================================= */
    html[dir="rtl"] {
      --font: var(--font-ar);
    }
    html[dir="rtl"] body {
      text-align: right;
    }
    html[dir="rtl"] .hero-content {
      align-items: flex-start;
      text-align: right;
    }
    html[dir="rtl"] .hero-title {
      line-height: 1.34;
      letter-spacing: 0;
    }
    html[dir="rtl"] .hero-desc {
      text-align: right;
    }
    html[dir="rtl"] .hero-actions {
      justify-content: flex-start;
    }
    html[dir="rtl"] .hero-metrics {
      text-align: right;
    }
    html[dir="rtl"] .hero-floating-badge {
      right: auto;
      left: 16px;
    }
    html[dir="rtl"] .section-head {
      text-align: center;
      align-items: center;
    }
    html[dir="rtl"] .section-title {
      line-height: 1.35;
      letter-spacing: 0;
    }
    html[dir="rtl"] .brand-name {
      letter-spacing: 0;
    }
    html[dir="rtl"] .brand-sub {
      letter-spacing: 0.02em;
    }
    html[dir="rtl"] .partner-card {
      text-align: right;
    }
    html[dir="rtl"] .partner-header {
      flex-direction: row-reverse;
    }
    html[dir="rtl"] .feature-card {
      text-align: right;
    }
    html[dir="rtl"] .demo-topbar {
      flex-direction: row-reverse;
    }
    html[dir="rtl"] table.specs-table th,
    html[dir="rtl"] table.specs-table td {
      text-align: right;
    }
    html[dir="rtl"] .footer-inner {
      text-align: center;
    }
    html[dir="rtl"] #scrollUpBtn {
      right: auto;
      left: 24px;
    }

    /* =============================================================
       RESPONSIVE BREAKPOINTS
       ============================================================= */
    @media (max-width: 1120px) {
      .nav-inner { gap: 10px; }
      .nav-links { gap: 10px; }
      .nav-links a { font-size: 12.5px; }
      .brand-name { font-size: 16px; }
      .brand-sub { font-size: 9.5px; }
      .brand-logos { height: 36px; padding: 2px 7px; gap: 5px; }
      .brand-logos img { height: 22px; max-width: 62px; }
      .pill-btn, .cta-btn { height: 35px; padding: 0 11px; font-size: 12px; }
      .icon-btn { width: 35px; height: 35px; font-size: 14px; }
    }
    @media (max-width: 920px) {
      .nav-links { display: none; }
      .hero-grid { grid-template-columns: 1fr; gap: 40px; }
      .hero-content { align-items: center; text-align: center; }
      html[dir="rtl"] .hero-content { align-items: center; text-align: center; }
      .hero-desc { text-align: center; }
      html[dir="rtl"] .hero-desc { text-align: center; }
      .hero-actions { justify-content: center; }
      html[dir="rtl"] .hero-actions { justify-content: center; }
      .hero-metrics { text-align: center; }
      html[dir="rtl"] .hero-metrics { text-align: center; }
      .hero-visual-card { transform: none !important; max-width: 520px; margin: 0 auto; }
      .alliance-grid { grid-template-columns: 1fr; }
      .features-grid { grid-template-columns: repeat(2, 1fr); }
      .demo-grid { grid-template-columns: 1fr; }
      .pipeline-grid { grid-template-columns: repeat(2, 1fr); }
    }
    @media (max-width: 768px) {
      .nav-inner { height: 66px; }
      .features-grid { grid-template-columns: 1fr; }
      .pipeline-grid { grid-template-columns: 1fr; }
      .hero-metrics { grid-template-columns: 1fr; gap: 16px; }
      .alliance-banner { flex-direction: column; text-align: center; }
      table.specs-table th, table.specs-table td { padding: 12px 14px; font-size: 13px; }
    }
    @media (max-width: 580px) {
      .nav-inner { height: 62px; }
      .brand-sub { display: none; }
      .brand-name { font-size: 15px; }
      .brand-logos { height: 34px; padding: 2px 6px; gap: 4px; }
      .brand-logos img { height: 20px; max-width: 54px; }
      .pill-btn { height: 34px; padding: 0 9px; font-size: 11.5px; }
      .icon-btn { width: 34px; height: 34px; font-size: 13px; }
      .cta-btn { height: 34px; padding: 0 10px; font-size: 11.5px; }
      .hero-section { padding: 40px 0 32px; }
      .hero-title { font-size: 28px; }
      .hero-actions { flex-direction: column; width: 100%; }
      .hero-actions a { width: 100%; text-align: center; justify-content: center; }
    }
  </style>
</head>
<body>

  <!-- Sticky Navbar -->
  <nav id="topNav">
    <div class="container nav-inner">
      <a href="#top" class="brand-group">
        <div class="brand-logos">
          <img src="${staLogoData}" alt="STA Logo" onerror="this.src='Logos/STA logo.jpg'">
          <span class="logo-sep">×</span>
          <img src="${aioLogoData}" alt="AIO Logo" onerror="this.src='Logos/AIO.png'">
        </div>
        <div class="brand-text">
          <span class="brand-name">🖐️ SignSpeaker</span>
          <span class="brand-sub" data-i18n="nav_sub">STA × AIO Smart Glove</span>
        </div>
      </a>

      <ul class="nav-links">
        <li><a href="#about" data-i18n="nav_about">Who We Are</a></li>
        <li><a href="#features" data-i18n="nav_features">What We Provide</a></li>
        <li><a href="#demo" data-i18n="nav_demo">Live Demo</a></li>
        <li><a href="#architecture" data-i18n="nav_arch">Architecture</a></li>
        <li><a href="#specs" data-i18n="nav_specs">Specifications</a></li>
      </ul>

      <div class="nav-actions">
        <button id="langToggleBtn" class="pill-btn" aria-label="Toggle Language">
          <span id="langLabel">العربية</span>
        </button>
        <button id="themeToggleBtn" class="icon-btn" aria-label="Toggle Theme">
          <span id="themeIcon">☀️</span>
        </button>
        <a href="/glove/dashboard" id="launchCockpitNav" class="cta-btn" data-i18n="nav_launch">
          Launch Dashboard ➔
        </a>
      </div>
    </div>
  </nav>

  <!-- Hero Section -->
  <header class="hero-section" id="top">
    <div class="container">
      <div class="hero-grid">
        <div class="hero-content">
          <div class="eyebrow-pill">
            <span class="pulse-dot"></span>
            <span data-i18n="hero_eyebrow">STA × AIO Joint Applied Engineering Project</span>
          </div>
          <h1 class="hero-title">
            <span data-i18n="hero_title_1">Translating Silent Gestures</span><br>
            <span class="gradient-text" data-i18n="hero_title_2">Into Spoken Voice & Text</span>
          </h1>
          <p class="hero-desc" data-i18n="hero_desc">
            SignSpeaker is an assistive wearable smart glove system engineered through a high-impact collaboration between Elsewedy Technical Academy (STA) and Arab International Optronics (AIO). It translates dynamic Egyptian Sign Language motions into real-time spoken audio, dual-line LCD text, and interactive web telemetry.
          </p>
          <div class="hero-actions">
            <a href="/glove/dashboard" class="cta-btn" id="heroLaunchBtn" data-i18n="hero_cta_dash">
              ▶ Launch Operational Cockpit
            </a>
            <a href="#demo" class="btn-secondary" data-i18n="hero_cta_demo">
              Explore Live Demo ⬇
            </a>
          </div>
          <div class="hero-metrics">
            <div class="metric-item">
              <b>25 Hz</b>
              <span data-i18n="metric_sampling">Inertial Gyro Sampling</span>
            </div>
            <div class="metric-item">
              <b>66-D</b>
              <span data-i18n="metric_vector">Trajectory Feature Vector</span>
            </div>
            <div class="metric-item">
              <b>&lt; 15 ms</b>
              <span data-i18n="metric_latency">Audio Speech Latency</span>
            </div>
          </div>
        </div>

        <div class="hero-visual">
          <div class="hero-visual-card card-3d">
            <img src="${heroImgData}" alt="SignSpeaker Smart Glove Prototype" onerror="this.src='/glove/images/signspeaker_hero.jpg'">
            <div class="hero-floating-badge">
              <span class="pulse-dot"></span>
              <span data-i18n="hero_badge_active">Active Edge Recognition</span>
            </div>
            <div class="hero-overlay-card">
              <div class="overlay-text">
                <b data-i18n="hero_overlay_title">Instant Voice Synthesis</b>
                <span data-i18n="hero_overlay_sub">Continuous Egyptian Sign Language</span>
              </div>
              <a href="/glove/dashboard" class="pill-btn" style="color:var(--accent);" data-i18n="hero_open">Open ➔</a>
            </div>
          </div>
        </div>
      </div>
    </div>
  </header>

  <!-- Section 3: Institutional Alliance (About) -->
  <section id="about">
    <div class="container">
      <div class="section-head">
        <span class="section-tag" data-i18n="about_tag">Institutional Alliance</span>
        <h2 class="section-title" data-i18n="about_title">Who Is Behind SignSpeaker?</h2>
        <p class="section-desc" data-i18n="about_desc">
          An applied alliance bringing together academic technical excellence and national defense-grade optronic manufacturing.
        </p>
      </div>

      <div class="alliance-grid">
        <!-- STA Card -->
        <div class="partner-card card-3d">
          <div class="partner-header">
            <div class="partner-logo-box">
              <img src="${staLogoData}" alt="STA Logo" onerror="this.src='Logos/STA logo.jpg'">
            </div>
            <span class="partner-badge" data-i18n="sta_badge">Technical Education</span>
          </div>
          <h3 class="partner-name">Elsewedy Technical Academy (STA)</h3>
          <div class="partner-sub" data-i18n="sta_sub">Excellence in Applied Technology & Talent</div>
          <p class="partner-desc" data-i18n="sta_desc">
            Established by the Elsewedy Electric Foundation, STA pioneers international-standard dual technical education in Egypt, empowering talented young engineering minds with hands-on IoT, electronics, and mechatronic skillsets.
          </p>
          <ul class="partner-list">
            <li data-i18n="sta_p1">Applied research &amp; wearable hardware prototyping</li>
            <li data-i18n="sta_p2">Real-world assistive community development projects</li>
            <li data-i18n="sta_p3">Industry 4.0 embedded IoT &amp; sensor intelligence</li>
          </ul>
        </div>

        <!-- AIO Card -->
        <div class="partner-card card-3d">
          <div class="partner-header">
            <div class="partner-logo-box">
              <img src="${aioLogoData}" alt="AIO Logo" onerror="this.src='Logos/AIO.png'">
            </div>
            <span class="partner-badge" data-i18n="aio_badge">High-Tech Industrial</span>
          </div>
          <h3 class="partner-name">Arab International Optronics (AIO)</h3>
          <div class="partner-sub" data-i18n="aio_sub">National Leader in Optronics & Electronics</div>
          <p class="partner-desc" data-i18n="aio_desc">
            A flagship enterprise renowned for world-class optoelectronic manufacturing, sensory instrumentation, and precision-grade defense electronics, providing high-reliability guidance and engineering standards.
          </p>
          <ul class="partner-list">
            <li data-i18n="aio_p1">High-precision inertial sensor calibration &amp; filtering</li>
            <li data-i18n="aio_p2">Ultra-low latency RF telemetry &amp; antenna designs</li>
            <li data-i18n="aio_p3">Robust system architectures for mission-critical reliability</li>
          </ul>
        </div>
      </div>

      <!-- Alliance Banner -->
      <div class="alliance-banner">
        <div class="alliance-banner-text">
          <b data-i18n="banner_title">🤝 Purpose-Driven Applied Engineering</b>
          <span data-i18n="banner_desc">Combining STA's academic ingenuity and AIO's industrial manufacturing excellence to deliver an accessible Egyptian Sign Language communication bridge.</span>
        </div>
        <a href="/glove/dashboard" class="cta-btn" data-i18n="banner_cta">Launch Cockpit ➔</a>
      </div>
    </div>
  </section>

  <!-- Section 4: Core Capabilities (Features) -->
  <section id="features" style="background: rgba(0, 0, 0, 0.15);">
    <div class="container">
      <div class="section-head">
        <span class="section-tag" data-i18n="features_tag">System Capabilities</span>
        <h2 class="section-title" data-i18n="features_title">What SignSpeaker Provides</h2>
        <p class="section-desc" data-i18n="features_desc">
          An end-to-end cyber-physical architecture engineered for speed, reliability, and human accessibility.
        </p>
      </div>

      <div class="features-grid">
        <!-- Feature 1 -->
        <div class="feature-card card-3d">
          <div class="feature-icon-box">🧭</div>
          <h3 class="feature-title" data-i18n="feat_1_title">6-DoF Kinetic IMU Sensing</h3>
          <p class="feature-desc" data-i18n="feat_1_desc">
            High-frequency polling of 3-axis angular velocity from an MPU6050 sensor at 25 Hz (~40ms). Captures subtle hand dynamics without restricting fingers.
          </p>
          <span class="feature-badge">MPU-6050 Gyro</span>
        </div>

        <!-- Feature 2 -->
        <div class="feature-card card-3d">
          <div class="feature-icon-box">📡</div>
          <h3 class="feature-title" data-i18n="feat_2_title">Dual Untethered Telemetry</h3>
          <p class="feature-desc" data-i18n="feat_2_desc">
            Works 100% untethered. Choose between Wi-Fi MQTT broker integration (cross-network / Mosquitto) or direct low-latency ESP-NOW 2.4 GHz radio (&lt;5ms transmission).
          </p>
          <span class="feature-badge">MQTT + ESP-NOW</span>
        </div>

        <!-- Feature 3 -->
        <div class="feature-card card-3d">
          <div class="feature-icon-box">⚡</div>
          <h3 class="feature-title" data-i18n="feat_3_title">Dynamic Segmentation Engine</h3>
          <p class="feature-desc" data-i18n="feat_3_desc">
            Continuous EWMA resting bias estimation (α=0.03) actively compensates for sensor drift, while a precision state machine isolates deliberate signs from tremors.
          </p>
          <span class="feature-badge">EWMA Drift Control</span>
        </div>

        <!-- Feature 4 -->
        <div class="feature-card card-3d">
          <div class="feature-icon-box">🧠</div>
          <h3 class="feature-title" data-i18n="feat_4_title">66-D Trajectory Machine Learning</h3>
          <p class="feature-desc" data-i18n="feat_4_desc">
            Extracts 16 equidistant resampled 3D points, temporal duration, and per-axis statistics. Standardized Z-scores are classified via weighted k-NN (k=3) with outlier rejection.
          </p>
          <span class="feature-badge">Weighted k-NN</span>
        </div>

        <!-- Feature 5 -->
        <div class="feature-card card-3d">
          <div class="feature-icon-box">🔊</div>
          <h3 class="feature-title" data-i18n="feat_5_title">Persistent Zero-Latency TTS</h3>
          <p class="feature-desc" data-i18n="feat_5_desc">
            Keeps Windows SpeechSynthesizer permanently warm via a background daemon. Eliminates the 1.5s cold-start penalty, delivering crystal-clear instant vocal feedback.
          </p>
          <span class="feature-badge">Zero-Cold-Start</span>
        </div>

        <!-- Feature 6 -->
        <div class="feature-card card-3d">
          <div class="feature-icon-box">🖥️</div>
          <h3 class="feature-title" data-i18n="feat_6_title">Smart 16×2 LCD Word Wrapping</h3>
          <p class="feature-desc" data-i18n="feat_6_desc">
            Autonomous text layout engine formats output onto physical and virtual dual-line displays, dynamically wrapping sentences along whitespace boundaries without breaking words.
          </p>
          <span class="feature-badge">Word-Wrap Engine</span>
        </div>
      </div>
    </div>
  </section>

  <!-- Section 5: Interactive Live Demo -->
  <section id="demo">
    <div class="container">
      <div class="section-head">
        <span class="section-tag" data-i18n="demo_tag">Hardware-Free Testing</span>
        <h2 class="section-title" data-i18n="demo_title">Interactive Simulation Console</h2>
        <p class="section-desc" data-i18n="demo_desc">
          Test real-time gesture recognition, smart LCD text wrapping, and audio speech synthesis directly in your browser.
        </p>
      </div>

      <div class="demo-console">
        <div class="demo-topbar">
          <div class="demo-topbar-title">
            <h3 data-i18n="demo_subhead">Live Gesture &amp; Speech Simulator</h3>
            <p data-i18n="demo_subdesc">Click any gesture below to trigger recognition, 3-axis trajectory synthesis, and vocal feedback.</p>
          </div>
          <a href="/glove/dashboard" class="pill-btn" style="color: var(--accent);" data-i18n="demo_open_cockpit">
            Open Full Cockpit ➔
          </a>
        </div>

        <div class="demo-grid">
          <!-- Left: LCD + Gesture Chips -->
          <div>
            <!-- LCD Screen Preview -->
            <div class="lcd-preview-card">
              <div class="lcd-label">
                <span data-i18n="lcd_label">HARDWARE LCD PREVIEW (16×2 CHARACTER)</span>
                <span id="lcdLiveStatus" style="color:var(--green); font-size:10px;">● ONLINE</span>
              </div>
              <div class="lcd-screen">
                <div class="lcd-line" id="lcdLine1">STA x AIO GLOVE</div>
                <div class="lcd-line sub" id="lcdLine2">READY TO SIGN...</div>
              </div>
            </div>

            <!-- Single Word Gestures -->
            <div class="gesture-group-title" data-i18n="demo_single_words">
              SINGLE WORDS (10 CORE GESTURES):
            </div>
            <div class="gesture-chips" id="singleChips">
              <button class="gesture-chip" data-word="Peace" data-ar="سلام" data-seed="1.0">✌️ Peace (سلام)</button>
              <button class="gesture-chip" data-word="Thanks" data-ar="شكراً" data-seed="1.3">🙏 Thanks (شكراً)</button>
              <button class="gesture-chip" data-word="Help" data-ar="مساعدة" data-seed="2.1">🆘 Help (مساعدة)</button>
              <button class="gesture-chip" data-word="Water" data-ar="ماء" data-seed="0.8">💧 Water (ماء)</button>
              <button class="gesture-chip" data-word="Food" data-ar="طعام" data-seed="1.7">🍞 Food (طعام)</button>
              <button class="gesture-chip" data-word="Doctor" data-ar="طبيب" data-seed="2.4">👨‍⚕️ Doctor (طبيب)</button>
              <button class="gesture-chip" data-word="Yes" data-ar="نعم" data-seed="0.5">👍 Yes (نعم)</button>
              <button class="gesture-chip" data-word="No" data-ar="لا" data-seed="0.9">👎 No (لا)</button>
              <button class="gesture-chip" data-word="Welcome" data-ar="مرحباً" data-seed="1.5">👋 Welcome (مرحباً)</button>
              <button class="gesture-chip" data-word="Stop" data-ar="توقف" data-seed="2.8">🛑 Stop (توقف)</button>
            </div>

            <!-- Multi-word Sentences -->
            <div class="gesture-group-title" data-i18n="demo_sentences" style="margin-top:20px;">
              MULTI-WORD SENTENCES (CONTINUOUS):
            </div>
            <div class="gesture-chips" id="sentenceChips">
              <button class="gesture-chip highlight" data-word="I need help please" data-ar="أنا بحاجة لمساعدة من فضلك" data-seed="3.2">
                🆘 I need help please
              </button>
              <button class="gesture-chip highlight" data-word="Doctor please urgently" data-ar="أحتاج إلى طبيب بشكل عاجل" data-seed="3.8">
                🚑 Doctor please urgently
              </button>
              <button class="gesture-chip highlight" data-word="Peace and welcome to all" data-ar="السلام والمحبة للجميع" data-seed="2.9">
                🕊️ Peace and welcome to all
              </button>
            </div>
          </div>

          <!-- Right: Waveform Telemetry -->
          <div class="telemetry-card">
            <div class="waveform-box">
              <div class="waveform-header">
                <span class="waveform-title" data-i18n="waveform_title">GESTURE INERTIAL TRACE (X, Y, Z)</span>
                <span class="confidence-badge" id="confBadge">Confidence: 98%</span>
              </div>
              <canvas id="waveCanvas" width="460" height="190"></canvas>
              <div class="waveform-legend">
                <span><span class="legend-dot" style="background:#38bdf8;"></span>Gyro X</span>
                <span><span class="legend-dot" style="background:#10b981;"></span>Gyro Y</span>
                <span><span class="legend-dot" style="background:#f59e0b;"></span>Gyro Z</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </section>

  <!-- Section 6: System Pipeline Architecture -->
  <section id="architecture" style="background: rgba(0, 0, 0, 0.15);">
    <div class="container">
      <div class="section-head">
        <span class="section-tag" data-i18n="arch_tag">Processing Lifecycle</span>
        <h2 class="section-title" data-i18n="arch_title">System Pipeline Architecture</h2>
        <p class="section-desc" data-i18n="arch_desc">
          Four sequential stages transform kinetic physical gestures into high-fidelity speech and text.
        </p>
      </div>

      <div class="pipeline-grid">
        <!-- Stage 1 -->
        <div class="pipeline-card card-3d">
          <div class="pipeline-step">01</div>
          <h3 class="pipeline-title" data-i18n="pipe_1_title">Inertial Capture</h3>
          <p class="pipeline-desc" data-i18n="pipe_1_desc">
            MPU6050 polls at 25 Hz. Telemetry streams via untethered Wi-Fi MQTT or low-latency ESP-NOW 2.4 GHz radio.
          </p>
        </div>

        <!-- Stage 2 -->
        <div class="pipeline-card card-3d">
          <div class="pipeline-step">02</div>
          <h3 class="pipeline-title" data-i18n="pipe_2_title">Event Segmentation</h3>
          <p class="pipeline-desc" data-i18n="pipe_2_desc">
            Continuous EWMA bias tracker (α=0.03) filters drift. 0.20 rad/s energy onset threshold isolates deliberate signs from tremors.
          </p>
        </div>

        <!-- Stage 3 -->
        <div class="pipeline-card card-3d">
          <div class="pipeline-step">03</div>
          <h3 class="pipeline-title" data-i18n="pipe_3_title">Feature Extraction &amp; k-NN</h3>
          <p class="pipeline-desc" data-i18n="pipe_3_desc">
            Normalizes gesture curves into 66-D resampled trajectories. Weighted k-NN (k=3) performs instantaneous classification with outlier gating.
          </p>
        </div>

        <!-- Stage 4 -->
        <div class="pipeline-card card-3d">
          <div class="pipeline-step">04</div>
          <h3 class="pipeline-title" data-i18n="pipe_4_title">Multimodal Output</h3>
          <p class="pipeline-desc" data-i18n="pipe_4_desc">
            Simultaneous dispatch to persistent zero-latency SpeechSynthesizer, smart word-wrapped 16×2 LCD, and WebSocket live dashboard.
          </p>
        </div>
      </div>
    </div>
  </section>

  <!-- Section 7: Technical Specifications -->
  <section id="specs">
    <div class="container">
      <div class="section-head">
        <span class="section-tag" data-i18n="specs_tag">Technical Parameters</span>
        <h2 class="section-title" data-i18n="specs_title">Hardware &amp; Engineering Specifications</h2>
        <p class="section-desc" data-i18n="specs_desc">
          Industrial-grade hardware assignments and signal parameters for the SignSpeaker smart glove.
        </p>
      </div>

      <div class="specs-card">
        <table class="specs-table">
          <thead>
            <tr>
              <th data-i18n="th_subsystem">Subsystem</th>
              <th data-i18n="th_component">Component</th>
              <th data-i18n="th_wiring">Interface &amp; Wiring</th>
              <th data-i18n="th_specs">Operating Specifications</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td class="spec-tag" data-i18n="spec_glove">Glove Unit</td>
              <td>NodeMCU ESP8266 (Sender)</td>
              <td>3.3V System Power • Battery Powered</td>
              <td><span class="spec-meta">2.4 GHz 802.11 b/g/n • ESP-NOW Broadcast / Wi-Fi MQTT</span></td>
            </tr>
            <tr>
              <td class="spec-tag" data-i18n="spec_imu">Inertial Sensor</td>
              <td>MPU-6050 6-DoF IMU</td>
              <td>I2C: D1 (SCL) / D2 (SDA) • 0x68 Address</td>
              <td><span class="spec-meta">±250°/s Full-Scale • 25 Hz Polling (40ms dt) • EWMA α=0.03</span></td>
            </tr>
            <tr>
              <td class="spec-tag" data-i18n="spec_lcd">Hardware LCD</td>
              <td>LiquidCrystal I2C 16×2</td>
              <td>I2C: D1 (SCL) / D2 (SDA) • 0x27 Address</td>
              <td><span class="spec-meta">Autonomous smart word-wrap • 16 chars/line • Zero word-split</span></td>
            </tr>
            <tr>
              <td class="spec-tag" data-i18n="spec_ml">Edge Machine Learning</td>
              <td>Node-RED Edge Runtime</td>
              <td>Z-Score Normalized Euclidean Metric</td>
              <td><span class="spec-meta">66 Dimensions • k=3 Weighted k-NN • Outlier Gating</span></td>
            </tr>
            <tr>
              <td class="spec-tag" data-i18n="spec_tts">Speech Synthesis</td>
              <td>Persistent Audio Daemon</td>
              <td>Windows System.Speech.Synthesis</td>
              <td><span class="spec-meta">Zero-cold-start background daemon • Custom pitch/rate</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </section>

  <!-- CTA Banner Section -->
  <section class="cta-banner-section">
    <div class="container">
      <div class="cta-banner-card">
        <h2 data-i18n="cta_title">Ready to Experience Real-Time Translation?</h2>
        <p data-i18n="cta_desc">
          Enter the full operational cockpit to connect real microcontrollers, view live 25 Hz waveforms, train custom vocabulary gestures, and tune k-NN models.
        </p>
        <div class="cta-banner-buttons">
          <a href="/glove/dashboard" class="cta-btn" id="ctaBannerBtn" data-i18n="cta_btn_dash">
            Launch SignSpeaker Dashboard ➔
          </a>
          <a href="#about" class="btn-secondary" data-i18n="cta_btn_about">
            Review STA × AIO Partnership
          </a>
        </div>
      </div>
    </div>
  </section>

  <!-- Footer -->
  <footer>
    <div class="container footer-inner">
      <div class="footer-logos">
        <img src="${staLogoData}" alt="STA Logo" onerror="this.src='Logos/STA logo.jpg'">
        <span class="logo-sep">×</span>
        <img src="${aioLogoData}" alt="AIO Logo" onerror="this.src='Logos/AIO.png'">
      </div>
      <div class="footer-title">🖐️ SignSpeaker Smart Glove System</div>
      <p class="footer-credits" data-i18n="footer_credits">
        Developed with pride by Elsewedy Technical Academy (STA) &amp; Arab International Optronics (AIO).
        Joint innovation bridging Egyptian Sign Language communication through cyber-physical engineering.
      </p>
      <ul class="footer-links">
        <li><a href="/glove/dashboard" data-i18n="footer_link_dash">Launch Operational Dashboard</a></li>
        <li><a href="#top" data-i18n="footer_link_top">Back to Top ↑</a></li>
      </ul>
    </div>
  </footer>

  <!-- Floating Scroll Up Button -->
  <button id="scrollUpBtn" aria-label="Scroll to top">↑</button>

  <script>
    // -------------------------------------------------------------
    // Translations Dictionary
    // -------------------------------------------------------------
    const translations = {
      en: {
        nav_sub: "STA × AIO Smart Glove",
        nav_about: "Who We Are",
        nav_features: "What We Provide",
        nav_demo: "Live Demo",
        nav_arch: "Architecture",
        nav_specs: "Specifications",
        nav_launch: "Launch Dashboard ➔",
        hero_eyebrow: "STA × AIO Joint Applied Engineering Project",
        hero_title_1: "Translating Silent Gestures",
        hero_title_2: "Into Spoken Voice & Text",
        hero_desc: "SignSpeaker is an assistive wearable smart glove system engineered through a high-impact collaboration between Elsewedy Technical Academy (STA) and Arab International Optronics (AIO). It translates dynamic Egyptian Sign Language motions into real-time spoken audio, dual-line LCD text, and interactive web telemetry.",
        hero_cta_dash: "▶ Launch Operational Cockpit",
        hero_cta_demo: "Explore Live Demo ⬇",
        metric_sampling: "Inertial Gyro Sampling",
        metric_vector: "Trajectory Feature Vector",
        metric_latency: "Audio Speech Latency",
        hero_badge_active: "Active Edge Recognition",
        hero_overlay_title: "Instant Voice Synthesis",
        hero_overlay_sub: "Continuous Egyptian Sign Language",
        hero_open: "Open ➔",
        about_tag: "Institutional Alliance",
        about_title: "Who Is Behind SignSpeaker?",
        about_desc: "An applied alliance bringing together academic technical excellence and national defense-grade optronic manufacturing.",
        sta_badge: "Technical Education",
        sta_sub: "Excellence in Applied Technology & Talent",
        sta_desc: "Established by the Elsewedy Electric Foundation, STA pioneers international-standard dual technical education in Egypt, empowering talented young engineering minds with hands-on IoT, electronics, and mechatronic skillsets.",
        sta_p1: "Applied research & wearable hardware prototyping",
        sta_p2: "Real-world assistive community development projects",
        sta_p3: "Industry 4.0 embedded IoT & sensor intelligence",
        aio_badge: "High-Tech Industrial",
        aio_sub: "National Leader in Optronics & Electronics",
        aio_desc: "A flagship enterprise renowned for world-class optoelectronic manufacturing, sensory instrumentation, and precision-grade defense electronics, providing high-reliability guidance and engineering standards.",
        aio_p1: "High-precision inertial sensor calibration & filtering",
        aio_p2: "Ultra-low latency RF telemetry & antenna designs",
        aio_p3: "Robust system architectures for mission-critical reliability",
        banner_title: "🤝 Purpose-Driven Applied Engineering",
        banner_desc: "Combining STA's academic ingenuity and AIO's industrial manufacturing excellence to deliver an accessible Egyptian Sign Language communication bridge.",
        banner_cta: "Launch Cockpit ➔",
        features_tag: "System Capabilities",
        features_title: "What SignSpeaker Provides",
        features_desc: "An end-to-end cyber-physical architecture engineered for speed, reliability, and human accessibility.",
        feat_1_title: "6-DoF Kinetic IMU Sensing",
        feat_1_desc: "High-frequency polling of 3-axis angular velocity from an MPU6050 sensor at 25 Hz (~40ms). Captures subtle hand dynamics without restricting fingers.",
        feat_2_title: "Dual Untethered Telemetry",
        feat_2_desc: "Works 100% untethered. Choose between Wi-Fi MQTT broker integration (cross-network / Mosquitto) or direct low-latency ESP-NOW 2.4 GHz radio (<5ms transmission).",
        feat_3_title: "Dynamic Segmentation Engine",
        feat_3_desc: "Continuous EWMA resting bias estimation (α=0.03) actively compensates for sensor drift, while a precision state machine isolates deliberate signs from tremors.",
        feat_4_title: "66-D Trajectory Machine Learning",
        feat_4_desc: "Extracts 16 equidistant resampled 3D points, temporal duration, and per-axis statistics. Standardized Z-scores are classified via weighted k-NN (k=3) with outlier rejection.",
        feat_5_title: "Persistent Zero-Latency TTS",
        feat_5_desc: "Keeps Windows SpeechSynthesizer permanently warm via a background daemon. Eliminates the 1.5s cold-start penalty, delivering crystal-clear instant vocal feedback.",
        feat_6_title: "Smart 16×2 LCD Word Wrapping",
        feat_6_desc: "Autonomous text layout engine formats output onto physical and virtual dual-line displays, dynamically wrapping sentences along whitespace boundaries without breaking words.",
        demo_tag: "Hardware-Free Testing",
        demo_title: "Interactive Simulation Console",
        demo_desc: "Test real-time gesture recognition, smart LCD text wrapping, and audio speech synthesis directly in your browser.",
        demo_subhead: "Live Gesture & Speech Simulator",
        demo_subdesc: "Click any gesture below to trigger recognition, 3-axis trajectory synthesis, and vocal feedback.",
        demo_open_cockpit: "Open Full Cockpit ➔",
        lcd_label: "HARDWARE LCD PREVIEW (16×2 CHARACTER)",
        demo_single_words: "SINGLE WORDS (10 CORE GESTURES):",
        demo_sentences: "MULTI-WORD SENTENCES (CONTINUOUS):",
        waveform_title: "GESTURE INERTIAL TRACE (X, Y, Z)",
        arch_tag: "Processing Lifecycle",
        arch_title: "System Pipeline Architecture",
        arch_desc: "Four sequential stages transform kinetic physical gestures into high-fidelity speech and text.",
        pipe_1_title: "Inertial Capture",
        pipe_1_desc: "MPU6050 polls at 25 Hz. Telemetry streams via untethered Wi-Fi MQTT or low-latency ESP-NOW 2.4 GHz radio.",
        pipe_2_title: "Event Segmentation",
        pipe_2_desc: "Continuous EWMA bias tracker (α=0.03) filters drift. 0.20 rad/s energy onset threshold isolates deliberate signs from tremors.",
        pipe_3_title: "Feature Extraction & k-NN",
        pipe_3_desc: "Normalizes gesture curves into 66-D resampled trajectories. Weighted k-NN (k=3) performs instantaneous classification with outlier gating.",
        pipe_4_title: "Multimodal Output",
        pipe_4_desc: "Simultaneous dispatch to persistent zero-latency SpeechSynthesizer, smart word-wrapped 16×2 LCD, and WebSocket live dashboard.",
        specs_tag: "Technical Parameters",
        specs_title: "Hardware & Engineering Specifications",
        specs_desc: "Industrial-grade hardware assignments and signal parameters for the SignSpeaker smart glove.",
        th_subsystem: "Subsystem",
        th_component: "Component",
        th_wiring: "Interface & Wiring",
        th_specs: "Operating Specifications",
        spec_glove: "Glove Unit",
        spec_imu: "Inertial Sensor",
        spec_lcd: "Hardware LCD",
        spec_ml: "Edge Machine Learning",
        spec_tts: "Speech Synthesis",
        cta_title: "Ready to Experience Real-Time Translation?",
        cta_desc: "Enter the full operational cockpit to connect real microcontrollers, view live 25 Hz waveforms, train custom vocabulary gestures, and tune k-NN models.",
        cta_btn_dash: "Launch SignSpeaker Dashboard ➔",
        cta_btn_about: "Review STA × AIO Partnership",
        footer_credits: "Developed with pride by Elsewedy Technical Academy (STA) & Arab International Optronics (AIO). Joint innovation bridging Egyptian Sign Language communication through cyber-physical engineering.",
        footer_link_dash: "Launch Operational Dashboard",
        footer_link_top: "Back to Top ↑"
      },
      ar: {
        nav_sub: "قفاز ذكي STA × AIO",
        nav_about: "من نحن",
        nav_features: "ما نقدمه",
        nav_demo: "العرض التفاعلي",
        nav_arch: "الهيكلية الهندسية",
        nav_specs: "المواصفات الفنية",
        nav_launch: "فتح لوحة التحكم ➔",
        hero_eyebrow: "مشروع هندسي تطبيقي مشترك بين STA و AIO",
        hero_title_1: "ترجمة إشارات الصم والبكم",
        hero_title_2: "إلى صوت مسموع ونصوص فورية",
        hero_desc: "ساين سبيكر (SignSpeaker) هو قفاز ذكي مساعد تم تطويره عبر شراكة استراتيجية بين أكاديمية السويدي الفنية (STA) والشركة العربية العالمية للبصريات (AIO). يقوم القفاز بتحويل إشارات اليد إلى صوت بشري مسموع، ونصوص ذكية على شاشة LCD، ورسوم بيانية عبر الإنترنت في الوقت الفعلي.",
        hero_cta_dash: "▶ تشغيل قمرة العمليات الحية",
        hero_cta_demo: "استكشف العرض التفاعلي ⬇",
        metric_sampling: "معدل قراءة الحركات",
        metric_vector: "أبعاد متجه الحركة",
        metric_latency: "زمن استجابة الصوت",
        hero_badge_active: "التعرف اللحظي نشط",
        hero_overlay_title: "توليد صوتي فوري",
        hero_overlay_sub: "دعم لغة الإشارة المصرية المستمرة",
        hero_open: "دخول ➔",
        about_tag: "الشراكة الاستراتيجية",
        about_title: "من يقف وراء SignSpeaker؟",
        about_desc: "تحالف تطبيقي يجمع بين الريادة الأكاديمية والتقنية والصناعات الدفاعية والإلكترونية المتقدمة.",
        sta_badge: "التعليم التكنولوجي",
        sta_sub: "التميز في التكنولوجيا التطبيقية وصقل المواهب",
        sta_desc: "تأسست أكاديمية السويدي الفنية (STA) بواسطة مؤسسة السويدي إليكتريك لتقود التعليم الفني والتكنولوجي المزدوج بأعلى المعايير الدولية، وإعداد كوادر هندسية شابة متميزة في إنترنت الأشياء والميكاترونكس.",
        sta_p1: "البحث التطبيقي وبناء النماذج الإلكترونية القابلة للارتداء",
        sta_p2: "مشاريع هندسية مجتمعية ذات أثر إنساني مباشر",
        sta_p3: "تقنيات الثورة الصناعية الرابعة وإنترنت الأشياء المدمج",
        aio_badge: "صناعات متقدمة",
        aio_sub: "الرائد الوطني في الصناعات البصرية والإلكترونية",
        aio_desc: "صرح صناعي وطني رائد في التصنيع الكهرو-بصري، وأجهزة الاستشعار الدقيقة، والإلكترونيات الدفاعية المتطورة، يقدم معايير هندسية فائقة الدقة والموثوقية.",
        aio_p1: "معايرة وترشيح إشارات الحساسات الحركية بدقة متناهية",
        aio_p2: "بث لاسلكي وتصميم هوائيات بزمن تأخير متناهي الصغر",
        aio_p3: "بنية تحتية هندسية عالية الاعتمادية للمهام الحيوية",
        banner_title: "🤝 هندسة تطبيقية برؤية إنسانية",
        banner_desc: "دمج الكفاءة الأكاديمية من STA مع التفوق الصناعي من AIO لبناء جسر تواصلي متطور للغة الإشارة المصرية.",
        banner_cta: "فتح لوحة التحكم ➔",
        features_tag: "قدرات النظام",
        features_title: "ما يقدمه نظام SignSpeaker",
        features_desc: "هيكلية سيبرانية-فيزيائية متكاملة مصممة بأعلى معايير السرعة، الموثوقية وسهولة الاستخدام.",
        feat_1_title: "استشعار حركي سداسي المحاور",
        feat_1_desc: "قراءة لحظية لمعدل الدوران الزاوي عبر حساس MPU6050 بمعدل 25 هرتز (~40 مللي ثانية) لرصد حركة اليد الطبيعية دون إعاقة للأصابع.",
        feat_2_title: "بث لاسلكي مزدوج بدون أسلاك",
        feat_2_desc: "يعمل لاسلكياً بالكامل عبر خياري الاتصال: بروتوكول MQTT عبر شبكات Wi-Fi أو البث الراديوي المباشر ESP-NOW بسرعة تفوق 5 مللي ثانية.",
        feat_3_title: "محرك التقطيع الزمني الديناميكي",
        feat_3_desc: "تتبع ذكي للمستوى المرجعي عبر مرشح EWMA (α=0.03) لعلاج الانجراف الحركي وعزل الإشارات المقصودة عن الارتعاشات العارضة.",
        feat_4_title: "نموذج تعلم آلي بـ 66 بُعداً",
        feat_4_desc: "استخلاص 16 نقطة فراغية ثلاثية الأبعاد متساوية البعد، مع تصنيف دقيق عبر خوارزمية k-NN الموزونة واستبعاد الحركات غير المطابقة.",
        feat_5_title: "نطق صوتي فوري دون تأخير",
        feat_5_desc: "خدمة نطق صوتي خلفية دائمة الجاهزية على نظام ويندوز، تقضي على تأخير بدء التشغيل وتمنح صوتاً بشرياً ناطقاً خلال أجزاء من الثانية.",
        feat_6_title: "التفاف ذكي للكلمات على شاشة LCD",
        feat_6_desc: "محرك متطور لتنسيق النصوص يوزع الجمل على شاشة العرض (16×2) عبر حدود المسافات تلقائياً دون كسر أو فصل الكلمة الواحدة.",
        demo_tag: "اختبار فوري بدون أجهزة",
        demo_title: "قمرة المحاكاة التفاعلية",
        demo_desc: "جرّب تمييز الإشارات، التوزيع الذكي للكلمات، والنطق الصوتي المباشر مباشرة من متصفحك.",
        demo_subhead: "محاكي الإشارات والنطق الصوتي الحي",
        demo_subdesc: "اضغط على أي إشارة لتجربة النطق الآلي الفوري ورسم مسار الحركة ثلاثي الأبعاد.",
        demo_open_cockpit: "الانتقال إلى قمرة التحكم الكاملة ➔",
        lcd_label: "معاينة شاشة العرض (16×2 حرف)",
        demo_single_words: "الكلمات المفردة (10 إشارات أساسية):",
        demo_sentences: "الجمل المركبة (سياق مستمر):",
        waveform_title: "مسار الحركة ثلاثي المحاور (X, Y, Z)",
        arch_tag: "دورة معالجة البيانات",
        arch_title: "الهيكلية المعمارية لمعالجة الإشارات",
        arch_desc: "أربع مراحل متتابعة تحول الحركة الميكانيكية إلى صوت بشري ونصوص فورية.",
        pipe_1_title: "الالتقاط الحركي",
        pipe_1_desc: "قراءة الحساس MPU6050 بمعدل 25 هرتز وإرسال البيانات لاسلكياً عبر Wi-Fi MQTT أو ESP-NOW بسرعة عالية.",
        pipe_2_title: "التقطيع الزمني",
        pipe_2_desc: "مرشح EWMA لموازنة الانجراف وعتبة طاقة 0.20 rad/s لعزل بداية ونهاية الإشارة المقصودة بدقة.",
        pipe_3_title: "استخراج الخصائص وتصنيف k-NN",
        pipe_3_desc: "إعادة أخذ العينات لتكوين متجه 66-D وتصنيفه عبر Weighted k-NN (k=3) مع فحص موثوقية التطابق.",
        pipe_4_title: "المخرجات المتعددة",
        pipe_4_desc: "إرسال لحظي متزامن إلى محرك النطق الصوتي الفوري، شاشة LCD ذات الالتفاف الذكي، ورسوم الويب الحية.",
        specs_tag: "المعايير الهندسية",
        specs_title: "المواصفات الفنية ومخطط التوصيل",
        specs_desc: "المواصفات الهندسية الدقيقة وتعيين التوصيلات لمكونات القفاز الذكي.",
        th_subsystem: "النظام الفرعي",
        th_component: "المكوّن الهندسي",
        th_wiring: "طريقة التوصيل والواجهة",
        th_specs: "المحددات التشغيلية",
        spec_glove: "وحدة القفاز",
        spec_imu: "حساس الحركة",
        spec_lcd: "شاشة العرض",
        spec_ml: "الذكاء الاصطناعي على الحافة",
        spec_tts: "محرك النطق الصوتي",
        cta_title: "هل أنت مستعد لتجربة الترجمة اللحظية؟",
        cta_desc: "ادخل إلى قمرة العمليات التشغيلية الكاملة لربط المتحكمات الحقيقية، استعراض الموجات الحية، وتدريب حركات جديدة.",
        cta_btn_dash: "تشغيل لوحة تحكم SignSpeaker ➔",
        cta_btn_about: "استعراض شراكة STA × AIO",
        footer_credits: "تم التطوير بكل فخر بواسطة أكاديمية السويدي الفنية (STA) والشركة العربية العالمية للبصريات (AIO). ابتكار مشترك لخدمة لغة الإشارة المصرية عبر الهندسة التكنولوجية المتقدمة.",
        footer_link_dash: "فتح لوحة العمليات التشغيلية",
        footer_link_top: "العودة إلى الأعلى ↑"
      }
    };

    let currentLang = localStorage.getItem('signspeaker_lang') || 'en';
    let currentTheme = localStorage.getItem('signspeaker_theme') || 'dark';

    // -------------------------------------------------------------
    // Apply Language
    // -------------------------------------------------------------
    function applyLanguage(lang) {
      currentLang = lang;
      localStorage.setItem('signspeaker_lang', lang);
      document.documentElement.lang = lang;
      document.documentElement.dir = (lang === 'ar') ? 'rtl' : 'ltr';
      
      const label = document.getElementById('langLabel');
      if (label) label.textContent = (lang === 'ar') ? 'English' : 'العربية';

      document.querySelectorAll('[data-i18n]').forEach(el => {
        const key = el.getAttribute('data-i18n');
        if (translations[lang] && translations[lang][key]) {
          el.innerHTML = translations[lang][key];
        }
      });
    }

    // -------------------------------------------------------------
    // Apply Theme
    // -------------------------------------------------------------
    function applyTheme(theme) {
      currentTheme = theme;
      localStorage.setItem('signspeaker_theme', theme);
      if (theme === 'light') {
        document.documentElement.setAttribute('data-theme', 'light');
        document.getElementById('themeIcon').textContent = '🌙';
      } else {
        document.documentElement.removeAttribute('data-theme');
        document.getElementById('themeIcon').textContent = '☀️';
      }
    }

    document.getElementById('langToggleBtn').addEventListener('click', () => {
      applyLanguage(currentLang === 'en' ? 'ar' : 'en');
    });

    document.getElementById('themeToggleBtn').addEventListener('click', () => {
      applyTheme(currentTheme === 'dark' ? 'light' : 'dark');
    });

    // -------------------------------------------------------------
    // Waveform Canvas Simulator
    // -------------------------------------------------------------
    const canvas = document.getElementById('waveCanvas');
    const ctx = canvas.getContext('2d');
    let animId = null;

    function drawWaveforms(seed, duration = 800) {
      if (animId) cancelAnimationFrame(animId);
      const startTime = performance.now();
      const points = 60;
      
      function render(now) {
        const elapsed = now - startTime;
        const progress = Math.min(1, elapsed / duration);
        
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        
        // Draw grid
        ctx.strokeStyle = currentTheme === 'light' ? 'rgba(0,0,0,0.06)' : 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 1;
        ctx.beginPath();
        for (let y = 30; y < canvas.height; y += 35) {
          ctx.moveTo(0, y);
          ctx.lineTo(canvas.width, y);
        }
        ctx.stroke();

        const midY = canvas.height / 2;
        const visibleCount = Math.floor(points * progress);

        // Wave traces (X, Y, Z)
        const traces = [
          { color: '#38bdf8', freq: 4 * seed, phase: 0.5, amp: 44 }, // Cyan Gyro X
          { color: '#10b981', freq: 5 * seed, phase: 0.0, amp: 38 }, // Emerald Gyro Y
          { color: '#f59e0b', freq: 6 * seed, phase: 1.2, amp: 32 }  // Amber Gyro Z
        ];

        traces.forEach(tr => {
          ctx.strokeStyle = tr.color;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          for (let i = 0; i <= visibleCount; i++) {
            const t = i / points;
            const burst = Math.sin(Math.PI * t);
            const val = Math.sin(tr.freq * Math.PI * t + tr.phase) * burst * tr.amp;
            const x = (i / points) * canvas.width;
            const y = midY + val;
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        });

        if (progress < 1) {
          animId = requestAnimationFrame(render);
        }
      }
      animId = requestAnimationFrame(render);
    }

    // -------------------------------------------------------------
    // Smart 16x2 LCD Text Wrapping Simulation
    // -------------------------------------------------------------
    const lcdL1 = document.getElementById('lcdLine1');
    const lcdL2 = document.getElementById('lcdLine2');
    const confBadge = document.getElementById('confBadge');

    function updateLcd(text, conf = 98) {
      confBadge.textContent = (currentLang === 'ar') ? \`الدقة: \${conf}%\` : \`Confidence: \${conf}%\`;

      if (text.length <= 16) {
        lcdL1.textContent = text;
        lcdL2.textContent = currentLang === 'ar' ? \`الدقة: \${conf}%\` : \`Confidence: \${conf}%\`;
      } else {
        let splitIdx = 16;
        const spaceIdx = text.lastIndexOf(' ', 16);
        if (spaceIdx > 0) splitIdx = spaceIdx;
        lcdL1.textContent = text.substring(0, splitIdx).trim();
        lcdL2.textContent = text.substring(splitIdx).trim().substring(0, 16);
      }
    }

    // -------------------------------------------------------------
    // Web Speech API Voice Synthesis
    // -------------------------------------------------------------
    function speakText(text, lang) {
      if (!('speechSynthesis' in window)) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(text);
      u.rate = 0.95;
      u.pitch = 1.0;
      u.lang = (lang === 'ar') ? 'ar-SA' : 'en-US';
      window.speechSynthesis.speak(u);
    }

    // -------------------------------------------------------------
    // Button Gesture Click Handlers
    // -------------------------------------------------------------
    document.querySelectorAll('.gesture-chip').forEach(chip => {
      chip.addEventListener('click', () => {
        document.querySelectorAll('.gesture-chip').forEach(c => c.classList.remove('active'));
        chip.classList.add('active');

        const seed = parseFloat(chip.dataset.seed || '1.0');
        const isSentence = chip.closest('#sentenceChips') !== null;
        const duration = isSentence ? 1100 : 700;
        
        const phrase = (currentLang === 'ar') ? chip.dataset.ar : chip.dataset.word;
        const conf = 95 + Math.floor(Math.random() * 4); // 95% to 98%

        updateLcd(phrase, conf);
        drawWaveforms(seed, duration);
        speakText(phrase, currentLang);
      });
    });

    // -------------------------------------------------------------
    // 3D Parallax on Cards
    // -------------------------------------------------------------
    document.querySelectorAll('.card-3d').forEach(card => {
      card.addEventListener('mousemove', e => {
        const rect = card.getBoundingClientRect();
        const x = e.clientX - rect.left - rect.width / 2;
        const y = e.clientY - rect.top - rect.height / 2;
        const rotX = (y / rect.height) * -12;
        const rotY = (x / rect.width) * 12;
        card.style.transform = \`perspective(1000px) rotateX(\${rotX}deg) rotateY(\${rotY}deg) scale(1.015)\`;
      });
      card.addEventListener('mouseleave', () => {
        card.style.transform = 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale(1)';
      });
    });

    // -------------------------------------------------------------
    // Scroll To Top Button
    // -------------------------------------------------------------
    const scrollUpBtn = document.getElementById('scrollUpBtn');
    window.addEventListener('scroll', () => {
      if (window.scrollY > 300) {
        scrollUpBtn.classList.add('visible');
      } else {
        scrollUpBtn.classList.remove('visible');
      }
    });
    scrollUpBtn.addEventListener('click', () => {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });

    // Initial setup
    applyTheme(currentTheme);
    applyLanguage(currentLang);
    drawWaveforms(1.0, 700);
  </script>
</body>
</html>
`;

fs.writeFileSync(targetPath, htmlContent, 'utf8');
console.log('Successfully written landing.html (' + htmlContent.length + ' bytes) at ' + targetPath);
