import React, { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';

export const PrivacyPolicyPage: React.FC = () => {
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
        <filter id="remove-black-bg-legal">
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
                filter: 'url(#remove-black-bg-legal) brightness(1.2) contrast(1.2)',
              }}
            />
          </Link>
          <div className="flex items-center gap-3 sm:gap-4 text-sm font-medium">
            <Link to="/terms-of-service" className="text-gray-300 hover:text-white transition-colors">
              Terms of Service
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
            <h1 className="text-3xl sm:text-4xl font-bold text-[#1F4E79] mt-1">PRIVACY POLICY</h1>
            <p className="text-sm font-medium text-slate-700 mt-3">Smart Living Simplified</p>
            <p className="text-sm text-slate-700">Version 1.0 | Effective date: 30 October 2026</p>
            <p className="text-sm text-slate-700 mt-2">
              Applicable to BIG’s website, applications, LPG smart-metering platform, retailer and distribution
              services, customer accounts, payment integrations, and related support services.
            </p>
          </div>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">1. INTRODUCTION AND SCOPE</h2>
            <p>
              Big Innovation Group Ltd (“BIG”, “we”, “us” or “our”) respects the privacy of customers, website visitors,
              retailers, wholesalers, merchants, business partners, employees, applicants and other individuals whose
              personal data we process. This Privacy Policy explains what information we collect, why we use it, who may
              receive it, how long it is retained, how it is protected and how individuals can exercise their rights.
            </p>
            <p>
              This Policy applies where BIG determines the purposes and means of processing personal data through its
              LPG smart-metering and pay-as-you-cook services, customer registration and wallets, token and recharge
              management, distribution ecosystem, websites, dashboards, mobile or web applications, payment and SMS
              integrations, and related customer and business operations.
            </p>
            <p>
              BIG processes personal data in accordance with Law No. 058/2021 of 13 October 2021 relating to the
              Protection of Personal Data and Privacy in Rwanda and other applicable laws. Where BIG acts solely on
              another controller’s written instructions, the relevant contractual privacy arrangements also apply.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">
              2. IDENTITY AND CONTACT DETAILS OF THE DATA CONTROLLER
            </h2>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse border-t-2 border-b-2 border-[#2F5597]">
                <thead>
                  <tr className="bg-white border-b border-[#2F5597] text-left">
                    <th className="p-3 font-bold text-[#1F4E79] border-b border-[#2F5597] w-1/3">Item</th>
                    <th className="p-3 font-bold text-[#1F4E79] border-b border-[#2F5597]">Details</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="bg-[#D9E2F3] text-[#1F4E79]">
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">Data Controller</td>
                    <td className="p-3 border-b border-[#B4C6E7]">Big Innovation Group Ltd</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">
                      Registered/business location
                    </td>
                    <td className="p-3 border-b border-[#B4C6E7]">Gikondo, Kicukiro District, Kigali, Rwanda</td>
                  </tr>
                  <tr className="bg-[#D9E2F3] text-[#1F4E79]">
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">General contact email</td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      <a href="mailto:admin@big.co.rw" className="text-blue-700 hover:underline">
                        admin@big.co.rw
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">Telephone</td>
                    <td className="p-3 border-b border-[#B4C6E7]">+250 788 881264</td>
                  </tr>
                  <tr className="bg-[#D9E2F3] text-[#1F4E79]">
                    <td className="p-3 font-semibold text-[#1F4E79]">Website</td>
                    <td className="p-3">
                      <a href="https://big.co.rw" className="text-blue-700 hover:underline">
                        https://big.co.rw
                      </a>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              BIG is responsible for the purposes and means of the personal data processing described in this Policy. A
              registration certificate or number, when issued by the supervisory authority, may be communicated in an
              updated version of this Policy.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">3. DATA PROTECTION OFFICER</h2>
            <p>
              BIG has designated the following Data Protection Officer (DPO) as the contact point for questions about
              the use of personal data, requests to exercise data subject rights, complaints and engagement with the
              supervisory authority:
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse border-t-2 border-b-2 border-[#2F5597]">
                <thead>
                  <tr className="bg-white border-b border-[#2F5597] text-left">
                    <th className="p-3 font-bold text-[#1F4E79] border-b border-[#2F5597] w-1/3">Contact</th>
                    <th className="p-3 font-bold text-[#1F4E79] border-b border-[#2F5597]">Details</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="bg-[#D9E2F3] text-[#1F4E79]">
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">Data Protection Officer</td>
                    <td className="p-3 border-b border-[#B4C6E7]">Ntirenganya Suleyimani</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">DPO email</td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      <a href="mailto:nsoulaiman12@gmail.com" className="text-blue-700 hover:underline">
                        nsoulaiman12@gmail.com
                      </a>
                    </td>
                  </tr>
                  <tr className="bg-[#D9E2F3] text-[#1F4E79]">
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">DPO telephone</td>
                    <td className="p-3 border-b border-[#B4C6E7]">+250 788 799 997</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[#1F4E79]">Postal/office location</td>
                    <td className="p-3">Gikondo, Kicukiro District, Kigali, Rwanda</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              BIG will keep these contact details current and publish and communicate the DPO’s contact information as
              required by applicable law.
            </p>
          </section>

          <section className="space-y-4">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">4. CATEGORIES OF PERSONAL DATA WE COLLECT</h2>

            <div className="space-y-2">
              <h3 className="font-bold text-blue-800">4.1 Identification and contact information</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Full name; telephone number; email address; and address or service area where needed to supply or support services.</li>
                <li>Customer identification or account number; customer and retailer account identifiers; and proof of identity only where reasonably required and legally permitted.</li>
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-blue-800">4.2 LPG smart-meter and account information</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Meter identification number and installation or activation details; customer account and meter assignment; meter balance and recharge history.</li>
                <li>LPG consumption and usage records; token and recharge references; meter, valve and battery status; device alerts, safety or tamper alerts and maintenance/support records.</li>
                <li>Information from connected devices necessary to troubleshoot and securely deliver metering services.</li>
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-blue-800">4.3 Payment, wallet and refund information</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Payment or recharge amount, payment channel, transaction reference, date, status and confirmation received from payment providers.</li>
                <li>Wallet or account balance, credit and transaction history, retailer or merchant reference, and refund request, decision, amount and status.</li>
                <li>Registered mobile-money telephone number and payment information necessary to process an approved refund or reconcile a transaction.</li>
              </ul>
              <p>
                BIG does not ask customers to disclose their mobile-money PIN or mobile-money provider password to BIG
                personnel. Customers should enter such credentials only into the legitimate, secure payment channel
                provided by the relevant payment service provider.
              </p>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-blue-800">4.4 Retailer, wholesaler, merchant and partner information</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Name, business name, contact and account details, role and assigned business area.</li>
                <li>Sales and service activity, commissions, rewards, settlement records, inventory or orders and other information necessary for distribution and account management.</li>
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-blue-800">4.5 Technical, website and security information</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>IP address, browser or device information, access timestamps, login and authentication events, session and system activity, API logs and error reports.</li>
                <li>Security and fraud-prevention logs; essential cookies or similar technologies; and preference or analytics data only where applicable.</li>
              </ul>
            </div>

            <div className="space-y-2">
              <h3 className="font-bold text-blue-800">4.6 Communications, support and personnel information</h3>
              <ul className="list-disc pl-6 space-y-1">
                <li>Helpdesk requests, customer complaints, call or message content supplied to BIG, and supporting information for investigations.</li>
                <li>For employees, contractors and job applicants: professional contact details, recruitment information and employment/contract records where relevant and covered by appropriate notices.</li>
              </ul>
            </div>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">5. HOW WE OBTAIN PERSONAL DATA</h2>
            <p>
              We obtain data directly from users during registration, profile changes, service requests, support
              communications and refund requests; from smart meters and connected devices used to deliver the service;
              from authorized retailers, wholesalers or agents; and from payment, telecommunications, messaging and
              technical service providers involved in a requested transaction. We also collect necessary security and
              activity logs automatically when individuals use our systems.
            </p>
            <p>
              Where information is received from a third party, BIG processes it only for a legitimate, specified purpose
              and subject to applicable legal and contractual safeguards.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">6. PURPOSES OF PROCESSING AND LAWFUL GROUNDS</h2>
            <p>
              Depending on the activity, BIG relies on one or more lawful grounds recognized under Rwanda’s data
              protection law, including performance of a contract, compliance with a legal obligation, freely given and
              informed consent when required, and legitimate interests where those interests are permitted and do not
              override the rights and freedoms of the individual.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse border-t-2 border-b-2 border-[#2F5597]">
                <thead>
                  <tr className="bg-white border-b border-[#2F5597] text-left">
                    <th className="p-3 font-bold text-[#1F4E79] border-b border-[#2F5597]">Processing activity</th>
                    <th className="p-3 font-bold text-[#1F4E79] border-b border-[#2F5597]">Purpose</th>
                    <th className="p-3 font-bold text-[#1F4E79] border-b border-[#2F5597]">Typical lawful ground</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="bg-[#D9E2F3] text-[#1F4E79]">
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">
                      Account creation and administration
                    </td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      Register users, activate accounts, authenticate users and deliver customer service.
                    </td>
                    <td className="p-3 border-b border-[#B4C6E7]">Contract; legal obligation where applicable</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">LPG smart-meter operations</td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      Deliver gas-metering services, record consumption and recharges, monitor device status and
                      investigate faults or safety alerts.
                    </td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      Contract; legitimate interests in safety and service security; legal obligation where applicable
                    </td>
                  </tr>
                  <tr className="bg-[#D9E2F3] text-[#1F4E79]">
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">
                      Payments, wallets and refunds
                    </td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      Initiate or confirm payments, reconcile transaction records, administer balances and evaluate and
                      process refund requests.
                    </td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      Contract; legal obligation; legitimate interests in fraud prevention
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">
                      Retailer/wholesaler ecosystem
                    </td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      Manage business accounts, allocated users, orders, commissions, rewards, settlements and support.
                    </td>
                    <td className="p-3 border-b border-[#B4C6E7]">Contract; legitimate interests where lawful</td>
                  </tr>
                  <tr className="bg-[#D9E2F3] text-[#1F4E79]">
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">
                      Security and fraud prevention
                    </td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      Protect accounts, investigate abuse, monitor access and secure the platform.
                    </td>
                    <td className="p-3 border-b border-[#B4C6E7]">Legitimate interests; legal obligation</td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">Customer messaging</td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      Send payment receipts, account notices, safety alerts, operational communications and support
                      updates.
                    </td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      Contract; legal obligation; legitimate interests where lawful
                    </td>
                  </tr>
                  <tr className="bg-[#D9E2F3] text-[#1F4E79]">
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">Optional marketing</td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      Send offers or promotional messages where permitted and manage opt-outs.
                    </td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      Consent where required, or other lawful ground where permitted
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[#1F4E79]">Regulatory and legal compliance</td>
                    <td className="p-3">
                      Respond to lawful requests, maintain records and establish or defend claims.
                    </td>
                    <td className="p-3">Legal obligation; legitimate interests where lawful</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              If BIG wishes to use personal data for a materially different purpose, it will provide any additional
              notice and obtain consent or another lawful basis where required.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">7. REQUIRED AND OPTIONAL INFORMATION</h2>
            <p>
              Some information is necessary to enter into or perform a service agreement. For example, BIG generally
              requires a mobile telephone number and customer or meter identifier to create an account, assign a meter,
              communicate about transactions and provide requested LPG smart-metering services. Required fields will be
              identified at collection.
            </p>
            <p>
              Optional information may include additional profile details and marketing preferences. Refusing optional
              information will not prevent use of core services when that information is not necessary. Failure to
              provide mandatory information may prevent registration, delivery of a requested service, completion of a
              payment or refund, or compliance with applicable legal requirements.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">8. SMART LPG METERING AND DEVICE INFORMATION</h2>
            <p>
              Where a customer uses BIG’s connected LPG metering services, the system may receive device readings,
              consumption values, recharge and token history, account balance, device health status and safety or tamper
              alerts. BIG uses these records to deliver the metering service, display relevant usage information,
              maintain technical reliability, investigate irregularities, improve service quality and support customer
              inquiries.
            </p>
            <p>
              Meter information is associated with customer accounts only as necessary for the stated purposes. Access
              is restricted to personnel and authorized service partners with an appropriate operational need.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">9. PAYMENTS, WALLETS, RECHARGES AND REFUNDS</h2>
            <p>
              BIG integrates with payment service providers, including PalmKash, to initiate payments and receive
              transaction confirmations. Where applicable, BIG may store transaction identifiers, amounts, payment
              status, wallet or credit balances and recharge records so the system can reconcile payments with requested
              services. Payment providers operate under their own applicable privacy notices and responsibilities.
            </p>
            <p>
              Customers may be able to request a full or partial refund through the BIG platform, subject to the
              applicable account and refund terms. BIG reviews and approves or declines eligible requests; for an approved
              refund, BIG may arrange a separate payment to the mobile-money number registered to the customer account.
              To prevent fraud and errors, BIG may verify the request and retain necessary records of the decision and
              payment.
            </p>
            <p>
              This Policy describes personal-data processing; it does not constitute a banking, payment-services or
              refund entitlement agreement. Applicable customer terms and payment-service-provider terms govern
              financial rights and obligations.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">10. RETAILER, WHOLESALER AND AGENT ACCESS</h2>
            <p>
              Authorized retailers, wholesalers, gas retailers and agents may receive or view only the customer,
              transaction or service information reasonably necessary for their assigned role, such as allocated customer
              or meter identifiers, recharge status, order and commission records or support details. Access should be
              role-based, logged where appropriate, and withdrawn when no longer needed.
            </p>
            <p>
              Business partners must not use customer information for their own unrelated marketing, disclose it without
              authorization or access records outside their assigned responsibilities.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">
              11. CONSENT, SERVICE COMMUNICATIONS AND DIRECT MARKETING
            </h2>
            <p>
              When BIG relies on consent, we will explain the specific purpose and seek a freely given, informed and
              unambiguous indication of agreement. Individuals may withdraw consent at any time by using an available
              account preference or contacting the DPO. Withdrawal takes effect in accordance with applicable law and
              does not invalidate processing lawfully performed before withdrawal.
            </p>
            <p>
              Essential messages, such as payment confirmations, security alerts, account and meter notifications, and
              legally required notices may continue where necessary to perform a contract or meet legal obligations.
            </p>
            <p>
              Optional promotional SMS, email or similar marketing will be subject to applicable consent and opt-out
              requirements.
            </p>
            <p>
              Acceptance of service terms or acknowledgment of this Policy is not automatically treated as consent for
              unrelated marketing or other optional processing.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">12. SHARING AND RECIPIENTS OF PERSONAL DATA</h2>
            <p>
              BIG does not sell customers’ personal data. Where necessary and legally permitted, personal data may be
              shared with the following categories of recipients:
            </p>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>Amazon Web Services (AWS): cloud hosting, database, backup, infrastructure and related technical operations.</li>
              <li>UrID Technologies Ltd / PalmKash: payment initiation, confirmation, reconciliation and related transaction support.</li>
              <li>InTouch Communications Ltd: delivery and tracking of operational SMS and notifications.</li>
              <li>Authorized telecom, mobile-money, bank or payment partners: completion of payments, approved refunds and transaction investigations.</li>
              <li>Authorized retailers, wholesalers or business agents: fulfilment of assigned customer and distribution responsibilities.</li>
              <li>Professional and technical service providers: development, maintenance, cybersecurity, audit, legal or support services under appropriate obligations.</li>
              <li>Rwandan regulators, courts, law-enforcement or public authorities where disclosure is required or otherwise permitted by law.</li>
            </ul>
            <p>
              Where service providers separately determine their own processing purposes, their privacy notices may also
              apply. BIG limits disclosures to what is necessary and records relevant recipients and purposes in its
              processing inventory.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">13. DATA PROCESSORS AND THIRD-PARTY SAFEGUARDS</h2>
            <p>
              Where a third party processes personal data on BIG’s behalf, BIG will establish appropriate written
              contractual arrangements that define the parties’ roles, permitted purposes, confidentiality, security
              responsibilities, access control, use of subprocessors, assistance with individual rights, breach
              notification, retention, return or deletion of information and applicable international-transfer
              safeguards.
            </p>
            <p>BIG will assess third-party risks proportionately and maintain records of significant processing relationships.</p>
            <p>
              Service provider contracts and detailed security arrangements may be kept confidential where appropriate,
              but their existence does not remove BIG’s responsibilities as Data Controller.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">
              14. STORAGE AND TRANSFER OF PERSONAL DATA OUTSIDE RWANDA
            </h2>
            <p>
              BIG’s application infrastructure uses an Amazon Web Services environment in the Africa (Cape Town) Region,
              South Africa. As a result, personal data processed through the platform may be stored or processed outside
              Rwanda, including database records, logs or backups depending on the applicable system configuration. BIG
              will provide accurate information about relevant storage locations and recipient countries in its
              regulatory submissions and notices.
            </p>
            <p>
              Under Article 50 of Law No. 058/2021, storage of personal data outside Rwanda is permitted only where the
              Data Controller or Data Processor holds a valid registration certificate issued by the supervisory
              authority authorizing such storage. Sharing or transfer of personal data to third parties outside Rwanda
              is separately subject to Articles 48 and 49, including any applicable authorization, legal condition and
              written contractual safeguards. BIG is responsible for obtaining and maintaining the approvals and
              safeguards applicable to its actual processing activities.
            </p>
            <p>
              BIG implements or requires appropriate contractual, technical and organizational safeguards proportionate to
              the risk, such as access restrictions, encryption where configured, authentication, logging,
              confidentiality commitments, incident-response measures and suitable transfer provisions. A reference to
              AWS or to this Policy does not mean that NCSA authorization has already been granted; BIG will not
              represent an authorization as issued until it has been obtained.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">15. DATA SECURITY AND CONFIDENTIALITY</h2>
            <p>
              BIG is committed to protecting personal data against accidental loss, unauthorized access, misuse,
              alteration or disclosure. Security measures are selected according to the type and sensitivity of
              information, the nature of the services and the risks involved. The applicable controls should include:
            </p>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>Access privileges assigned according to job responsibility, with prompt removal or adjustment when roles change.</li>
              <li>Secure authentication, strong password requirements and multi-factor authentication for privileged access where deployed.</li>
              <li>HTTPS/TLS for website and application traffic, encryption at rest where configured, and appropriate secret or credential management.</li>
              <li>Firewall or security-group restrictions, appropriate network configuration, timely software updates, and protection against malware and exploitation.</li>
              <li>Logging, incident monitoring, secure backups, recovery practices and periodic review of technical weaknesses.</li>
              <li>Staff and contractor confidentiality obligations, data-protection awareness and controlled service-provider access.</li>
            </ul>
            <p>
              No digital system is completely risk-free. BIG reviews security measures against operational needs and
              does not guarantee absolute security. The controls described here are commitments to be implemented and
              maintained; any control that is not yet operational must be addressed through BIG’s internal security
              improvement plan rather than represented as already deployed.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">16. PERSONAL-DATA BREACH RESPONSE</h2>
            <p>
              BIG maintains or will establish a documented process to identify, contain, investigate, record and respond
              to suspected personal-data breaches. Incidents are escalated promptly to the DPO and responsible
              personnel, and appropriate corrective measures are taken to limit harm.
            </p>
            <p>
              In accordance with Article 43 of Law No. 058/2021, BIG, as Data Controller, must notify the supervisory
              authority of a personal-data breach within 48 hours of becoming aware of the incident. Under Article 44,
              BIG must provide the required breach report no later than 72 hours, based on available facts. Where
              required by Article 45, affected individuals will also be informed, taking account of applicable legal
              requirements and directions of the supervisory authority.
            </p>
            <p>
              BIG maintains breach records and will cooperate with regulators, affected individuals and relevant service
              providers as required. Notifications and reports are separate compliance actions; this Privacy Policy is
              not a substitute for an internal breach-response procedure.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">17. DATA RETENTION AND SECURE DISPOSAL</h2>
            <p>
              BIG retains personal data only for as long as necessary for the purpose of collection or processing, and
              longer only where permitted or required by law, contract, lawful claims, security investigation or other
              recognized grounds under Article 52. The schedule below sets out the standard retention approach. More
              precise operational periods are maintained in BIG’s internal retention schedule and checked against
              applicable accounting, tax, contractual and other legal obligations.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse border-t-2 border-b-2 border-[#2F5597]">
                <thead>
                  <tr className="bg-white border-b border-[#2F5597] text-left">
                    <th className="p-3 font-bold text-[#1F4E79] border-b border-[#2F5597] w-2/5">Data category</th>
                    <th className="p-3 font-bold text-[#1F4E79] border-b border-[#2F5597]">Retention approach</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="bg-[#D9E2F3] text-[#1F4E79]">
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">
                      Customer account and registration
                    </td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      For the active customer relationship; after closure only as needed for legal, contractual, dispute
                      or security purposes.
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">
                      LPG meter and consumption records
                    </td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      During the service relationship and subsequently only for legitimate reconciliation,
                      troubleshooting, legal or dispute purposes.
                    </td>
                  </tr>
                  <tr className="bg-[#D9E2F3] text-[#1F4E79]">
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">
                      Payments, wallets and refunds
                    </td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      For the period required by applicable accounting, tax, payment, anti-fraud or legal obligations and
                      legitimate disputes.
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">
                      Retailer/agent and partner records
                    </td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      During the contractual relationship plus any required legal, accounting, dispute or settlement
                      period.
                    </td>
                  </tr>
                  <tr className="bg-[#D9E2F3] text-[#1F4E79]">
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">
                      Support tickets and correspondence
                    </td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      Until the request is resolved and any reasonable follow-up or required legal period has ended.
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">Security and access logs</td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      Normally 6–12 months, subject to operational security needs, investigations and applicable legal
                      obligations.
                    </td>
                  </tr>
                  <tr className="bg-[#D9E2F3] text-[#1F4E79]">
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">
                      Optional marketing preferences
                    </td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      Until consent is withdrawn, the relevant purpose ends or a legally necessary suppression record
                      must be retained.
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[#1F4E79]">Employment and applicant records</td>
                    <td className="p-3">
                      As required for the applicable employment or recruitment purpose and any legal obligations; details
                      may be provided in a separate personnel notice.
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              On expiry of the relevant retention period, BIG securely deletes, destroys or anonymizes personal data,
              using methods intended to prevent reconstruction in intelligible form, unless lawful preservation is still
              required.
            </p>
            <p>
              Information contained in backups may be deleted through controlled backup-retention cycles, subject to
              lawful retention requirements.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">18. RIGHTS OF DATA SUBJECTS</h2>
            <p>
              Subject to conditions and exceptions established by Rwandan law, individuals may exercise applicable rights
              in relation to their personal data, including:
            </p>
            <ul className="list-disc pl-6 space-y-1.5">
              <li>Access: ask whether BIG processes their personal data and request access to that information.</li>
              <li>Rectification: ask BIG to correct inaccurate or incomplete personal data.</li>
              <li>Erasure or restriction: request deletion or limits on processing where legally applicable.</li>
              <li>Objection: object to certain processing activities, including direct marketing.</li>
              <li>Data portability or transmission: request transfer of applicable data where the law and technical circumstances permit.</li>
              <li>Withdrawal of consent: withdraw a consent previously provided, without affecting lawful processing carried out before withdrawal.</li>
              <li>Automated decisions: obtain information and exercise applicable rights where BIG makes relevant automated or profiling decisions.</li>
              <li>Complaint or appeal: raise concerns with BIG and the supervisory authority.</li>
            </ul>
            <p>
              Some requests may be restricted where information must be preserved for a legal obligation, transaction
              dispute, fraud investigation or other ground permitted by law. BIG will explain the applicable reason
              where permitted.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">19. HOW TO EXERCISE PRIVACY RIGHTS</h2>
            <p>
              Privacy inquiries and requests may be sent to the DPO at{' '}
              <a href="mailto:nsoulaiman12@gmail.com" className="text-blue-700 hover:underline">
                nsoulaiman12@gmail.com
              </a>{' '}
              or by telephone at +250 788 799 997. The request should identify the account or service concerned, explain
              the right being exercised and provide a practical means for BIG to respond. BIG may ask for proportionate
              identity verification before disclosing, changing, deleting or transferring personal data.
            </p>
            <p>
              BIG will consider valid requests and respond within the time required by applicable Rwandan law. Where a
              request is complex or cannot be fully met, BIG will provide the legally required explanation and available
              further steps.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">20. AUTOMATED PROCESSING AND DECISION-MAKING</h2>
            <p>
              BIG’s systems may automatically record meter consumption, calculate balances or recharge quantities,
              generate alerts, track transaction states and apply operational rules in order to deliver the service.
              These routine functions may affect what account information is displayed or whether a technical
              transaction can proceed.
            </p>
            <p>
              BIG does not intend to make decisions based solely on automated profiling that produce significant legal or
              similarly important effects on individuals without an appropriate lawful basis and safeguards. If BIG
              introduces such decision-making, it will inform affected individuals of the relevant logic, significance
              and expected consequences, and implement rights and safeguards required by law. Refunds requiring BIG
              approval are reviewed under the applicable operational process.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">21. CHILDREN’S PERSONAL DATA</h2>
            <p>
              BIG’s services are not primarily designed for children under 16 years old. BIG does not knowingly solicit
              personal data from children under that age for ordinary customer registration. Where BIG knows that
              processing concerns a child under 16 and parental consent is legally required, BIG will obtain consent
              from a holder of parental responsibility, except where processing is otherwise permitted by law, including
              protection of vital interests.
            </p>
            <p>
              If BIG learns that personal data were obtained from a child without the required lawful basis, it will take
              appropriate steps to restrict or erase those data, subject to lawful preservation obligations.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">
              22. COOKIES, SIMILAR TECHNOLOGIES AND WEBSITE USE
            </h2>
            <p>
              BIG’s website and applications may use technically necessary cookies, browser storage or similar
              technologies to maintain a user session, secure sign-in, remember essential settings and support platform
              functionality. Technical logs may record IP address, access time, browser and system errors.
            </p>
            <p>
              If BIG deploys non-essential analytics, advertising or optional preference technologies, it will provide
              additional notice and implement consent or other controls where required. Users may manage relevant
              settings through their browser or application, although disabling essential technologies can affect
              service operation. BIG may publish an additional Cookie Notice with the actual technologies in use.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">
              23. PERSONNEL, APPLICANTS AND BUSINESS CONTACTS
            </h2>
            <p>
              When BIG processes information about staff, contractors, job candidates and business representatives, it
              does so for recruitment, work administration, contract management, professional communication, legal
              compliance, workplace security and related legitimate purposes. Data collected may include identity and
              contact details, qualification and employment information, contract and payment information and necessary
              access records.
            </p>
            <p>
              Where appropriate, BIG provides a separate recruitment or employee privacy notice, including more detailed
              retention information. Access to personnel data is limited to individuals who need it for authorized
              duties.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">24. UPDATES TO THIS PRIVACY POLICY</h2>
            <p>
              BIG may revise this Policy to reflect new products, changes in processing activities, third-party
              arrangements, regulatory requirements, security practices or customer rights. The effective date and
              version at the beginning of the document identify the applicable edition.
            </p>
            <p>
              Where a material change affects individuals or requires a new lawful basis or consent, BIG will provide
              suitable additional notice through the website, dashboard, account communication or another appropriate
              channel before or when the change takes effect, as required by law.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-lg sm:text-xl font-bold text-[#1F4E79]">
              25. COMPLAINTS, SUPERVISORY AUTHORITY AND GOVERNING LAW
            </h2>
            <p>
              Individuals may first contact BIG or the DPO with a privacy complaint or request for clarification. If a
              person remains dissatisfied, they may lodge a complaint or appeal with Rwanda’s competent Data Protection
              and Privacy supervisory authority.
            </p>
            <div className="overflow-x-auto">
              <table className="w-full text-sm border-collapse border-t-2 border-b-2 border-[#2F5597]">
                <thead>
                  <tr className="bg-white border-b border-[#2F5597] text-left">
                    <th className="p-3 font-bold text-[#1F4E79] border-b border-[#2F5597] w-1/3">
                      Authority contact
                    </th>
                    <th className="p-3 font-bold text-[#1F4E79] border-b border-[#2F5597]">Details</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="bg-[#D9E2F3] text-[#1F4E79]">
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">Authority</td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      National Cyber Security Authority (NCSA) / Data Protection &amp; Privacy Office
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">Website</td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      <a
                        href="https://dpo.gov.rw"
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-blue-700 hover:underline"
                      >
                        https://dpo.gov.rw
                      </a>
                    </td>
                  </tr>
                  <tr className="bg-[#D9E2F3] text-[#1F4E79]">
                    <td className="p-3 font-semibold text-[#1F4E79] border-b border-[#B4C6E7]">General privacy email</td>
                    <td className="p-3 border-b border-[#B4C6E7]">
                      <a href="mailto:dpp@dpo.gov.rw" className="text-blue-700 hover:underline">
                        dpp@dpo.gov.rw
                      </a>
                    </td>
                  </tr>
                  <tr>
                    <td className="p-3 font-semibold text-[#1F4E79]">Toll-free telephone</td>
                    <td className="p-3">9080</td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p>
              This Policy and BIG’s processing of personal data are governed by the laws of the Republic of Rwanda,
              including Law No. 058/2021 of 13 October 2021 and applicable regulations, directives and decisions of the
              competent supervisory authority.
            </p>
            <p className="pt-4">
              Reference framework: Rwanda Law No. 058/2021 of 13 October 2021, particularly Articles 6–9, 37–45 and
              48–52; Rwanda Data Protection &amp; Privacy Office guidance on Article 42 transparency and
              controller/processor registration.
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
            <Link to="/privacy-policy" className="text-white font-medium">
              Privacy Policy
            </Link>
            <Link to="/terms-of-service" className="hover:text-white transition-colors">
              Terms of Service
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default PrivacyPolicyPage;
