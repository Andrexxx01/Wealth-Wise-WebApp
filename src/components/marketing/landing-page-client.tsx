"use client";

import { useState, type MouseEvent } from "react";
import Link from "next/link";
import {
  ArrowDownLeft, ArrowRight, ArrowUpRight, Check, ChevronDown,
  ChartNoAxesCombined, CircleDollarSign, CreditCard, Layers3,
  LayoutDashboard, Menu, Plus, Repeat2, ShieldCheck, Wallet, X,
} from "lucide-react";
import LoginDialog from "@/components/auth/login-dialog";
import RegisterDialog from "@/components/auth/register-dialog";
import styles from "./landing-page.module.css";

type AuthModal = "login" | "register" | null;

function Brand() {
  return <Link href="/" className={styles.brand} aria-label="WealthWise home"><span className={styles.brandMark}><ChartNoAxesCombined size={23} strokeWidth={2.4} /></span>WealthWise<span className={styles.brandDot}>.</span></Link>;
}

function DashboardPreview() {
  const bars = [42, 63, 50, 80, 65, 92];
  return <div className={styles.previewFrame} id="product-preview">
    <div className={styles.previewBar}><span className={styles.windowDots}><i /><i /><i /></span><span>YOUR MONEY, AT A GLANCE</span><ShieldCheck size={14} /></div>
    <div className={styles.dashboard}>
      <aside className={styles.previewSidebar} aria-hidden="true"><span className={styles.miniBrand}><ChartNoAxesCombined size={18} /></span><LayoutDashboard /><Wallet /><CreditCard /><ChartNoAxesCombined /><Layers3 /></aside>
      <div className={styles.previewContent}>
        <div className={styles.previewHeading}><div><span className={styles.smallText}>A little clarity goes a long way</span><h2>Your financial overview</h2></div><span className={styles.avatar}>AK</span></div>
        <div className={styles.balanceCard}><div><span>Total portfolio value</span><strong>Rp 24.580.000<span>,00</span></strong><small><ArrowUpRight size={13} /> Rp 1.250.000 unrealized gain</small></div><span className={styles.balanceIcon}><Wallet size={24} /></span></div>
        <div className={styles.miniStats}><div><span><ArrowDownLeft size={14} /> Income</span><strong>Rp 8.200.000</strong></div><div><span><ArrowUpRight size={14} /> Expenses</span><strong>Rp 3.460.000</strong></div></div>
        <div className={styles.previewChart}><div className={styles.chartHeading}><strong>Monthly cash flow</strong><span>Last 6 months <ChevronDown size={12} /></span></div><div className={styles.chartBars} aria-hidden="true">{bars.map((height, index) => <div key={index}><div className={styles.barPair}><i style={{ height: `${height}%` }} /><i style={{ height: `${height * .58}%` }} /></div><span>{["Jul", "Aug", "Sep", "Oct", "Nov", "Dec"][index]}</span></div>)}</div><div className={styles.chartLegend}><span><i />Income</span><span><i />Expenses</span></div></div>
        <div className={styles.recentActivity}><span className={styles.activityIcon}><Repeat2 size={17} /></span><div><strong>Monthly internet</strong><span>Expense · Utilities</span></div><strong>−Rp 350.000</strong></div>
      </div>
    </div>
    <div className={styles.previewCaption}><span className={styles.liveDot} /> Illustrative preview · sample data</div>
  </div>;
}

const features = [
  { icon: Wallet, title: "Everyday money, organized.", description: "Give every income and expense a place. Filter by category, revisit past months, and see where your money goes.", tag: "INCOME & EXPENSES", className: "wideFeature" },
  { icon: ChartNoAxesCombined, title: "Your portfolio. The full picture.", description: "Keep stocks, crypto, funds, deposits, and more together. Separate investment gains from income received.", tag: "INVESTMENTS", className: "investmentFeature" },
  { icon: CreditCard, title: "Less guesswork. More progress.", description: "Track loan balances and actual dated payments, with principal, interest, and fees shown clearly.", tag: "LOANS", className: "" },
  { icon: Repeat2, title: "Same details. A new date.", description: "Save your regular transactions as editable templates and spend less time entering the same details.", tag: "REUSABLE TEMPLATES", className: "" },
];
const faqs = [
  ["What can I track with WealthWise?", "Track income, expenses, investment positions, and loans. Your dashboard connects these records into a financial overview, while history pages let you revisit the details."],
  ["Can I use IDR and USD?", "Yes. Choose IDR or USD for your display preference. Original transaction currencies are preserved, and summaries use the exchange rates available to the app."],
  ["Can I reuse my recurring transactions?", "Yes. Create templates for Income, Expenses, Investments, or Loans, then review and apply them with a new date. Templates can be edited, duplicated, and deleted. They do not automatically create transactions."],
  ["Do I need to connect a bank account?", "No bank connection is needed to get started. Add your records yourself, organize them into categories, and review them in your dashboard."],
];

export default function LandingPageClient({ isAuthenticated }: { isAuthenticated: boolean }) {
  const [activeModal, setActiveModal] = useState<AuthModal>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  function openAuth(event: MouseEvent<HTMLAnchorElement>, modal: Exclude<AuthModal, null>) {
    // Keep real URLs as a fallback and preserve opening links in a new tab.
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) return;
    event.preventDefault();
    setMenuOpen(false);
    setActiveModal(modal);
  }
  const startHref = isAuthenticated ? "/dashboard" : "/register";
  const startLabel = isAuthenticated ? "Open dashboard" : "Get started free";
  const startAction = isAuthenticated ? undefined : (event: MouseEvent<HTMLAnchorElement>) => openAuth(event, "register");
  return <div className={styles.page}>
    <a className={styles.skipLink} href="#main-content">Skip to content</a>
    <header className={styles.header}><div className={styles.navInner}><Brand /><nav className={styles.desktopNav} aria-label="Main navigation"><a href="#features">Features</a><a href="#how-it-works">How it works</a><Link href="/pricing">Pricing</Link></nav><div className={styles.navActions}>{!isAuthenticated && <a href="/login" className={styles.loginLink} onClick={(event) => openAuth(event, "login")}>Log in</a>}<a href={startHref} className={styles.primaryButton} onClick={startAction}>{startLabel}<ArrowUpRight size={16} /></a><button type="button" className={styles.menuButton} aria-label={menuOpen ? "Close menu" : "Open menu"} aria-expanded={menuOpen} aria-controls="landing-mobile-menu" onClick={() => setMenuOpen(!menuOpen)}>{menuOpen ? <X /> : <Menu />}</button></div></div>{menuOpen && <nav id="landing-mobile-menu" className={styles.mobileNav} aria-label="Mobile navigation"><a href="#features" onClick={() => setMenuOpen(false)}>Features</a><a href="#how-it-works" onClick={() => setMenuOpen(false)}>How it works</a><Link href="/pricing">Pricing</Link>{!isAuthenticated && <a href="/login" onClick={(event) => openAuth(event, "login")}>Log in</a>}</nav>}</header>
    <main id="main-content">
      <section className={`${styles.container} ${styles.hero}`}>
        <div className={styles.heroCopy}><div className={styles.eyebrow}><span className={styles.liveDot} /> A clearer view of your money</div><h1>Good with money.<br /><span>Better with<br className={styles.desktopBreak} /> WealthWise.</span></h1><p>Your everyday spending. Your growing portfolio. Your next move. Bring it all together, and make room for what matters.</p><div className={styles.heroActions}><a href={startHref} onClick={startAction} className={styles.primaryButton}>{startLabel}<ArrowRight size={18} /></a><a href="#product-preview" className={styles.secondaryButton}>Explore the dashboard <ArrowDownLeft size={17} /></a></div><div className={styles.heroChecks}><span><Check size={15} /> Free plan available</span><span><Check size={15} /> No bank connection needed</span></div></div>
        <div className={styles.heroVisual}><span className={styles.visualLabel}>A calmer relationship with money.</span><DashboardPreview /><div className={styles.floatingNote}><span><Check size={17} /></span><div><strong>Everything in its place.</strong><small>One view. More clarity.</small></div></div></div>
      </section>
      <section className={`${styles.container} ${styles.capabilities}`} aria-label="What you can manage"><p>One home for every part<br />of your financial life.</p><div><CircleDollarSign /> Income</div><div><Wallet /> Expenses</div><div><ChartNoAxesCombined /> Investments</div><div><CreditCard /> Loans</div></section>
      <section id="features" className={`${styles.container} ${styles.section}`}><div className={styles.sectionHeading}><div><span className={styles.kicker}>LESS SCATTERED. MORE CONNECTED.</span><h2>Meet your new<br />money routine.</h2></div><p>From the little daily expenses to your long-term investments, give every financial decision a little more context.</p></div><div className={styles.featureGrid}>{features.map(({ icon: Icon, title, description, tag, className }) => <article key={tag} className={`${styles.featureCard} ${className ? styles[className] : ""}`}><div className={styles.featureTop}><span className={styles.featureIcon}><Icon size={23} /></span><span className={styles.featureTag}>{tag}</span></div><h3>{title}</h3><p>{description}</p>{tag === "INCOME & EXPENSES" && <div className={styles.expenseVisual} aria-hidden="true"><div><span>Monthly income</span><strong>Rp 8.200.000</strong><i /></div><div><span>Monthly expenses</span><strong>Rp 3.460.000</strong><i /></div></div>}{tag === "INVESTMENTS" && <div className={styles.portfolioVisual} aria-hidden="true"><span>PORTFOLIO MIX</span><div><i /><i /><i /></div><p>Stocks <span>Crypto</span><span>Other assets</span></p></div>}</article>)}</div></section>
      <section className={styles.workflowSection} id="how-it-works"><div className={`${styles.container} ${styles.workflow}`}><div><span className={styles.kicker}>A LITTLE HABIT. A BIGGER PICTURE.</span><h2>Find your rhythm.<br />Keep your clarity.</h2><p>You do not need a complicated spreadsheet to understand your finances. Just a place to start, and a routine that works for you.</p><Link href="/pricing" className={styles.textLink}>Find the right plan <ArrowRight size={17} /></Link></div><ol className={styles.steps}>{[{title:"Add what matters.",text:"Record income, spending, investments, and loans in one place."},{title:"Make it your routine.",text:"Reuse templates, organize categories, and choose the months you want to review."},{title:"See the bigger picture.",text:"Explore your cash flow, portfolio, and payment history with clear summaries."}].map((step,index)=><li key={step.title}><span className={styles.stepNumber}>0{index+1}</span><div><h3>{step.title}</h3><p>{step.text}</p></div></li>)}</ol></div></section>
      <section className={`${styles.container} ${styles.faqSection}`}><div><span className={styles.kicker}>A FEW THINGS TO KNOW</span><h2>Clear answers.<br />A simple start.</h2></div><div className={styles.faqList}>{faqs.map(([question,answer])=><details key={question}><summary>{question}<Plus size={18} /></summary><p>{answer}</p></details>)}</div></section>
      <section className={`${styles.container} ${styles.ctaSection}`}><div className={styles.cta}><div className={styles.ctaDecor} aria-hidden="true"><ChartNoAxesCombined /></div><span className={styles.kicker}>YOUR MONEY. YOUR NEXT CHAPTER.</span><h2>A little more clarity.<br />A lot more possibility.</h2><p>Build your financial overview, one record at a time.</p><a href={startHref} onClick={startAction} className={styles.ctaButton}>{startLabel}<ArrowUpRight size={19} /></a><span className={styles.ctaFootnote}>Start with the Free plan. Explore Pro when you need more.</span></div></section>
    </main>
    <footer className={styles.footer}><div className={`${styles.container} ${styles.footerTop}`}><div><Brand /><p>A thoughtful home for your financial life.</p></div><nav aria-label="Footer navigation"><a href="#features">Features</a><Link href="/pricing">Pricing</Link><a href="#how-it-works">How it works</a><a href={isAuthenticated ? "/dashboard" : "/login"} onClick={isAuthenticated ? undefined : (event)=>openAuth(event,"login")}>{isAuthenticated ? "Dashboard" : "Log in"}</a></nav></div><div className={`${styles.container} ${styles.footerBottom}`}><span>© {new Date().getFullYear()} WealthWise. All rights reserved.</span><span>Made for a clearer tomorrow.</span></div></footer>
    <LoginDialog open={activeModal === "login"} onOpenChange={(open)=>setActiveModal(open ? "login" : null)} onSwitchToRegister={()=>setActiveModal("register")} />
    <RegisterDialog open={activeModal === "register"} onOpenChange={(open)=>setActiveModal(open ? "register" : null)} onSwitchToLogin={()=>setActiveModal("login")} />
  </div>;
}
