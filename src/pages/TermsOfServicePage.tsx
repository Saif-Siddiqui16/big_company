import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export const TermsOfServicePage: React.FC = () => {
  const { isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const getDashboardPath = () => {
    const dashboards: Record<string, string> = {
      consumer: '/consumer/shop',
      employee: '/employee/dashboard',
      retailer: '/retailer/dashboard',
      wholesaler: '/wholesaler/dashboard',
      admin: '/admin/dashboard',
    };
    return (user?.role && dashboards[user.role]) || '/';
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-900 via-purple-900 to-slate-900 text-slate-800 flex flex-col">
      {/* SVG filter to remove black background from logo (matching HomePage) */}
      <svg style={{ position: 'absolute', width: 0, height: 0 }}>
        <filter id="remove-black-bg-tos">
          <feColorMatrix
            type="matrix"
            values="1 0 0 0 0
                    0 1 0 0 0
                    0 0 1 0 0
                    2 2 2 0 -0.05"
          />
        </filter>
      </svg>

      {/* Top Navigation (matching HomePage software look) */}
      <header className="py-3 px-4 sm:px-6 sticky top-0 z-50 bg-slate-950/50 backdrop-blur-xl border-b border-white/10">
        <div className="max-w-5xl mx-auto flex justify-between items-center">
          <Link to="/" className="w-40 h-14 overflow-hidden flex items-center justify-center relative">
            <img
              src="/logo-big-black.png"
              alt="BIG Innovation Group Ltd"
              className="w-36 h-36 object-contain"
              style={{
                filter: 'url(#remove-black-bg-tos) brightness(1.2) contrast(1.2)',
              }}
            />
          </Link>
          <div className="flex items-center gap-3 sm:gap-4 text-sm font-medium">
            <Link to="/privacy-policy" className="text-gray-300 hover:text-white transition-colors">
              Privacy Policy
            </Link>
            {isAuthenticated && user ? (
              <button
                onClick={() => navigate(getDashboardPath())}
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold shadow-lg shadow-purple-500/20 hover:opacity-95 transition-opacity"
              >
                Back to Dashboard
              </button>
            ) : (
              <Link
                to="/"
                className="px-4 py-2 rounded-lg bg-gradient-to-r from-blue-600 to-purple-600 text-white font-semibold shadow-lg shadow-purple-500/20 hover:opacity-95 transition-opacity"
              >
                Home
              </Link>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        <article
          className="bg-white rounded-2xl shadow-2xl border border-white/20 p-6 sm:p-10 space-y-6 leading-normal text-[#111111] text-[15.5px]"
          style={{ fontFamily: "Calibri, 'Segoe UI', Arial, sans-serif" }}
        >
          <div className="border-b-2 border-[#1F4E79] pb-5">
            <p className="text-sm font-bold tracking-wide text-[#1F4E79] uppercase">
              BIG INNOVATION GROUP LTD
            </p>
            <h1 className="text-3xl sm:text-4xl font-bold text-[#1F4E79] mt-1">TERMS OF SERVICE</h1>
          </div>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#1F4E79]">1. Introduction and acceptance</h2>
            <p>
              These Terms of Service govern use of the website, customer portal, mobile applications and LPG
              smart-metering services provided by Big Innovation Group Ltd (“BIG”, “we”, “us” or “our”). By accepting
              these Terms when registering or using a service, you agree to the applicable terms. Website visitors are
              subject to the provisions relevant to website use. Nothing in these Terms limits mandatory rights under
              applicable law.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#1F4E79]">2. Services</h2>
            <p>
              BIG provides connected LPG metering, pay-as-you-cook services, account management, recharge and token
              functionality, and related customer support and distribution services. Availability depends on the service
              area, equipment, gas supply and connectivity. Separate installation, equipment or business agreements may
              apply and must be disclosed before acceptance.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#1F4E79]">3. Eligibility and accounts</h2>
            <p>
              You must have legal capacity to enter into an agreement or act through a legally authorized
              representative. Provide accurate registration information, keep it current, protect passwords and access
              credentials, and notify BIG promptly of suspected unauthorized access. Use only accounts and meters you
              are authorized to operate.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#1F4E79]">4. Prices, payments and account balances</h2>
            <p>
              Applicable prices, recharge quantities and any charges must be disclosed before confirmation. Payments may
              be processed through PalmKash or other authorized payment providers under their applicable terms. Never
              disclose your mobile-money PIN or provider password to BIG personnel. Platform wallet and credit balances
              record service-related transactions and are not represented as bank deposits or interest-bearing accounts.
              Any credit arrangement is subject to separately disclosed terms. Keep transaction references and report
              discrepancies promptly.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#1F4E79]">5. Recharges and meter readings</h2>
            <p>
              Confirm the correct account or meter identifier before paying. Recharges may be delivered through tokens or
              remote updates, depending on the service. Network or device delays may affect confirmation and displayed
              balances. If a payment succeeds but a recharge is not received, contact BIG with the transaction reference
              before repeating the payment. BIG will investigate discrepancies between platform records and actual
              meter readings and make corrections where justified.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#1F4E79]">6. Refunds and disputed transactions</h2>
            <p>
              Customers may request a full or partial refund where applicable through the platform or customer support.
              BIG reviews requests against transaction records, service delivery, applicable customer terms and legal
              rights. Approved refunds may be paid separately to the registered mobile-money number after verification,
              with the corresponding account adjustment. BIG will communicate the decision and any applicable
              processing arrangements. Nothing in these Terms excludes a refund or remedy required by law.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#1F4E79]">7. Equipment and LPG safety</h2>
            <p>
              Use LPG equipment only as instructed by qualified installers and applicable safety requirements. Do not
              bypass valves, tamper with meters, alter installations or attempt unauthorized repairs. If you suspect a
              gas leak, avoid flames and electrical switches, leave the affected area, shut off the gas only if safe,
              and contact emergency services or a qualified LPG service provider from a safe location. Do not rely
              solely on app readings or alerts for safety. Report damaged equipment and suspected faults promptly.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#1F4E79]">8. Acceptable use</h2>
            <p>
              Do not use the services for fraud, unauthorized access, interference with systems, manipulation of
              balances or tokens, unlawful collection of personal data, or infringement of intellectual property. Do not
              impersonate another person or distribute malicious software.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#1F4E79]">9. Retailers and third parties</h2>
            <p>
              Authorized retailers and agents may assist customers within their assigned responsibilities. Payment
              providers, telecommunications operators and LPG suppliers may have separate terms. BIG remains responsible
              for its own obligations and does not exclude responsibility imposed by law for its service partners.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#1F4E79]">10. Availability and maintenance</h2>
            <p>
              Services may be interrupted by maintenance, connectivity failures, equipment faults or circumstances beyond
              reasonable control. BIG will take reasonable steps to restore affected services and communicate material
              interruptions where practicable. Customers should report unresolved service failures.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#1F4E79]">11. Privacy and communications</h2>
            <p>
              Personal data is handled under BIG’s Privacy Policy available on the website. Operational messages may
              include payment confirmations, meter notifications, security alerts and support updates. Acceptance of
              these Terms is not consent to unrelated optional marketing.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#1F4E79]">12. Intellectual property</h2>
            <p>
              BIG and its licensors retain rights in their software, branding, website content and other protected
              materials. Users may access the services for their authorized purposes. No ownership of software or
              branding is transferred by use of the platform.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#1F4E79]">13. Suspension and account closure</h2>
            <p>
              BIG may restrict access where reasonably necessary for safety, security, fraud prevention, material breach
              or legal obligations. Where practicable and lawful, BIG will provide notice and an opportunity to resolve
              the issue. Customers may request account closure through support. Outstanding obligations, eligible
              balances and refund requests will be addressed under applicable terms and law. Data retention is governed
              by the Privacy Policy.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#1F4E79]">14. Responsibility and liability</h2>
            <p>
              BIG will exercise reasonable care in providing its services. To the extent permitted by law, BIG is not
              responsible for losses caused solely by unauthorized user actions or events outside its reasonable
              control. Nothing excludes liability for fraud, negligence causing injury where liability cannot lawfully
              be excluded, or any mandatory consumer remedy. Equipment warranties and installation obligations are
              governed by applicable agreements and law.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#1F4E79]">15. Changes to these Terms</h2>
            <p>
              BIG may update these Terms to reflect changes in services or legal requirements. Material changes will be
              communicated before or when they take effect as required by law. Changes do not remove accrued rights or
              apply retroactively where prohibited. Further acceptance will be requested where required.
            </p>
          </section>

          <section className="space-y-2">
            <h2 className="text-lg font-bold text-[#1F4E79]">16. Complaints and governing law</h2>
            <p>
              Contact BIG to raise a complaint or dispute. The parties may seek an amicable resolution without limiting
              access to competent regulators or courts. These Terms are governed by the laws of the Republic of Rwanda.
            </p>
          </section>

          <section className="space-y-1">
            <h2 className="text-lg font-bold text-[#1F4E79]">17. Contact information</h2>
            <p className="font-medium text-slate-900">Big Innovation Group Ltd</p>
            <p>Kigali, Rwanda</p>
            <p>
              Email:{' '}
              <a href="mailto:info@big.co.rw" className="text-blue-700 hover:underline">
                info@big.co.rw
              </a>
            </p>
            <p>Telephone: +250 788 541239</p>
            <p>
              Website:{' '}
              <a href="https://big.co.rw" className="text-blue-700 hover:underline">
                https://big.co.rw
              </a>
            </p>
          </section>
        </article>
      </main>

      {/* Footer */}
      <footer className="bg-slate-950/70 backdrop-blur-md text-slate-400 py-6 px-4 text-sm border-t border-white/10">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row justify-between items-center gap-3">
          <p>© {new Date().getFullYear()} Big Innovation Group Ltd. All rights reserved.</p>
          <div className="flex gap-6">
            <Link to="/" className="hover:text-white transition-colors">
              Home
            </Link>
            <Link to="/privacy-policy" className="hover:text-white transition-colors">
              Privacy Policy
            </Link>
            <Link to="/terms-of-service" className="text-white font-medium">
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default TermsOfServicePage;
