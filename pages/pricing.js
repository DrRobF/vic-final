import Head from 'next/head'
import VICHeader from '../components/VICHeader'

// Pricing lives in one place so a number is never changed in two files.
// Teacher annual is deliberately below 12x the monthly price, or nobody would ever pick it.
const TEACHER = { monthly: 8, annual: 79 }
const SCHOOL = {
  small: { seats: 15, monthly: 349, annual: 3500 },
  standard: { seats: 40, monthly: 699, annual: 6900 },
}
const savings = (monthly, annual) => Math.round((1 - annual / (monthly * 12)) * 100)

function Arrow() { return <span aria-hidden="true">↗</span> }

export default function Pricing() {
  return <div className="page">
    <Head>
      <title>AskVic Pricing | AI Lesson Designer &amp; Co-Teacher for Small Schools</title>
      <meta name="description" content={`AskVic pricing: $${TEACHER.monthly} a month for a single teacher, from $${SCHOOL.small.monthly} a month for a whole school. Lesson Designer, student co-teacher, and school leadership tools, built by a working principal for schools that can't afford the big systems.`} />
      <link rel="canonical" href="https://www.askvic.ai/pricing" />
      <meta property="og:site_name" content="AskVic" />
      <meta property="og:title" content="AskVic pricing: built for schools that can't afford the big systems" />
      <meta property="og:description" content={`From $${TEACHER.monthly} a month for one teacher, or $${SCHOOL.small.monthly} a month for a whole small school. No setup fee, no per-student licence, no three-year contract.`} />
      <meta property="og:type" content="website" />
      <meta property="og:url" content="https://www.askvic.ai/pricing" />
      <meta property="og:image" content="https://www.askvic.ai/og-askvic.png" />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:image" content="https://www.askvic.ai/og-askvic.png" />
    </Head>

    <div className="shell">
      <VICHeader currentPath="/pricing" />
      <main>

        <section className="hero" aria-labelledby="pricing-title">
          <p className="eyebrow"><span className="spark" aria-hidden="true">✦</span> PRICING</p>
          <h1 id="pricing-title">Built for the schools<br /><em>the big systems price out.</em></h1>
          <p className="intro">A single teacher pays about what a streaming service costs. A whole small school pays less than one consultant day.</p>
          <p className="detail">AskVic was built inside a small charter school by its principal, because the student information systems, lesson platforms and PD portals all wanted more money than the school had. No setup fee, no per-student licence, no three-year contract.</p>
        </section>

        <section className="tiers" aria-label="AskVic plans">

          <article className="tier">
            <p className="tier-audience">FOR ONE TEACHER</p>
            <h2>Teacher</h2>
            <p className="price"><span className="amount">${TEACHER.monthly}</span><span className="per">/month</span></p>
            <p className="alt-price">or <strong>${TEACHER.annual}/year</strong> — save {savings(TEACHER.monthly, TEACHER.annual)}%</p>
            <p className="tier-note">No school account needed. Bring your own classroom.</p>
            <ul className="features">
              <li>Lesson Designer: standards, worksheets, answer keys</li>
              <li>Grades 3–12, ELA and math, Florida and common standards</li>
              <li>Plan a full week and export or print it</li>
              <li>Educator Assistant: parent notes, tasks, meeting prep</li>
              <li>Learning Paths: choose your own PD topic</li>
            </ul>
            <a className="button primary" href="/signup">Start as a teacher <Arrow /></a>
            <p className="fine">Student VIC needs a school account, so your students stay under a school's supervision.</p>
          </article>

          <article className="tier featured">
            <p className="tier-flag">MOST SMALL SCHOOLS</p>
            <p className="tier-audience">FOR A WHOLE SCHOOL</p>
            <h2>School</h2>
            <p className="price"><span className="amount">${SCHOOL.small.monthly}</span><span className="per">/month</span></p>
            <p className="alt-price">or <strong>${SCHOOL.small.annual.toLocaleString()}/year</strong> — save {savings(SCHOOL.small.monthly, SCHOOL.small.annual)}%</p>
            <p className="tier-note">Up to {SCHOOL.small.seats} staff seats. Add aides and office staff to your lists for free — a seat is only counted when someone logs in.</p>
            <ul className="features">
              <li>Everything in Teacher, for every staff member</li>
              <li>Student VIC, in teacher-managed classrooms</li>
              <li>School dashboard: staff check-in, absences, cover</li>
              <li>Walkthrough forms, printable whether or not a teacher uses AskVic</li>
              <li>Hiring: candidate video screening and panel scoring</li>
              <li>Roster import, student IDs, enrolment status</li>
            </ul>
            <a className="button primary" href="mailto:rob.furman@saintpetersacademy.org?subject=AskVic%20for%20our%20school">Talk to Rob about your school <Arrow /></a>
            <p className="fine">Billed annually on a school purchase order if that is easier than a card.</p>
          </article>

          <article className="tier">
            <p className="tier-audience">FOR A LARGER SCHOOL</p>
            <h2>School Plus</h2>
            <p className="price"><span className="amount">${SCHOOL.standard.monthly}</span><span className="per">/month</span></p>
            <p className="alt-price">or <strong>${SCHOOL.standard.annual.toLocaleString()}/year</strong> — save {savings(SCHOOL.standard.monthly, SCHOOL.standard.annual)}%</p>
            <p className="tier-note">Up to {SCHOOL.standard.seats} staff seats.</p>
            <ul className="features">
              <li>Everything in School</li>
              <li>One live virtual PD session each semester, led by Rob</li>
              <li>Priority on new features your school asks for</li>
              <li>Help setting up your rosters and standards</li>
            </ul>
            <a className="button primary" href="mailto:rob.furman@saintpetersacademy.org?subject=AskVic%20School%20Plus">Ask about School Plus <Arrow /></a>
            <p className="fine">More than {SCHOOL.standard.seats} staff? Write to Rob and he will quote it honestly.</p>
          </article>

        </section>

        <section className="founding" aria-labelledby="founding-title">
          <div>
            <p className="eyebrow">FOUNDING SCHOOLS</p>
            <h2 id="founding-title">Two schools helped build this. They never pay.</h2>
            <p>Saint Peter's Academy, where AskVic was built and is used every day, and one partner school keep free access permanently. That list is closed — not as a sales tactic, but because the AI behind VIC costs real money for every lesson and every student conversation, and it is currently paid for by one principal.</p>
            <p className="founding-note">If you are already using AskVic free as an educator, nothing stops working. Write to Rob and he will tell you plainly where you stand.</p>
          </div>
        </section>

        <section className="why" aria-labelledby="why-title">
          <div className="section-heading">
            <div>
              <p className="eyebrow">WHY THIS EXISTS</p>
              <h2 id="why-title">A small school should not have to<br />choose between tools.</h2>
            </div>
            <p>Saint Peter's is a PreK–6 charter in Indian River County, Florida. Every system it needed was priced for a district.</p>
          </div>
          <div className="compare">
            <div className="compare-col">
              <h3>What a small school usually pays</h3>
              <ul>
                <li>Student information system: thousands a year, plus setup</li>
                <li>Lesson planning platform: per teacher, per year</li>
                <li>AI tutoring add-on: per student, per year</li>
                <li>PD portal: another annual licence</li>
                <li>Family communications: another one</li>
              </ul>
            </div>
            <div className="compare-col highlight">
              <h3>AskVic</h3>
              <ul>
                <li>One price for the whole school</li>
                <li>Staff seats counted only when someone logs in</li>
                <li>No per-student licence for VIC</li>
                <li>PD and lesson design included</li>
                <li>Cancel at the end of any term</li>
              </ul>
            </div>
          </div>
        </section>

        <section className="roadmap" aria-labelledby="roadmap-title">
          <p className="eyebrow">IN DEVELOPMENT — NOT YET AVAILABLE</p>
          <h2 id="roadmap-title">Where this is going</h2>
          <p className="roadmap-intro">These already run at Saint Peter's Academy on its own school site and are being brought into AskVic. They are named here so no school buys expecting them today.</p>
          <ul className="roadmap-list">
            <li><strong>Student attendance</strong> — daily attendance from an uploaded roster, with history per student</li>
            <li><strong>Weekly gradebook</strong> — math, ELA and vocabulary grades uploaded each week</li>
            <li><strong>Family voice announcements</strong> — a recorded message sent to family phone numbers</li>
            <li><strong>Curriculum alignment</strong> — a year of lesson plans read back as standards covered, missed or over-taught</li>
            <li><strong>Online admissions packet</strong> — enrolment forms completed and filed without paper</li>
          </ul>
          <p className="fine">Buying a school plan today funds this work and gets it first. It is not a promise of a date.</p>
        </section>

        <section className="faq" aria-labelledby="faq-title">
          <h2 id="faq-title">Straight answers</h2>
          <dl>
            <dt>Was AskVic not free?</dt>
            <dd>It was, while it was being built and tested in a real school. Every VIC lesson and student conversation costs money to run, and that bill has been paid personally. Charging is what keeps it running and improving rather than quietly shutting down.</dd>

            <dt>Is there a free trial?</dt>
            <dd>A teacher can build lessons free before paying, so you can see the Lesson Designer do real work first. For a school, Rob will walk your staff through it live before anyone signs anything.</dd>

            <dt>Is there a limit on how much we can use it?</dt>
            <dd>Normal school use is not metered. A plan includes fair use for the seats it covers; if a school's usage runs far beyond that, Rob will talk to you about it before anything changes, never after.</dd>

            <dt>Who sees student data?</dt>
            <dd>Your school does. Principals see whether a Learning Path was completed and the teacher's reflection, never quiz scores. Student academic levels stay out of the leadership dashboard unless your school turns them on.</dd>

            <dt>What happens if we stop paying?</dt>
            <dd>Your lessons and plans remain exportable. You are not locked out of your own work.</dd>

            <dt>Can we pay by purchase order?</dt>
            <dd>Yes. Annual school plans can be invoiced for a school or district purchase order.</dd>
          </dl>
        </section>

        <section className="closing">
          <div>
            <p className="eyebrow">BUILT BY A WORKING PRINCIPAL</p>
            <h2>Not sure which plan fits? Just ask.</h2>
            <p>Dr. Rob Furman answers these himself — 20 years a school administrator, two TEDx talks, and the person who wrote the thing you are looking at.</p>
          </div>
          <a className="button primary" href="mailto:rob.furman@saintpetersacademy.org?subject=AskVic%20pricing%20question">Email Rob directly <Arrow /></a>
        </section>

      </main>

      <footer>
        <a href="/">AskVic <span>Lesson Designer and VIC</span></a>
        <p>© {new Date().getFullYear()} Dr. L Robert Furman. All rights reserved.</p>
        <span className="legal-links"><a href="/privacy">Privacy</a> · <a href="/terms">Terms</a></span>
        <a href="/login">Log in →</a>
      </footer>
    </div>

    <style jsx>{`
    .page{background:#EBEEF6;color:#1E222B}
    .shell{max-width:1320px;margin:auto;padding:22px 36px 0}
    a{text-decoration:none}
    .eyebrow{font-size:14px;font-weight:800;letter-spacing:.16em;line-height:1.6;margin:0 0 20px;color:#44547B}
    .spark{color:#134FD1;font-size:21px;vertical-align:middle;margin-right:8px}
    h1{font-size:clamp(44px,5vw,70px);line-height:1.05;letter-spacing:-.05em;margin:0;font-weight:850}
    h1 em{font-style:normal;color:#134FD1}
    h2{font-size:40px;line-height:1.12;letter-spacing:-.04em;margin:0}
    .hero{padding:60px 0 54px;max-width:860px}
    .intro{font-size:25px;line-height:1.38;margin:26px 0 16px;letter-spacing:-.02em}
    .detail{font-size:17px;line-height:1.75;color:#5b6373;max-width:620px;margin:0}

    .tiers{display:grid;grid-template-columns:repeat(3,1fr);gap:20px;padding-bottom:60px;align-items:start}
    .tier{display:flex;flex-direction:column;border:1px solid #C2CBDF;background:#F9FAFC;padding:28px;border-radius:18px;height:100%}
    .tier.featured{background:#1F283D;border-color:#1F283D;color:#F0F2F8}
    .tier-flag{font-size:13px;font-weight:800;letter-spacing:.1em;color:#1F283D;background:#B9C5E0;border-radius:6px;padding:6px 10px;display:inline-block;margin:0 0 18px;align-self:flex-start}
    .tier-audience{font-size:13px;font-weight:800;letter-spacing:.1em;color:#4E5B7B;margin:0 0 10px}
    .featured .tier-audience{color:#A9B6D6}
    .tier h2{font-size:30px;margin:0 0 18px}
    .price{margin:0;display:flex;align-items:baseline;gap:6px}
    .amount{font-size:52px;font-weight:850;letter-spacing:-.05em;line-height:1}
    .per{font-size:17px;color:#6a7285;font-weight:700}
    .featured .per{color:#AEB9D4}
    .alt-price{font-size:15px;margin:12px 0 0;color:#2E3A57}
    .featured .alt-price{color:#D5DCEC}
    .tier-note{font-size:14px;line-height:1.65;color:#5f6675;margin:16px 0 0}
    .featured .tier-note{color:#BDC5D9}
    .features{list-style:none;padding:0;display:grid;gap:11px;font-size:14.5px;line-height:1.5;color:#3E475B;margin:24px 0 28px}
    .featured .features{color:#DDE3F1}
    .features li:before{content:'✓';color:#5B6A8C;margin-right:9px;font-weight:800}
    .featured .features li:before{color:#9FB0D6}
    .button{display:inline-flex;align-items:center;justify-content:space-between;gap:24px;border-radius:12px;padding:17px 22px;font-weight:750;font-size:15px;transition:transform .18s,background .18s;margin-top:auto}
    .primary{background:#134FD1;color:#fff}
    .primary:hover{background:#1042AE;transform:translateY(-2px)}
    .featured .primary{background:#B9C5E0;color:#1F283D}
    .featured .primary:hover{background:#D3DCEF}
    .fine{font-size:13px;line-height:1.6;color:#6d7483;margin:14px 0 0}
    .featured .fine{color:#A9B2C7}

    .founding{background:#DDE2EC;border-radius:20px;padding:40px 36px;margin-bottom:60px}
    .founding h2{font-size:32px;max-width:620px}
    .founding p{font-size:15.5px;line-height:1.8;color:#4f5768;max-width:720px;margin:20px 0 0}
    .founding-note{font-weight:700;color:#303746}

    .why{padding-bottom:62px}
    .section-heading{display:flex;align-items:flex-end;justify-content:space-between;gap:30px;margin-bottom:32px}
    .section-heading>p{color:#5f6675;line-height:1.75;font-size:15px;margin:0;max-width:330px}
    .compare{display:grid;grid-template-columns:1fr 1fr;gap:20px}
    .compare-col{border:1px solid #C2CBDF;border-radius:17px;padding:28px;background:#F9FAFC}
    .compare-col.highlight{background:#DAE0EE;border-color:#9FAFD4}
    .compare-col h3{font-size:20px;margin:0 0 20px;letter-spacing:-.02em}
    .compare-col ul{list-style:none;padding:0;margin:0;display:grid;gap:13px;font-size:14.5px;line-height:1.55;color:#454d5f}
    .compare-col li:before{content:'·';margin-right:10px;font-weight:800;color:#8792AC}
    .highlight li:before{content:'✓';color:#2350B2}

    .roadmap{border-left:4px solid #134FD1;background:#DDE3F0;border-radius:0 16px 16px 0;padding:30px 32px;margin-bottom:60px}
    .roadmap h2{font-size:30px;margin-bottom:16px}
    .roadmap-intro{font-size:15px;line-height:1.75;color:#4f5768;margin:0 0 22px;max-width:700px}
    .roadmap-list{list-style:none;padding:0;margin:0 0 20px;display:grid;gap:13px;font-size:15px;line-height:1.6;color:#303746}
    .roadmap-list li:before{content:'→';color:#134FD1;margin-right:10px;font-weight:800}

    .faq{padding-bottom:60px;max-width:860px}
    .faq h2{margin-bottom:30px}
    dl{margin:0}
    dt{font-size:18px;font-weight:800;letter-spacing:-.01em;margin:26px 0 9px;color:#1E222B}
    dd{margin:0;font-size:15.5px;line-height:1.8;color:#50586a}

    .closing{display:flex;align-items:center;justify-content:space-between;gap:36px;padding:48px 36px;background:#1F283D;color:#F0F2F8;border-radius:20px;margin-bottom:60px}
    .closing .eyebrow{color:#A9B6D6}
    .closing h2{font-size:32px;margin-bottom:14px}
    .closing p{font-size:15px;line-height:1.75;color:#C3CBDE;margin:0;max-width:520px}
    .closing .button{background:#B9C5E0;color:#1F283D;margin-top:0;white-space:nowrap}
    .closing .button:hover{background:#D3DCEF}

    footer{display:flex;justify-content:space-between;align-items:center;gap:22px;padding:27px 0 32px;border-top:1px solid #C2CBDF;font-size:13.5px;color:#6d7483}
    footer>a{font-weight:750;color:#363E50}
    footer>a:first-child{font-size:19px}
    footer a span{font-size:13px;font-weight:400;margin-left:8px}
    footer p{margin:0}

    @media(max-width:1050px){
      .shell{padding:18px 24px 0}
      .tiers{grid-template-columns:1fr;gap:16px}
      .tier{height:auto}
      .compare{grid-template-columns:1fr}
      .closing{flex-direction:column;align-items:flex-start}
    }
    @media(max-width:780px){
      .hero{padding:40px 0 40px}
      h2{font-size:33px}
      .section-heading{flex-direction:column;align-items:flex-start}
      .founding,.closing{padding:30px 24px}
      .roadmap{padding:24px}
      footer{flex-wrap:wrap}
      footer p{order:3;width:100%}
    }
    `}</style>
  </div>
}
